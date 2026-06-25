import { expect } from "chai";
import { ethers } from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { LenderPool, LoanFactory, RepaymentManager } from "../typechain-types";

const E = ethers.parseEther;
const SEVEN_DAYS = 7 * 24 * 60 * 60;

describe("BiFlex P2P Lending", () => {
  let lenderPool: LenderPool;
  let loanFactory: LoanFactory;
  let repaymentManager: RepaymentManager;

  let owner: HardhatEthersSigner;
  let lender: HardhatEthersSigner;
  let lender2: HardhatEthersSigner;
  let borrower: HardhatEthersSigner;
  let anyone: HardhatEthersSigner;

  async function deploy() {
    [owner, lender, lender2, borrower, anyone] = await ethers.getSigners();

    const LenderPool = await ethers.getContractFactory("LenderPool");
    lenderPool = await LenderPool.deploy();

    const LoanFactory = await ethers.getContractFactory("LoanFactory");
    loanFactory = await LoanFactory.deploy(await lenderPool.getAddress());

    const RepaymentManager = await ethers.getContractFactory("RepaymentManager");
    repaymentManager = await RepaymentManager.deploy(
      await loanFactory.getAddress(),
      await lenderPool.getAddress()
    );

    await lenderPool.setLoanFactory(await loanFactory.getAddress());
    await lenderPool.setRepaymentManager(await repaymentManager.getAddress());
    await loanFactory.setRepaymentManager(await repaymentManager.getAddress());
  }

  beforeEach(deploy);

  // ── LenderPool ─────────────────────────────────────────────────────────────

  describe("LenderPool", () => {
    it("accepts deposits and tracks deposited amount", async () => {
      await lenderPool.connect(lender).deposit({ value: E("5") });
      expect(await lenderPool.depositedAmount(lender.address)).to.equal(E("5"));
      expect(await lenderPool.totalDeposited()).to.equal(E("5"));
    });

    it("allows full withdrawal when funds are not loaned out", async () => {
      await lenderPool.connect(lender).deposit({ value: E("2") });
      await lenderPool.connect(lender).withdraw(E("2"));
      expect(await lenderPool.depositedAmount(lender.address)).to.equal(0n);
    });

    it("reverts withdrawal exceeding deposited amount", async () => {
      await lenderPool.connect(lender).deposit({ value: E("1") });
      await expect(
        lenderPool.connect(lender).withdraw(E("2"))
      ).to.be.revertedWith("Insufficient deposit");
    });

    it("reverts deposit of zero ETH", async () => {
      await expect(
        lenderPool.connect(lender).deposit({ value: 0 })
      ).to.be.revertedWith("Must deposit > 0 ETH");
    });

    it("rejects unauthorised fundLoan calls", async () => {
      await lenderPool.connect(lender).deposit({ value: E("5") });
      await expect(
        lenderPool.connect(anyone).fundLoan(borrower.address, E("1"))
      ).to.be.revertedWith("LenderPool: not LoanFactory");
    });
  });

  // ── Credit scoring ─────────────────────────────────────────────────────────

  describe("Credit scoring", () => {
    it("gives a new borrower base score + collateral bonus", async () => {
      // New borrower: base 50, no history bonus, 200 % collateral → +15
      const score = await loanFactory.computeCreditScore(
        borrower.address,
        E("2"),
        E("1")
      );
      expect(score).to.equal(65n);
    });

    it("maps score ≥ 80 to 5 % APR (500 bps)", async () => {
      expect(await loanFactory.scoreToAPR(80)).to.equal(500n);
      expect(await loanFactory.scoreToAPR(100)).to.equal(500n);
    });

    it("maps score 50–79 to 12 % APR (1200 bps)", async () => {
      expect(await loanFactory.scoreToAPR(50)).to.equal(1200n);
      expect(await loanFactory.scoreToAPR(79)).to.equal(1200n);
    });

    it("maps score < 50 to 22 % APR (2200 bps)", async () => {
      expect(await loanFactory.scoreToAPR(0)).to.equal(2200n);
      expect(await loanFactory.scoreToAPR(49)).to.equal(2200n);
    });
  });

  // ── LoanFactory ────────────────────────────────────────────────────────────

  describe("LoanFactory", () => {
    beforeEach(async () => {
      await lenderPool.connect(lender).deposit({ value: E("10") });
    });

    it("creates a loan, transfers ETH to borrower, locks collateral in escrow", async () => {
      const borrowerBefore = await ethers.provider.getBalance(borrower.address);
      const tx = await loanFactory
        .connect(borrower)
        .requestLoan(E("1"), SEVEN_DAYS, { value: E("2") });
      const receipt = await tx.wait();
      const gasUsed = receipt!.gasUsed * receipt!.gasPrice;
      const borrowerAfter = await ethers.provider.getBalance(borrower.address);

      // borrower spent 2 ETH collateral + gas but received 1 ETH loan
      expect(borrowerAfter).to.be.closeTo(
        borrowerBefore - E("2") + E("1") - gasUsed,
        E("0.001") // small tolerance for gas estimation
      );

      const loan = await loanFactory.getLoan(0);
      expect(loan.status).to.equal(0n); // Active
      expect(loan.principal).to.equal(E("1"));
      expect(loan.collateral).to.equal(E("2"));

      // Escrow should hold the collateral
      const escrowBal = await ethers.provider.getBalance(loan.escrow);
      expect(escrowBal).to.equal(E("2"));
    });

    it("rejects loan if collateral ratio < 110 %", async () => {
      await expect(
        loanFactory.connect(borrower).requestLoan(E("1"), SEVEN_DAYS, { value: E("1") })
      ).to.be.revertedWith("Collateral below 110 % of loan amount");
    });

    it("rejects loan duration shorter than 7 days", async () => {
      await expect(
        loanFactory.connect(borrower).requestLoan(E("1"), 60, { value: E("2") })
      ).to.be.revertedWith("Invalid duration");
    });

    it("rejects loan when pool has insufficient liquidity", async () => {
      await expect(
        loanFactory.connect(borrower).requestLoan(E("100"), SEVEN_DAYS, { value: E("200") })
      ).to.be.revertedWith("Insufficient pool liquidity");
    });

    it("increments loanCount", async () => {
      await loanFactory.connect(borrower).requestLoan(E("1"), SEVEN_DAYS, { value: E("2") });
      expect(await loanFactory.loanCount()).to.equal(1n);
      await loanFactory.connect(borrower).requestLoan(E("1"), SEVEN_DAYS, { value: E("2") });
      expect(await loanFactory.loanCount()).to.equal(2n);
    });

    it("returns all loans via getAllLoans()", async () => {
      await loanFactory.connect(borrower).requestLoan(E("1"), SEVEN_DAYS, { value: E("2") });
      const loans = await loanFactory.getAllLoans();
      expect(loans.length).to.equal(1);
      expect(loans[0].borrower).to.equal(borrower.address);
    });
  });

  // ── Repayment flow ─────────────────────────────────────────────────────────

  describe("Repayment flow", () => {
    let totalRepayable: bigint;

    beforeEach(async () => {
      await lenderPool.connect(lender).deposit({ value: E("10") });
      await loanFactory
        .connect(borrower)
        .requestLoan(E("1"), SEVEN_DAYS, { value: E("2") });
      const loan = await loanFactory.getLoan(0);
      totalRepayable = loan.totalRepayable;
    });

    it("marks loan Repaid and releases collateral on full payment", async () => {
      const escrowBefore = await ethers.provider.getBalance(
        (await loanFactory.getLoan(0)).escrow
      );
      expect(escrowBefore).to.equal(E("2")); // collateral locked

      await repaymentManager
        .connect(borrower)
        .repay(0, { value: totalRepayable });

      const loan = await loanFactory.getLoan(0);
      expect(loan.status).to.equal(1n); // Repaid
      expect(loan.amountRepaid).to.equal(totalRepayable);

      // Collateral returned — escrow is empty
      const escrowAfter = await ethers.provider.getBalance(loan.escrow);
      expect(escrowAfter).to.equal(0n);
    });

    it("refunds overpayment to borrower", async () => {
      const loan    = await loanFactory.getLoan(0);
      const overpay = loan.totalRepayable + E("1");

      const before = await ethers.provider.getBalance(borrower.address);
      const tx     = await repaymentManager.connect(borrower).repay(0, { value: overpay });
      const receipt = await tx.wait();
      const gasUsed = receipt!.gasUsed * receipt!.gasPrice;
      const after  = await ethers.provider.getBalance(borrower.address);

      // Net change = -(totalRepayable) + collateral_returned - gasUsed
      // Borrower spends exactly totalRepayable (excess refunded) and receives 2 ETH collateral back.
      const netChange = after - before + gasUsed; // positive = gained
      expect(netChange).to.equal(loan.collateral - loan.totalRepayable);
    });

    it("allows partial payments accumulating to full repayment", async () => {
      const half = totalRepayable / 2n;
      await repaymentManager.connect(borrower).repay(0, { value: half });

      let loan = await loanFactory.getLoan(0);
      expect(loan.status).to.equal(0n); // still Active
      expect(loan.amountRepaid).to.equal(half);

      // Pay the rest
      await repaymentManager.connect(borrower).repay(0, { value: totalRepayable - half });
      loan = await loanFactory.getLoan(0);
      expect(loan.status).to.equal(1n); // Repaid
    });

    it("distributes interest to lenders on repayment", async () => {
      await repaymentManager.connect(borrower).repay(0, { value: totalRepayable });
      const reward = await lenderPool.pendingReward(lender.address);
      expect(reward).to.be.greaterThan(0n);
    });

    it("distributes interest on each partial payment — no liquidity trap", async () => {
      // Partial payment should immediately update lender rewards (fix for flaw 1).
      const half = totalRepayable / 2n;
      await repaymentManager.connect(borrower).repay(0, { value: half });

      const reward = await lenderPool.pendingReward(lender.address);
      expect(reward).to.be.greaterThan(0n);

      // Pool should have received the principal portion back, freeing liquidity.
      const poolBal = await ethers.provider.getBalance(await lenderPool.getAddress());
      expect(poolBal).to.be.greaterThan(E("9")); // 10 - 1 (loan) + ~0.5 (partial return)
    });

    it("late depositor does not free-ride on previously distributed interest", async () => {
      // Pay first half while only lender is in the pool.
      const half = totalRepayable / 2n;
      await repaymentManager.connect(borrower).repay(0, { value: half });

      // lender2 joins AFTER the first payment has already been distributed.
      await lenderPool.connect(lender2).deposit({ value: E("10") });

      // Pay second half — both lenders now share this interest 50/50.
      await repaymentManager.connect(borrower).repay(0, { value: totalRepayable - half });

      const reward1 = await lenderPool.pendingReward(lender.address);
      const reward2 = await lenderPool.pendingReward(lender2.address);

      // lender1 earned 100 % of payment-1 interest + 50 % of payment-2 interest.
      // lender2 earned only 50 % of payment-2 interest.
      expect(reward1).to.be.greaterThan(reward2);
    });

    it("rejects repayment after deadline", async () => {
      await time.increase(SEVEN_DAYS + 1);
      await expect(
        repaymentManager.connect(borrower).repay(0, { value: totalRepayable })
      ).to.be.revertedWith("Repayment deadline passed");
    });

    it("rejects repayment from non-borrower", async () => {
      await expect(
        repaymentManager.connect(anyone).repay(0, { value: totalRepayable })
      ).to.be.revertedWith("Not the borrower");
    });
  });

  // ── Liquidation ────────────────────────────────────────────────────────────

  describe("Liquidation", () => {
    beforeEach(async () => {
      await lenderPool.connect(lender).deposit({ value: E("10") });
      await loanFactory
        .connect(borrower)
        .requestLoan(E("1"), SEVEN_DAYS, { value: E("2") });
    });

    it("liquidates a defaulted loan after deadline and sends collateral to pool", async () => {
      const poolBefore = await ethers.provider.getBalance(
        await lenderPool.getAddress()
      );

      await time.increase(SEVEN_DAYS + 1);
      await repaymentManager.connect(anyone).liquidate(0);

      const loan = await loanFactory.getLoan(0);
      expect(loan.status).to.equal(2n); // Defaulted

      const poolAfter = await ethers.provider.getBalance(
        await lenderPool.getAddress()
      );
      // Pool should have received the 2 ETH collateral (minus the 1 ETH that was loaned)
      expect(poolAfter).to.be.greaterThan(poolBefore);
    });

    it("increments defaultedLoans in borrower profile", async () => {
      await time.increase(SEVEN_DAYS + 1);
      await repaymentManager.connect(anyone).liquidate(0);
      const profile = await loanFactory.getBorrowerProfile(borrower.address);
      expect(profile.defaultedLoans).to.equal(1n);
    });

    it("rejects liquidation before deadline", async () => {
      await expect(
        repaymentManager.connect(anyone).liquidate(0)
      ).to.be.revertedWith("Deadline not yet passed");
    });

    it("rejects liquidation of an already-repaid loan", async () => {
      const loan = await loanFactory.getLoan(0);
      await repaymentManager
        .connect(borrower)
        .repay(0, { value: loan.totalRepayable });
      await time.increase(SEVEN_DAYS + 1);
      await expect(
        repaymentManager.connect(anyone).liquidate(0)
      ).to.be.revertedWith("Loan is not active");
    });
  });

  // ── Interest accrual across multiple lenders ───────────────────────────────

  describe("Multi-lender interest distribution", () => {
    it("splits interest proportionally between two lenders", async () => {
      // Lender1 deposits 3 ETH, Lender2 deposits 1 ETH  → 75 % / 25 % split
      await lenderPool.connect(lender).deposit({ value: E("3") });
      await lenderPool.connect(lender2).deposit({ value: E("1") });

      await loanFactory
        .connect(borrower)
        .requestLoan(E("1"), SEVEN_DAYS, { value: E("2") });

      const loan = await loanFactory.getLoan(0);
      await repaymentManager
        .connect(borrower)
        .repay(0, { value: loan.totalRepayable });

      const reward1 = await lenderPool.pendingReward(lender.address);
      const reward2 = await lenderPool.pendingReward(lender2.address);

      // reward1 should be roughly 3× reward2
      expect(reward1).to.be.closeTo(reward2 * 3n, E("0.0001"));
    });
  });
});

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./LoanEscrow.sol";
import "./LenderPool.sol";

contract LoanFactory is Ownable, ReentrancyGuard {

    enum LoanStatus { Active, Repaid, Defaulted }

    struct BorrowerProfile {
        uint256 totalLoans;
        uint256 repaidLoans;
        uint256 defaultedLoans;
    }

    struct Loan {
        uint256     id;
        address     borrower;
        uint256     principal;       
        uint256     collateral;      
        uint256     apr;             
        uint256     totalRepayable;  
        uint256     amountRepaid;    
        uint256     startTime;
        uint256     deadline;
        LoanStatus  status;
        address     escrow;          
        uint256     creditScore;
    }

    LenderPool public immutable lenderPool;
    address    public           repaymentManager;

    mapping(uint256 => Loan)         private _loans;
    mapping(address => BorrowerProfile) public borrowerProfiles;
    mapping(address => uint256[])    private _borrowerLoanIds;
    uint256 public loanCount;

    uint256 public constant MIN_COLLATERAL_PCT = 110;
    uint256 public constant MIN_DURATION       = 7 days;
    uint256 public constant MAX_DURATION       = 90 days;

    event LoanCreated(
        uint256 indexed loanId,
        address indexed borrower,
        uint256 principal,
        uint256 apr,
        uint256 creditScore,
        uint256 deadline
    );
    event LoanRepaid(uint256 indexed loanId, address indexed borrower);
    event LoanDefaulted(uint256 indexed loanId, address indexed borrower);
    event PaymentRecorded(uint256 indexed loanId, uint256 amount, uint256 remaining);

    modifier onlyRepaymentManager() {
        require(msg.sender == repaymentManager, "LoanFactory: not RepaymentManager");
        _;
    }

    constructor(address payable _lenderPool) Ownable(msg.sender) {
        require(_lenderPool != address(0), "Zero address");
        lenderPool = LenderPool(_lenderPool);
    }

    function setRepaymentManager(address _rm) external onlyOwner {
        require(_rm != address(0), "Zero address");
        repaymentManager = _rm;
    }

    function requestLoan(uint256 principal, uint256 duration)
        external
        payable
        nonReentrant
    {
        require(principal > 0,                                      "Principal must be > 0");
        require(duration >= MIN_DURATION && duration <= MAX_DURATION, "Invalid duration");
        require(msg.value > 0,                                      "Collateral required");
        require(
            (msg.value * 100) / principal >= MIN_COLLATERAL_PCT,
            "Collateral below 110 % of loan amount"
        );
        require(
            lenderPool.availableLiquidity() >= principal,
            "Insufficient pool liquidity"
        );

        uint256 score     = computeCreditScore(msg.sender, msg.value, principal);
        uint256 apr       = scoreToAPR(score);
        uint256 interest  = (principal * apr * duration) / (365 days * 10_000);
        uint256 totalRepay = principal + interest;

        uint256 loanId = loanCount++;

        LoanEscrow escrow = new LoanEscrow{value: msg.value}(
            address(this),
            loanId,
            msg.sender
        );

        _loans[loanId] = Loan({
            id:            loanId,
            borrower:      msg.sender,
            principal:     principal,
            collateral:    msg.value,
            apr:           apr,
            totalRepayable: totalRepay,
            amountRepaid:  0,
            startTime:     block.timestamp,
            deadline:      block.timestamp + duration,
            status:        LoanStatus.Active,
            escrow:        address(escrow),
            creditScore:   score
        });

        _borrowerLoanIds[msg.sender].push(loanId);
        borrowerProfiles[msg.sender].totalLoans++;

        lenderPool.fundLoan(msg.sender, principal);

        emit LoanCreated(loanId, msg.sender, principal, apr, score, block.timestamp + duration);
    }

    function addPayment(uint256 loanId, uint256 amount)
        external
        onlyRepaymentManager
        returns (bool fullyRepaid, uint256 principal, uint256 interest)
    {
        Loan storage loan = _loans[loanId];
        require(loan.status == LoanStatus.Active, "Loan not active");

        loan.amountRepaid += amount;

        if (loan.amountRepaid >= loan.totalRepayable) {
            loan.status = LoanStatus.Repaid;
            borrowerProfiles[loan.borrower].repaidLoans++;

            LoanEscrow(payable(loan.escrow)).release(loan.borrower);

            emit LoanRepaid(loanId, loan.borrower);

            fullyRepaid = true;
            principal   = loan.principal;
            interest    = loan.totalRepayable > loan.principal
                ? loan.totalRepayable - loan.principal
                : 0;
        } else {
            uint256 remaining = loan.totalRepayable - loan.amountRepaid;
            emit PaymentRecorded(loanId, amount, remaining);
        }
    }

    function triggerDefault(uint256 loanId) external onlyRepaymentManager {
        Loan storage loan = _loans[loanId];
        require(loan.status == LoanStatus.Active, "Loan not active");

        loan.status = LoanStatus.Defaulted;
        borrowerProfiles[loan.borrower].defaultedLoans++;

        LoanEscrow(payable(loan.escrow)).liquidate(repaymentManager);

        emit LoanDefaulted(loanId, loan.borrower);
    }

    function computeCreditScore(
        address borrower,
        uint256 collateral,
        uint256 principal
    ) public view returns (uint256 score) {
        BorrowerProfile memory p = borrowerProfiles[borrower];
        score = 50;

        if (p.totalLoans > 0) {
            uint256 rate = (p.repaidLoans * 100) / p.totalLoans;
            if      (rate == 100) score += 30;
            else if (rate >=  80) score += 20;
            else if (rate >=  60) score += 10;
            else if (rate >=  40) score +=  5;

            uint256 penalty = p.defaultedLoans * 10;
            score = penalty >= score ? 0 : score - penalty;
        }

        uint256 colPct = (collateral * 100) / principal;
        if      (colPct >= 200) score += 15;
        else if (colPct >= 175) score += 12;
        else if (colPct >= 150) score +=  9;
        else if (colPct >= 130) score +=  6;
        else if (colPct >= 115) score +=  3;

        if      (p.totalLoans >= 10) score += 5;
        else if (p.totalLoans >=  5) score += 3;
        else if (p.totalLoans >=  2) score += 2;
        else if (p.totalLoans >=  1) score += 1;

        if (score > 100) score = 100;
    }

    function scoreToAPR(uint256 score) public pure returns (uint256) {
        if (score >= 80) return  500;
        if (score >= 50) return 1200;
        return 2200;
    }

    function getLoan(uint256 loanId) external view returns (Loan memory) {
        return _loans[loanId];
    }

    function getBorrowerLoans(address borrower) external view returns (uint256[] memory) {
        return _borrowerLoanIds[borrower];
    }

    function getAllLoans() external view returns (Loan[] memory loans) {
        loans = new Loan[](loanCount);
        for (uint256 i = 0; i < loanCount; i++) {
            loans[i] = _loans[i];
        }
    }

    function getLoans(uint256 offset, uint256 limit)
        external
        view
        returns (Loan[] memory loans)
    {
        if (offset >= loanCount || limit == 0) return new Loan[](0);
        uint256 end   = offset + limit > loanCount ? loanCount : offset + limit;
        uint256 count = end - offset;
        loans = new Loan[](count);
        for (uint256 i = 0; i < count; i++) {
            loans[i] = _loans[offset + i];
        }
    }

    function getBorrowerProfile(address borrower)
        external
        view
        returns (BorrowerProfile memory)
    {
        return borrowerProfiles[borrower];
    }

    function getScorePreview(
        address borrower,
        uint256 collateral,
        uint256 principal
    ) external view returns (uint256 score, uint256 apr) {
        score = computeCreditScore(borrower, collateral, principal);
        apr   = scoreToAPR(score);
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract LenderPool is Ownable, ReentrancyGuard {

    uint256 public constant PRECISION = 1e18;

    mapping(address => uint256) public  depositedAmount;
    mapping(address => uint256) private rewardDebt;
    mapping(address => uint256) private storedRewards;

    uint256 public totalDeposited;
    uint256 public totalLoaned;
    uint256 public rewardPerShare;
    uint256 public totalInterestDistributed;

    address public loanFactory;
    address public repaymentManager;

    event Deposited(address indexed lender, uint256 amount);
    event Withdrawn(address indexed lender, uint256 amount);
    event RewardsClaimed(address indexed lender, uint256 amount);
    event LoanFunded(address indexed borrower, uint256 amount);
    event RepaymentReceived(uint256 principal, uint256 interest);
    event DefaultSettled(uint256 principalRemaining, uint256 collateralReceived);

    modifier onlyLoanFactory() {
        require(msg.sender == loanFactory, "LenderPool: not LoanFactory");
        _;
    }

    modifier onlyRepaymentManager() {
        require(msg.sender == repaymentManager, "LenderPool: not RepaymentManager");
        _;
    }

    constructor() Ownable(msg.sender) {}

    function setLoanFactory(address _loanFactory) external onlyOwner {
        require(_loanFactory != address(0), "Zero address");
        loanFactory = _loanFactory;
    }

    function setRepaymentManager(address _repaymentManager) external onlyOwner {
        require(_repaymentManager != address(0), "Zero address");
        repaymentManager = _repaymentManager;
    }

    function deposit() external payable nonReentrant {
        require(msg.value > 0, "Must deposit > 0 ETH");
        _flushPendingToStored(msg.sender);
        depositedAmount[msg.sender] += msg.value;
        totalDeposited += msg.value;
        rewardDebt[msg.sender] = _accumulated(msg.sender);
        emit Deposited(msg.sender, msg.value);
    }

    function withdraw(uint256 amount) external nonReentrant {
        require(amount > 0, "Amount must be > 0");
        require(depositedAmount[msg.sender] >= amount, "Insufficient deposit");
        require(address(this).balance >= amount, "Amount currently loaned out, try later");
        _flushPendingToStored(msg.sender);
        depositedAmount[msg.sender] -= amount;
        totalDeposited -= amount;
        rewardDebt[msg.sender] = _accumulated(msg.sender);
        (bool ok, ) = msg.sender.call{value: amount}("");
        require(ok, "Withdraw failed");
        emit Withdrawn(msg.sender, amount);
    }

    function claimRewards() external nonReentrant {
        _flushPendingToStored(msg.sender);
        uint256 rewards = storedRewards[msg.sender];
        require(rewards > 0, "No rewards to claim");
        require(address(this).balance >= rewards, "Pool balance too low");
        storedRewards[msg.sender] = 0;
        (bool ok, ) = msg.sender.call{value: rewards}("");
        require(ok, "Claim failed");
        emit RewardsClaimed(msg.sender, rewards);
    }

    function fundLoan(address borrower, uint256 amount) external onlyLoanFactory nonReentrant {
        require(amount > 0, "Amount must be > 0");
        require(address(this).balance >= amount, "Insufficient pool liquidity");
        totalLoaned += amount;
        (bool ok, ) = borrower.call{value: amount}("");
        require(ok, "Loan disbursement failed");
        emit LoanFunded(borrower, amount);
    }

    function receiveRepayment(uint256 principal, uint256 interest)
        external
        payable
        onlyRepaymentManager
    {
        require(msg.value > 0, "Nothing sent");
        if (totalLoaned >= principal) totalLoaned -= principal;
        else totalLoaned = 0;
        if (interest > 0 && totalDeposited > 0) {
            rewardPerShare += (interest * PRECISION) / totalDeposited;
            totalInterestDistributed += interest;
        }
        emit RepaymentReceived(principal, interest);
    }

    function processDefaultCollateral(uint256 principalRemaining)
        external
        payable
        onlyRepaymentManager
    {
        if (totalLoaned >= principalRemaining) totalLoaned -= principalRemaining;
        else totalLoaned = 0;
        emit DefaultSettled(principalRemaining, msg.value);
    }

    function pendingReward(address lender) external view returns (uint256) {
        uint256 acc   = _accumulated(lender);
        uint256 fresh = acc > rewardDebt[lender] ? acc - rewardDebt[lender] : 0;
        return fresh + storedRewards[lender];
    }

    function availableLiquidity() external view returns (uint256) {
        return address(this).balance;
    }

    function getPoolStats()
        external
        view
        returns (
            uint256 _totalDeposited,
            uint256 _totalLoaned,
            uint256 _available,
            uint256 _totalInterest
        )
    {
        return (totalDeposited, totalLoaned, address(this).balance, totalInterestDistributed);
    }

    function _accumulated(address lender) internal view returns (uint256) {
        return (depositedAmount[lender] * rewardPerShare) / PRECISION;
    }

    function _flushPendingToStored(address lender) internal {
        uint256 acc = _accumulated(lender);
        if (acc > rewardDebt[lender]) {
            storedRewards[lender] += acc - rewardDebt[lender];
        }
        rewardDebt[lender] = acc;
    }
}

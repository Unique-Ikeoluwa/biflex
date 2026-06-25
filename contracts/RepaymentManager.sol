// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./LoanFactory.sol";
import "./LenderPool.sol";

contract RepaymentManager is ReentrancyGuard {

    LoanFactory public immutable loanFactory;
    LenderPool  public immutable lenderPool;

    event PaymentReceived(
        uint256 indexed loanId,
        address indexed borrower,
        uint256 amount,
        uint256 remaining
    );
    event LoanFullyRepaid(
        uint256 indexed loanId,
        address indexed borrower,
        uint256 totalRepayable
    );
    event LoanLiquidated(
        uint256 indexed loanId,
        address indexed liquidator,
        address         borrower
    );

    constructor(address payable _loanFactory, address payable _lenderPool) {
        require(_loanFactory != address(0) && _lenderPool != address(0), "Zero address");
        loanFactory = LoanFactory(_loanFactory);
        lenderPool  = LenderPool(_lenderPool);
    }

    function repay(uint256 loanId) external payable nonReentrant {
        LoanFactory.Loan memory loan = loanFactory.getLoan(loanId);

        require(loan.borrower == msg.sender,                      "Not the borrower");
        require(loan.status == LoanFactory.LoanStatus.Active,    "Loan is not active");
        require(block.timestamp <= loan.deadline,                 "Repayment deadline passed");
        require(msg.value > 0,                                    "Must send ETH");

        uint256 outstanding = loan.totalRepayable - loan.amountRepaid;
        uint256 payment     = msg.value > outstanding ? outstanding : msg.value;

        if (msg.value > outstanding) {
            (bool refund, ) = msg.sender.call{value: msg.value - outstanding}("");
            require(refund, "Refund failed");
        }

        uint256 totalInterest   = loan.totalRepayable > loan.principal
            ? loan.totalRepayable - loan.principal
            : 0;
        uint256 paymentInterest = totalInterest > 0
            ? (payment * totalInterest) / loan.totalRepayable
            : 0;
        uint256 paymentPrincipal = payment - paymentInterest;

        (bool fullyRepaid, , ) = loanFactory.addPayment(loanId, payment);

        lenderPool.receiveRepayment{value: payment}(paymentPrincipal, paymentInterest);

        if (fullyRepaid) {
            emit LoanFullyRepaid(loanId, msg.sender, loan.totalRepayable);
        } else {
            emit PaymentReceived(loanId, msg.sender, payment, outstanding - payment);
        }
    }

    function liquidate(uint256 loanId) external nonReentrant {
        LoanFactory.Loan memory loan = loanFactory.getLoan(loanId);

        require(loan.status == LoanFactory.LoanStatus.Active, "Loan is not active");
        require(block.timestamp > loan.deadline,              "Deadline not yet passed");
        require(loan.amountRepaid < loan.totalRepayable,      "Loan is already fully repaid");

        uint256 paidPrincipal = loan.totalRepayable > 0
            ? (loan.amountRepaid * loan.principal) / loan.totalRepayable
            : 0;
        uint256 principalRemaining = loan.principal > paidPrincipal
            ? loan.principal - paidPrincipal
            : 0;

        uint256 balanceBefore = address(this).balance;

        loanFactory.triggerDefault(loanId);

        uint256 collateralReceived = address(this).balance > balanceBefore
            ? address(this).balance - balanceBefore
            : 0;

        if (collateralReceived > 0) {
            lenderPool.processDefaultCollateral{value: collateralReceived}(principalRemaining);
        }

        emit LoanLiquidated(loanId, msg.sender, loan.borrower);
    }

    function remaining(uint256 loanId) external view returns (uint256) {
        LoanFactory.Loan memory loan = loanFactory.getLoan(loanId);
        return loan.totalRepayable > loan.amountRepaid
            ? loan.totalRepayable - loan.amountRepaid
            : 0;
    }

    receive() external payable {}
}

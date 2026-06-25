// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract LoanEscrow {

    address public immutable loanFactory;
    address public immutable borrower;
    uint256 public immutable loanId;
    bool    public settled;

    event Released(address indexed to, uint256 amount);
    event Liquidated(address indexed pool, uint256 amount);

    modifier onlyLoanFactory() {
        require(msg.sender == loanFactory, "LoanEscrow: not LoanFactory");
        _;
    }

    constructor(
        address _loanFactory,
        uint256 _loanId,
        address _borrower
    ) payable {
        require(msg.value > 0, "LoanEscrow: no collateral sent");
        loanFactory = _loanFactory;
        loanId      = _loanId;
        borrower    = _borrower;
    }

    function release(address _borrower) external onlyLoanFactory {
        require(!settled, "Already settled");
        settled = true;
        uint256 amount = address(this).balance;
        (bool ok, ) = _borrower.call{value: amount}("");
        require(ok, "Release transfer failed");
        emit Released(_borrower, amount);
    }

    function liquidate(address lenderPool) external onlyLoanFactory {
        require(!settled, "Already settled");
        settled = true;
        uint256 amount = address(this).balance;
        (bool ok, ) = payable(lenderPool).call{value: amount}("");
        require(ok, "Liquidation transfer failed");
        emit Liquidated(lenderPool, amount);
    }

    function balance() external view returns (uint256) {
        return address(this).balance;
    }

    receive() external payable {}
}

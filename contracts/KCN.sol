// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract KeyCoin is ERC20, Ownable {
    uint256 public constant TOTAL_SUPPLY = 1_000_000 * (10 ** 18);
    uint256 public immutable INITIAL_PRICE_USD;
    uint256 public immutable PRICE_INCREMENT_BPS_ALPHA;
    uint256 public immutable PRICE_INCREMENT_BPS_OMEGA;
    uint256 public constant PHASE_ALPHA_SUPPLY = 500_000 * (10 ** 18);
    uint256 public constant BATCH_SIZE = 10_000 * (10 ** 18);
    uint256 public constant MAX_PURCHASE_PER_WALLET = 50 * (10 ** 18);
    uint256 public tokensSold = 0;
    mapping(address => uint256) public purchasesByWallet;
    bool public saleActive = true;

    event TokensPurchased(address indexed buyer, uint256 amount, uint256 priceUSD);
    event SaleEnded(uint256 finalTokensSold);

    constructor(
        uint256 initialPriceUsd,
        uint256 priceIncrementBpsAlpha,
        uint256 priceIncrementBpsOmega
    )
        ERC20("KeyCoin", "KCN")
        Ownable(msg.sender)
    {
        require(initialPriceUsd > 0, "Initial price must be greater than 0");
        require(priceIncrementBpsAlpha > 0, "Alpha price increment must be greater than 0");
        require(priceIncrementBpsOmega > 0, "Omega price increment must be greater than 0");

        INITIAL_PRICE_USD = initialPriceUsd;
        PRICE_INCREMENT_BPS_ALPHA = priceIncrementBpsAlpha;
        PRICE_INCREMENT_BPS_OMEGA = priceIncrementBpsOmega;

        _mint(msg.sender, TOTAL_SUPPLY);
    }

    function getCurrentPriceUSD() public view returns (uint256) {
        uint256 currentPrice = INITIAL_PRICE_USD;
        uint256 batchesSold = tokensSold / BATCH_SIZE;

        if (tokensSold <= PHASE_ALPHA_SUPPLY) {
            for (uint256 i = 0; i < batchesSold; i++) {
                currentPrice = currentPrice * (10000 + PRICE_INCREMENT_BPS_ALPHA) / 10000;
            }
        }
        else {
            uint256 alphaBatches = PHASE_ALPHA_SUPPLY / BATCH_SIZE;
            for (uint256 i = 0; i < alphaBatches; i++) {
                currentPrice = currentPrice * (10000 + PRICE_INCREMENT_BPS_ALPHA) / 10000;
            }
            uint256 omegaBatches = (tokensSold - PHASE_ALPHA_SUPPLY) / BATCH_SIZE;
            for (uint256 i = 0; i < omegaBatches; i++) {
                currentPrice = currentPrice * (10000 + PRICE_INCREMENT_BPS_OMEGA) / 10000;
            }
        }
        return currentPrice;
    }

    // --- Funções de Escrita (VERSÃO CORRIGIDA) ---
    function buyTokens() public payable {
        require(saleActive, "Sale is not active");
        require(msg.value > 0, "Amount sent must be greater than zero");

        uint256 currentPrice = getCurrentPriceUSD(); // Preço de 1 token em Wei

        // CÁLCULO CORRIGIDO: Multiplicamos o valor enviado pela precisão (10**18) ANTES de dividir
        // para não perder as casas decimais.
        uint256 tokensToBuy = (msg.value * (10 ** 18)) / currentPrice;

        require(tokensToBuy > 0, "Insufficient value to buy tokens at current price");
        require(tokensSold + tokensToBuy <= TOTAL_SUPPLY, "Purchase exceeds total supply or remaining tokens");
        require(purchasesByWallet[msg.sender] + tokensToBuy <= MAX_PURCHASE_PER_WALLET, "Exceeds max purchase per wallet limit");

        _transfer(owner(), msg.sender, tokensToBuy);
        
        tokensSold += tokensToBuy;
        purchasesByWallet[msg.sender] += tokensToBuy;

        emit TokensPurchased(msg.sender, tokensToBuy, currentPrice);

        if (tokensSold == TOTAL_SUPPLY) {
            saleActive = false;
            emit SaleEnded(TOTAL_SUPPLY);
        }
    }

    function endSale() public onlyOwner {
        require(saleActive, "Sale is not active");
        saleActive = false;
        emit SaleEnded(tokensSold);
    }

    function withdrawMATIC() public onlyOwner {
        uint256 balance = address(this).balance;
        require(balance > 0, "No MATIC to withdraw");
        uint256 amountToWithdraw = balance / 10;
        payable(owner()).transfer(amountToWithdraw);
    }

    receive() external payable {}
    fallback() external payable {}
}
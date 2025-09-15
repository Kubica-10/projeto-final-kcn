// Importamos as ferramentas necessárias do Hardhat e da biblioteca de testes (Chai)
const { loadFixture } = require("@nomicfoundation/hardhat-network-helpers");
const { expect } = require("chai");
const hre = require("hardhat");

// 'describe' é como um grande "capítulo" para nossos testes do contrato KeyCoin
describe("KeyCoin Contract", function () {
  
  // Esta função "fixture" serve para configurar o estado inicial para os testes.
  // Nós a usamos para implantar o contrato, evitando repetir código.
  async function deployContractFixture() {
    
    // Pega as contas de teste (o "owner" e um "outro")
    const [owner, otherAccount] = await hre.ethers.getSigners();

    // Parâmetros para o construtor do contrato
    const initialPriceUsd = hre.ethers.parseEther("0.20");
    const priceIncrementBpsAlpha = 1000;
    const priceIncrementBpsOmega = 300;

    // Prepara e implanta o contrato
    const KeyCoinFactory = await hre.ethers.getContractFactory("KeyCoin");
    const keyCoin = await KeyCoinFactory.deploy(
      initialPriceUsd,
      priceIncrementBpsAlpha,
      priceIncrementBpsOmega
    );
    await keyCoin.waitForDeployment();

    // Retornamos os valores que nossos testes vão precisar
    return { keyCoin, owner, otherAccount };
  }

  // --- Testes de Implantação ---
  describe("Deployment", function () {
    
    it("Should set the right name and symbol", async function () {
      const { keyCoin } = await loadFixture(deployContractFixture);
      expect(await keyCoin.name()).to.equal("KeyCoin");
      expect(await keyCoin.symbol()).to.equal("KCN");
    });

    it("Should mint the total supply to the owner", async function () {
      const { keyCoin, owner } = await loadFixture(deployContractFixture);
      const ownerBalance = await keyCoin.balanceOf(owner.address);
      const totalSupply = await keyCoin.TOTAL_SUPPLY();
      expect(ownerBalance).to.equal(totalSupply);
    });

    it("Should set the correct initial parameters", async function () {
        const { keyCoin } = await loadFixture(deployContractFixture);
        expect(await keyCoin.INITIAL_PRICE_USD()).to.equal(hre.ethers.parseEther("0.20"));
        expect(await keyCoin.PHASE_ALPHA_SUPPLY()).to.equal(hre.ethers.parseEther("500000"));
    });
  });

  // --- Testes de Transações ---
  describe("Transactions", function () {

    it("Should allow a user to buy tokens and transfer them correctly", async function () {
      const { keyCoin, owner, otherAccount } = await loadFixture(deployContractFixture);
      const amountToBuy = hre.ethers.parseEther("50");
      const valueToSend = hre.ethers.parseEther("10"); 
      await keyCoin.connect(otherAccount).buyTokens({ value: valueToSend });
      expect(await keyCoin.balanceOf(otherAccount.address)).to.equal(amountToBuy);
    });

    it("Should revert if a user tries to buy more than the max limit", async function () {
      const { keyCoin, otherAccount } = await loadFixture(deployContractFixture);
      const valueForMaxTokens = hre.ethers.parseEther("10");
      const valueForOneMoreToken = hre.ethers.parseEther("0.20");
      await keyCoin.connect(otherAccount).buyTokens({ value: valueForMaxTokens });
      await expect(
        keyCoin.connect(otherAccount).buyTokens({ value: valueForOneMoreToken })
      ).to.be.revertedWith("Exceeds max purchase per wallet limit");
    });

    it("Should revert if a user sends zero value", async function () {
        const { keyCoin, otherAccount } = await loadFixture(deployContractFixture);
        await expect(
            keyCoin.connect(otherAccount).buyTokens({ value: 0 })
        ).to.be.revertedWith("Amount sent must be greater than zero");
    });
  });

});

// Esta linha força o TypeScript a tratar este arquivo como um módulo, evitando erros.
export {};
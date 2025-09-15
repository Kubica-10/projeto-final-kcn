const hre = require("hardhat");

async function main() {
  // Parâmetros do construtor
  const initialPriceUsd = hre.ethers.parseEther("0.20");
  const priceIncrementBpsAlpha = 1000;
  const priceIncrementBpsOmega = 300;

  console.log("-----------------------------------------");
  console.log("Iniciando Implantação do KeyCoin Protocol");

  // Pega a conta que fará o deploy (usando Ethers.js)
  const [deployer] = await hre.ethers.getSigners();
  console.log(`Deployando contratos com a conta: ${deployer.address}`);

  // Prepara o contrato para o deploy (usando Ethers.js)
  const keyCoinFactory = await hre.ethers.getContractFactory("KeyCoin");
  
  // Faz o deploy
  const keyCoin = await keyCoinFactory.deploy(
    initialPriceUsd,
    priceIncrementBpsAlpha,
    priceIncrementBpsOmega
  );

  // Espera a transação ser minerada e o contrato ser implantado
  await keyCoin.waitForDeployment();

  console.log(
    `Contrato KeyCoin implantado no endereço: ${await keyCoin.getAddress()}`
  );

  console.log("Implantação concluída.");
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
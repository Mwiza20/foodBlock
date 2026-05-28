// FoodBridge — seed the local chain with verified donors / charities and a few
// listings so the demo UI has something to show on first load.
const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const cfgPath = path.join(__dirname, "..", "chain-config.json");
  if (!fs.existsSync(cfgPath)) {
    throw new Error("chain-config.json not found — run `npm run deploy` first.");
  }
  const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));

  const [admin, donorA, donorB, charityA, charityB] = await hre.ethers.getSigners();
  const c = await hre.ethers.getContractAt("FoodDonationRegistry", cfg.address, admin);

  console.log(`Seeding ${cfg.address} as admin ${admin.address}`);

  const tx1 = await c.verifyDonor(donorA.address, "Mosi Bakery");
  await tx1.wait();
  const tx2 = await c.verifyDonor(donorB.address, "Shoprite Manda Hill");
  await tx2.wait();
  const tx3 = await c.verifyCharity(charityA.address, "Cheshire Homes Society");
  await tx3.wait();
  const tx4 = await c.verifyCharity(charityB.address, "Lusaka Children's Home");
  await tx4.wait();
  console.log("  verified 2 donors, 2 charities");

  const day = 24 * 60 * 60;
  const now = Math.floor(Date.now() / 1000);

  const cA = c.connect(donorA);
  const cB = c.connect(donorB);

  const list1 = await cA.listDonation(
    "Bread loaves & pastries", "Bakery",
    18_500, // grams
    now + day,
    "Cairo Road, Lusaka",
    hre.ethers.id("attestation:mosi-bakery:bread-batch-1")
  );
  await list1.wait();

  const list2 = await cB.listDonation(
    "Fresh produce mix", "Produce",
    76_000, now + 2 * day,
    "Manda Hill, Lusaka",
    hre.ethers.id("attestation:shoprite:produce-batch-7")
  );
  await list2.wait();

  const list3 = await cA.listDonation(
    "End-of-day pastries", "Bakery",
    6_800, now + 6 * 60 * 60,
    "Cairo Road, Lusaka",
    hre.ethers.id("attestation:mosi-bakery:croissants-evening")
  );
  await list3.wait();

  console.log("  listed 3 donations");

  // Charity A claims donation #2; donor + charity complete it
  const claim = await c.connect(charityA).claimDonation(2);
  await claim.wait();
  const complete = await c.connect(charityA).completePickup(2);
  await complete.wait();
  console.log("  charity A claimed + completed donation #2");

  console.log("\nAccounts:");
  console.log(`  admin    ${admin.address}`);
  console.log(`  donor A  ${donorA.address}  (Mosi Bakery)`);
  console.log(`  donor B  ${donorB.address}  (Shoprite Manda Hill)`);
  console.log(`  charity A ${charityA.address} (Cheshire Homes)`);
  console.log(`  charity B ${charityB.address} (Lusaka Children's Home)`);
  console.log("\nImport any of these in MetaMask to act in that role.");
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

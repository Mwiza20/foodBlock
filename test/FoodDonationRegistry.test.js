const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("FoodDonationRegistry", function () {
  let contract, admin, donor, donor2, charity, charity2, stranger;
  const ATTEST = ethers.id("attestation:mosi-bakery:bread-batch-1");
  const ATTEST_2 = ethers.id("attestation:shoprite:produce-batch-7");

  async function futureTimestamp(secondsAhead = 24 * 60 * 60) {
    const now = await time.latest();
    return now + secondsAhead;
  }

  beforeEach(async function () {
    [admin, donor, donor2, charity, charity2, stranger] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("FoodDonationRegistry");
    contract = await Factory.deploy();
    await contract.waitForDeployment();
  });

  describe("deployment", function () {
    it("sets the deployer as admin", async function () {
      expect(await contract.admin()).to.equal(admin.address);
    });
    it("starts with zero donations", async function () {
      expect(await contract.donationCount()).to.equal(0n);
    });
  });

  describe("verification", function () {
    it("admin can verify a donor and charity", async function () {
      await expect(contract.verifyDonor(donor.address, "Mosi Bakery"))
        .to.emit(contract, "DonorVerified").withArgs(donor.address, "Mosi Bakery");
      await expect(contract.verifyCharity(charity.address, "Cheshire Homes"))
        .to.emit(contract, "CharityVerified").withArgs(charity.address, "Cheshire Homes");

      expect(await contract.verifiedDonor(donor.address)).to.equal(true);
      expect(await contract.verifiedCharity(charity.address)).to.equal(true);
      expect(await contract.actorName(donor.address)).to.equal("Mosi Bakery");
    });

    it("rejects non-admin verification", async function () {
      await expect(
        contract.connect(stranger).verifyDonor(donor.address, "X")
      ).to.be.revertedWith("Only admin");
    });

    it("rejects zero-address verification", async function () {
      await expect(
        contract.verifyDonor(ethers.ZeroAddress, "Nope")
      ).to.be.revertedWith("Zero address");
    });
  });

  describe("listDonation", function () {
    beforeEach(async function () {
      await contract.verifyDonor(donor.address, "Mosi Bakery");
    });

    it("a verified donor can list a donation", async function () {
      const expiry = await futureTimestamp();
      const tx = await contract.connect(donor).listDonation(
        "Bread loaves", "Bakery", 18_500, expiry, "Cairo Road, Lusaka", ATTEST
      );
      await expect(tx)
        .to.emit(contract, "DonationListed")
        .withArgs(1n, donor.address, "Bread loaves", 18_500n, expiry);

      const d = await contract.getDonation(1);
      expect(d.id).to.equal(1n);
      expect(d.donor).to.equal(donor.address);
      expect(d.donorName).to.equal("Mosi Bakery");
      expect(d.item).to.equal("Bread loaves");
      expect(d.weightGrams).to.equal(18_500n);
      expect(d.status).to.equal(0); // Available
      expect(d.attestationHash).to.equal(ATTEST);
    });

    it("rejects unverified donors", async function () {
      const expiry = await futureTimestamp();
      await expect(
        contract.connect(stranger).listDonation("X", "Bakery", 1, expiry, "addr", ATTEST)
      ).to.be.revertedWith("Donor not verified");
    });

    it("rejects empty item", async function () {
      const expiry = await futureTimestamp();
      await expect(
        contract.connect(donor).listDonation("", "Bakery", 1, expiry, "addr", ATTEST)
      ).to.be.revertedWith("Item required");
    });

    it("rejects zero weight", async function () {
      const expiry = await futureTimestamp();
      await expect(
        contract.connect(donor).listDonation("X", "Bakery", 0, expiry, "addr", ATTEST)
      ).to.be.revertedWith("Weight must be > 0");
    });

    it("rejects already-expired donation", async function () {
      const past = (await time.latest()) - 1;
      await expect(
        contract.connect(donor).listDonation("X", "Bakery", 1, past, "addr", ATTEST)
      ).to.be.revertedWith("Already expired");
    });

    it("rejects empty attestation hash", async function () {
      const expiry = await futureTimestamp();
      await expect(
        contract.connect(donor).listDonation("X", "Bakery", 1, expiry, "addr", ethers.ZeroHash)
      ).to.be.revertedWith("Attestation required");
    });

    it("appends LIST audit entry", async function () {
      const expiry = await futureTimestamp();
      await contract.connect(donor).listDonation("Bread", "Bakery", 100, expiry, "addr", ATTEST);
      const trail = await contract.getAuditTrail(1);
      expect(trail.length).to.equal(1);
      expect(trail[0].action).to.equal("LIST");
      expect(trail[0].actor).to.equal(donor.address);
    });
  });

  describe("claimDonation", function () {
    let expiry;
    beforeEach(async function () {
      await contract.verifyDonor(donor.address, "Mosi Bakery");
      await contract.verifyCharity(charity.address, "Cheshire Homes");
      expiry = await futureTimestamp();
      await contract.connect(donor).listDonation(
        "Bread", "Bakery", 100, expiry, "addr", ATTEST
      );
    });

    it("a verified charity can claim", async function () {
      await expect(contract.connect(charity).claimDonation(1))
        .to.emit(contract, "DonationClaimed")
        .withArgs(1n, charity.address, donor.address);

      const d = await contract.getDonation(1);
      expect(d.status).to.equal(1); // Claimed
      expect(d.charity).to.equal(charity.address);
      expect(d.charityName).to.equal("Cheshire Homes");

      const trail = await contract.getAuditTrail(1);
      expect(trail.length).to.equal(2);
      expect(trail[1].action).to.equal("CLAIM");
    });

    it("rejects unverified charity", async function () {
      await expect(
        contract.connect(stranger).claimDonation(1)
      ).to.be.revertedWith("Charity not verified");
    });

    it("rejects double-claim", async function () {
      await contract.connect(charity).claimDonation(1);
      await contract.verifyCharity(charity2.address, "Other");
      await expect(
        contract.connect(charity2).claimDonation(1)
      ).to.be.revertedWith("Not available");
    });

    it("rejects claim of expired donation", async function () {
      await time.increaseTo(expiry + 10);
      await expect(
        contract.connect(charity).claimDonation(1)
      ).to.be.revertedWith("Donation expired");
    });

    it("rejects nonexistent donation", async function () {
      await expect(
        contract.connect(charity).claimDonation(999)
      ).to.be.revertedWith("Donation does not exist");
    });
  });

  describe("completePickup", function () {
    beforeEach(async function () {
      await contract.verifyDonor(donor.address, "Mosi");
      await contract.verifyCharity(charity.address, "Cheshire");
      const expiry = await futureTimestamp();
      await contract.connect(donor).listDonation("Bread", "Bakery", 100, expiry, "addr", ATTEST);
      await contract.connect(charity).claimDonation(1);
    });

    it("the charity can complete", async function () {
      await expect(contract.connect(charity).completePickup(1))
        .to.emit(contract, "DonationCompleted")
        .withArgs(1n, charity.address, donor.address);
      const d = await contract.getDonation(1);
      expect(d.status).to.equal(2); // Completed
    });

    it("the donor can also complete", async function () {
      await expect(contract.connect(donor).completePickup(1))
        .to.emit(contract, "DonationCompleted");
    });

    it("a third party cannot complete", async function () {
      await expect(
        contract.connect(stranger).completePickup(1)
      ).to.be.revertedWith("Not party");
    });

    it("rejects complete on unclaimed donation", async function () {
      const expiry = await futureTimestamp();
      await contract.connect(donor).listDonation("X", "Bakery", 1, expiry, "addr", ATTEST_2);
      await expect(
        contract.connect(donor).completePickup(2)
      ).to.be.revertedWith("Not claimed");
    });
  });

  describe("cancelDonation", function () {
    beforeEach(async function () {
      await contract.verifyDonor(donor.address, "Mosi");
      const expiry = await futureTimestamp();
      await contract.connect(donor).listDonation("Bread", "Bakery", 100, expiry, "addr", ATTEST);
    });

    it("the donor can cancel an available donation", async function () {
      await expect(contract.connect(donor).cancelDonation(1))
        .to.emit(contract, "DonationCancelled").withArgs(1n, donor.address);
      const d = await contract.getDonation(1);
      expect(d.status).to.equal(3); // Cancelled
    });

    it("admin can cancel", async function () {
      await expect(contract.cancelDonation(1)).to.emit(contract, "DonationCancelled");
    });

    it("rejects non-donor non-admin cancel", async function () {
      await expect(
        contract.connect(stranger).cancelDonation(1)
      ).to.be.revertedWith("Not donor or admin");
    });

    it("rejects cancel after claim", async function () {
      await contract.verifyCharity(charity.address, "X");
      await contract.connect(charity).claimDonation(1);
      await expect(
        contract.connect(donor).cancelDonation(1)
      ).to.be.revertedWith("Cannot cancel after action");
    });
  });

  describe("dispute / clear", function () {
    beforeEach(async function () {
      await contract.verifyDonor(donor.address, "Mosi");
      const expiry = await futureTimestamp();
      await contract.connect(donor).listDonation("Bread", "Bakery", 100, expiry, "addr", ATTEST);
    });

    it("admin can dispute and clear", async function () {
      await expect(contract.disputeDonation(1))
        .to.emit(contract, "DonationDisputed").withArgs(1n, admin.address);
      let d = await contract.getDonation(1);
      expect(d.status).to.equal(4); // Disputed

      await expect(contract.clearDispute(1))
        .to.emit(contract, "DisputeCleared").withArgs(1n);
      d = await contract.getDonation(1);
      expect(d.status).to.equal(0); // Available again

      const trail = await contract.getAuditTrail(1);
      expect(trail.map(e => e.action)).to.deep.equal(["LIST", "DISPUTE", "CLEAR"]);
    });

    it("non-admin cannot dispute", async function () {
      await expect(
        contract.connect(donor).disputeDonation(1)
      ).to.be.revertedWith("Only admin");
    });
  });

  describe("views", function () {
    it("getAllDonations returns every donation", async function () {
      await contract.verifyDonor(donor.address, "Mosi");
      const expiry = await futureTimestamp();
      await contract.connect(donor).listDonation("A", "Bakery", 1, expiry, "addr", ATTEST);
      await contract.connect(donor).listDonation("B", "Produce", 2, expiry, "addr", ATTEST_2);

      const all = await contract.getAllDonations();
      expect(all.length).to.equal(2);
      expect(all[0].item).to.equal("A");
      expect(all[1].item).to.equal("B");
    });

    it("verifyAttestation matches the stored hash", async function () {
      await contract.verifyDonor(donor.address, "Mosi");
      const expiry = await futureTimestamp();
      await contract.connect(donor).listDonation("Bread", "Bakery", 1, expiry, "addr", ATTEST);
      expect(await contract.verifyAttestation(1, ATTEST)).to.equal(true);
      expect(await contract.verifyAttestation(1, ATTEST_2)).to.equal(false);
    });
  });
});

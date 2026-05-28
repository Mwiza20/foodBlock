// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

/**
 * @title FoodDonationRegistry
 * @notice On-chain registry for surplus-food donations (FoodBridge / Lusaka pilot).
 * @dev Donors list surplus food, verified charities claim it, and every state
 *      transition is appended to a tamper-evident audit trail. Pattern adapted
 *      from a LandRegistry contract: registry items + audit entries + admin disputes.
 */
contract FoodDonationRegistry {

    // ──────────────────────────── Types ────────────────────────────

    enum DonationStatus { Available, Claimed, Completed, Cancelled, Disputed }

    struct Donation {
        uint256 id;
        address donor;
        string  donorName;        // cached at list time for ledger UI
        string  item;
        string  category;         // Bakery | Produce | Prepared | Dairy | Pantry
        uint256 weightGrams;      // store grams to keep integer math
        uint256 expiresAt;        // unix seconds
        string  location;         // human-readable pickup address
        bytes32 attestationHash;  // keccak256 of food-safety attestation doc
        DonationStatus status;
        address charity;          // zero until claimed
        string  charityName;      // cached at claim time
        uint256 listedAt;
        uint256 updatedAt;
    }

    struct AuditEntry {
        address actor;
        address counterparty;
        string  action;           // LIST | CLAIM | COMPLETE | CANCEL | DISPUTE | CLEAR
        uint256 timestamp;
    }

    // ──────────────────────────── State ────────────────────────────

    address public admin;
    uint256 public donationCount;

    mapping(uint256 => Donation) public donations;
    mapping(uint256 => AuditEntry[]) private auditTrails;
    mapping(address => bool) public verifiedDonor;
    mapping(address => bool) public verifiedCharity;
    mapping(address => string) public actorName;

    // ──────────────────────────── Events ───────────────────────────

    event DonorVerified(address indexed donor, string name);
    event CharityVerified(address indexed charity, string name);
    event DonationListed(uint256 indexed id, address indexed donor, string item, uint256 weightGrams, uint256 expiresAt);
    event DonationClaimed(uint256 indexed id, address indexed charity, address indexed donor);
    event DonationCompleted(uint256 indexed id, address indexed charity, address indexed donor);
    event DonationCancelled(uint256 indexed id, address indexed by);
    event DonationDisputed(uint256 indexed id, address indexed reporter);
    event DisputeCleared(uint256 indexed id);

    // ──────────────────────────── Modifiers ────────────────────────

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin");
        _;
    }

    modifier exists(uint256 id) {
        require(id > 0 && id <= donationCount, "Donation does not exist");
        _;
    }

    // ──────────────────────────── Constructor ──────────────────────

    constructor() {
        admin = msg.sender;
    }

    // ──────────────────────────── Verification ─────────────────────

    function verifyDonor(address donor, string calldata name) external onlyAdmin {
        require(donor != address(0), "Zero address");
        verifiedDonor[donor] = true;
        actorName[donor] = name;
        emit DonorVerified(donor, name);
    }

    function verifyCharity(address charity, string calldata name) external onlyAdmin {
        require(charity != address(0), "Zero address");
        verifiedCharity[charity] = true;
        actorName[charity] = name;
        emit CharityVerified(charity, name);
    }

    // ──────────────────────────── Core Flow ────────────────────────

    /// @notice List a new surplus-food donation.
    function listDonation(
        string calldata item,
        string calldata category,
        uint256 weightGrams,
        uint256 expiresAt,
        string calldata location,
        bytes32 attestationHash
    ) external returns (uint256) {
        require(verifiedDonor[msg.sender], "Donor not verified");
        require(bytes(item).length > 0, "Item required");
        require(weightGrams > 0, "Weight must be > 0");
        require(expiresAt > block.timestamp, "Already expired");
        require(attestationHash != bytes32(0), "Attestation required");

        donationCount++;
        uint256 id = donationCount;

        donations[id] = Donation({
            id: id,
            donor: msg.sender,
            donorName: actorName[msg.sender],
            item: item,
            category: category,
            weightGrams: weightGrams,
            expiresAt: expiresAt,
            location: location,
            attestationHash: attestationHash,
            status: DonationStatus.Available,
            charity: address(0),
            charityName: "",
            listedAt: block.timestamp,
            updatedAt: block.timestamp
        });

        auditTrails[id].push(AuditEntry({
            actor: msg.sender,
            counterparty: address(0),
            action: "LIST",
            timestamp: block.timestamp
        }));

        emit DonationListed(id, msg.sender, item, weightGrams, expiresAt);
        return id;
    }

    /// @notice A verified charity claims an available donation.
    function claimDonation(uint256 id) external exists(id) {
        require(verifiedCharity[msg.sender], "Charity not verified");
        Donation storage d = donations[id];
        require(d.status == DonationStatus.Available, "Not available");
        require(block.timestamp < d.expiresAt, "Donation expired");

        d.status = DonationStatus.Claimed;
        d.charity = msg.sender;
        d.charityName = actorName[msg.sender];
        d.updatedAt = block.timestamp;

        auditTrails[id].push(AuditEntry({
            actor: msg.sender,
            counterparty: d.donor,
            action: "CLAIM",
            timestamp: block.timestamp
        }));

        emit DonationClaimed(id, msg.sender, d.donor);
    }

    /// @notice Mark pickup as completed. Either party (donor or claiming charity) may call.
    function completePickup(uint256 id) external exists(id) {
        Donation storage d = donations[id];
        require(d.status == DonationStatus.Claimed, "Not claimed");
        require(msg.sender == d.charity || msg.sender == d.donor, "Not party");

        d.status = DonationStatus.Completed;
        d.updatedAt = block.timestamp;

        address counter = msg.sender == d.donor ? d.charity : d.donor;
        auditTrails[id].push(AuditEntry({
            actor: msg.sender,
            counterparty: counter,
            action: "COMPLETE",
            timestamp: block.timestamp
        }));

        emit DonationCompleted(id, d.charity, d.donor);
    }

    /// @notice Donor (or admin) cancels a donation that has not yet been claimed.
    function cancelDonation(uint256 id) external exists(id) {
        Donation storage d = donations[id];
        require(msg.sender == d.donor || msg.sender == admin, "Not donor or admin");
        require(d.status == DonationStatus.Available, "Cannot cancel after action");

        d.status = DonationStatus.Cancelled;
        d.updatedAt = block.timestamp;

        auditTrails[id].push(AuditEntry({
            actor: msg.sender,
            counterparty: address(0),
            action: "CANCEL",
            timestamp: block.timestamp
        }));

        emit DonationCancelled(id, msg.sender);
    }

    /// @notice Admin flags a donation as disputed (e.g. food-safety complaint).
    function disputeDonation(uint256 id) external onlyAdmin exists(id) {
        Donation storage d = donations[id];
        require(d.status != DonationStatus.Disputed, "Already disputed");
        require(d.status != DonationStatus.Cancelled, "Cancelled");

        d.status = DonationStatus.Disputed;
        d.updatedAt = block.timestamp;

        auditTrails[id].push(AuditEntry({
            actor: msg.sender,
            counterparty: d.donor,
            action: "DISPUTE",
            timestamp: block.timestamp
        }));

        emit DonationDisputed(id, msg.sender);
    }

    /// @notice Admin clears a dispute and returns the donation to Available.
    function clearDispute(uint256 id) external onlyAdmin exists(id) {
        Donation storage d = donations[id];
        require(d.status == DonationStatus.Disputed, "Not disputed");

        d.status = DonationStatus.Available;
        d.charity = address(0);
        d.charityName = "";
        d.updatedAt = block.timestamp;

        auditTrails[id].push(AuditEntry({
            actor: msg.sender,
            counterparty: d.donor,
            action: "CLEAR",
            timestamp: block.timestamp
        }));

        emit DisputeCleared(id);
    }

    // ──────────────────────────── Views ────────────────────────────

    function getDonation(uint256 id) external view exists(id) returns (Donation memory) {
        return donations[id];
    }

    function getAuditTrail(uint256 id) external view exists(id) returns (AuditEntry[] memory) {
        return auditTrails[id];
    }

    function getAllDonations() external view returns (Donation[] memory) {
        Donation[] memory all = new Donation[](donationCount);
        for (uint256 i = 1; i <= donationCount; i++) {
            all[i - 1] = donations[i];
        }
        return all;
    }

    /// @notice Verify that an off-chain attestation document matches the one signed at list time.
    function verifyAttestation(uint256 id, bytes32 hash)
        external
        view
        exists(id)
        returns (bool)
    {
        return donations[id].attestationHash == hash;
    }
}

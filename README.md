# FoodBridge

Surplus-food redistribution for Lusaka, with an on-chain audit trail.
React UI + Solidity (`FoodDonationRegistry`) + Hardhat dev chain.

## What's here

```
contracts/FoodDonationRegistry.sol   smart contract — donations, claims, audit trail
test/FoodDonationRegistry.test.js    29 unit tests (npx hardhat test)
scripts/deploy.js                    deploys the contract, writes chain-config.js
scripts/seed.js                      verifies sample donors/charities + lists 3 donations
chain.jsx                            ethers.js bridge (window.FB_CHAIN)
home.jsx, detail.jsx, ledger.jsx,    React pages — read live chain when wallet is connected,
create.jsx, sidebar.jsx, ...         fall back to seed data otherwise
FoodBridge.html                      single static page; no build step
```

## Run it locally

You need: Node 18+ and a Chromium browser with [MetaMask](https://metamask.io/).

```bash
# 1. install deps (first time only)
npm install

# 2. compile + run unit tests
npx hardhat compile
npx hardhat test

# 3. start a local Ethereum dev node (leave it running)
npx hardhat node

# 4. in a second terminal: deploy the contract + seed sample data
npm run deploy
npm run seed
```

`scripts/seed.js` prints five accounts — admin, two donors, two charities. Each one is a Hardhat-supplied private key. Import any of them into MetaMask to act as that role.

```bash
# 5. start the API + static UI together
npm run dev
# → API on http://127.0.0.1:4000, UI on http://127.0.0.1:5173
# (Use `npm run server` or `npm run client` to run just one of them.)
```

In MetaMask:

1. Add a network — RPC URL `http://127.0.0.1:8545`, chain ID `31337`, currency `ETH`.
2. Import a private key from the `npx hardhat node` output (look for the "Account #N" lines).
3. Click **Connect wallet** in the FoodBridge sidebar.

You'll see your role auto-detected (`donor` / `charity` / `admin`) based on which account you're signing with.

## Demo flow

- **Charity wallet** → open a real on-chain listing on the Home page (look for the "On-chain" badge) → click **Claim donation** → MetaMask prompts → tx is mined → ledger page updates.
- **Donor wallet** → **New donation** → fill the form → **Sign & list on chain** → MetaMask prompts → listing appears at the top of the Home grid for charities to claim.
- **Admin wallet** → can dispute or clear any donation (UI hooks for this aren't wired yet — call `FB_CHAIN.actions` from devtools, or add buttons later).

If no wallet is connected, the UI runs in **demo mode** with seeded data so you can still navigate everything.

## Smart contract surface

```solidity
verifyDonor(address, name)         // admin
verifyCharity(address, name)       // admin
listDonation(item, category, weightGrams, expiresAt, location, attestationHash)
claimDonation(id)                  // verified charity
completePickup(id)                 // donor or claiming charity
cancelDonation(id)                 // donor or admin, while still Available
disputeDonation(id) / clearDispute(id)   // admin
verifyAttestation(id, hash)        // anyone — confirms an off-chain document
getAllDonations() / getDonation(id) / getAuditTrail(id)
```

Adapted from a `LandRegistry` pattern — registry items + audit trail + admin disputes.

## What's NOT wired yet (for follow-up sessions)

- Admin verifications page (`verify` route) doesn't yet call `verifyDonor`/`verifyCharity` — wire to `FB_CHAIN.actions`.
- Map page is purely presentational; on-chain pickup coordinates aren't surfaced.
- "Edit listing" / "Cancel donation" buttons in the donor sidebar of the detail page need the real `cancelDonation` call.
- IPFS / off-chain storage of food-safety attestation documents — currently we hash a synthetic string at list time. For production, hash a signed PDF and store it.
- Deployment to a public testnet (Sepolia / Polygon Amoy) — change `hardhat.config.js` and add `PRIVATE_KEY` / `RPC_URL` env vars.

// FoodBridge — Chain bridge module
//
// Wraps ethers v6 (loaded from CDN) and the deployed FoodDonationRegistry
// contract (config in window.FB_CONTRACT, written by scripts/deploy.js).
//
// Exposes:
//   window.FB_CHAIN.connect()                  → connect MetaMask, return state
//   window.FB_CHAIN.disconnect()
//   window.FB_CHAIN.getState()                 → current { connected, account, role, ... }
//   window.FB_CHAIN.subscribe(fn)              → fires whenever state changes
//   window.FB_CHAIN.useChain()                 → React hook returning the live state
//   window.FB_CHAIN.actions.{listDonation,claimDonation,completePickup,cancelDonation}
//   window.FB_CHAIN.queries.{getAllDonations,getAuditTrail,getDonation}
//   window.FB_CHAIN.utils.{hashAttestation, formatHash, formatAddr, statusName}

(function () {
  const STATUS_NAMES = ['Available', 'Claimed', 'Completed', 'Cancelled', 'Disputed'];

  const cfg = () => window.FB_CONTRACT || null;
  const hasEthers = () => typeof window.ethers !== 'undefined';
  const hasWallet = () => typeof window.ethereum !== 'undefined';

  // ---------- Pub/sub state ----------
  const listeners = new Set();
  let state = {
    available: hasEthers() && !!cfg(),     // can we *try* to connect?
    walletAvailable: hasWallet(),
    connected: false,
    connecting: false,
    account: null,
    chainId: null,
    role: 'guest',                          // guest | donor | charity | admin
    actorName: '',
    contractAddress: cfg()?.address || null,
    error: null,
  };

  function setState(patch) {
    state = { ...state, ...patch };
    listeners.forEach(fn => { try { fn(state); } catch (e) { console.error(e); } });
  }

  function subscribe(fn) {
    listeners.add(fn);
    fn(state);
    return () => listeners.delete(fn);
  }

  // ---------- ethers helpers ----------
  function provider() {
    if (!hasEthers()) throw new Error('ethers.js not loaded');
    if (!hasWallet()) throw new Error('No wallet detected');
    return new window.ethers.BrowserProvider(window.ethereum);
  }

  function readContract() {
    if (!cfg()) throw new Error('Contract config missing — run `npm run deploy` first');
    return new window.ethers.Contract(cfg().address, cfg().abi, provider());
  }

  async function writeContract() {
    const signer = await provider().getSigner();
    return new window.ethers.Contract(cfg().address, cfg().abi, signer);
  }

  // ---------- Role detection ----------
  async function detectRole(account) {
    try {
      const c = readContract();
      const [admin, isDonor, isCharity, name] = await Promise.all([
        c.admin(),
        c.verifiedDonor(account),
        c.verifiedCharity(account),
        c.actorName(account),
      ]);
      let role = 'guest';
      if (admin.toLowerCase() === account.toLowerCase()) role = 'admin';
      else if (isDonor) role = 'donor';
      else if (isCharity) role = 'charity';
      return { role, actorName: name || '' };
    } catch (e) {
      console.warn('role detection failed', e);
      return { role: 'guest', actorName: '' };
    }
  }

  // ---------- Connect / disconnect ----------
  async function connect() {
    if (!hasEthers()) throw new Error('ethers.js failed to load (offline?)');
    if (!hasWallet()) throw new Error('No wallet detected — install MetaMask');
    if (!cfg()) throw new Error('chain-config.js missing — deploy the contract first');

    setState({ connecting: true, error: null });
    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      const account = accounts[0];
      const net = await provider().getNetwork();
      const chainId = Number(net.chainId);
      const { role, actorName } = await detectRole(account);

      setState({
        connecting: false,
        connected: true,
        account,
        chainId,
        role,
        actorName,
        error: null,
      });

      attachListeners();
      return { account, chainId, role };
    } catch (e) {
      setState({ connecting: false, error: e.message || String(e) });
      throw e;
    }
  }

  function disconnect() {
    setState({
      connected: false,
      account: null,
      chainId: null,
      role: 'guest',
      actorName: '',
      error: null,
    });
  }

  let listenersAttached = false;
  function attachListeners() {
    if (listenersAttached || !hasWallet()) return;
    listenersAttached = true;
    window.ethereum.on('accountsChanged', async (accounts) => {
      if (!accounts.length) { disconnect(); return; }
      const account = accounts[0];
      const { role, actorName } = await detectRole(account);
      setState({ account, role, actorName });
    });
    window.ethereum.on('chainChanged', () => window.location.reload());
  }

  // Try silent reconnect on load if user previously approved this site
  async function autoReconnect() {
    if (!hasWallet() || !hasEthers() || !cfg()) return;
    try {
      const accounts = await window.ethereum.request({ method: 'eth_accounts' });
      if (accounts && accounts.length > 0) {
        await connect();
      }
    } catch (e) { /* ignore */ }
  }

  // ---------- Actions (write) ----------
  const actions = {
    async listDonation({ item, category, weightGrams, expiresAt, location, attestationDoc }) {
      const c = await writeContract();
      const hash = window.ethers.id(attestationDoc || `attestation:${item}:${Date.now()}`);
      const tx = await c.listDonation(
        item,
        category,
        BigInt(Math.round(weightGrams)),
        BigInt(Math.floor(expiresAt)),
        location,
        hash
      );
      const receipt = await tx.wait();
      // Parse the DonationListed event for the new id
      let id = null;
      for (const log of receipt.logs) {
        try {
          const parsed = c.interface.parseLog(log);
          if (parsed && parsed.name === 'DonationListed') {
            id = Number(parsed.args.id);
            break;
          }
        } catch (_) { /* not our log */ }
      }
      return { id, txHash: receipt.hash, blockNumber: receipt.blockNumber };
    },
    async claimDonation(id) {
      const c = await writeContract();
      const tx = await c.claimDonation(BigInt(id));
      const receipt = await tx.wait();
      return { txHash: receipt.hash, blockNumber: receipt.blockNumber };
    },
    async completePickup(id) {
      const c = await writeContract();
      const tx = await c.completePickup(BigInt(id));
      const receipt = await tx.wait();
      return { txHash: receipt.hash, blockNumber: receipt.blockNumber };
    },
    async cancelDonation(id) {
      const c = await writeContract();
      const tx = await c.cancelDonation(BigInt(id));
      const receipt = await tx.wait();
      return { txHash: receipt.hash, blockNumber: receipt.blockNumber };
    },
    async verifyDonor(address, name) {
      const c = await writeContract();
      const tx = await c.verifyDonor(address, name);
      await tx.wait();
    },
    async verifyCharity(address, name) {
      const c = await writeContract();
      const tx = await c.verifyCharity(address, name);
      await tx.wait();
    },
  };

  // ---------- Queries (read) ----------
  const queries = {
    async getAllDonations() {
      const c = readContract();
      const all = await c.getAllDonations();
      return all.map(donationFromChain);
    },
    async getDonation(id) {
      const c = readContract();
      const d = await c.getDonation(BigInt(id));
      return donationFromChain(d);
    },
    async getAuditTrail(id) {
      const c = readContract();
      const trail = await c.getAuditTrail(BigInt(id));
      return trail.map(e => ({
        actor: e.actor,
        counterparty: e.counterparty,
        action: e.action,
        timestamp: Number(e.timestamp),
      }));
    },
    async getDonationCount() {
      const c = readContract();
      return Number(await c.donationCount());
    },
    async getLatestBlock() {
      const p = provider();
      return await p.getBlockNumber();
    },
    async getRecentEvents(fromBlock = 0) {
      const c = readContract();
      const filters = [
        c.filters.DonationListed(),
        c.filters.DonationClaimed(),
        c.filters.DonationCompleted(),
        c.filters.DonationCancelled(),
        c.filters.DonationDisputed(),
        c.filters.DisputeCleared(),
      ];
      const all = (await Promise.all(filters.map(f => c.queryFilter(f, fromBlock)))).flat();
      all.sort((a, b) => b.blockNumber - a.blockNumber || b.index - a.index);
      return all.map(e => ({
        block: e.blockNumber,
        txHash: e.transactionHash,
        type: eventTypeFromName(e.fragment.name),
        args: Object.fromEntries(
          e.fragment.inputs.map((inp, i) => {
            const v = e.args[i];
            return [inp.name, typeof v === 'bigint' ? Number(v) : v];
          })
        ),
      }));
    },
  };

  function donationFromChain(d) {
    return {
      id: Number(d.id),
      donor: d.donor,
      donorName: d.donorName,
      item: d.item,
      category: d.category,
      weightGrams: Number(d.weightGrams),
      weight: Number(d.weightGrams) / 1000,
      expiresAt: Number(d.expiresAt),
      location: d.location,
      attestationHash: d.attestationHash,
      status: Number(d.status),
      statusName: STATUS_NAMES[Number(d.status)],
      charity: d.charity,
      charityName: d.charityName,
      listedAt: Number(d.listedAt),
      updatedAt: Number(d.updatedAt),
    };
  }

  function eventTypeFromName(name) {
    return ({
      DonationListed: 'LIST',
      DonationClaimed: 'CLAIM',
      DonationCompleted: 'COMPLETE',
      DonationCancelled: 'CANCEL',
      DonationDisputed: 'DISPUTE',
      DisputeCleared: 'CLEAR',
    })[name] || name;
  }

  // ---------- Utils ----------
  const utils = {
    hashAttestation(doc) { return window.ethers.id(doc); },
    formatHash(hex, headLen = 6, tailLen = 4) {
      if (!hex) return '';
      if (hex.length <= headLen + tailLen + 2) return hex;
      return hex.slice(0, 2 + headLen) + '…' + hex.slice(-tailLen);
    },
    formatAddr(addr) { return utils.formatHash(addr, 4, 4); },
    statusName: (n) => STATUS_NAMES[n] || 'Unknown',
    formatTime(unix) {
      if (!unix) return '';
      const d = new Date(unix * 1000);
      return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    },
    relativeTime(unix) {
      if (!unix) return '';
      const diff = Date.now() / 1000 - unix;
      if (diff < 60) return 'just now';
      if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
      if (diff < 86400) return `${Math.floor(diff / 3600)} hr ago`;
      return `${Math.floor(diff / 86400)} d ago`;
    },
  };

  // ---------- React hook ----------
  function useChain() {
    const [s, setS] = window.React.useState(state);
    window.React.useEffect(() => subscribe(setS), []);
    return s;
  }

  window.FB_CHAIN = {
    connect, disconnect, subscribe,
    getState: () => state,
    actions, queries, utils,
    useChain,
    autoReconnect,
  };

  // Try silent reconnect once the page is fully wired
  if (typeof window !== 'undefined') {
    if (document.readyState === 'complete') autoReconnect();
    else window.addEventListener('load', autoReconnect);
  }
})();

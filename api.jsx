// FoodBridge — Backend API client
//
// Exposes window.FB_API for talking to the Express + Mongo backend.
//
//   await FB_API.signIn()                     → SIWE flow via MetaMask, stores JWT
//   FB_API.signOut()
//   FB_API.isSignedIn()                       → boolean
//   FB_API.token()                            → current JWT or null
//   await FB_API.me()                         → { address } or null
//   await FB_API.health()                     → { ok, mongo, time }
//   await FB_API.profiles.get(address)        → profile or { exists:false }
//   await FB_API.profiles.update(address, patch)
//   await FB_API.donations.list({ donor })
//   await FB_API.donations.get(donationId)
//   await FB_API.donations.upsert({ donationId, ... })
//   await FB_API.notifications.list()
//   await FB_API.notifications.send({ recipient, title, body, kind, donationId })
//   await FB_API.notifications.markRead(id)
//   await FB_API.notifications.unreadCount()
//   FB_API.useApi()                           → React hook { signedIn, address }

(function () {
  const DEFAULT_BASE = "http://127.0.0.1:4000";
  const TOKEN_KEY = "fb.jwt";
  const ADDR_KEY = "fb.address";

  const ROLE_KEY = "fb.role";
  const NAME_KEY = "fb.name";
  const USERNAME_KEY = "fb.username";

  const listeners = new Set();
  let state = {
    base: window.FB_API_BASE || DEFAULT_BASE,
    token: localStorage.getItem(TOKEN_KEY) || null,
    address: localStorage.getItem(ADDR_KEY) || null,
    role: localStorage.getItem(ROLE_KEY) || null,
    displayName: localStorage.getItem(NAME_KEY) || null,
    username: localStorage.getItem(USERNAME_KEY) || null,
  };

  function persist(key, val) {
    if (val) localStorage.setItem(key, val);
    else localStorage.removeItem(key);
  }

  function setState(patch) {
    state = { ...state, ...patch };
    persist(TOKEN_KEY, state.token);
    persist(ADDR_KEY, state.address);
    persist(ROLE_KEY, state.role);
    persist(NAME_KEY, state.displayName);
    persist(USERNAME_KEY, state.username);
    listeners.forEach((fn) => {
      try {
        fn(state);
      } catch (e) {
        console.error(e);
      }
    });
  }

  function subscribe(fn) {
    listeners.add(fn);
    fn(state);
    return () => listeners.delete(fn);
  }

  async function request(path, { method = "GET", body, auth = false } = {}) {
    const headers = { "Content-Type": "application/json" };
    if (auth && state.token) headers.Authorization = `Bearer ${state.token}`;
    const res = await fetch(state.base + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let data;
    try {
      data = text ? JSON.parse(text) : null;
    } catch (_) {
      data = { raw: text };
    }
    if (!res.ok) {
      const msg = (data && data.error) || res.statusText || "Request failed";
      const err = new Error(msg);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  async function login(username, password) {
    const result = await request("/api/auth/login", {
      method: "POST",
      body: { username, password },
    });
    setState({
      token: result.token,
      role: result.role,
      username: result.username,
      displayName: result.displayName,
      address: null,
    });
    return result;
  }

  async function signIn() {
    if (typeof window.ethereum === "undefined") throw new Error("No wallet detected — install MetaMask");
    const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
    const address = accounts[0];
    if (!address) throw new Error("No account selected");

    const { nonce } = await request("/api/auth/nonce", { method: "POST", body: { address } });

    const net = await window.ethereum.request({ method: "eth_chainId" });
    const chainId = parseInt(net, 16);
    const domain = window.location.host || "127.0.0.1:5173";
    const origin = window.location.origin || "http://127.0.0.1:5173";
    const issuedAt = new Date().toISOString();

    const message =
      `${domain} wants you to sign in with your Ethereum account:\n` +
      `${address}\n\n` +
      `Sign in to FoodBridge.\n\n` +
      `URI: ${origin}\n` +
      `Version: 1\n` +
      `Chain ID: ${chainId}\n` +
      `Nonce: ${nonce}\n` +
      `Issued At: ${issuedAt}`;

    const signature = await window.ethereum.request({
      method: "personal_sign",
      params: [message, address],
    });

    const result = await request("/api/auth/verify", {
      method: "POST",
      body: { message, signature },
    });
    setState({ token: result.token, address: result.address });
    return result;
  }

  function signOut() {
    setState({ token: null, address: null, role: null, username: null, displayName: null });
  }

  function isSignedIn() {
    return !!state.token;
  }

  async function me() {
    if (!state.token) return null;
    try {
      return await request("/api/auth/me", { auth: true });
    } catch (e) {
      if (e.status === 401) signOut();
      return null;
    }
  }

  const profiles = {
    get: (address) => request(`/api/profiles/${address}`),
    update: (address, patch) =>
      request(`/api/profiles/${address}`, { method: "PUT", body: patch, auth: true }),
  };

  const donations = {
    list: ({ donor } = {}) => {
      const q = donor ? `?donor=${encodeURIComponent(donor)}` : "";
      return request(`/api/donations${q}`);
    },
    get: (donationId) => request(`/api/donations/${donationId}`),
    upsert: (data) => request(`/api/donations`, { method: "POST", body: data, auth: true }),
  };

  const notifications = {
    list: () => request(`/api/notifications`, { auth: true }),
    send: (payload) =>
      request(`/api/notifications`, { method: "POST", body: payload, auth: true }),
    markRead: (id) => request(`/api/notifications/${id}/read`, { method: "POST", auth: true }),
    unreadCount: () => request(`/api/notifications/unread-count`, { auth: true }),
  };

  const health = () => request(`/api/health`);

  function useApi() {
    const [s, setS] = window.React.useState(state);
    window.React.useEffect(() => subscribe(setS), []);
    return {
      signedIn: !!s.token,
      address: s.address,
      role: s.role,
      username: s.username,
      displayName: s.displayName,
      base: s.base,
    };
  }

  window.FB_API = {
    login,
    signIn,
    signOut,
    isSignedIn,
    token: () => state.token,
    address: () => state.address,
    role: () => state.role,
    displayName: () => state.displayName,
    username: () => state.username,
    me,
    health,
    profiles,
    donations,
    notifications,
    subscribe,
    useApi,
  };
})();

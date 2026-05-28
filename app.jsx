// FoodBridge — App shell + Tweaks panel

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "primary": "#d65a31",
  "accent": "#e8b54a",
  "density": "default",
  "blockchain_viz": "featured",
  "show_chevron": true
}/*EDITMODE-END*/;

// Pages each role is allowed to view. Anything not listed here is hidden in the
// sidebar AND blocked from rendering (defence in depth — sidebar gating alone is
// soft, so app.jsx redirects forbidden pages to home).
const ALLOWED_PAGES = {
  donor: ['home', 'listings', 'create', 'map', 'ledger', 'impact', 'profile', 'detail'],
  charity: ['home', 'claimed', 'map', 'ledger', 'impact', 'profile', 'detail'],
  admin: ['home', 'ledger', 'map', 'impact', 'verify', 'profile'],
};

function App() {
  const I = window.Icons;
  const session = window.FB_API.useApi();
  const [page, setPage] = React.useState('home');
  const [activeListing, setActiveListing] = React.useState(null);
  const [tweaks, setTweak] = window.useTweaks(TWEAK_DEFAULTS);

  const role = session.role;

  // Apply CSS variables from tweaks
  React.useEffect(() => {
    const r = document.documentElement;
    r.style.setProperty('--terracotta', tweaks.primary);
    r.style.setProperty('--gold', tweaks.accent);
    r.dataset.density = tweaks.density;
  }, [tweaks]);

  // Reset to home whenever the role changes (e.g., after a re-login)
  React.useEffect(() => { setPage('home'); }, [role]);

  // Defence-in-depth: if a forbidden page somehow gets selected, snap back to home.
  React.useEffect(() => {
    if (!role) return;
    const allowed = ALLOWED_PAGES[role] || [];
    if (!allowed.includes(page)) setPage('home');
  }, [page, role]);

  // Not signed in → render the login screen, nothing else.
  if (!session.signedIn || !role) {
    return <window.LoginPage onAuthed={() => { setPage('home'); }} />;
  }

  const titles = {
    home: { t: role === 'donor' ? 'Home' : role === 'charity' ? 'Available food' : 'Network overview', s: 'Real-time across Lusaka' },
    listings: { t: 'My donations', s: 'Past and active listings' },
    claimed: { t: 'My claims', s: 'Pickups in progress and completed' },
    create: { t: 'New donation', s: 'List surplus food in 90 seconds' },
    map: { t: 'Live map', s: 'Greater Lusaka' },
    ledger: { t: 'Blockchain ledger', s: 'FoodDonationRegistry · Ethereum / Hardhat' },
    impact: { t: 'Impact dashboard', s: 'Network-wide metrics' },
    profile: { t: 'Profile', s: 'Verified identity' },
    detail: { t: 'Listing details', s: activeListing?.id || '' },
    verify: { t: 'Verifications', s: 'Pending donor & charity onboarding' },
  };
  const cur = titles[page] || titles.home;

  return (
    <div className="app-shell">
      <window.Sidebar role={role} session={session} page={page} setPage={setPage} />
      <main className="main">
        {/* Topbar — only show on certain pages, not home which has its own hero */}
        {page !== 'home' && (
          <div className="topbar">
            <div>
              <div className="topbar-title serif">{cur.t}</div>
              <div className="topbar-sub">{cur.s}</div>
            </div>
            <div className="topbar-actions">
              <div className="search">
                <I.Search size={13} />
                <input placeholder={role === 'charity' ? 'Search for food, donor, area…' : 'Search…'} />
              </div>
              <button className="btn btn-ghost" style={{ padding: 9, position: 'relative' }}>
                <I.Bell size={16} />
                <span style={{ position: 'absolute', top: 6, right: 6, width: 7, height: 7, borderRadius: '50%', background: 'var(--terracotta)' }} />
              </button>
            </div>
          </div>
        )}

        {tweaks.show_chevron && page !== 'home' && <div className="chevron-band" />}

        {(() => {
          const allowed = ALLOWED_PAGES[role] || [];
          if (!allowed.includes(page)) return null;
          switch (page) {
            case 'home':
            case 'listings':
            case 'claimed':
              return <window.HomePage role={role} setPage={setPage} setActiveListing={setActiveListing} blockchainViz={tweaks.blockchain_viz} />;
            case 'detail':
              return <window.DetailPage listing={activeListing} role={role} setPage={setPage} blockchainViz={tweaks.blockchain_viz} />;
            case 'create':
              return role === 'donor' ? <window.CreatePage setPage={setPage} /> : null;
            case 'map':
              return <window.MapPage setPage={setPage} setActiveListing={setActiveListing} role={role} />;
            case 'ledger':
              return <window.LedgerPage blockchainViz={tweaks.blockchain_viz} />;
            case 'impact':
              return <window.ImpactPage role={role} />;
            case 'profile':
              return <window.ProfilePage role={role} />;
            case 'verify':
              return role === 'admin' ? <window.ProfilePage role={role} /> : null;
            default:
              return null;
          }
        })()}
      </main>

      {/* Tweaks panel */}
      <window.TweaksPanel title="Tweaks">
        <window.TweakSection title="Color">
          <window.TweakColor label="Primary (terracotta)" value={tweaks.primary} onChange={v => setTweak('primary', v)} />
          <window.TweakColor label="Accent (gold)" value={tweaks.accent} onChange={v => setTweak('accent', v)} />
          <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
            {[
              { label: 'Sunset', p: '#d65a31', a: '#e8b54a' },
              { label: 'Emerald', p: '#2d5a3d', a: '#e8b54a' },
              { label: 'Copper', p: '#b87333', a: '#e8b54a' },
              { label: 'Rust', p: '#8b3a1c', a: '#d65a31' },
              { label: 'Indigo', p: '#3b3674', a: '#e8b54a' },
            ].map(p => (
              <button key={p.label} className="chip" style={{ fontSize: 11 }} onClick={() => setTweak({ primary: p.p, accent: p.a })}>{p.label}</button>
            ))}
          </div>
        </window.TweakSection>
        <window.TweakSection title="Density">
          <window.TweakRadio
            value={tweaks.density}
            onChange={v => setTweak('density', v)}
            options={[
              { label: 'Compact', value: 'compact' },
              { label: 'Default', value: 'default' },
              { label: 'Cozy', value: 'cozy' },
            ]}
          />
        </window.TweakSection>
        <window.TweakSection title="Blockchain visibility">
          <window.TweakRadio
            value={tweaks.blockchain_viz}
            onChange={v => setTweak('blockchain_viz', v)}
            options={[
              { label: 'Subtle', value: 'subtle' },
              { label: 'Featured', value: 'featured' },
              { label: 'Front', value: 'front' },
            ]}
          />
          <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 6 }}>Controls how loud tx hashes appear on cards and details.</div>
        </window.TweakSection>
        <window.TweakSection title="Decoration">
          <window.TweakToggle label="Chevron pattern band" value={tweaks.show_chevron} onChange={v => setTweak('show_chevron', v)} />
        </window.TweakSection>
        <window.TweakSection title="Session">
          <window.TweakButton onClick={() => { window.FB_API.signOut(); }}>Sign out</window.TweakButton>
        </window.TweakSection>
      </window.TweaksPanel>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);

/* Extra animation styles */
const style = document.createElement('style');
style.textContent = `
.chain-loader { display: flex; gap: 6px; justify-content: center; align-items: center; height: 40px; }
.chain-loader .chain-link {
  width: 14px; height: 14px; border-radius: 4px;
  border: 2px solid var(--terracotta);
  animation: chainPulse 1.2s infinite;
}
.chain-loader .chain-link:nth-child(2) { animation-delay: 0.2s; }
.chain-loader .chain-link:nth-child(3) { animation-delay: 0.4s; }
@keyframes chainPulse {
  0%, 100% { transform: scale(0.8); opacity: 0.4; }
  50% { transform: scale(1.1); opacity: 1; background: var(--terracotta); }
}
`;
document.head.appendChild(style);

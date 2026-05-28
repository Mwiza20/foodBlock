// FoodBridge — Sidebar (session-driven nav, no role switcher)

function Sidebar({ role, session, page, setPage }) {
  const I = window.Icons;
  const chain = window.FB_CHAIN.useChain();

  // Nav by role
  const navByRole = {
    donor: [
      { id: 'home', label: 'Home', icon: 'Home' },
      { id: 'listings', label: 'My donations', icon: 'List' },
      { id: 'create', label: 'New donation', icon: 'Plus' },
      { id: 'map', label: 'Live map', icon: 'Map' },
      { id: 'ledger', label: 'Blockchain ledger', icon: 'Chain' },
      { id: 'impact', label: 'Impact', icon: 'Chart' },
      { id: 'profile', label: 'Profile', icon: 'Building' },
    ],
    charity: [
      { id: 'home', label: 'Available food', icon: 'Home', badge: 4 },
      { id: 'claimed', label: 'My claims', icon: 'Box' },
      { id: 'map', label: 'Live map', icon: 'Map' },
      { id: 'ledger', label: 'Blockchain ledger', icon: 'Chain' },
      { id: 'impact', label: 'Impact', icon: 'Chart' },
      { id: 'profile', label: 'Charity profile', icon: 'Heart' },
    ],
    admin: [
      { id: 'home', label: 'Overview', icon: 'Home' },
      { id: 'ledger', label: 'Blockchain ledger', icon: 'Chain' },
      { id: 'map', label: 'Live map', icon: 'Map' },
      { id: 'impact', label: 'Impact metrics', icon: 'Chart' },
      { id: 'verify', label: 'Verifications', icon: 'Shield', badge: 2 },
      { id: 'profile', label: 'Network', icon: 'Users' },
    ],
  };

  const userInfo = {
    donor: { name: session?.displayName || 'Donor', sub: 'Donor · ' + (session?.username || ''), initials: 'D' },
    charity: { name: session?.displayName || 'Charity', sub: 'Charity · ' + (session?.username || ''), initials: 'C' },
    admin: { name: session?.displayName || 'Admin', sub: 'Network admin · ' + (session?.username || ''), initials: 'A' },
  };

  const u = userInfo[role] || { name: 'Unknown', sub: '', initials: '?' };
  const items = navByRole[role] || [];

  const walletMismatch = chain.connected && chain.role && chain.role !== 'guest' && chain.role !== role;
  const walletUnverifiedForChain = chain.connected && chain.role === 'guest';

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-brand-mark">F</div>
        <div>
          <div className="sidebar-brand-name">FoodBridge</div>
          <div className="sidebar-brand-tag">Lusaka pilot</div>
        </div>
      </div>

      <div>
        <div className="nav-section-label">Signed in as</div>
        <div style={{ padding: '8px 10px', background: 'var(--paper-2)', borderRadius: 8, fontSize: 12, fontWeight: 600, textTransform: 'capitalize' }}>
          {role}{session?.displayName ? ' · ' + session.displayName : ''}
        </div>
      </div>
      {walletMismatch && (
        <div style={{ padding: '8px 10px', background: 'rgba(214,90,49,0.08)', border: '1px solid rgba(214,90,49,0.3)', borderRadius: 8, fontSize: 11, color: 'var(--ink)', lineHeight: 1.4 }}>
          Your session role ({role}) doesn't match the connected wallet ({chain.role}). On-chain actions will run as the wallet's role.
        </div>
      )}

      <div>
        <div className="nav-section-label">Menu</div>
        <div className="nav-list">
          {items.map(it => {
            const IconComp = I[it.icon];
            return (
              <button
                key={it.id}
                className={'nav-item ' + (page === it.id ? 'active' : '')}
                onClick={() => setPage(it.id)}
              >
                <IconComp size={16} />
                <span>{it.label}</span>
                {it.badge ? <span className="nav-badge">{it.badge}</span> : null}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {/* Wallet status / connect */}
        <div style={{ padding: '10px 12px', background: chain.connected ? 'rgba(45,90,61,0.15)' : 'var(--paper-2)', borderRadius: 10, fontSize: 12 }}>
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ fontSize: 10, color: 'var(--muted)', letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 600 }}>Wallet</span>
            {chain.connected
              ? <span className="badge badge-emerald" style={{ fontSize: 9 }}>Connected</span>
              : <span style={{ fontSize: 10, color: 'var(--muted)' }}>Demo mode</span>}
          </div>
          {chain.connected ? (
            <>
              <div className="mono" style={{ fontSize: 11, fontWeight: 600 }}>{window.FB_CHAIN.utils.formatAddr(chain.account)}</div>
              <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 2 }}>
                {chain.role === 'guest' ? 'Not yet verified' : `${chain.role}${chain.actorName ? ' · ' + chain.actorName : ''}`}
              </div>
              <button className="btn btn-ghost btn-sm" style={{ marginTop: 6, padding: 4, fontSize: 11 }} onClick={() => window.FB_CHAIN.disconnect()}>Disconnect</button>
            </>
          ) : (
            <>
              <button
                className="btn btn-primary btn-sm"
                style={{ width: '100%', justifyContent: 'center', marginTop: 4 }}
                onClick={async () => {
                  try { await window.FB_CHAIN.connect(); }
                  catch (e) { alert(e.message || String(e)); }
                }}
                disabled={chain.connecting}
              >
                {chain.connecting ? 'Connecting…' : 'Connect wallet'}
              </button>
              {!chain.walletAvailable && (
                <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 6, lineHeight: 1.4 }}>
                  Install MetaMask to sign transactions on the local Hardhat network.
                </div>
              )}
              {!chain.contractAddress && chain.walletAvailable && (
                <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 6, lineHeight: 1.4 }}>
                  Deploy the contract first: <span className="mono">npm run deploy</span>
                </div>
              )}
            </>
          )}
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-avatar">{u.initials}</div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="sidebar-user-name" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.name}</div>
            <div className="sidebar-user-role">{u.sub}</div>
          </div>
          <button
            className="btn btn-ghost btn-sm"
            title="Sign out"
            style={{ padding: 6 }}
            onClick={() => { window.FB_API.signOut(); }}
          >
            <I.LogOut size={14} />
          </button>
        </div>
      </div>
    </aside>
  );
}

window.Sidebar = Sidebar;

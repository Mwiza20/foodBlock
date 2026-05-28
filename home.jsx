// FoodBridge — Home / Listings feed

const { useState: useStateHome } = React;

// Map an on-chain Donation (from FB_CHAIN.queries.getAllDonations) to the
// shape ListingCard expects. Keeps the existing UI happy while adding a
// chainId so DetailPage knows to use real-tx flows.
function onChainToListing(d) {
  const emoji = ({ Bakery: '🥖', Produce: '🥬', Prepared: '🍲', Dairy: '🥚', Pantry: '🌾' })[d.category] || '🍞';
  const bg = ({ Bakery: '#e8b54a', Produce: '#2d5a3d', Prepared: '#d65a31', Dairy: '#b87333', Pantry: '#e8b54a' })[d.category] || '#b87333';
  const expirySecondsAway = d.expiresAt - Math.floor(Date.now() / 1000);
  const expiryStatus = expirySecondsAway < 4 * 3600 ? 'urgent' : expirySecondsAway < 24 * 3600 ? 'soon' : 'fresh';
  const expiryDate = new Date(d.expiresAt * 1000);
  const expiryStr = expirySecondsAway < 24 * 3600
    ? `Today, ${expiryDate.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`
    : expiryDate.toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
  return {
    id: `D-${String(d.id).padStart(4, '0')}`,
    chainId: d.id,
    donor: d.donorName || 'Donor',
    donorAddr: d.donor,
    donorType: d.category,
    item: d.item,
    category: d.category,
    qty: Math.round(d.weight),
    unit: 'kg',
    weight: d.weight,
    expiry: expiryStr,
    expiryStatus,
    location: d.location,
    distance: '—',
    coords: [50, 50],
    posted: window.FB_CHAIN.utils.relativeTime(d.listedAt),
    status: d.statusName === 'Available' ? 'available' : d.statusName === 'Claimed' ? 'matched' : 'completed',
    matchedTo: d.charityName || null,
    txHash: d.attestationHash,
    image: emoji,
    bg,
    notes: 'Listed on-chain via FoodDonationRegistry. All actions are signed and permanent.',
    statusName: d.statusName,
  };
}
window.onChainToListing = onChainToListing;


function ListingCard({ listing, onClick, role, blockchainViz }) {
  const I = window.Icons;
  const isUrgent = listing.expiryStatus === 'urgent';
  const statusBadge = {
    available: { cls: 'badge-emerald', label: 'Available' },
    matched: { cls: 'badge-gold', label: 'Matched' },
    completed: { cls: 'badge-outline', label: 'Completed' },
  }[listing.status];

  return (
    <div className="card listing-card" onClick={onClick} style={{ cursor: 'pointer' }}>
      <div className="listing-thumb" style={{ background: listing.bg }}>
        <div className="listing-emoji">{listing.image}</div>
        <div className="listing-thumb-tags">
          <span className={'badge ' + statusBadge.cls}>{statusBadge.label}</span>
          {isUrgent && <span className="badge badge-terra"><I.Clock size={10} /> Urgent</span>}
        </div>
        {blockchainViz !== 'subtle' && (
          <div className="listing-thumb-hash">
            <I.Chain size={10} />
            <span className="mono">{listing.txHash}</span>
          </div>
        )}
      </div>
      <div className="card-padded">
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 4 }}>
          <span style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>{listing.donorType}</span>
          <span style={{ fontSize: 11, color: 'var(--muted)' }}>{listing.posted}</span>
        </div>
        <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 20, lineHeight: 1.15, marginBottom: 4 }}>{listing.item}</div>
        <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 12 }}>{listing.donor}</div>

        <div className="listing-meta-row">
          <div className="meta-item">
            <I.Box size={13} />
            <span>{listing.qty} {listing.unit}</span>
          </div>
          <div className="meta-item">
            <I.Pin size={13} />
            <span>{listing.distance} km</span>
          </div>
          <div className="meta-item">
            <I.Clock size={13} />
            <span style={{ color: isUrgent ? 'var(--terracotta)' : 'inherit', fontWeight: isUrgent ? 600 : 400 }}>{listing.expiry}</span>
          </div>
        </div>

        {role === 'charity' && listing.status === 'available' && (
          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 14 }}>
            Claim donation <I.ArrowRight size={14} />
          </button>
        )}
        {role === 'donor' && listing.matchedTo && (
          <div style={{ marginTop: 12, padding: '8px 10px', background: 'var(--paper-2)', borderRadius: 8, fontSize: 12 }}>
            <span style={{ color: 'var(--muted)' }}>Matched with </span>
            <span style={{ fontWeight: 600 }}>{listing.matchedTo}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function HomePage({ role, setPage, setActiveListing, blockchainViz }) {
  const I = window.Icons;
  const { LISTINGS, IMPACT } = window.FB_DATA;
  const chain = window.FB_CHAIN.useChain();
  const [filter, setFilter] = useStateHome('All');
  const [onChainListings, setOnChainListings] = useStateHome([]);
  const cats = ['All', 'Bakery', 'Produce', 'Prepared', 'Dairy', 'Pantry'];

  React.useEffect(() => {
    if (!chain.connected) { setOnChainListings([]); return; }
    let cancelled = false;
    (async () => {
      try {
        const all = await window.FB_CHAIN.queries.getAllDonations();
        if (cancelled) return;
        // Map on-chain donations to the card shape expected by ListingCard
        const mapped = all
          .filter(d => d.statusName === 'Available' || d.statusName === 'Claimed' || d.statusName === 'Completed')
          .map(d => onChainToListing(d));
        setOnChainListings(mapped);
      } catch (e) {
        console.warn('failed to load on-chain donations', e);
      }
    })();
    return () => { cancelled = true; };
  }, [chain.connected, chain.account]);

  // Merge: on-chain listings (real) come first, then seed listings as backdrop
  const merged = chain.connected ? [...onChainListings, ...LISTINGS] : LISTINGS;
  const filtered = filter === 'All' ? merged : merged.filter(l => l.category === filter);

  return (
    <>
      {/* Hero strip */}
      <div className="home-hero">
        <div className="chevron-band gold" />
        <div className="home-hero-inner">
          <div>
            <div style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(245,237,224,0.7)', marginBottom: 8, fontWeight: 600 }}>
              Lusaka · {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
            </div>
            <h1 className="serif" style={{ fontSize: 42, margin: 0, lineHeight: 1.05, color: 'var(--paper)' }}>
              {role === 'donor' && <>Your surplus.<br />Someone\u2019s next meal.</>}
              {role === 'charity' && <>Fresh food, ready<br />for your community.</>}
              {role === 'admin' && <>The whole network,<br />on one chain.</>}
            </h1>
            <div style={{ marginTop: 14, color: 'rgba(245,237,224,0.75)', fontSize: 14, maxWidth: 440 }}>
              {role === 'donor' && 'List surplus food in 90 seconds. Every claim is recorded immutably on the FoodDonationRegistry contract.'}
              {role === 'charity' && 'Browse verified surplus from 47 donors across Lusaka. Claim, collect, feed.'}
              {role === 'admin' && 'Monitor every listing, claim, and completion across the FoodBridge network in real time.'}
            </div>
            <div className="row" style={{ marginTop: 22, gap: 10 }}>
              {role === 'donor' && <button className="btn btn-primary btn-lg" onClick={() => setPage('create')}><I.Plus size={16} /> New donation</button>}
              {role === 'charity' && <button className="btn btn-primary btn-lg" onClick={() => setPage('map')}><I.Map size={16} /> Open live map</button>}
              {role === 'admin' && <button className="btn btn-primary btn-lg" onClick={() => setPage('ledger')}><I.Chain size={16} /> Open ledger</button>}
              <button className="btn" style={{ background: 'rgba(245,237,224,0.1)', color: 'var(--paper)', border: '1px solid rgba(245,237,224,0.2)' }} onClick={() => setPage('impact')}>
                <I.Chart size={14} /> View impact
              </button>
            </div>
          </div>

          <div className="hero-stats">
            <div className="hero-stat">
              <div className="hero-stat-num serif">{IMPACT.meals.toLocaleString()}</div>
              <div className="hero-stat-label">meals saved</div>
            </div>
            <div className="hero-stat">
              <div className="hero-stat-num serif">{IMPACT.beneficiaries.toLocaleString()}</div>
              <div className="hero-stat-label">people fed</div>
            </div>
            <div className="hero-stat">
              <div className="hero-stat-num serif">{(IMPACT.kg_saved / 1000).toFixed(1)}t</div>
              <div className="hero-stat-label">food rescued</div>
            </div>
            <div className="hero-stat">
              <div className="hero-stat-num serif">{IMPACT.donors_active}</div>
              <div className="hero-stat-label">active donors</div>
            </div>
          </div>
        </div>
      </div>

      <div className="page">
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 18 }}>
          <div>
            <h2 className="serif" style={{ fontSize: 28, margin: 0 }}>
              {role === 'donor' ? 'Live across the network' : role === 'charity' ? 'Available in Lusaka' : 'Active listings'}
            </h2>
            <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 2 }}>
              {filtered.length} listings · auto-refreshes every block
            </div>
          </div>
          <div className="row" style={{ gap: 6 }}>
            {cats.map(c => (
              <button key={c} className={'chip ' + (filter === c ? 'chip-active' : '')} onClick={() => setFilter(c)}>{c}</button>
            ))}
          </div>
        </div>

        <div className="listings-grid">
          {filtered.map(l => (
            <ListingCard key={l.id} listing={l} role={role} blockchainViz={blockchainViz} onClick={() => { setActiveListing(l); setPage('detail'); }} />
          ))}
        </div>
      </div>
    </>
  );
}

window.HomePage = HomePage;

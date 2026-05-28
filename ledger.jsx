// FoodBridge — Blockchain Ledger
//
// When a wallet is connected, pulls real events from the deployed
// FoodDonationRegistry contract. When disconnected, shows the seeded LEDGER
// from data.jsx so the demo still has content.

function LedgerPage({ blockchainViz }) {
  const I = window.Icons;
  const { LEDGER } = window.FB_DATA;
  const chain = window.FB_CHAIN.useChain();
  const [filter, setFilter] = React.useState('All');
  const [chainEvents, setChainEvents] = React.useState([]);
  const [stats, setStats] = React.useState({ block: null, count: null, loading: false });
  const [err, setErr] = React.useState(null);

  // Fetch on-chain events whenever connection state changes
  React.useEffect(() => {
    let cancelled = false;
    if (!chain.connected) return;
    setStats(s => ({ ...s, loading: true }));
    (async () => {
      try {
        const [events, block, count] = await Promise.all([
          window.FB_CHAIN.queries.getRecentEvents(0),
          window.FB_CHAIN.queries.getLatestBlock(),
          window.FB_CHAIN.queries.getDonationCount(),
        ]);
        if (!cancelled) {
          setChainEvents(events);
          setStats({ block, count, loading: false });
          setErr(null);
        }
      } catch (e) {
        if (!cancelled) {
          console.error(e);
          setErr(e.message || String(e));
          setStats(s => ({ ...s, loading: false }));
        }
      }
    })();
    return () => { cancelled = true; };
  }, [chain.connected, chain.account]);

  // Build a normalized list to render: prefer on-chain when connected
  const displayList = React.useMemo(() => {
    if (chain.connected && chainEvents.length > 0) {
      return chainEvents.map(e => ({
        block: e.block,
        time: '', // no per-event timestamp without an extra call; UI handles missing time
        type: e.type,
        donor: e.args.donor ? window.FB_CHAIN.utils.formatAddr(e.args.donor) : '—',
        charity: e.args.charity ? window.FB_CHAIN.utils.formatAddr(e.args.charity) : null,
        item: e.args.item || `Donation #${e.args.id ?? ''}`,
        kg: e.args.weightGrams ? (e.args.weightGrams / 1000).toFixed(1) : '',
        hash: e.txHash,
        confirmations: stats.block ? Math.max(0, stats.block - e.block) : 0,
        chainEvent: true,
      }));
    }
    return LEDGER;
  }, [chain.connected, chainEvents, stats.block]);

  const filtered = filter === 'All' ? displayList : displayList.filter(l => l.type === filter.toUpperCase());

  const networkSub = chain.connected
    ? `Ethereum · chainId ${chain.chainId} · contract ${window.FB_CHAIN.utils.formatAddr(chain.contractAddress)}`
    : 'FoodBridge demo · connect a wallet to see live on-chain events';

  return (
    <div className="page">
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 18 }}>
        <div>
          <div className="row" style={{ gap: 10, marginBottom: 4 }}>
            <I.Chain size={24} />
            <h1 className="serif" style={{ fontSize: 32, margin: 0 }}>Blockchain ledger</h1>
            {chain.connected ? (
              <span className="badge" style={{ background: 'rgba(45,90,61,0.15)', color: 'var(--emerald)' }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--emerald)' }} /> Live
              </span>
            ) : (
              <span className="badge" style={{ background: 'rgba(214,90,49,0.12)', color: 'var(--terracotta-deep)' }}>
                Demo
              </span>
            )}
          </div>
          <div style={{ color: 'var(--muted)', fontSize: 13 }}>{networkSub}</div>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <button className="btn btn-secondary"><I.ExternalLink size={13} /> Export CSV</button>
          <button className="btn btn-dark"><I.Hash size={13} /> Verify a hash</button>
        </div>
      </div>

      {err && (
        <div style={{ background: 'rgba(214,90,49,0.1)', color: 'var(--terracotta-deep)', padding: 10, borderRadius: 8, fontSize: 12, marginBottom: 14 }}>
          {err}
        </div>
      )}

      {/* Stats strip */}
      <div className="kpi-grid" style={{ marginBottom: 20 }}>
        <div className="kpi" style={{ background: 'var(--ink)', color: 'var(--paper)', borderColor: 'var(--ink)' }}>
          <div className="kpi-label" style={{ color: 'rgba(245,237,224,0.5)' }}>Latest block</div>
          <div className="kpi-value mono" style={{ color: 'var(--gold)', fontFamily: 'JetBrains Mono', fontSize: 28 }}>
            #{(chain.connected && stats.block ? stats.block : 184247).toLocaleString()}
          </div>
          <div className="kpi-delta" style={{ color: '#7fc097' }}>
            {chain.connected ? 'Local Hardhat node' : '↑ Block time 1.8s avg'}
          </div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Total transactions</div>
          <div className="kpi-value">{chain.connected ? chainEvents.length.toLocaleString() : '12,481'}</div>
          <div className="kpi-delta">{chain.connected && stats.count !== null ? `${stats.count} donations` : '+47 today'}</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Validating peers</div>
          <div className="kpi-value">{chain.connected ? 1 : 8}</div>
          <div className="kpi-delta">{chain.connected ? 'Single-node devnet' : 'All healthy'}</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Chain integrity</div>
          <div className="kpi-value" style={{ fontSize: 28, color: 'var(--emerald)' }}>100%</div>
          <div className="kpi-delta">No invalid blocks</div>
        </div>
      </div>

      <div className="row" style={{ gap: 6, marginBottom: 14 }}>
        {['All', 'List', 'Claim', 'Complete'].map(f => (
          <button key={f} className={'chip ' + (filter === f ? 'chip-active' : '')} onClick={() => setFilter(f)}>{f}</button>
        ))}
        <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--muted)' }}>{filtered.length} transactions</span>
      </div>

      {filtered.length === 0 && (
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--muted)', background: 'var(--paper-2)', borderRadius: 12 }}>
          {chain.connected
            ? 'No transactions on this contract yet. List a donation to see it appear here.'
            : 'No transactions to show.'}
        </div>
      )}

      <div className="chain-spine">
        {filtered.map((tx) => (
          <div key={tx.hash} className="chain-node" style={{ marginBottom: 12 }}>
            <div className="ledger-block">
              <div className="ledger-block-num">
                <div style={{ fontSize: 10, opacity: 0.6 }}>BLOCK</div>
                <div style={{ fontWeight: 700 }}>#{tx.block.toLocaleString()}</div>
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="row" style={{ gap: 10, marginBottom: 4, flexWrap: 'wrap' }}>
                  <span className={'ledger-type ledger-type-' + tx.type}>{tx.type}</span>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{tx.item}</span>
                  {tx.kg && <span style={{ fontSize: 12, color: 'var(--muted)' }}>· {tx.kg} kg</span>}
                </div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                  <strong style={{ color: 'var(--ink)' }}>{tx.donor}</strong>
                  {tx.charity && <> → <strong style={{ color: 'var(--ink)' }}>{tx.charity}</strong></>}
                  {!tx.charity && <span> · awaiting claim</span>}
                </div>
                <div className="ledger-tx-line">
                  <span style={{ color: 'var(--copper)' }}>tx</span> {tx.hash}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>{tx.time}</div>
                <div style={{ fontSize: 11, color: 'var(--emerald)', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>
                  <I.CheckCircle size={11} /> {tx.confirmations} conf
                </div>
                <button className="btn btn-ghost btn-sm" style={{ marginTop: 4 }}><I.ExternalLink size={11} /></button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

window.LedgerPage = LedgerPage;

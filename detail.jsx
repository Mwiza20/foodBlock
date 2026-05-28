// FoodBridge — Listing detail + claim flow
//
// Two modes:
//   on-chain   — listing has a numeric chainId; claim flow calls the real contract
//   demo       — fall back to the simulated multi-step animation (kept for the prototype)

const { useState: useStateD } = React;

function DetailPage({ listing, role, setPage, blockchainViz }) {
  const I = window.Icons;
  const chain = window.FB_CHAIN.useChain();
  const onChain = listing && typeof listing.chainId === 'number';
  const canClaim = onChain && chain.connected && chain.role === 'charity';

  const [claimStep, setClaimStep] = useStateD(0); // 0 idle, 1 confirm, 2 mining, 3 done
  const [error, setError] = useStateD(null);
  const [receipt, setReceipt] = useStateD(null);

  if (!listing) return <div className="page">No listing selected.</div>;

  const isUrgent = listing.expiryStatus === 'urgent';

  async function submitClaim() {
    setError(null);
    setClaimStep(2);
    try {
      const r = await window.FB_CHAIN.actions.claimDonation(listing.chainId);
      setReceipt(r);
      setClaimStep(3);
    } catch (e) {
      console.error(e);
      setError(e.shortMessage || e.message || String(e));
      setClaimStep(1);
    }
  }

  // Render the on-chain tx hash if we have it, else fall back to the seeded display value
  const displayedHash = receipt?.txHash || listing.txHash;
  const displayedBlock = receipt?.blockNumber ? `#${receipt.blockNumber.toLocaleString()}` : '#184,231';
  const networkLabel = chain.connected
    ? `Ethereum · chainId ${chain.chainId}`
    : 'FoodBridge demo network';

  return (
    <div className="page">
      <button className="btn btn-ghost" onClick={() => setPage('home')} style={{ marginBottom: 16, paddingLeft: 0 }}>
        <I.ArrowLeft size={14} /> Back to listings
      </button>

      <div className="detail-grid">
        <div>
          <div className="detail-hero" style={{ background: listing.bg }}>
            <div className="detail-hero-emoji">{listing.image}</div>
            <div style={{ position: 'absolute', top: 16, left: 16, display: 'flex', gap: 8 }}>
              <span className="badge badge-ink">{listing.id}</span>
              {onChain && <span className="badge badge-emerald"><I.Chain size={10} /> On-chain</span>}
              {isUrgent && <span className="badge" style={{ background: 'var(--paper)', color: 'var(--terracotta-deep)' }}><I.Clock size={10} /> Urgent · expires {listing.expiry}</span>}
            </div>
            {blockchainViz !== 'subtle' && (
              <div style={{ position: 'absolute', bottom: 16, right: 16, background: 'rgba(26,20,16,0.8)', color: 'var(--paper)', padding: '8px 12px', borderRadius: 8, fontSize: 11, display: 'flex', alignItems: 'center', gap: 8 }}>
                <I.Chain size={12} />
                <span className="mono">{window.FB_CHAIN.utils.formatHash(displayedHash)}</span>
                <I.ExternalLink size={11} />
              </div>
            )}
          </div>

          <div className="card card-padded" style={{ marginTop: 20 }}>
            <h2 className="serif" style={{ fontSize: 32, margin: '0 0 6px', lineHeight: 1.1 }}>{listing.item}</h2>
            <div style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 18 }}>
              From <span style={{ color: 'var(--ink)', fontWeight: 600 }}>{listing.donor}</span> · {listing.location} · {listing.posted}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, padding: '16px 0', borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)' }}>
              <div>
                <div style={{ fontSize: 10, color: 'var(--muted)', letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 600 }}>Quantity</div>
                <div className="serif" style={{ fontSize: 22, marginTop: 2 }}>{listing.qty} <span style={{ fontSize: 13, color: 'var(--muted)', fontFamily: 'Inter' }}>{listing.unit}</span></div>
              </div>
              <div>
                <div style={{ fontSize: 10, color: 'var(--muted)', letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 600 }}>Weight</div>
                <div className="serif" style={{ fontSize: 22, marginTop: 2 }}>{listing.weight} <span style={{ fontSize: 13, color: 'var(--muted)', fontFamily: 'Inter' }}>kg</span></div>
              </div>
              <div>
                <div style={{ fontSize: 10, color: 'var(--muted)', letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 600 }}>Pickup window</div>
                <div className="serif" style={{ fontSize: 18, marginTop: 4, color: isUrgent ? 'var(--terracotta-deep)' : 'inherit' }}>{listing.expiry}</div>
              </div>
              <div>
                <div style={{ fontSize: 10, color: 'var(--muted)', letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 600 }}>Distance</div>
                <div className="serif" style={{ fontSize: 22, marginTop: 2 }}>{listing.distance} <span style={{ fontSize: 13, color: 'var(--muted)', fontFamily: 'Inter' }}>km</span></div>
              </div>
            </div>

            <div style={{ marginTop: 18 }}>
              <div className="field-label">Donor notes</div>
              <p style={{ margin: 0, color: 'var(--muted)', lineHeight: 1.6 }}>{listing.notes}</p>
            </div>

            <div style={{ marginTop: 22, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <span className="verified-chip"><I.CheckCircle size={12} /> Donor verified · {listing.donorType}</span>
              <span className="verified-chip"><I.Shield size={12} /> Food safety attestation signed</span>
              <span className="verified-chip"><I.Hash size={12} /> Recorded on {chain.connected ? 'Ethereum' : 'FoodBridge ledger'}</span>
            </div>
          </div>

          <div className="card card-padded" style={{ marginTop: 16, background: 'var(--ink)', color: 'var(--paper)', borderColor: 'var(--ink)' }}>
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
              <div className="row" style={{ gap: 10 }}>
                <I.Chain size={18} />
                <span style={{ fontFamily: 'DM Serif Display, serif', fontSize: 18 }}>Blockchain receipt</span>
              </div>
              <span className="badge" style={{ background: 'rgba(45,90,61,0.3)', color: '#7fc097' }}>
                <I.CheckCircle size={11} /> {onChain ? 'Confirmed' : 'Demo'}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: '8px 16px', fontSize: 12, color: 'rgba(245,237,224,0.65)' }}>
              <div>Tx hash</div>
              <div className="mono" style={{ color: 'var(--gold)', wordBreak: 'break-all' }}>{displayedHash}</div>
              <div>Block</div>
              <div className="mono" style={{ color: 'var(--paper)' }}>{displayedBlock}</div>
              <div>Network</div>
              <div style={{ color: 'var(--paper)' }}>{networkLabel}</div>
              <div>Smart contract</div>
              <div className="mono" style={{ color: 'var(--paper)' }}>
                FoodDonationRegistry{chain.contractAddress ? ` · ${window.FB_CHAIN.utils.formatAddr(chain.contractAddress)}` : ''}
              </div>
              <div>Signed by</div>
              <div style={{ color: 'var(--paper)' }}>
                {listing.donor}
                {onChain && listing.donorAddr ? ` · ${window.FB_CHAIN.utils.formatAddr(listing.donorAddr)}` : ' · 0x4f…donor'}
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div>
          <div className="card card-padded" style={{ position: 'sticky', top: 100 }}>
            {role === 'charity' && claimStep === 0 && (
              <>
                <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 6 }}>Claim this donation</div>
                <div className="serif" style={{ fontSize: 24, marginBottom: 4 }}>Free pickup</div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 14 }}>
                  Estimated <strong style={{ color: 'var(--ink)' }}>{Math.round(listing.weight * 2.5)} meals</strong> for your beneficiaries
                </div>

                {onChain && !chain.connected && (
                  <div style={{ background: 'var(--paper-2)', borderRadius: 10, padding: 12, marginBottom: 12, fontSize: 12, color: 'var(--muted)' }}>
                    <I.Chain size={11} /> Connect a wallet to claim this donation on-chain.
                  </div>
                )}
                {onChain && chain.connected && chain.role !== 'charity' && (
                  <div style={{ background: 'var(--paper-2)', borderRadius: 10, padding: 12, marginBottom: 12, fontSize: 12, color: 'var(--muted)' }}>
                    Connected as <strong>{chain.role}</strong>. Only verified charities can claim.
                  </div>
                )}
                {!onChain && (
                  <div style={{ background: 'var(--paper-2)', borderRadius: 10, padding: 12, marginBottom: 12, fontSize: 12, color: 'var(--muted)' }}>
                    Demo listing — claim runs in simulation mode.
                  </div>
                )}

                <button
                  className="btn btn-primary btn-lg"
                  style={{ width: '100%', justifyContent: 'center' }}
                  onClick={() => setClaimStep(1)}
                  disabled={onChain && !canClaim}
                >
                  Claim donation <I.ArrowRight size={14} />
                </button>
                <button className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>
                  <I.Pin size={13} /> Get directions
                </button>
                <div style={{ marginTop: 18, padding: '12px 0', borderTop: '1px solid var(--line)', fontSize: 12, color: 'var(--muted)' }}>
                  Your claim will be cryptographically signed and logged immutably to the FoodBridge ledger.
                </div>
              </>
            )}

            {role === 'charity' && claimStep === 1 && (
              <>
                <div className="serif" style={{ fontSize: 22, marginBottom: 12 }}>Confirm claim</div>
                <div style={{ background: 'var(--paper-2)', borderRadius: 10, padding: 14, marginBottom: 14, fontSize: 13 }}>
                  <div className="row" style={{ justifyContent: 'space-between' }}><span style={{ color: 'var(--muted)' }}>Item</span><span style={{ fontWeight: 600 }}>{listing.item}</span></div>
                  <div className="row" style={{ justifyContent: 'space-between', marginTop: 6 }}><span style={{ color: 'var(--muted)' }}>Quantity</span><span style={{ fontWeight: 600 }}>{listing.qty} {listing.unit}</span></div>
                  <div className="row" style={{ justifyContent: 'space-between', marginTop: 6 }}><span style={{ color: 'var(--muted)' }}>Pickup by</span><span style={{ fontWeight: 600 }}>{listing.expiry}</span></div>
                  {onChain && (
                    <div className="row" style={{ justifyContent: 'space-between', marginTop: 6 }}>
                      <span style={{ color: 'var(--muted)' }}>Signing as</span>
                      <span className="mono" style={{ fontSize: 11 }}>{window.FB_CHAIN.utils.formatAddr(chain.account)}</span>
                    </div>
                  )}
                </div>
                <label className="row" style={{ gap: 8, alignItems: 'flex-start', fontSize: 12, color: 'var(--muted)', marginBottom: 14 }}>
                  <input type="checkbox" defaultChecked style={{ marginTop: 2 }} />
                  <span>I confirm safe handling and timely pickup. My charity's digital signature will sign this transaction.</span>
                </label>
                {error && <div style={{ background: 'rgba(214,90,49,0.1)', color: 'var(--terracotta-deep)', padding: 10, borderRadius: 8, fontSize: 12, marginBottom: 10 }}>{error}</div>}
                <button
                  className="btn btn-primary btn-lg"
                  style={{ width: '100%', justifyContent: 'center' }}
                  onClick={onChain ? submitClaim : () => { setClaimStep(2); setTimeout(() => setClaimStep(3), 2400); }}
                >
                  <I.Lock size={14} /> Sign & submit to ledger
                </button>
                <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'center', marginTop: 6 }} onClick={() => setClaimStep(0)}>Cancel</button>
              </>
            )}

            {role === 'charity' && claimStep === 2 && (
              <div style={{ textAlign: 'center', padding: '14px 0' }}>
                <div className="chain-loader">
                  <div className="chain-link"></div>
                  <div className="chain-link"></div>
                  <div className="chain-link"></div>
                </div>
                <div className="serif" style={{ fontSize: 20, marginTop: 16 }}>Writing to chain…</div>
                <div className="mono" style={{ fontSize: 11, color: 'var(--muted)', marginTop: 8 }}>Awaiting block confirmation</div>
                <div style={{ marginTop: 12, fontSize: 11, color: 'var(--muted)', textAlign: 'left', background: 'var(--paper-2)', padding: 10, borderRadius: 8 }}>
                  <div>✓ Validating endorsement policy</div>
                  <div>✓ Hashing transaction payload</div>
                  <div style={{ color: 'var(--terracotta-deep)' }}>⟳ Awaiting block inclusion</div>
                </div>
              </div>
            )}

            {role === 'charity' && claimStep === 3 && (
              <div style={{ textAlign: 'center', padding: '14px 0' }}>
                <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--emerald)', color: 'var(--paper)', display: 'grid', placeItems: 'center', margin: '0 auto 14px' }}>
                  <I.Check size={32} />
                </div>
                <div className="serif" style={{ fontSize: 22 }}>Claimed!</div>
                <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>
                  Pickup confirmed at <strong style={{ color: 'var(--ink)' }}>{listing.location}</strong>
                </div>
                <div className="mono" style={{ fontSize: 10, color: 'var(--muted)', marginTop: 12, background: 'var(--paper-2)', padding: 8, borderRadius: 6, wordBreak: 'break-all' }}>
                  {receipt?.txHash || listing.txHash}
                </div>
                {receipt?.blockNumber && (
                  <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>Block #{receipt.blockNumber.toLocaleString()}</div>
                )}
                <button className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center', marginTop: 14 }} onClick={() => setPage('ledger')}>
                  <I.Chain size={13} /> View on ledger
                </button>
              </div>
            )}

            {role === 'donor' && (
              <>
                <div className="serif" style={{ fontSize: 22, marginBottom: 14 }}>Listing details</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                  <div><div style={{ fontSize: 10, color: 'var(--muted)', letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 600 }}>Status</div><div style={{ marginTop: 4 }}><span className="badge badge-emerald">{listing.statusName || 'Active'}</span></div></div>
                  <div><div style={{ fontSize: 10, color: 'var(--muted)', letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 600 }}>Views</div><div className="serif" style={{ fontSize: 20 }}>17</div></div>
                </div>
                <button className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center' }}>Edit listing</button>
                <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'center', marginTop: 6, color: 'var(--terracotta-deep)' }}>Cancel donation</button>
              </>
            )}

            {role === 'admin' && (
              <>
                <div className="serif" style={{ fontSize: 22, marginBottom: 14 }}>Admin controls</div>
                <button className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center' }}><I.Shield size={13} /> Audit transaction</button>
                <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'center', marginTop: 6 }}>Flag for review</button>
              </>
            )}
          </div>

          {listing.matchedTo && (
            <div className="card card-padded" style={{ marginTop: 16 }}>
              <div style={{ fontSize: 11, color: 'var(--muted)', letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 600, marginBottom: 10 }}>Claimed by</div>
              <div className="row" style={{ gap: 12 }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, background: 'var(--emerald)', color: 'var(--paper)', display: 'grid', placeItems: 'center', fontFamily: 'DM Serif Display, serif', fontSize: 18 }}>
                  {listing.matchedTo.split(' ').map(s => s[0]).slice(0, 2).join('')}
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{listing.matchedTo}</div>
                  <div className="row" style={{ gap: 6, marginTop: 2 }}><span className="verified-chip"><I.CheckCircle size={10} /> Verified</span></div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

window.DetailPage = DetailPage;

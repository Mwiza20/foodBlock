// FoodBridge — Multi-step Create Donation form

const { useState: useStateC } = React;

function CreatePage({ setPage }) {
  const I = window.Icons;
  const chain = window.FB_CHAIN.useChain();
  const [step, setStep] = useStateC(1);
  const [data, setData] = useStateC({
    item: 'Bread loaves & pastries',
    category: 'Bakery',
    qty: 42,
    unit: 'loaves',
    weight: 18.5,
    pickup_start: '17:00',
    pickup_end: '20:00',
    pickup_date: 'Today',
    location: 'Cairo Road, Lusaka',
    notes: 'End-of-day surplus from morning bake. Refrigeration not required.',
    safety: true,
  });
  const [posting, setPosting] = useStateC(false);
  const [posted, setPosted] = useStateC(false);
  const [receipt, setReceipt] = useStateC(null);
  const [err, setErr] = useStateC(null);

  const set = (k, v) => setData(d => ({ ...d, [k]: v }));

  const onChainMode = chain.connected && chain.role === 'donor';

  const submit = async () => {
    setPosting(true);
    setErr(null);
    if (!onChainMode) {
      setTimeout(() => { setPosting(false); setPosted(true); }, 2000);
      return;
    }
    try {
      // Build a pickup expiry from the pickup_date + pickup_end fields
      const dayOffset = data.pickup_date === 'Tomorrow' ? 1 : data.pickup_date === 'Day after' ? 2 : 0;
      const [hh, mm] = String(data.pickup_end).split(':').map(Number);
      const expiry = new Date();
      expiry.setDate(expiry.getDate() + dayOffset);
      expiry.setHours(hh || 20, mm || 0, 0, 0);
      const r = await window.FB_CHAIN.actions.listDonation({
        item: data.item,
        category: data.category,
        weightGrams: Math.round(Number(data.weight) * 1000),
        expiresAt: Math.floor(expiry.getTime() / 1000),
        location: data.location,
        attestationDoc: `attestation:${chain.account}:${data.item}:${Date.now()}`,
      });
      setReceipt(r);
      setPosting(false);
      setPosted(true);
    } catch (e) {
      console.error(e);
      setErr(e.shortMessage || e.message || String(e));
      setPosting(false);
    }
  };

  if (posted) {
    return (
      <div className="page">
        <div className="card card-padded form-card" style={{ textAlign: 'center', padding: 48 }}>
          <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'var(--emerald)', color: 'var(--paper)', display: 'grid', placeItems: 'center', margin: '0 auto 20px' }}>
            <I.Check size={40} />
          </div>
          <h2 className="serif" style={{ fontSize: 36, margin: '0 0 8px' }}>Listed on the chain</h2>
          <p style={{ color: 'var(--muted)', fontSize: 14, maxWidth: 380, margin: '0 auto 18px' }}>
            Your donation is now visible to {window.FB_DATA.CHARITIES.length} verified charities in Lusaka. Auto-matching will surface it to the closest qualified recipients.
          </p>
          <div className="mono" style={{ fontSize: 11, color: 'var(--muted)', background: 'var(--paper-2)', padding: 10, borderRadius: 8, display: 'inline-block', marginBottom: 20, maxWidth: 480, wordBreak: 'break-all' }}>
            {receipt ? `Tx ${receipt.txHash} · Block #${receipt.blockNumber.toLocaleString()}` : 'Tx 0x9d42a7c1...831f · Block #184,247'}
          </div>
          <div className="row" style={{ justifyContent: 'center', gap: 10 }}>
            <button className="btn btn-primary" onClick={() => setPage('home')}>Back to home</button>
            <button className="btn btn-secondary" onClick={() => setPage('ledger')}><I.Chain size={13} /> View on ledger</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <h1 className="serif" style={{ fontSize: 32, margin: '0 0 4px' }}>List a new donation</h1>
      <div style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 24 }}>Three quick steps. Total time: ~90 seconds.</div>

      <div className="card card-padded form-card">
        <div className="form-step-rail">
          <div className={'step-bullet ' + (step > 1 ? 'done' : step === 1 ? 'active' : '')}>
            <div className="step-num"><span>1</span></div>
            <div className="step-label">Food details</div>
          </div>
          <div className={'step-line ' + (step > 1 ? 'done' : '')} />
          <div className={'step-bullet ' + (step > 2 ? 'done' : step === 2 ? 'active' : '')}>
            <div className="step-num"><span>2</span></div>
            <div className="step-label">Pickup</div>
          </div>
          <div className={'step-line ' + (step > 2 ? 'done' : '')} />
          <div className={'step-bullet ' + (step === 3 ? 'active' : '')}>
            <div className="step-num"><span>3</span></div>
            <div className="step-label">Confirm</div>
          </div>
        </div>

        {step === 1 && (
          <div style={{ display: 'grid', gap: 16 }}>
            <div>
              <label className="field-label">What are you donating?</label>
              <input className="input" value={data.item} onChange={e => set('item', e.target.value)} />
            </div>
            <div>
              <label className="field-label">Category</label>
              <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                {['Bakery', 'Produce', 'Prepared', 'Dairy', 'Pantry'].map(c => (
                  <button key={c} className={'chip ' + (data.category === c ? 'chip-active' : '')} onClick={() => set('category', c)}>{c}</button>
                ))}
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px 1fr', gap: 12 }}>
              <div>
                <label className="field-label">Quantity</label>
                <input className="input" type="number" value={data.qty} onChange={e => set('qty', e.target.value)} />
              </div>
              <div>
                <label className="field-label">Unit</label>
                <select className="select" value={data.unit} onChange={e => set('unit', e.target.value)}>
                  <option>loaves</option><option>kg</option><option>portions</option><option>units</option><option>items</option>
                </select>
              </div>
              <div>
                <label className="field-label">Total weight (kg)</label>
                <input className="input" type="number" step="0.1" value={data.weight} onChange={e => set('weight', e.target.value)} />
              </div>
            </div>
            <div>
              <label className="field-label">Notes for recipients</label>
              <textarea className="textarea" value={data.notes} onChange={e => set('notes', e.target.value)} rows={3} />
            </div>
            <div className="row" style={{ justifyContent: 'flex-end', marginTop: 8 }}>
              <button className="btn btn-primary" onClick={() => setStep(2)}>Continue <I.ArrowRight size={14} /></button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div style={{ display: 'grid', gap: 16 }}>
            <div>
              <label className="field-label">Pickup location</label>
              <div style={{ position: 'relative' }}>
                <input className="input" value={data.location} onChange={e => set('location', e.target.value)} style={{ paddingLeft: 38 }} />
                <I.Pin size={14} style={{ position: 'absolute', left: 14, top: 13, color: 'var(--muted)' }} />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              <div>
                <label className="field-label">Pickup date</label>
                <select className="select" value={data.pickup_date} onChange={e => set('pickup_date', e.target.value)}>
                  <option>Today</option><option>Tomorrow</option><option>Day after</option>
                </select>
              </div>
              <div>
                <label className="field-label">Window starts</label>
                <input className="input" type="time" value={data.pickup_start} onChange={e => set('pickup_start', e.target.value)} />
              </div>
              <div>
                <label className="field-label">Window ends</label>
                <input className="input" type="time" value={data.pickup_end} onChange={e => set('pickup_end', e.target.value)} />
              </div>
            </div>
            <label className="row" style={{ background: 'var(--paper-2)', padding: 14, borderRadius: 10, gap: 10, alignItems: 'flex-start' }}>
              <input type="checkbox" checked={data.safety} onChange={e => set('safety', e.target.checked)} style={{ marginTop: 3 }} />
              <span style={{ fontSize: 13 }}>
                <strong>Food safety attestation.</strong>
                <span style={{ color: 'var(--muted)', display: 'block', marginTop: 2 }}>I attest this food is safe for human consumption and has been stored according to standard practices. This will be cryptographically signed.</span>
              </span>
            </label>
            <div className="row" style={{ justifyContent: 'space-between', marginTop: 8 }}>
              <button className="btn btn-ghost" onClick={() => setStep(1)}><I.ArrowLeft size={14} /> Back</button>
              <button className="btn btn-primary" onClick={() => setStep(3)}>Review <I.ArrowRight size={14} /></button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <div className="row" style={{ gap: 16, padding: 18, background: 'var(--paper-2)', borderRadius: 12, marginBottom: 16 }}>
              <div style={{ width: 64, height: 64, borderRadius: 12, background: 'var(--gold)', display: 'grid', placeItems: 'center', fontSize: 32 }}>🥖</div>
              <div style={{ flex: 1 }}>
                <div className="serif" style={{ fontSize: 20, lineHeight: 1.2 }}>{data.item}</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>{data.category} · {data.qty} {data.unit} · {data.weight} kg</div>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
              <div className="card card-padded" style={{ padding: 14 }}>
                <div style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Pickup</div>
                <div style={{ fontSize: 13, marginTop: 4 }}><strong>{data.pickup_date}</strong>, {data.pickup_start}–{data.pickup_end}</div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{data.location}</div>
              </div>
              <div className="card card-padded" style={{ padding: 14 }}>
                <div style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Estimated impact</div>
                <div className="serif" style={{ fontSize: 20, marginTop: 2 }}>~{Math.round(data.weight * 2.5)} meals</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>for ~{Math.round(data.weight * 0.8)} beneficiaries</div>
              </div>
            </div>
            <div className="card card-padded" style={{ background: 'var(--ink)', color: 'var(--paper)', borderColor: 'var(--ink)', padding: 16 }}>
              <div className="row" style={{ gap: 10, marginBottom: 8 }}>
                <I.Chain size={16} />
                <span style={{ fontFamily: 'DM Serif Display, serif', fontSize: 16 }}>What gets recorded on-chain</span>
              </div>
              <div style={{ fontSize: 12, color: 'rgba(245,237,224,0.7)', lineHeight: 1.6 }}>
                Item · quantity · weight · pickup window · location · your signed safety attestation · timestamp · donor identity hash. <span style={{ color: 'var(--gold)' }}>No PII of beneficiaries is ever stored.</span>
              </div>
            </div>
            {!onChainMode && (
              <div style={{ background: 'var(--paper-2)', borderRadius: 10, padding: 12, marginTop: 14, fontSize: 12, color: 'var(--muted)' }}>
                <I.Chain size={11} /> {chain.connected ? `Connected as ${chain.role} — only verified donors can list on-chain. Submitting in demo mode.` : 'Wallet not connected — submitting in demo mode. Connect a verified donor wallet to sign on-chain.'}
              </div>
            )}
            {err && <div style={{ background: 'rgba(214,90,49,0.1)', color: 'var(--terracotta-deep)', padding: 10, borderRadius: 8, fontSize: 12, marginTop: 12 }}>{err}</div>}
            <div className="row" style={{ justifyContent: 'space-between', marginTop: 18 }}>
              <button className="btn btn-ghost" onClick={() => setStep(2)}><I.ArrowLeft size={14} /> Back</button>
              <button className="btn btn-primary btn-lg" onClick={submit} disabled={posting}>
                {posting ? <>Signing & broadcasting…</> : <><I.Lock size={14} /> Sign & list on chain</>}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

window.CreatePage = CreatePage;

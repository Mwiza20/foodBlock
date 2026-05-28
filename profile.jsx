// FoodBridge — Profile (donor / charity / admin)

function ProfilePage({ role }) {
  const I = window.Icons;
  const data = {
    donor: {
      name: 'Mosi Bakery',
      tag: 'Bakery · Cairo Road, Lusaka',
      initials: 'MB',
      verified: true,
      stats: [
        { l: 'Donations', v: '47' },
        { l: 'Meals enabled', v: '1,182' },
        { l: 'Food saved', v: '287 kg' },
        { l: 'CO₂ avoided', v: '1.15 t' },
      ],
      blurb: 'Family-run bakery operating on Cairo Road since 2014. We bake fresh daily and donate end-of-day surplus to verified charities through FoodBridge.',
    },
    charity: {
      name: 'Cheshire Homes Society',
      tag: 'Charity · Kabwata · Verified since 2024',
      initials: 'CH',
      verified: true,
      stats: [
        { l: 'Beneficiaries', v: '184' },
        { l: 'Pickups', v: '92' },
        { l: 'Food received', v: '512 kg' },
        { l: 'On-time rate', v: '98%' },
      ],
      blurb: 'Cheshire Homes Society Zambia provides residential care for children with disabilities. We rely on FoodBridge donations to feed our 184 residents three times daily.',
    },
    admin: {
      name: 'Mwiza Tembo',
      tag: 'Network admin · FoodBridge Lusaka',
      initials: 'MT',
      verified: true,
      stats: [
        { l: 'Donors verified', v: '47' },
        { l: 'Charities verified', v: '23' },
        { l: 'Disputes resolved', v: '3' },
        { l: 'Network uptime', v: '99.97%' },
      ],
      blurb: 'Manages onboarding, verification, and chain governance for the FoodBridge Lusaka pilot. Multi-sig key holder for the foodbridge-channel.',
    },
  }[role];

  return (
    <div className="page">
      <div className="profile-cover">
        <div className="profile-cover-pattern" />
        <div className="chevron-band gold" style={{ position: 'absolute', bottom: 0, left: 0, right: 0 }} />
      </div>
      <div style={{ padding: '0 24px' }}>
        <div className="row" style={{ alignItems: 'flex-end', gap: 20, marginBottom: 18 }}>
          <div className="profile-avatar">{data.initials}</div>
          <div style={{ flex: 1, paddingBottom: 8 }}>
            <div className="row" style={{ gap: 10, marginBottom: 4 }}>
              <h1 className="serif" style={{ fontSize: 32, margin: 0, lineHeight: 1 }}>{data.name}</h1>
              {data.verified && <span className="verified-chip"><I.CheckCircle size={12} /> Verified</span>}
              <span className="badge badge-outline mono" style={{ fontSize: 10 }}>0x4f...{role === 'donor' ? 'donor' : role === 'charity' ? '4291' : 'admin'}</span>
            </div>
            <div style={{ color: 'var(--muted)', fontSize: 13 }}>{data.tag}</div>
          </div>
          <div className="row" style={{ gap: 8, paddingBottom: 8 }}>
            <button className="btn btn-secondary"><I.ExternalLink size={13} /> View on chain</button>
            <button className="btn btn-primary"><I.Settings size={13} /> Edit</button>
          </div>
        </div>

        <p style={{ color: 'var(--muted)', maxWidth: 720, marginBottom: 24, lineHeight: 1.6 }}>{data.blurb}</p>

        <div className="kpi-grid">
          {data.stats.map(s => (
            <div key={s.l} className="kpi">
              <div className="kpi-label">{s.l}</div>
              <div className="kpi-value">{s.v}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
          <div className="card card-padded">
            <div className="serif" style={{ fontSize: 20, marginBottom: 14 }}>Verifications</div>
            {[
              { l: 'Business registration', v: 'PACRA #' + (role === 'donor' ? '120/2014/0421' : '120/2018/0917'), ok: true },
              { l: 'Food safety license', v: 'LCC FS-' + (role === 'donor' ? '8821' : '4517'), ok: true },
              { l: 'Tax compliance (ZRA)', v: 'Up to date', ok: true },
              { l: 'On-chain identity', v: 'Ethereum address verified', ok: true },
            ].map(item => (
              <div key={item.l} className="row" style={{ padding: '10px 0', borderBottom: '1px solid var(--line)', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{item.l}</div>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>{item.v}</div>
                </div>
                <I.CheckCircle size={16} style={{ color: 'var(--emerald)' }} />
              </div>
            ))}
          </div>
          <div className="card card-padded">
            <div className="serif" style={{ fontSize: 20, marginBottom: 14 }}>Recent activity</div>
            {[
              { t: '14:32', a: 'Listed 42 loaves · Bakery', s: 'Bread loaves & pastries' },
              { t: 'Yesterday', a: 'Completed pickup', s: 'Maize meal — Lusaka Children\u2019s Home' },
              { t: '2d ago', a: 'Listed 76kg produce', s: 'Fresh produce mix' },
              { t: '3d ago', a: 'Verification renewed', s: 'Food safety license' },
            ].map((it, i) => (
              <div key={i} className="row" style={{ padding: '10px 0', borderBottom: i < 3 ? '1px solid var(--line)' : 'none', alignItems: 'flex-start' }}>
                <div className="mono" style={{ fontSize: 11, color: 'var(--muted)', width: 70, paddingTop: 2 }}>{it.t}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{it.a}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>{it.s}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

window.ProfilePage = ProfilePage;

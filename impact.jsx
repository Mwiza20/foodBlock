// FoodBridge — Impact Dashboard

function ImpactPage({ role }) {
  const I = window.Icons;
  const { IMPACT } = window.FB_DATA;
  const max = Math.max(...IMPACT.weekly_meals);

  return (
    <div className="page">
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 18 }}>
        <div>
          <h1 className="serif" style={{ fontSize: 32, margin: 0 }}>Impact dashboard</h1>
          <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 2 }}>Lusaka pilot · Year-to-date · last sync 2 min ago</div>
        </div>
        <div className="row" style={{ gap: 6 }}>
          {['7D', '30D', 'YTD', 'All'].map((p, i) => (
            <button key={p} className={'chip ' + (i === 2 ? 'chip-active' : '')}>{p}</button>
          ))}
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi">
          <div className="kpi-label">Meals saved</div>
          <div className="kpi-value">{IMPACT.meals.toLocaleString()}</div>
          <div className="kpi-delta">↑ 14.2% vs last month</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">People fed</div>
          <div className="kpi-value">{IMPACT.beneficiaries.toLocaleString()}</div>
          <div className="kpi-delta">+312 new beneficiaries</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Food rescued</div>
          <div className="kpi-value">{(IMPACT.kg_saved / 1000).toFixed(2)}<span style={{ fontSize: 20, color: 'var(--muted)' }}> t</span></div>
          <div className="kpi-delta">↑ 9.7%</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">CO₂e avoided</div>
          <div className="kpi-value">{(IMPACT.co2_avoided / 1000).toFixed(1)}<span style={{ fontSize: 20, color: 'var(--muted)' }}> t</span></div>
          <div className="kpi-delta"><I.Leaf size={11} /> equivalent to 5.4 yrs of driving</div>
        </div>
      </div>

      <div className="dash-grid">
        {/* Bar chart */}
        <div className="card card-padded">
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 18 }}>
            <div>
              <div className="serif" style={{ fontSize: 22 }}>Meals delivered, this week</div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>Across all donors and charities</div>
            </div>
            <div className="serif" style={{ fontSize: 32, color: 'var(--terracotta)' }}>
              {IMPACT.weekly_meals.reduce((a, b) => a + b, 0).toLocaleString()}
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 10, alignItems: 'end', height: 220, padding: '0 0 24px', position: 'relative' }}>
            {IMPACT.weekly_meals.map((v, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', position: 'relative' }}>
                <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 6, fontWeight: 600 }}>{v.toLocaleString()}</div>
                <div style={{ width: '100%', height: (v / max * 100) + '%', background: i === 6 ? 'var(--terracotta)' : 'var(--copper)', borderRadius: '6px 6px 0 0', position: 'relative' }}>
                  {i === 6 && <div style={{ position: 'absolute', top: -22, left: '50%', transform: 'translateX(-50%)', background: 'var(--ink)', color: 'var(--paper)', fontSize: 10, padding: '2px 8px', borderRadius: 4, whiteSpace: 'nowrap' }}>Today</div>}
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 6, fontWeight: 500 }}>{IMPACT.weekly_labels[i]}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Donut by category */}
        <div className="card card-padded">
          <div className="serif" style={{ fontSize: 20, marginBottom: 14 }}>By category</div>
          <svg viewBox="0 0 100 100" style={{ width: '100%', maxWidth: 200, margin: '0 auto', display: 'block' }}>
            {(() => {
              let acc = 0;
              return IMPACT.by_category.map((c) => {
                const start = acc; acc += c.pct;
                const a1 = (start / 100) * 2 * Math.PI - Math.PI / 2;
                const a2 = (acc / 100) * 2 * Math.PI - Math.PI / 2;
                const x1 = 50 + 40 * Math.cos(a1), y1 = 50 + 40 * Math.sin(a1);
                const x2 = 50 + 40 * Math.cos(a2), y2 = 50 + 40 * Math.sin(a2);
                const large = c.pct > 50 ? 1 : 0;
                return <path key={c.name} d={`M 50 50 L ${x1} ${y1} A 40 40 0 ${large} 1 ${x2} ${y2} Z`} fill={c.color} stroke="var(--paper)" strokeWidth="1" />;
              });
            })()}
            <circle cx="50" cy="50" r="22" fill="var(--paper)" />
            <text x="50" y="48" textAnchor="middle" fontFamily="DM Serif Display" fontSize="11" fill="var(--ink)">{IMPACT.kg_saved}</text>
            <text x="50" y="58" textAnchor="middle" fontFamily="Inter" fontSize="5" fill="var(--muted)">KG TOTAL</text>
          </svg>
          <div style={{ marginTop: 14, display: 'grid', gap: 8 }}>
            {IMPACT.by_category.map(c => (
              <div key={c.name} className="row" style={{ justifyContent: 'space-between', fontSize: 13 }}>
                <div className="row" style={{ gap: 8 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 3, background: c.color }} />
                  <span>{c.name}</span>
                </div>
                <span className="mono" style={{ color: 'var(--muted)', fontSize: 12 }}>{c.pct}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, marginTop: 18 }}>
        <div className="card card-padded">
          <div className="serif" style={{ fontSize: 20, marginBottom: 14 }}>Top donors this month</div>
          {[
            { n: 'Shoprite Manda Hill', kg: 412, m: 1030 },
            { n: 'Game Stores', kg: 318, m: 795 },
            { n: 'Mosi Bakery', kg: 287, m: 717 },
            { n: 'Pick n Pay Kabulonga', kg: 219, m: 547 },
          ].map((d, i) => (
            <div key={d.n} className="row" style={{ padding: '10px 0', borderBottom: i < 3 ? '1px solid var(--line)' : 'none' }}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: 'var(--paper-2)', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 12, color: 'var(--muted)' }}>{i + 1}</div>
              <div style={{ flex: 1, marginLeft: 12 }}>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{d.n}</div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>{d.kg} kg · {d.m.toLocaleString()} meals</div>
              </div>
              <div style={{ width: 100, height: 6, background: 'var(--paper-2)', borderRadius: 999, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: (d.kg / 412 * 100) + '%', background: 'var(--terracotta)' }} />
              </div>
            </div>
          ))}
        </div>
        <div className="card card-padded">
          <div className="serif" style={{ fontSize: 20, marginBottom: 14 }}>Charities reached</div>
          {window.FB_DATA.CHARITIES.map((c, i) => (
            <div key={c.name} className="row" style={{ padding: '10px 0', borderBottom: i < 4 ? '1px solid var(--line)' : 'none' }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--emerald)', color: 'var(--paper)', display: 'grid', placeItems: 'center', fontSize: 11, fontWeight: 700 }}>{c.name.split(' ').map(s => s[0]).slice(0, 2).join('')}</div>
              <div style={{ flex: 1, marginLeft: 12 }}>
                <div className="row" style={{ gap: 6 }}>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{c.name}</span>
                  {c.verified && <I.CheckCircle size={11} style={{ color: 'var(--emerald)' }} />}
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>{c.area} · {c.beneficiaries} beneficiaries</div>
              </div>
              <span style={{ fontSize: 12, color: 'var(--muted)' }}>{42 - i * 5} pickups</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

window.ImpactPage = ImpactPage;

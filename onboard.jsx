// FoodBridge — Onboarding / Sign-in

function OnboardPage({ onComplete }) {
  const I = window.Icons;
  const [step, setStep] = React.useState('signin'); // signin | role | done

  return (
    <div className="onboard-shell">
      <div className="onboard-art">
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div className="row" style={{ gap: 12 }}>
            <div className="sidebar-brand-mark" style={{ width: 48, height: 48, fontSize: 28 }}>F</div>
            <div>
              <div className="serif" style={{ fontSize: 28, color: 'var(--paper)' }}>FoodBridge</div>
              <div style={{ fontSize: 12, color: 'rgba(245,237,224,0.6)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Lusaka pilot · 2026</div>
            </div>
          </div>
        </div>

        <div style={{ position: 'relative', zIndex: 1 }}>
          <h1 className="serif" style={{ fontSize: 56, lineHeight: 1.05, margin: 0, color: 'var(--paper)' }}>
            Connecting<br />surplus to<br /><span style={{ color: 'var(--gold)', fontStyle: 'italic' }}>sustenance.</span>
          </h1>
          <p style={{ color: 'rgba(245,237,224,0.75)', fontSize: 16, maxWidth: 420, lineHeight: 1.5, marginTop: 18 }}>
            Lusaka\u2019s first blockchain-traceable food redistribution network. Every loaf, every claim, every meal — recorded immutably so donors know exactly where their food goes.
          </p>
        </div>

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div className="chevron-band" style={{ marginBottom: 18, opacity: 0.5 }} />
          <div className="row" style={{ gap: 32, color: 'rgba(245,237,224,0.7)', fontSize: 12 }}>
            <div><div className="serif" style={{ fontSize: 22, color: 'var(--gold)' }}>18.4k</div>meals saved</div>
            <div><div className="serif" style={{ fontSize: 22, color: 'var(--gold)' }}>4.2k</div>people fed</div>
            <div><div className="serif" style={{ fontSize: 22, color: 'var(--gold)' }}>47</div>donor partners</div>
            <div><div className="serif" style={{ fontSize: 22, color: 'var(--gold)' }}>23</div>charities</div>
          </div>
        </div>
      </div>

      <div className="onboard-form-wrap">
        <div className="onboard-form">
          {step === 'signin' && (
            <>
              <div style={{ fontSize: 12, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.12em', fontWeight: 600, marginBottom: 8 }}>Sign in</div>
              <h2 className="serif" style={{ fontSize: 32, margin: '0 0 8px', lineHeight: 1.1 }}>Welcome back.</h2>
              <p style={{ color: 'var(--muted)', marginBottom: 24 }}>Sign in to your verified FoodBridge account.</p>

              <div style={{ display: 'grid', gap: 12 }}>
                <div>
                  <label className="field-label">Email</label>
                  <input className="input" defaultValue="hello@mosibakery.zm" />
                </div>
                <div>
                  <label className="field-label">Password</label>
                  <input className="input" type="password" defaultValue="••••••••••" />
                </div>
                <button className="btn btn-primary btn-lg" style={{ justifyContent: 'center', marginTop: 6 }} onClick={() => setStep('role')}>
                  <I.Lock size={14} /> Sign in & verify identity
                </button>
                <div style={{ position: 'relative', textAlign: 'center', margin: '8px 0', color: 'var(--muted)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  <span style={{ background: 'var(--paper)', padding: '0 12px', position: 'relative', zIndex: 1 }}>or continue with</span>
                  <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: 1, background: 'var(--line)' }} />
                </div>
                <button className="btn btn-secondary" style={{ justifyContent: 'center' }}>MetaMask wallet</button>
                <div style={{ textAlign: 'center', fontSize: 13, color: 'var(--muted)', marginTop: 10 }}>
                  New here? <a href="#" style={{ color: 'var(--terracotta-deep)', fontWeight: 600 }} onClick={e => { e.preventDefault(); setStep('role'); }}>Apply for verification</a>
                </div>
              </div>
            </>
          )}

          {step === 'role' && (
            <>
              <button className="btn btn-ghost btn-sm" onClick={() => setStep('signin')} style={{ marginBottom: 12, paddingLeft: 0 }}><I.ArrowLeft size={12} /> Back</button>
              <h2 className="serif" style={{ fontSize: 30, margin: '0 0 6px', lineHeight: 1.1 }}>Choose how you\u2019ll join.</h2>
              <p style={{ color: 'var(--muted)', marginBottom: 22 }}>You can switch roles anytime from the sidebar.</p>

              <div style={{ display: 'grid', gap: 10 }}>
                {[
                  { id: 'donor', t: 'I\u2019m a food donor', s: 'Restaurant, supermarket, bakery, hotel — list surplus food.', icon: 'Building' },
                  { id: 'charity', t: 'I\u2019m a charity', s: 'Browse and claim verified surplus for our beneficiaries.', icon: 'Heart' },
                  { id: 'admin', t: 'Network observer', s: 'Audit the public ledger and see Lusaka-wide impact.', icon: 'Shield' },
                ].map(r => {
                  const Ic = I[r.icon];
                  return (
                    <button key={r.id} className="card" onClick={() => onComplete(r.id)} style={{ textAlign: 'left', cursor: 'pointer', padding: 16, background: 'var(--paper)', border: '1px solid var(--line)', display: 'flex', gap: 14, alignItems: 'center' }}>
                      <div style={{ width: 44, height: 44, borderRadius: 10, background: 'var(--paper-2)', display: 'grid', placeItems: 'center' }}>
                        <Ic size={20} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{r.t}</div>
                        <div style={{ fontSize: 12, color: 'var(--muted)' }}>{r.s}</div>
                      </div>
                      <I.ArrowRight size={16} style={{ color: 'var(--muted)' }} />
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

window.OnboardPage = OnboardPage;

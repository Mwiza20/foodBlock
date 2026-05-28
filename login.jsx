// FoodBridge — Login screen
// Gates the whole app until the user authenticates against the backend
// with one of the three demo credentials (admin / donor / charity).

function LoginPage({ onAuthed }) {
  const I = window.Icons;
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState(null);

  const demoAccounts = [
    { role: "admin", username: "admin", password: "admin123", label: "Network admin", blurb: "Verify donors & charities, audit ledger" },
    { role: "donor", username: "donor", password: "donor123", label: "Donor (Mosi Bakery)", blurb: "List surplus food, track pickups" },
    { role: "charity", username: "charity", password: "charity123", label: "Charity (Cheshire Homes)", blurb: "Browse available food, claim pickups" },
  ];

  async function submit(e) {
    e && e.preventDefault && e.preventDefault();
    if (!username || !password) {
      setError("Please enter both username and password");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await window.FB_API.login(username.trim(), password);
      onAuthed && onAuthed(result);
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setBusy(false);
    }
  }

  function autofill(acc) {
    setUsername(acc.username);
    setPassword(acc.password);
    setError(null);
  }

  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "var(--paper-2)", padding: 24 }}>
      <div style={{ width: "100%", maxWidth: 880, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0, borderRadius: 18, overflow: "hidden", boxShadow: "0 24px 60px rgba(0,0,0,0.12)", background: "var(--paper)" }}>
        {/* Left — brand */}
        <div style={{ background: "var(--ink)", color: "var(--paper)", padding: "40px 32px", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: 520 }}>
          <div>
            <div className="row" style={{ gap: 10, alignItems: "center" }}>
              <div style={{ width: 36, height: 36, borderRadius: 9, background: "var(--terracotta)", color: "var(--paper)", display: "grid", placeItems: "center", fontFamily: "DM Serif Display, serif", fontSize: 20 }}>F</div>
              <div className="serif" style={{ fontSize: 22 }}>FoodBridge</div>
            </div>
            <div style={{ fontSize: 12, opacity: 0.6, marginTop: 4, letterSpacing: "0.08em", textTransform: "uppercase" }}>Lusaka pilot</div>

            <div className="serif" style={{ fontSize: 32, lineHeight: 1.15, marginTop: 36 }}>
              Surplus food, redistributed with a public audit trail.
            </div>
            <div style={{ fontSize: 14, opacity: 0.75, marginTop: 16, lineHeight: 1.5 }}>
              Sign in with the role you've been issued. Each role sees only the tabs and controls it needs — donors list, charities claim, admins verify and audit.
            </div>
          </div>

          <div style={{ fontSize: 11, opacity: 0.5, marginTop: 24 }}>© FoodBridge Network · Local pilot build</div>
        </div>

        {/* Right — form */}
        <div style={{ padding: "40px 36px" }}>
          <div className="serif" style={{ fontSize: 26, marginBottom: 4 }}>Sign in</div>
          <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 22 }}>Use one of the issued credentials below.</div>

          <form onSubmit={submit}>
            <label style={{ display: "block", fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 600, color: "var(--muted)", marginBottom: 6 }}>Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoFocus
              disabled={busy}
              placeholder="admin / donor / charity"
              style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid var(--line)", fontSize: 14, marginBottom: 14, background: "var(--paper)" }}
            />

            <label style={{ display: "block", fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 600, color: "var(--muted)", marginBottom: 6 }}>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              disabled={busy}
              placeholder="••••••••"
              style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid var(--line)", fontSize: 14, marginBottom: 14, background: "var(--paper)" }}
            />

            {error && (
              <div style={{ padding: "8px 10px", background: "rgba(214,90,49,0.1)", border: "1px solid rgba(214,90,49,0.3)", borderRadius: 8, fontSize: 12, color: "var(--terracotta-deep, #8b3a1c)", marginBottom: 12 }}>
                {error}
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={busy} style={{ width: "100%", justifyContent: "center", padding: "11px 12px" }}>
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <div style={{ marginTop: 22, paddingTop: 16, borderTop: "1px solid var(--line)" }}>
            <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 600, color: "var(--muted)", marginBottom: 8 }}>Demo accounts (click to fill)</div>
            <div style={{ display: "grid", gap: 6 }}>
              {demoAccounts.map((a) => (
                <button
                  key={a.role}
                  type="button"
                  onClick={() => autofill(a)}
                  disabled={busy}
                  style={{ textAlign: "left", padding: "8px 10px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--paper)", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, textTransform: "capitalize" }}>{a.role} · {a.label}</div>
                    <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>{a.blurb}</div>
                  </div>
                  <code style={{ fontSize: 11, color: "var(--muted)", whiteSpace: "nowrap" }}>{a.username} / {a.password}</code>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

window.LoginPage = LoginPage;

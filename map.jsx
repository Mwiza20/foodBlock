// FoodBridge — Live Map (Leaflet + OpenStreetMap)

const LUSAKA_CENTER = [-15.4067, 28.3208];

const DONOR_COORDS = {
  'Mosi Bakery': [-15.4196, 28.2873],            // Cairo Road
  'Shoprite Manda Hill': [-15.3970, 28.3115],    // Manda Hill
  'Protea Hotel Lusaka': [-15.4015, 28.3252],    // Arcades
  'Pick n Pay Kabulonga': [-15.4118, 28.3433],   // Kabulonga
  'Sugarbush Café': [-15.4173, 28.3568],         // Kalingalinga
  'Game Stores': [-15.3937, 28.3253],            // East Park Mall
};

const CHARITY_COORDS = {
  'Cheshire Homes Society': [-15.4521, 28.3015],   // Kabwata
  'Lusaka Children’s Home': [-15.4112, 28.3142], // Northmead
  'Mthunzi Centre': [-15.5007, 28.1023],            // Lusaka West
  'House of Moses': [-15.3998, 28.3186],            // Chudleigh
  'Bwafwano Care Group': [-15.3186, 28.3094],       // Chazanga
};

const STATUS_COLOR = {
  available: '#d65a31',
  matched: '#2d5a3d',
  completed: '#b87333',
};

function MapPage({ setPage, setActiveListing, role }) {
  const I = window.Icons;
  const { LISTINGS, CHARITIES } = window.FB_DATA;
  const [selected, setSelected] = React.useState(LISTINGS[0]);
  const containerRef = React.useRef(null);
  const mapRef = React.useRef(null);
  const listingLayerRef = React.useRef(null);
  const charityLayerRef = React.useRef(null);

  // Init map once
  React.useEffect(() => {
    if (!containerRef.current || !window.L) return;
    if (mapRef.current) return;

    const L = window.L;
    const map = L.map(containerRef.current, {
      zoomControl: true,
      scrollWheelZoom: true,
    }).setView(LUSAKA_CENTER, 12);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    listingLayerRef.current = L.layerGroup().addTo(map);
    charityLayerRef.current = L.layerGroup().addTo(map);

    mapRef.current = map;

    // Fix sizing when laid out inside a flex/grid
    setTimeout(() => map.invalidateSize(), 60);

    return () => {
      map.remove();
      mapRef.current = null;
      listingLayerRef.current = null;
      charityLayerRef.current = null;
    };
  }, []);

  // Charity markers (only relevant when not in pure-donor mode)
  React.useEffect(() => {
    if (!mapRef.current || !charityLayerRef.current || !window.L) return;
    const L = window.L;
    charityLayerRef.current.clearLayers();

    if (role === 'donor') return; // donors don't need to see every charity pin

    CHARITIES.forEach((c) => {
      const ll = CHARITY_COORDS[c.name];
      if (!ll) return;
      const icon = L.divIcon({
        className: 'fb-charity-marker',
        html:
          `<div style="background:#1a1a1a;color:#fff;border-radius:999px;width:24px;height:24px;` +
          `display:grid;place-items:center;font-size:12px;border:2px solid #fff;` +
          `box-shadow:0 2px 6px rgba(0,0,0,0.35)">♥</div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });
      L.marker(ll, { icon })
        .addTo(charityLayerRef.current)
        .bindPopup(`<strong>${c.name}</strong><br/>${c.area} · ${c.beneficiaries} beneficiaries`);
    });
  }, [role, CHARITIES]);

  // Listing markers
  React.useEffect(() => {
    if (!mapRef.current || !listingLayerRef.current || !window.L) return;
    const L = window.L;
    listingLayerRef.current.clearLayers();

    // Charities only need to see what they can claim
    const visible = role === 'charity' ? LISTINGS.filter(l => l.status === 'available') : LISTINGS;

    visible.forEach((l) => {
      const ll = DONOR_COORDS[l.donor];
      if (!ll) return;
      const color = STATUS_COLOR[l.status] || '#d65a31';
      const html =
        `<div style="position:relative;width:36px;height:36px;cursor:pointer">` +
          (l.status === 'available'
            ? `<div style="position:absolute;inset:-6px;border-radius:50%;background:${color};opacity:0.25;animation:fbPulse 1.6s infinite"></div>`
            : '') +
          `<div style="position:absolute;inset:0;background:${color};color:#fff;` +
          `border-radius:50%;display:grid;place-items:center;font-size:18px;` +
          `border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.4)">${l.image}</div>` +
        `</div>`;
      const icon = L.divIcon({
        className: 'fb-listing-marker',
        html,
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      });
      const m = L.marker(ll, { icon }).addTo(listingLayerRef.current);
      m.on('click', () => setSelected(l));
      m.bindPopup(
        `<strong>${l.item}</strong><br/>${l.donor}<br/>${l.qty} ${l.unit} · ${l.expiry}`
      );
    });
  }, [role, LISTINGS]);

  const subtitle =
    role === 'donor'
      ? `${LISTINGS.filter(l => l.donor === 'Mosi Bakery').length} of yours · ${LISTINGS.length} on the network`
      : role === 'charity'
        ? `${LISTINGS.filter(l => l.status === 'available').length} available pickups near you`
        : `${LISTINGS.length} active listings · ${CHARITIES.length} verified charities`;

  return (
    <div className="page">
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 16 }}>
        <div>
          <h1 className="serif" style={{ fontSize: 32, margin: 0 }}>Live map</h1>
          <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 2 }}>Greater Lusaka · {subtitle}</div>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <span className="row" style={{ gap: 6, fontSize: 12 }}><span style={{ width: 10, height: 10, borderRadius: '50%', background: STATUS_COLOR.available }}></span> Available</span>
          <span className="row" style={{ gap: 6, fontSize: 12 }}><span style={{ width: 10, height: 10, borderRadius: '50%', background: STATUS_COLOR.matched }}></span> Matched</span>
          <span className="row" style={{ gap: 6, fontSize: 12 }}><span style={{ width: 10, height: 10, borderRadius: '50%', background: STATUS_COLOR.completed, opacity: 0.7 }}></span> Completed</span>
          {role !== 'donor' && (
            <span className="row" style={{ gap: 6, fontSize: 12 }}><span style={{ width: 10, height: 10, borderRadius: '50%', background: '#1a1a1a' }}></span> Charity</span>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 18 }}>
        <div className="map-canvas" style={{ padding: 0 }}>
          <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
        </div>

        {/* Side panel */}
        <div className="card card-padded" style={{ alignSelf: 'start' }}>
          {selected && (
            <>
              <div style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600, marginBottom: 6 }}>
                Selected listing · {selected.id}
              </div>
              <div className="serif" style={{ fontSize: 22, lineHeight: 1.15, marginBottom: 4 }}>{selected.item}</div>
              <div style={{ fontSize: 13, color: 'var(--muted)' }}>{selected.donor}</div>

              <div style={{ height: 100, borderRadius: 10, background: selected.bg, display: 'grid', placeItems: 'center', margin: '14px 0', fontSize: 56 }}>
                {selected.image}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 12 }}>
                <div><div style={{ color: 'var(--muted)' }}>Quantity</div><div style={{ fontWeight: 600 }}>{selected.qty} {selected.unit}</div></div>
                <div><div style={{ color: 'var(--muted)' }}>Distance</div><div style={{ fontWeight: 600 }}>{selected.distance} km</div></div>
                <div><div style={{ color: 'var(--muted)' }}>Pickup by</div><div style={{ fontWeight: 600 }}>{selected.expiry}</div></div>
                <div><div style={{ color: 'var(--muted)' }}>Status</div><div style={{ fontWeight: 600, textTransform: 'capitalize' }}>{selected.status}</div></div>
              </div>

              <button
                className="btn btn-primary"
                style={{ width: '100%', justifyContent: 'center', marginTop: 14 }}
                onClick={() => {
                  setActiveListing(selected);
                  setPage('detail');
                  const ll = DONOR_COORDS[selected.donor];
                  if (ll && mapRef.current) mapRef.current.flyTo(ll, 15, { duration: 0.6 });
                }}
              >
                Open listing <I.ArrowRight size={13} />
              </button>
            </>
          )}
          {role !== 'charity' && (
            <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--line)' }}>
              <div style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600, marginBottom: 8 }}>Auto-match suggestions</div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 10 }}>Engine ranks by distance, capacity match, and food category preference.</div>
              {CHARITIES.slice(0, 3).map((c, i) => (
                <div key={c.name} className="row" style={{ padding: '8px 0', borderBottom: i < 2 ? '1px solid var(--line)' : 'none', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{c.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{c.area} · {c.beneficiaries} beneficiaries</div>
                  </div>
                  <span className="badge badge-emerald">{(95 - i * 7)}% match</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Pulse animation for available listing pins
if (!document.getElementById('fb-map-pulse-style')) {
  const s = document.createElement('style');
  s.id = 'fb-map-pulse-style';
  s.textContent = `@keyframes fbPulse { 0% { transform: scale(1); opacity: 0.5 } 70% { transform: scale(1.6); opacity: 0 } 100% { transform: scale(1.6); opacity: 0 } }
.leaflet-container { font-family: inherit; }`;
  document.head.appendChild(s);
}

window.MapPage = MapPage;

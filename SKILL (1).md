# FoodBridge — Design & Build Skill

A skill brief for building or extending **FoodBridge**, a blockchain-traceable food redistribution platform piloted in Lusaka, Zambia. Use this as the source of truth when generating new screens, components, slides, or marketing material for the project.

---

## 1. Product in one paragraph

FoodBridge connects food **donors** (bakeries, supermarkets, restaurants, hotels) with verified **charities** in Lusaka. Every listing, claim, and completion is recorded immutably on **Hyperledger Fabric** (channel: `foodbridge-channel`, chaincode: `donation-chaincode v2.1`). A third **admin/observer** role audits the public ledger. The product surface is a web dashboard (desktop, 1440px design width).

## 2. Audience

Final-year project showcase / defense. Tone is confident, humanitarian, technically credible. Avoid corporate fintech slickness; lean warm and grounded.

## 3. Visual system

### Palette (locked — do not invent new colors)
| Token | Hex | Usage |
|---|---|---|
| `--ink` | `#1a1410` | Primary dark, sidebar, ledger blocks |
| `--ink-2` | `#2a2018` | Hover on dark |
| `--paper` | `#f5ede0` | Main background (warm cream) |
| `--paper-2` | `#ebe0cd` | Inset surfaces, chips |
| `--paper-3` | `#e0d2b9` | Hover on chips |
| `--line` | `#d4c4a8` | Hairline borders |
| `--terracotta` | `#d65a31` | Primary CTA, urgent badges |
| `--terracotta-deep` | `#b8431f` | CTA hover, urgent text |
| `--copper` | `#b87333` | Donor type accent, chain spine |
| `--gold` | `#e8b54a` | Hero numerals, highlight |
| `--emerald` | `#2d5a3d` | Success, verified, eco metrics |
| `--rust` | `#8b3a1c` | Tertiary accent |
| `--muted` | `#6b5b47` | Body secondary text |

Tweak presets: Sunset (default), Emerald, Copper, Rust, Indigo.

### Typography
- **DM Serif Display** — headlines, KPI numerals, hero text (use `.serif` class)
- **Inter** — all UI text, body, labels (default body font)
- **JetBrains Mono** — tx hashes, block numbers, addresses, timestamps (`.mono` class)

Sizes: H1 32–56px, H2 22–32px, body 13–14px, micro labels 10–11px uppercase with `letter-spacing: 0.08em`.

### Motifs
- **Chitenge chevron band** (`.chevron-band`, `.chevron-band.gold`) — used as section dividers and footer accents. Do not overuse; max once per screen.
- **Chain spine** (`.chain-spine` + `.chain-node`) — vertical dotted copper line with circular nodes for ledger lists.
- **Map pulse** — pulsing circles on available listings only.
- **No emoji as iconography** outside of food-thumbnail backgrounds (🥖🥬🍲🥚🥪🌾 are intentional placeholders for product photography).

### Iconography
Custom inline SVG set in `icons.jsx`. 1.5px stroke, `currentColor`, rounded line caps. Available: Home, List, Plus, Map, Chain, Chart, User, Building, Bell, Search, Filter, Clock, Pin, Check, CheckCircle, Shield, ArrowRight/Left/Up, Leaf, Box, Settings, X, ExternalLink, Copy, Truck, Heart, Users, Star, Lock, Hash, Zap.

## 4. Layout system

- **Shell**: 240px fixed sidebar (`var(--ink)` background) + fluid main area
- **Page padding**: 24px 32px default; 16/24 in compact density; 32/40 in cozy
- **Card radius**: 10px (`--radius`), 16px (`--radius-lg`), 24px (`--radius-xl`)
- **Hero pattern**: dark `var(--ink)` background with radial terracotta + gold glows; right-aligned 2×2 stat grid
- **Topbar**: only on inner pages; home has its own hero
- **Sticky aside**: detail page right column uses `position: sticky; top: 100px`

## 5. Content rules (Lusaka context — keep canonical)

### Donor partners (real Lusaka businesses, never invent new ones unless asked)
Mosi Bakery, Shoprite Manda Hill, Protea Hotel Lusaka, Pick n Pay Kabulonga, Sugarbush Café, Game Stores.

### Verified charities (canonical)
Cheshire Homes Society (Kabwata, 184 beneficiaries), Lusaka Children's Home (Northmead, 96), Mthunzi Centre (Lusaka West, 220), House of Moses (Chudleigh, 64), Bwafwano Care Group (Chazanga, 312).

### Locations (use real Lusaka areas)
Cairo Road, Manda Hill, Arcades, Kabulonga, Kalingalinga, East Park Mall, Kabwata, Northmead, Lusaka West, Chudleigh, Chazanga.

### Numbers (canonical, update only in `data.jsx`)
- 47 active donors, 23 charities, 4,206 people fed, 18,472 meals saved, 6,193 kg rescued, 24,772 kg CO₂e avoided.
- Latest block: #184,247. Average block time: 1.8s. 8 validating peers. Chain integrity: 100%.

### Tx hashes
Format: `0x` + 4 hex + `...` + 4 hex for short form; full 32-char hex when shown in detail/ledger. Use JetBrains Mono.

## 6. Component conventions

| Need | Use |
|---|---|
| Primary action | `<button class="btn btn-primary">` |
| Secondary action | `.btn.btn-secondary` |
| Dark CTA | `.btn.btn-dark` |
| Pickup/eco success | `.btn.btn-emerald` |
| Status badges | `.badge.badge-emerald` (available), `.badge.badge-gold` (matched), `.badge.badge-outline` (completed), `.badge.badge-terra` (urgent) |
| Verified chip | `.verified-chip` with `<I.CheckCircle size={12} />` |
| Tx hash inline | `.tx-hash` (small) or `.mono` (raw) |
| Filter chip row | `.chip` + `.chip-active` toggle |

## 7. Blockchain visibility (Tweak)

Three modes via the Tweaks panel — respect the `blockchainViz` prop on all listing/detail components:
- `subtle` — hide tx-hash badges on listing thumbnails; keep ledger page intact
- `featured` (default) — tx hash badge on thumb, full receipt block on detail
- `front` — same as featured (reserved for future amplification)

## 8. File map

```
FoodBridge.html        ← main entry, loads all JSX
FoodBridge-print.html  ← print/PPTX export rig — renders every screen stacked
styles.css             ← tokens + shell + buttons + cards + badges + density
styles2.css            ← page-specific (hero, listings, detail, ledger, map, dashboard, profile, onboard)
data.jsx               ← canonical sample data (LISTINGS, CHARITIES, LEDGER, IMPACT)
icons.jsx              ← inline SVG icon set
tweaks-panel.jsx       ← starter component (do not edit)
sidebar.jsx            ← nav with role switcher
home.jsx               ← hero + listings feed + ListingCard
detail.jsx             ← listing detail + 4-stage claim flow
create.jsx             ← 3-step new donation form
map.jsx                ← live Lusaka map with pins
ledger.jsx             ← blockchain ledger view
impact.jsx             ← KPI dashboard with charts
profile.jsx            ← donor/charity/admin profile (data-driven by role)
onboard.jsx            ← sign-in + role selection
app.jsx                ← shell + routing + Tweaks wiring
```

## 9. Adding a new screen

1. Create `<name>.jsx`, define a component, attach via `window.<Name>Page = ...`
2. Add the route entry in `app.jsx` (the page-switch block)
3. Add a nav item in `sidebar.jsx` under the appropriate role's `navByRole`
4. Register the page title + sub in `app.jsx`'s `titles` map
5. Add the `<script type="text/babel" src="...">` line to **both** `FoodBridge.html` and `FoodBridge-print.html`

## 10. Anti-patterns (don't do)

- Don't use Tailwind, inline gradients on cards, or shadow-heavy "fintech" looks
- Don't invent new charities/donors — use the canonical list
- Don't replace serif headlines with sans
- Don't add stock photography; use the colored thumbnail blocks with food emoji
- Don't show full PII (beneficiary names, phone numbers) — chain stores hashes only
- Don't use `scrollIntoView`
- Don't add "filler" sections to pad screens — every block earns its place

## 11. Export rigs

- **PDF**: open `FoodBridge-print.html`, Cmd/Ctrl+P → Save as PDF → Landscape → margins None → Background graphics ON
- **PPTX (editable)**: export `FoodBridge-print.html` as PPTX with width 1440 × height 1024; pages are pre-stacked as `.print-page` siblings
- **Print canvas**: 1440×1024 per page (landscape, ~16:10) — matches design width

---

*Last updated for the Lusaka pilot showcase. Project: FOOD-BLOCKCHAIN.*

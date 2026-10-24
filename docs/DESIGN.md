---
name: Kinetic Technical
colors:
  surface: '#131315'
  surface-dim: '#131315'
  surface-bright: '#39393b'
  surface-container-lowest: '#0e0e10'
  surface-container-low: '#1c1b1d'
  surface-container: '#201f21'
  surface-container-high: '#2a2a2c'
  surface-container-highest: '#353437'
  on-surface: '#e5e1e4'
  on-surface-variant: '#c3c5d9'
  inverse-surface: '#e5e1e4'
  inverse-on-surface: '#313032'
  outline: '#8d90a2'
  outline-variant: '#434656'
  surface-tint: '#b7c4ff'
  primary: '#b7c4ff'
  on-primary: '#002780'
  primary-container: '#1b59f8'
  on-primary-container: '#e6e9ff'
  inverse-primary: '#004dea'
  secondary: '#c6c6c7'
  on-secondary: '#2f3131'
  secondary-container: '#454747'
  on-secondary-container: '#b4b5b5'
  tertiary: '#c4c6d0'
  on-tertiary: '#2d3038'
  tertiary-container: '#666972'
  on-tertiary-container: '#e8e9f4'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#dce1ff'
  primary-fixed-dim: '#b7c4ff'
  on-primary-fixed: '#001551'
  on-primary-fixed-variant: '#0039b3'
  secondary-fixed: '#e2e2e2'
  secondary-fixed-dim: '#c6c6c7'
  on-secondary-fixed: '#1a1c1c'
  on-secondary-fixed-variant: '#454747'
  tertiary-fixed: '#e0e2ed'
  tertiary-fixed-dim: '#c4c6d0'
  on-tertiary-fixed: '#181b23'
  on-tertiary-fixed-variant: '#44474f'
  background: '#131315'
  on-background: '#e5e1e4'
  surface-variant: '#353437'
typography:
  display-hero:
    fontFamily: Oswald
    fontSize: 80px
    fontWeight: '700'
    lineHeight: 84px
    letterSpacing: -0.02em
  display-hero-mobile:
    fontFamily: Oswald
    fontSize: 44px
    fontWeight: '700'
    lineHeight: 48px
    letterSpacing: -0.01em
  headline-xl:
    fontFamily: Oswald
    fontSize: 48px
    fontWeight: '600'
    lineHeight: 52px
    letterSpacing: -0.01em
  headline-xl-mobile:
    fontFamily: Oswald
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 36px
    letterSpacing: 0em
  headline-lg:
    fontFamily: Oswald
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 36px
    letterSpacing: 0em
  headline-md:
    fontFamily: Oswald
    fontSize: 24px
    fontWeight: '500'
    lineHeight: 28px
    letterSpacing: 0.02em
  headline-sm:
    fontFamily: Oswald
    fontSize: 20px
    fontWeight: '500'
    lineHeight: 24px
    letterSpacing: 0.02em
  title-editorial:
    fontFamily: Oswald
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.08em
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 22px
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  spec-code:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.08em
  label-action:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.04em
  label-micro:
    fontFamily: Inter
    fontSize: 10px
    fontWeight: '700'
    lineHeight: 12px
    letterSpacing: 0.12em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-mobile: 0.75rem
  margin: 3rem
  margin-mobile: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
  space-2xl: 4rem
  space-3xl: 6rem
---

## Brand & Style

This design system embodies the tension between technical engineering and kinetic athleticism—translating the speed of Nike’s editorial impact, New Balance's textural craftsmanship, and Puma’s velocity into an elevated international e-commerce experience. The brand proposition, "Built For Performance," demands an interface that feels calibrated, architectural, and hyper-responsive.

The aesthetic fuses **Tactile Technical Minimalism** with **High-Contrast Athletic Modernism**:
- **Monolithic Canvas:** Deep, non-reflective stealth blacks (#0A0A0C) form an abyss that pushes product models forward, punctuated by razor-sharp optical whites and electric energy conduits.
- **Editorial Momentum:** Visual weight moves diagonally and horizontally through condensed, high-tension typography, technical specs, and wide aspect-ratio product viewports.
- **Micro-Engineered Craft:** UI elements feature ultra-fine micro-borders, numeric labeling, monospaced-style sub-metrics, and tactical interaction feedback (snap transitions, rim-lit highlights, haptic-feeling toggles).
- **Target Audience:** Style-conscious performance athletes, urban commuters, and technical gear purists who demand both functional utility and striking visual discipline.

## Colors

The palette mimics a high-end photography studio tuned for performance apparel: pitch shadows, focused key lights, and a high-voltage laser accent.

- **Primary (`#1B59F8`):** Electric Royal Blue. Used strictly as a kinetic focal point—for conversion moments (Add to Bag, Checkout), live interactive 3D indicators, current-spec badges, and active state indicators.
- **Secondary (`#FFFFFF`):** Crisp Optical White. Primary typography, stark icon accents, and high-impact structural highlights against dark backdrops.
- **Tertiary (`#2B2E36`):** Refined Structural Charcoal. Border lines, secondary button surfaces, interactive chip strokes, and floating pill housings.
- **Neutral (`#0A0A0C`):** Stealth Void Black. The master base canvas. Complemented by `#121316` for surface containers and elevated cards, `#1E2025` for nested modules, and studio neutral greys (`#F4F4F6`, `#E5E7EB`) applied strictly to product rendering backplates and isolated cutout stagings.

### Application Rules
1. **Never dilute primary blue:** Avoid using `#1B59F8` for broad canvas fills; reserve it for high-velocity cues, focus states, and primary call-to-actions.
2. **Studio Product Staging:** When staging products or 3D canvases, use subtle ambient radial gradients shifting from `#1E2025` into `#0A0A0C` to evoke physical rim lighting without introducing visual clutter.
3. **Contrast Hierarchy:** Text on dark containers must prioritize optical white (`#FFFFFF`) for headers, transitioning to 60% opacity white (`#9CA3AF`) for spec data, and 40% white (`#6B7280`) for metadata.

## Typography

The typographic hierarchy establishes tension between physical force and digital measurement:
- **Display Headlines (Oswald):** Aggressive, condensed, and athletic. Set in uppercase for primary category divisions, hero banners, and promotional narrative anchors. It creates architectural cadence across the layout.
- **Editorial & UI Engine (Inter):** Highly legible, neutral, and structurally sound. Deployed across all product specifications, shopping cart summaries, UI controls, and operational micro-copy.

### Typesetting Rules
- **All-Caps Application:** All `spec-code`, `label-micro`, and `title-editorial` tokens must be rendered in `uppercase` with expanded tracking (`letter-spacing: 0.08em` to `0.12em`) to evoke performance blueprints and aerospace labeling.
- **Metric Formatting:** Price tags and product dimensions combine `Oswald` for numerals (e.g., `₹1,999`) and `Inter` for metadata (`MRP INCL. TAXES`).

## Layout & Spacing

The layout is governed by a **High-Density Performance Grid** paired with generous kinetic margins that permit oversized 3D models to breathe without feeling cramped.

### Grid Anatomy
- **Desktop (1280px+):** 12-column dynamic fluid grid with a maximum content container width of `1680px`. `gutter: 1.5rem` (24px) and outer canvas `margin: 3rem` (48px).
- **Tablet (768px - 1279px):** 8-column grid with `gutter: 1rem` (16px) and `margin: 2rem` (32px).
- **Mobile (320px - 767px):** 4-column system with `gutter-mobile: 0.75rem` (12px) and edge `margin-mobile: 1rem` (16px).

### Spacing Principles
- **Category Splits:** The editorial 2-up category split (`KIEN SPORT` / `KIEN LIFESTYLE`) spans exactly 6 columns each on desktop, collapsing into a 100vw stacked snap-scroll carousel on mobile.
- **Product Display Grid:** Standard desktop browsing uses a 4-column structure (3 columns per card), scaling down to 2 columns on tablet and 2 columns on mobile with tight vertical micro-margins.
- **Rhythm Rules:** Use `space-xs` and `space-sm` for internal component micro-gaps (e.g., badge tags, size selectors). Use `space-xl` through `space-3xl` for macroscopic transitions between product features, 3D inspection viewports, and checkout checkout stages.

## Elevation & Depth

This design system avoids soft, muddy drop shadows in favor of **Crisp Spatial Tiering, Rim Lighting, and Technical Ghost Borders**.

1. **Surface Container Tiers:**
   - **Level 0 (Canvas):** Pure `#0A0A0C`—the infinite dark horizon.
   - **Level 1 (Panels & Staging Cards):** `#121316`—grounded, subtle elevation for modular cards.
   - **Level 2 (Active Modules & Drawers):** `#1E2025`—the baseline for slide-over carts, product filters, and spotlight detail cards.
   - **Level 3 (Interactive Controls & Overlays):** `#2B2E36`—toggles, hovering quick-action buttons, and floating tooltips.

2. **Rim Lighting & 3D Staging:**
   - Instead of ambient dropshadows, elevated elements feature a top-lit 1px gradient stroke: `linear-gradient(180deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.02) 100%)`.
   - 3D interactive canvases employ a localized radial bloom: `radial-gradient(circle at 50% 40%, #1E2025 0%, #0A0A0C 75%)` directly behind the asset to replicate overhead studio downlighting.

3. **Active Kinetic Elevation:**
   - When hovering over product cards or interactive 3D nodes, elevation is expressed via an outer electric blue luminescence: `box-shadow: 0 0 24px rgba(27, 89, 248, 0.35)`.

## Shapes

The form language is **Precision Softened Geometric** (`roundedness: 1`). Elements have exact, engineered geometry that feels sharp without harsh edge-glare:

- **Standard Base Components (`0.25rem` / `4px`):** Buttons, interactive cards, input fields, spec modules, product grid item frames, and badge containers. This preserves an architectural, high-performance edge reminiscent of precision-molded polymers.
- **Structural Overlays (`rounded-lg: 0.5rem` / `8px`):** Used strictly for high-level modal dialogs, sliding cart drawers, and category launch panels.
- **Micro-Indicators (`pill-shaped` / `9999px`):** Floating navigation bars, status badges (e.g., "LIVE SPEC", "3D INTERACTIVE"), quick-add sizing chips, and trust credential containers.

## Components

### 1. Navigation Chrome & Announcement Bar
- **Announcement Bar:** Floating 100% width or docked capsule with `#121316` background and 1px border (`#2B2E36`). Displays rolling kinetic announcements (e.g., "GLOBAL PERFORMANCE SHIPPING / COD AVAILABLE") using `spec-code` uppercase type.
- **Header:** Sticky, high-contrast, frosted black navigation bar (`#0A0A0C` at 85% opacity with `backdrop-filter: blur(12px)`). Contains athletic geometric wordmark, condensed category links (`Oswald` Medium), quick search, currency/region toggle, and dynamic cart icon counter with royal blue notification dot.

### 2. Editorial 2-Up Category Split
- Dual massive entry portals (`KIEN SPORT` vs. `KIEN LIFESTYLE`) occupying equal split viewports.
- High-contrast typography overlays (`display-hero`) vertically grounded. Hovering either side expands that pane slightly (60/40 ratio) using a `cubic-bezier(0.16, 1, 0.3, 1)` easing curve, while dimming the opposite pane.

### 3. Featured Launch Spotlight Card (e.g., Tactical Backpack)
- **Container:** Grounded `#121316` card framed with a 1px `#2B2E36` micro-border.
- **Live Specs Block:** Integrated technical data grid displaying material grade (e.g., "CORDURA® 500D", "WATER RESISTANT IPX4", "CAPACITY: 28L").
- **Pricing & Action:** Prominent MRP display (`₹1,999`) paired with a full-width High-Velocity Primary Button (`#1B59F8`) labeled `PRE-ORDER SPEC` or `ADD TO BAG`.

### 4. 3D Interactive Product Inspection Staging
- Full-bleed or bordered stage featuring an interactive model viewport (Three.js/WebGL canvas).
- **Controls:** Minimal, rim-lit floating control cluster in bottom-right corner: 360° rotate toggle, zoom, wireframe/exploded view toggle, and material inspection mode.
- **Studio Lighting FX:** Dynamic rim highlights follow the cursor/camera angle; hot-spot tags hover over functional hardware (e.g., magnetic buckles, ventilated harness).

### 5. Product Grid & Cards
- **Product Card:** Borderless `#121316` background surface with a 1:1 or 4:5 image ratio container.
- **Quick-Add Tray:** On hover, a slide-up micro-tray emerges from the card base displaying pill-shaped size selector chips (e.g., `S`, `M`, `L`, `XL` or volume capacities) and an instant 1-click cart trigger.
- **Tag Chips:** Top-left placed micro-badges (`#0A0A0C` background, `#FFFFFF` text, `0.25rem` radius, `label-micro`) designating "NEW RELEASE", "LIMITED", or "CORDURA FABRIC".

### 6. Trust Badges & Conversion Ribbon
- Positioned directly beneath buy modules and inside checkout flows.
- High-contrast minimal icon set: Razorpay secured shield, Cash on Delivery (COD) cash icon, and Express 48H Transit icon.
- Monochromatic rendering in neutral grey (`#9CA3AF`) with active hover lighting up in `#FFFFFF`.

### 7. High-Conversion Cart Drawer
- Slide-over drawer anchored to the right viewport edge (width: 440px max on desktop, 100vw on mobile).
- Grounded in Level 2 elevation (`#1E2025`) with a 1px left border (`#2B2E36`).
- Real-time shipping velocity progress bar ("Add ₹401 for Free Priority Delivery") styled in primary electric blue.
- Sticky checkout footing featuring clear price breakdowns, payment gateway trust badges, and an ultra-bold full-width button: `PROCEED TO CHECKOUT — ₹X,XXX`.
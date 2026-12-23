# SWare Storefront Redesign Blueprint

> **Purpose:** Visual and UX specification for a comprehensive SWare storefront redesign.
>
> **Scope:** Storefront UI/UX only. Preserve the existing Medusa commerce backend, API contracts, product data, cart, checkout, customer flows, and administrative functionality.

---

## 1. Design Direction

### 1.1 Core concept

Build a **Brutalist-Tech / Editorial Commerce** storefront: a sharp, structured interface that feels like a modern digital product studio rather than a default e-commerce starter template.

The visual language combines:

- **Brutalist structure:** hard edges, visible boundaries, strong alignment, deliberate asymmetry, high contrast, and minimal decoration.
- **Technical/editorial layout:** modular grid, thin dividers, metadata labels, compact captions, numbered sections, and disciplined spacing.
- **Premium product presentation:** large typography, carefully controlled product imagery, concise descriptions, and strong visual hierarchy.
- **Orange brand energy:** use SWare orange as a deliberate signal for primary actions, active states, highlights, and important data.

The result should feel distinctive, confident, technical, and carefully art-directed. Avoid generic SaaS templates, excessive rounded cards, oversized gradients, floating glass panels, and decorative effects without a functional purpose.

### 1.2 Reference interpretation

Use the supplied visual references as design inspiration, not as assets to copy.

**Reference A: dark furniture storefront**
- Horizontal promotional ticker at the top.
- Compact navigation bar with brand, navigation links, search, and cart actions.
- Large editorial hero with oversized headline and a concise supporting statement.
- A strong CTA integrated into the hero.
- Category tiles arranged as a continuous grid with visible dividers.
- A compact brand/collection strip.
- Product imagery presented as a clear catalog rather than generic rounded cards.
- Dark surfaces, restrained text, and orange as a strong accent.

**Reference B: ChainGPT Labs brand ecosystem board**
- A strict modular grid with thin vertical and horizontal rules.
- Large typographic blocks paired with small technical labels.
- Strong contrast between display typography and compact explanatory text.
- Deliberate use of empty space.
- Accent color reserved for key brand moments.
- Visual identity expressed through typography, layout, iconography, and color rather than decorative gradients.

**Reference C: APEX sidebar interface**
- Minimal, dark, technical navigation.
- Clear icon-and-label alignment.
- Strong active/selected state.
- Fine separators and precise spacing.
- Sidebar should feel like part of a designed system, not a generic dashboard menu.

**Reference D: benchmark/technical dashboard**
- Dense but organized data presentation.
- Compact labels, clear metric hierarchy, and thin panel boundaries.
- Bright accent color used for status, values, and primary actions.
- Technical information should remain readable and scannable.

**Reference E: system-specification cards**
- Product/feature cards arranged in a consistent grid.
- Hard rectangular boundaries and fine outline details.
- Compact uppercase or technical labels.
- Strong image-to-copy balance.
- Small accent details rather than large decorative effects.

Do not reproduce reference brands, names, logos, copy, or exact layouts. Translate their visual principles into SWare's own identity.

---

## 2. Brand Identity & Design Tokens

### 2.1 Brand

- Brand name: **SWare**
- Primary brand color: **SWare Orange — `#FF5A02`**
- Brand personality: technical, bold, precise, modern, independent, and product-focused.
- Orange is the signature accent and should be recognizable across the storefront.

### 2.2 Color palette

Use the following palette as the foundation.

| Token | Value | Intended use |
|---|---|---|
| Brand Orange | `#FF5A02` | Primary CTA, active states, highlights, key indicators |
| Near Black | `#0C0C0C` | Main dark theme background |
| White | `#FFFFFF` | Main light theme background and high-contrast text |
| Surface Dark | `#171717` | Elevated dark surfaces, panels, secondary areas |
| Deep Black | `#050505` | Strong contrast areas, ticker, footer, selected regions |

Suggested semantic tokens:

```css
:root {
  --brand: #FF5A02;
  --background: #FFFFFF;
  --foreground: #0C0C0C;
  --surface: #F4F4F4;
  --surface-raised: #FFFFFF;
  --surface-strong: #EAEAEA;
  --border: rgba(12, 12, 12, 0.20);
  --muted: #686868;
  --subtle: #929292;
  --on-brand: #FFFFFF;
}

.dark {
  --brand: #FF5A02;
  --background: #0C0C0C;
  --foreground: #FFFFFF;
  --surface: #171717;
  --surface-raised: #111111;
  --surface-strong: #050505;
  --border: rgba(255, 255, 255, 0.16);
  --muted: #A0A0A0;
  --subtle: #707070;
  --on-brand: #FFFFFF;
}
```

These are proposed semantic tokens. Adapt them to the project's existing styling system rather than introducing a second competing token architecture.

### 2.3 Color usage rules

- Orange must remain an accent, not the default background for large page areas.
- Use orange for primary buttons, active navigation indicators, selected filters, important labels, prices or status emphasis when appropriate.
- Use near-black and deep-black surfaces to create depth in dark mode.
- In light mode, use white and very light neutral surfaces while retaining black typography and orange accents.
- Keep text contrast accessible. Do not use low-contrast gray for essential information.
- Avoid introducing extra accent colors unless required by product status semantics. Status colors must remain distinguishable from the brand accent.

### 2.4 Theme system

Implement a three-option theme switcher:

1. **System** — default on first visit; follows the operating system preference.
2. **Light** — explicit light theme.
3. **Dark** — explicit dark theme.

Requirements:

- System is the initial default when no user preference has been saved.
- Persist an explicit user selection using the project's existing preference mechanism or local storage.
- When System is selected, respond to operating-system theme changes.
- Prevent a flash of the wrong theme during initial page load where the framework allows it.
- Apply theme tokens consistently to all routes, overlays, menus, dialogs, inputs, borders, and interactive states.
- The control should be compact and understandable. Use a small segmented control or a menu with clear icons and labels.
- Do not create separate, inconsistent color values inside individual components.

---

## 3. Typography System

### 3.1 Typographic character

Use a deliberate combination of:

- **Sans-serif:** body copy, navigation, product information, metadata, buttons, forms, labels, and long descriptions.
- **Serif / serif italic:** selected editorial headlines, emphasized words, hero phrases, and occasional section titles.

The serif treatment should add contrast and character, not make the entire interface feel like a traditional magazine.

### 3.2 Suggested hierarchy

| Role | Treatment |
|---|---|
| Hero headline | Large sans-serif with one or more selected words in serif italic |
| Page title | Bold sans-serif or editorial serif/italic accent |
| Section heading | Sans-serif, strong weight; optional italic serif phrase |
| Product title | Sans-serif, medium/semibold |
| Product price | Sans-serif, clear and prominent |
| Body description | Readable sans-serif, regular weight |
| Metadata / labels | Small sans-serif, compact; uppercase or tracked where appropriate |
| Technical captions | Small monospace or restrained sans-serif |

Example editorial treatment:

- “Selamat” in sans-serif.
- “Datang” in serif italic.

Use this mixed treatment selectively on the homepage hero and a few important editorial sections. Do not apply it to every heading.

### 3.3 Font implementation

- Inspect existing font loading and dependencies before adding fonts.
- Prefer a coherent pairing with good Indonesian and Latin character coverage.
- Use `font-display: swap` or the framework's recommended font-loading method.
- Avoid loading many font families or weights.
- Keep body text readable on mobile and at smaller sizes.

---

## 4. Layout System & Grid

### 4.1 Overall structure

Use a consistent page grid across the storefront:

- A centered content area with a responsive maximum width.
- Clear outer gutters.
- Repeating columns and consistent gaps.
- Thin vertical and horizontal dividers to define sections.
- Strong alignment between navigation, hero, category grid, catalog, and footer.

The design should feel like one connected editorial canvas, not a collection of unrelated floating cards.

### 4.2 Divider-based composition

A defining visual feature is the use of fine rules and borders.

Apply vertical and horizontal lines to:

- Separate the promotional ticker from the main navigation.
- Define the topbar and navigation boundaries.
- Separate sidebar from main content.
- Divide navigation groups and aligned icon groups.
- Outline hero subregions when useful.
- Separate category tiles.
- Divide product grid cells.
- Define filter panels and product information sections.
- Separate footer columns and footer metadata.

Guidelines:

- Use the semantic border token, not hard-coded border colors in every component.
- Prefer 1px lines.
- Keep dividers subtle but visible.
- Align dividers to the grid wherever possible.
- Use borders to establish structure, not to put a box around every piece of text.
- Avoid excessive nested outlines that make the page visually noisy.

### 4.3 Component boundaries

- Main cards, buttons, panels, input fields, and content columns should use square corners.
- Do not use large rounded-card styling.
- Small components may retain limited rounding: badges, status indicators, compact icon backgrounds, avatars, and small pills.
- Keep the radius system restrained and consistent.

Suggested radius direction:

```css
--radius-panel: 0px;
--radius-button: 0px;
--radius-input: 0px;
--radius-small: 3px;
--radius-badge: 999px;
```

Use the project's existing token conventions if present.

---

## 5. Storefront Information Architecture

Preserve all existing commerce routes and functionality. Reorganize the presentation without breaking Medusa integration.

### 5.1 Global shell

Recommended global structure:

1. Promotional ticker.
2. Main navigation / topbar.
3. Optional secondary navigation or breadcrumb region.
4. Main page content.
5. Footer.

The global shell should be consistent across storefront routes.

### 5.2 Promotional ticker

A narrow horizontal strip above the main navigation.

Possible content:
- Current promotions.
- New product announcements.
- Digital product availability.
- Service updates.

Design:
- Compact height.
- High-contrast background, potentially orange or deep black depending on theme.
- Small uppercase or compact sans-serif text.
- Optional small separators or symbols between messages.
- If animated, use slow, non-distracting motion and respect reduced-motion preferences.
- Do not let the ticker dominate the viewport.

Do not invent promotions or claims. Render only content configured by the project or approved store content.

### 5.3 Main navigation / topbar

Desktop layout:

- Left: SWare wordmark or logo.
- Center: primary navigation links.
- Right: search, theme switcher, account, and cart actions as supported by the current implementation.

Navigation should be compact and precise, with thin boundary lines.

Requirements:
- Active route must be clearly identifiable.
- Icon groups should have consistent alignment and spacing.
- Add subtle separators between logically distinct action groups.
- Keep labels visible where needed; do not rely on ambiguous icons alone.
- Mobile navigation must remain usable and accessible.

Do not remove or hide existing account/cart behavior.

### 5.4 Optional sidebar

Use a sidebar only where it improves navigation, such as catalog filtering or a dedicated product/category browsing layout. Do not force a permanent sidebar onto every page.

Sidebar design:
- Clear vertical boundary against the main content.
- Compact labels and icons.
- Group headings and dividers.
- Active item highlighted with orange text, a small orange marker, or a restrained orange surface.
- No oversized rounded navigation pills.
- On mobile, convert to a drawer or collapsible filter panel.

### 5.5 Homepage / landing page

Recommended section order:

1. Promotional ticker.
2. Main navigation.
3. Hero section.
4. Featured categories or product-type grid.
5. Featured products / new arrivals.
6. Brand or service highlights.
7. Trust / service information, if supported by real store data.
8. Footer.

#### Hero composition

Create a large editorial hero with:
- Oversized headline.
- A deliberate mix of sans-serif and serif italic typography.
- Short supporting description.
- One primary CTA and, if useful, one secondary text link.
- Optional product/service visual, abstract technical graphic, or curated product imagery.
- Strong grid alignment and visible boundaries.

Avoid generic gradient blobs, stock SaaS illustrations, and excessive floating glass cards.

The hero should communicate what SWare sells. Use actual catalog categories and approved brand copy rather than invented claims.

#### Category grid

- Display key categories in a structured grid.
- Each category occupies a clearly defined rectangular cell.
- Use dividers between adjacent cells.
- Combine a compact category title, optional icon or image, and a short description.
- Use a consistent hover state, such as orange text, a small directional arrow, or a subtle surface change.
- Ensure the grid collapses cleanly on smaller screens.

#### Featured products

- Show a curated selection of products using the same product-card component as the catalog.
- Keep product imagery consistent.
- Include product title, price, relevant type/status, and a clear product action.
- Avoid turning every product into a large decorative panel.

### 5.6 Product listing / catalog page

Recommended layout:

- Page heading and short contextual description.
- Breadcrumbs where appropriate.
- Category navigation or filters.
- Result count and sorting controls.
- Product grid.
- Pagination or load-more behavior based on the existing implementation.

Desktop:
- Use a sidebar plus product grid when there are enough filters to justify it.
- Otherwise use a compact horizontal filter row.
- Keep the product area visually dominant.

Mobile:
- Filters should open in a drawer or compact panel.
- Sorting and filter actions must remain reachable.
- Avoid horizontal overflow.

### 5.7 Product card

**Product image ratio must be 1:1 (square).** This is a strict visual requirement.

The existing tall product-image presentation must be replaced with a square media container.

Requirements:
- Use `aspect-ratio: 1 / 1`.
- Use a consistent image treatment such as `object-fit: cover` or `contain`, chosen according to the actual product image type.
- Avoid stretching images.
- Keep image dimensions consistent across a product grid.
- Product metadata should sit below or within a clearly structured information area.
- Product title, price, badges, and actions must have predictable alignment.
- Use square outer corners.
- Small badges may use a compact rounded treatment.
- Hover effects should be restrained: slight image scale, border emphasis, or orange action indicator.
- Respect reduced-motion preferences.

For digital products, consider whether the product image should use a branded cover, software preview, technical illustration, or category graphic. Do not force lifestyle photography onto products that are better represented by a technical visual.

### 5.8 Product detail page

Recommended information hierarchy:

- Breadcrumb.
- Product media/gallery.
- Product title.
- Price.
- Short summary.
- Product options or variants, if supported.
- Primary purchase/add-to-cart action.
- Availability or delivery information, only when backed by actual product data.
- Detailed description.
- Specifications / included items / requirements, when available.
- Related products.

Desktop:
- Use a clear two-column composition: media and purchase information.
- Separate major regions with vertical or horizontal rules.
- Keep the purchase action visually prominent.

Mobile:
- Stack content in a logical order.
- Keep purchase actions easy to reach.
- Do not let a sticky action bar obscure content.

### 5.9 Cart and checkout

These are conversion-critical flows. Redesign the visual presentation but preserve behavior.

Requirements:
- Keep the layout clean and task-focused.
- Use clear section boundaries.
- Use square inputs, buttons, and panels.
- Maintain visible labels, validation feedback, loading states, and error messages.
- Preserve all existing Medusa cart, region, shipping, payment, and checkout integrations.
- Do not replace working checkout logic with a static visual mockup.
- Do not remove payment options or customer information fields.
- Ensure mobile checkout remains easy to complete.

### 5.10 Search, account, and utility overlays

- Search should be quick to access and keyboard-friendly.
- Dialogs and drawers should follow the same border and typography system.
- Account pages should share the global shell.
- Empty states should be designed intentionally and provide a useful next action.
- All overlays must work in both themes.

### 5.11 Footer

Use a structured multi-column footer with visible dividers.

Possible groups:
- SWare brand summary.
- Store navigation.
- Product categories.
- Support / contact links.
- Legal links.
- Social links, if configured.

Include a compact bottom row for copyright and secondary metadata.

Only show real links and store information. Do not invent contact details, policies, or social accounts.

---

## 6. Brutalist Component Rules

### 6.1 Buttons

Primary button:
- Orange background.
- White text.
- Square corners.
- Clear hover, focus, active, disabled, and loading states.

Secondary button:
- Transparent or surface background.
- Visible border.
- Foreground text.
- Orange emphasis on hover or active state.

Text button:
- Minimal visual weight.
- Clear hover and focus indicator.

Avoid:
- Large pill buttons.
- Excessive shadows.
- Gradient fills.
- Unclear icon-only actions.

### 6.2 Cards and panels

- Square corners for main cards and panels.
- Use borders and grid placement to establish separation.
- Prefer flat surfaces over large shadows.
- Use a subtle surface contrast where necessary.
- Keep padding consistent.
- Do not add decorative borders around every nested element.

### 6.3 Badges and small elements

Small elements may use limited rounding:
- Product status badges.
- Category labels.
- Compact tags.
- Small icon backgrounds.
- Status dots.

Use orange selectively for important or active states. Do not make every badge orange.

### 6.4 Icons

- Use one consistent icon library already installed in the project if suitable.
- If no suitable library exists, evaluate a lightweight, actively maintained icon library such as Lucide.
- Do not install a second icon library if the current one already covers the requirements.
- Keep icon stroke weight and sizing consistent.
- Align icons precisely with text.
- Use separators between adjacent icon groups where appropriate.
- Provide accessible labels for icon-only buttons.

### 6.5 Motion and interaction

Motion should be functional and restrained:
- Short hover transitions.
- Clear active-state transitions.
- Subtle image hover effects.
- Smooth drawer and dialog transitions.
- Optional ticker movement.

Avoid:
- Excessive parallax.
- Large entrance animations.
- Constant decorative motion.
- Animation that delays access to content.

Respect `prefers-reduced-motion`.

---

## 7. Borders, Scrollbars & Overflow

### 7.1 Scrollbar appearance

The intended visual result is a clean interface without visible scrollbar indicators on the page or sidebar.

Requirements:
- Hide scrollbar visuals where appropriate while preserving scrolling.
- Do not disable scrolling.
- Do not use `overflow: hidden` as a shortcut that traps or cuts off content.
- Ensure keyboard, touch, and trackpad scrolling continue to work.
- Check nested scroll containers, especially sidebar, drawers, and mobile navigation.
- Avoid horizontal page overflow.

Possible CSS approach, adapted to the actual layout:

```css
/* Hide scrollbar visuals while keeping the element scrollable. */
.scrollbar-hidden {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

.scrollbar-hidden::-webkit-scrollbar {
  display: none;
}
```

Apply this selectively to the relevant scroll containers. Do not globally hide scrollbars if doing so makes scrollable content difficult to discover or use. Provide clear visual cues when a region has additional content.

### 7.2 Overflow behavior

- No accidental horizontal overflow at any breakpoint.
- Long product names and metadata must wrap or truncate intentionally.
- Images must stay within their containers.
- Drawers and sidebars must not extend beyond the viewport.
- Test zoom and narrow mobile widths.

---

## 8. Responsive Behavior

Design mobile and desktop as deliberate compositions, not as a desktop page squeezed down.

### Desktop
- Full navigation.
- Multi-column category and product grids.
- Optional sidebar filters.
- Large editorial hero.
- Visible grid dividers.

### Tablet
- Reduce grid columns.
- Compress navigation while preserving important actions.
- Convert dense sidebars to collapsible panels when appropriate.
- Maintain readable headline scale.

### Mobile
- Compact topbar with accessible navigation.
- Ticker may be shortened or simplified.
- Hero typography scales down without losing hierarchy.
- Category and product grids use fewer columns.
- Product media remains 1:1.
- Filters use a drawer or expandable panel.
- Footer stacks into clear groups.
- Touch targets remain comfortably usable.
- No horizontal overflow.

Use the project's existing responsive breakpoints unless there is a clear reason to revise them. Test at narrow Android widths as well as common tablet and desktop sizes.

---

## 9. Accessibility & Usability

- Maintain semantic HTML landmarks and heading order.
- Use accessible names for icon-only controls.
- Ensure keyboard navigation and visible focus states.
- Maintain sufficient color contrast in both themes.
- Do not communicate status by color alone.
- Associate form labels and validation messages correctly.
- Ensure dialogs and drawers manage focus correctly.
- Respect reduced-motion preferences.
- Keep interactive targets usable on touch devices.
- Ensure theme selection is understandable to assistive technology.

Brutalist visual styling must not come at the expense of usability.

---

## 10. Technical Implementation Constraints

This project already uses Medusa and its storefront is operational.

### 10.1 Preserve commerce behavior

Do not break or replace:
- Product data retrieval.
- Product categories and collections.
- Pricing and region handling.
- Product variants.
- Cart creation and updates.
- Checkout.
- Payment integrations.
- Customer authentication and account flows.
- Order data.
- Store API communication.
- Existing route behavior.

The redesign is a presentation-layer task unless a specific existing UI limitation requires a carefully scoped supporting change.

### 10.2 Inspect before implementing

Before editing:
1. Read `AGENTS.md`.
2. Read `STRUCTURE.md`.
3. Read this `RE-DESIGN.md`.
4. Inspect the existing storefront routes, layouts, components, styling, and dependencies.
5. Identify reusable components and existing design tokens.
6. Prepare a concise implementation plan with the files expected to change.

Do not assume a particular directory or component name. Follow the actual project structure documented in `STRUCTURE.md`.

### 10.3 Libraries

- Prefer existing dependencies.
- Reuse the current styling system.
- If a utility is missing, evaluate whether a small CSS implementation is sufficient before adding a dependency.
- For icons, prefer the existing library; otherwise consider Lucide.
- A grid/border layout does not require a special library. Implement it with CSS Grid, Flexbox, and border tokens unless the project already has a suitable utility.
- Do not install a component library that imposes a conflicting visual language.

### 10.4 Component architecture

Build or adapt reusable components where appropriate, such as:
- Promotional ticker.
- Store header/navigation.
- Theme switcher.
- Breadcrumbs.
- Section heading.
- Category tile/grid.
- Product card/grid.
- Product filters and sorting.
- Product detail information.
- Footer.
- Dialog/drawer primitives.

These are conceptual component responsibilities, not mandatory filenames. Follow the repository's existing conventions.

### 10.5 Quality checks

After implementation:
- Run the available lint and type-check commands.
- Build the storefront.
- Test the homepage and all important commerce routes.
- Verify product images are square.
- Verify dark, light, and system themes.
- Verify mobile navigation, filters, cart, and checkout.
- Verify no horizontal overflow.
- Verify scrollbars are visually hidden only where intended and scrolling still works.
- Check keyboard focus and reduced-motion behavior.
- Report changed files and any remaining issues.

---

## 11. Visual Acceptance Checklist

The redesign is considered visually aligned when:

- [ ] SWare branding is clear and orange `#FF5A02` is the primary accent.
- [ ] The overall design reads as brutalist-tech and editorial, not as the original starter template.
- [ ] Dark, light, and system themes work; System is the initial default.
- [ ] The storefront uses a consistent modular grid.
- [ ] Vertical and horizontal dividers define major content boundaries.
- [ ] Navigation, sidebars, and icon groups have deliberate separators and alignment.
- [ ] Main cards, buttons, panels, and fields use sharp corners.
- [ ] Small badges and icon elements may use restrained rounding.
- [ ] Serif/serif-italic is used selectively with sans-serif typography.
- [ ] Product media uses a strict 1:1 aspect ratio throughout listing and featured grids.
- [ ] Scrollbar visuals are hidden where requested without disabling scrolling.
- [ ] Desktop, tablet, and mobile layouts are intentionally composed.
- [ ] Product browsing, cart, checkout, account, and other existing commerce behavior still work.
- [ ] No fabricated store claims, promotions, prices, or product information are introduced.
- [ ] The interface remains accessible and readable in both themes.

---

## 12. Final Direction

The final storefront should feel like a **distinct SWare digital product environment**: a bold orange-and-black identity, disciplined grid, precise dividers, editorial typography, square product presentation, and a technical interface language.

Use the references for their design principles:
- Editorial storefront composition.
- Brand-system grid discipline.
- Minimal technical navigation.
- Dense but readable data hierarchy.
- Structured product cards.

Do not copy their brands or recreate their pages literally. The objective is a coherent SWare design system applied consistently across the entire storefront while preserving the existing Medusa commerce foundation.

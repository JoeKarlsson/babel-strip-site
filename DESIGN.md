# Babel Strip: design

How babel.joekarlsson.com looks as built, for agents changing it. Every value here is read from the code; the file is named in each section. `DECISIONS.md` outranks this file: where they disagree, DECISIONS.md is right and this file is stale.

## 1. Overview

A brutalist data explorer on white paper: 3 px black rules, black label blocks, hard offset shadows on anything that floats, one bold grotesque (Bricolage Grotesque) at heavy weights. The data does the colouring: three era colours (orange, blue, lime) sit behind strips where each film is one block per minute, white for English and black or a language colour for anything else. Burned-in film subtitles on real stills are the one place a second typeface appears.

It is not a dark-mode site (it declares `color-scheme: only light`), not rounded or soft, not gradient-filled, and not a palette shared with Bechdel Script Test or the blog post (DECISIONS.md, 2026-11-30: "a fully own palette").

## 2. Colors

All custom properties are in `:root` of `src/styles/global.css` unless noted.

| Name | Hex | Role | Source |
|---|---|---|---|
| `--ink` | #111111 | Text, every rule and border, label blocks, footer ground, "another language" on strips | `src/styles/global.css` |
| `--paper` | #ffffff | Page ground, cards, buttons at rest | `src/styles/global.css` |
| `--muted` | #474747 | Secondary text (years, notes, sources); never on era colours, where `.film-top .small` switches to ink | `src/styles/global.css` |
| `--pale` | #d4d4d4 | "Heard briefly" chips and legend dots | `src/styles/global.css` |
| `--e1` | #ff8126 | Era 1970-1989: band behind film pages, wall rows, "no one talking" on strips; default `--band` | `src/styles/global.css`, era cut-offs in `src/scripts/site.js` |
| `--e2` | #4db3ff | Era 1990-2009 | `src/styles/global.css` |
| `--e3` | #c5f53d | Era 2010-2025, and the site's one highlight: hover and selected fills on links, cards, search results, the pressed language row | `src/styles/global.css` |
| `--band` | var(--e1), or `--e2`/`--e3` via `:root.era-e2` / `.era-e3` | The current film's era colour | `src/styles/global.css`, set by `band` in `src/layouts/Base.astro` |
| `--t1`..`--t3` | #ffffff | English on strips (one white in every era) | `src/styles/global.css` |
| `--edge` | #333333 | The 1 px line where white (English, or every language but the spotlit one) meets bare ground: the era colour or the grey past a film's end. Dark grey rather than ink so it never reads as a minute of another language. At least 3:1 against white (12.6), #d4d4d4 (8.5), orange (5.07), blue (5.54) and lime (9.93) | `src/styles/global.css`; drawn by `edgeWhite` in `src/scripts/strip.js`, also in `src/scripts/film.js` and the share cards as #333333 |
| Grey "film over" / no image | #d4d4d4 | Strip after the film ends, missing stills, group wall ground | `.bg-grey`, `.fcards .noimg`, `.gwall` in `src/styles/global.css` |
| Hatch | #d4d4d4 with #111 1 px diagonal | Minutes the model couldn't call | `.hatch` in `src/styles/global.css`, `src/scripts/film.js` |
| Script grey | #9a9a9a | The script on page-vs-screen charts | `.bg-script` in `src/styles/global.css` |
| Footer greys | #8c8c8c, #d9d9d9 | "Strip" in the footer wordmark; footer body text | `footer` rules in `src/styles/global.css` |
| Language 0-7 | #111111, #a60d26, #1a46c2, #055a6e, #5b2a86, #56524d, #105f2d, #9d174d | A film page's languages, by how much of the film each takes | `.c0`-`.c7` in `src/styles/global.css`, `LANG_COLORS` in `src/lib/film.mjs` |
| Award gold | #ffd23f, #d9a400 | Best Picture star and Palme d'Or palm icons | `src/lib/awards.mjs` |
| Decade tints | `color-mix(in srgb, var(--eN) 50%, #ffffff)` | First decade of each era on the numbers page (full era colour for the second) | `src/styles/numbers.css` |

Accent rationing: the lime `--e3` is the only interaction colour (hover, selected, focus fill on the search). Orange and blue appear only as era data, never as UI state. The language colours appear only on a film's own strip, its labels and its table, and `test/colors.test.mjs` fails if one drops under 3:1 against any era colour or the CSS swatches stop matching the strip.

## 3. Typography

One family: Bricolage Grotesque, a self-hosted variable font (weights 400-800), two subsets in `public/fonts/bricolage-latin.woff2` and `bricolage-latin-ext.woff2`, declared at the top of `src/styles/global.css` with `font-display: swap`. The Latin file is preloaded from `src/layouts/Base.astro`. Metric-matched fallbacks (`Bricolage Fallback`: Arial / Liberation Sans at `size-adjust` 104.5% and 99%; `Bricolage Fallback Android`: Roboto at 105% and 106%) keep wrapping the same before and after the swap. `font-size-adjust: from-font` is on `body`.

| Role | Font | Size | Weight | Line height | Where |
|---|---|---|---|---|---|
| Body | Bricolage | 18px | 400 | 1.5 | `body` |
| Home h1 | Bricolage | clamp(40px, 5vw, 76px); 30px under 760px | 800 | 0.98 | `.hero h1` |
| Page h1 | Bricolage | clamp(40px, 6.2vw, 92px) | 800 | 0.98 | `.lede h1`, `.ghead h1` |
| Film title | Bricolage | clamp(44px, 6.6vw, 104px) | 800 | 0.95 | `.film-top h1` |
| 404 h1 | Bricolage | clamp(56px, 10vw, 150px) | 800 | 0.9 | `.lost h1` |
| Footer wordmark | Bricolage | clamp(44px, 7vw, 104px) | 800 | 0.95 | `footer .fmark` |
| Section h2 | Bricolage | clamp(28px, 3vw, 40px) / clamp(26px, 2.6vw, 36px) | 800 | inherit | `h2.sec`, `.mod h2` |
| Box header | Bricolage, paper on ink | 22px | 800 | inherit | `.box h2` |
| Lede line | Bricolage | clamp(20px, 1.9vw, 26px) | 600 | 1.3-1.5 | `.lede > p`, `.film-top .say` |
| Nav links | Bricolage | 18px | 700 | inherit | `header nav a` |
| Search input | Bricolage | 19px | 600 | inherit | `.search input` |
| Buttons | Bricolage | 17px (16px in toggles) | 800 | inherit | `button`, `.spots`, `.sortby`, `.views` |
| Small / notes | Bricolage | 15-17px | 400 | inherit | `.small`, `.mod .note`, `.tip` |
| Numbers tiles | Bricolage | clamp(36px, 4vw, 56px) | 800 | 1 | `.tiles strong` in `src/styles/numbers.css` |
| Burned-in subtitle | Arial, Helvetica | 18px (clamp up to 28px on the film still) | 700, translation 400, original italic | 1.25 | `.sub` in `src/styles/global.css` |
| Share card question | Bricolage | 58px | 800 | 1.06 | `src/pages/share-cards/[...card].astro` |

Numbers that line up (timecodes, percentages, ticks) use `font-variant-numeric: tabular-nums`. Headings use `overflow-wrap: break-word` and `min-width: 0` so long film titles never overflow at 320 px.

The `[Babel Strip]` wordmark is an SVG drawn by `src/lib/wordmark.mjs` from traced glyphs, with Babel's own strip under it cut exactly to the brackets' ink; it renders 33 px tall (28 px on a phone).

## 4. Layout

- **Gutter and width:** `--gutter: max(32px, calc((100vw - 1600px) / 2))`, so content is at most 1600 px wide and centred; 16 px gutter under 760 px. `main` pads by the gutter (`src/styles/global.css`).
- **Measures:** prose 36em, ledes 34ch, group lines 46ch, the sorted-language strip and key 1100 px.
- **Site bar:** sticky, one row: wordmark, three links (Films, Numbers, How it works), and the search, which shrinks (`flex: 1 1 200px`, max 360 px) before it wraps.
- **Grids:** film cards `repeat(auto-fill, minmax(220px, 1fr))`; scene cards five across, minimum 160 px; numbers tiles minimum 160 px with 3 px ink gaps; footer columns minimum 210 px.
- **Film page:** the era-coloured `.film-top` band runs edge to edge, title and still side by side (1.1fr / 1fr), strip full width under them.
- **Reserved heights:** every canvas has its drawn height set in CSS before its script draws it (the wall's `.stage` 1805 px, 1987 px on a phone; strips 114 px / 68 px; talk lane 76 px / 48 px) so nothing shifts.

## 5. Responsive behavior

- **Breakpoints** (all `max-width` unless noted):
  - **760 px**, the main one (`src/styles/global.css:302`): the site bar stops being sticky and its links drop to their own row, the wordmark goes from 33 to 28 px, the gutter drops to 16 px (`:315`), film cards go two across (`:334`), the film page's title and still stack with the strip above the still, the wall drops its era label column, hover cards span the screen minus 32 px and hide their language bars (`src/styles/numbers.css:53`). Group pages show only the first 24 film cards behind a "more" button (`global.css:435`, `src/scripts/groups.js:64`); How it works stacks its sticky graphic above the steps (`src/styles/how.css:25`); the numbers page's income rows go one column (`numbers.css:82`).
  - **759.98 px**: strip canvases 68 px tall, talk lane 48 px (`global.css:367`); the scripts draw to match with `innerWidth < 760` (`src/scripts/film.js:84`, `:113`, `src/scripts/home.js:53`, `:65`).
  - **637.98 px**: How it works canvas 230 px tall (`how.css:32`).
  - **480 px**: the browse row tightens to 14 px type (`global.css:381`).
  - **1000 px**: the numbers page's two-column chart grid goes to one column (`numbers.css:26`).
  - **Min 761 px / min 1280 px**: the 404's film cards go 3 across, then 6 (`global.css:353`, `:354`).
  - `(hover: none)` / `(hover: hover)` swap "Tap" and "Click" wording (`global.css:245`, `src/scripts/film.js:180`).
- **Phone (390 px) and 320 px:** one column everywhere; no page scrolls sideways at either width (home, a film page, Films, Numbers and How it works checked headless at 320 and 390 px on 2026-12-08). The only content past the right edge is the numbers page's screen-reader tables, clipped by `.sr-only`.
- **Wide (2560 px):** `--gutter: max(32px, calc((100vw - 1600px) / 2))` (`global.css:48`) stops content at 1600 px and centres it; the paper-coloured gutters grow, and the film page's era band still runs edge to edge.
- **Touch:** 44 px minimum height on the site bar's links and search (`global.css:24`, `:28`, `:34`), group-page links, sort buttons, the browse nav and the chart's arrange buttons under 760 px (`:442`), and footer links under 760 px or on `(pointer: coarse)` (`:294`). On a coarse pointer a first tap on a numbers chart mark shows its card and a second tap opens the film (`src/scripts/numbers.js:339`, `:354`); scrolling hides the card on touch (`:357`).
- **Canvas scaling:** `fit()` sizes every strip canvas to its CSS width times `devicePixelRatio` and draws in CSS pixels (`src/scripts/strip.js:22`); heights come from the breakpoints above, so canvases never letterbox.

## 6. Shapes and depth

- **Corners:** square everywhere. The only round things are legend dots (`border-radius: 50%` in `src/styles/numbers.css`).
- **Borders:** `--rule: 3px solid var(--ink)` on boxes, cards, the wall, the search's bottom edge and section tops; 2 px ink on strips, swatches, chips and small buttons.
- **Shadows:** hard, unblurred ink offsets, only on what floats or lifts: search results 8 px, hover card 10 px, the film still 10 px, the lifted wall row 6 px, a hovered film card 8 px, How it works' graphic 10 px (6 px on a phone), its button 6 px in orange. Each carries a `design-ok` comment.

## 7. Components

The site's focus ring is `outline: 3px solid var(--ink); outline-offset: 2px` ("Site ring" below), in paper on the ink footer. "Default ring" means no rule in the CSS, so the browser's own focus outline shows.

**Buttons** (`button`, `src/styles/global.css`)

| Variant | Rest | Hover | Pressed | Keyboard focus | Disabled |
|---|---|---|---|---|---|
| Default | Paper, 3 px ink rule, 800 17px | Ink fill, paper text | `scale: 0.97` | Site ring | `opacity: 0.35`, default cursor |
| Toggle (`.spots`, `.sortby`, `.views`) | 2 px rule, 16px | Ink fill | `aria-pressed=true`: ink fill, paper text | Site ring | As default |
| "Read another film" (`[data-next-film]`) | Lime fill | Ink fill | `scale: 0.97` | Site ring | Not styled |
| Scene card (`.scards button`, `all: unset`) | 3 px rule, still, time row | Time row turns lime | No scale | 3 px ink outline, 2 px offset; time row lime | Not styled |
| Language row (`.lrow .nmb`, `all: unset`) | Swatch and name | Underline 2 px | `.lrow.on`: lime fill; no scale | Underline plus 3 px ink outline | Not styled |
| Strip label (`.flab`) | On the band, left leader line | Band stays, count underlined | No scale | Site ring | Not styled |
| How it works link-button (`.button`, `src/styles/how.css`) | Ink, paper text, orange 6 px shadow | Orange fill, ink text, ink shadow | Not styled | Site ring | n/a |

**Links**

| Variant | Rest | Hover | Pressed | Keyboard focus | Disabled |
|---|---|---|---|---|---|
| Body text link | Inherits colour, underlined | Not styled | Not styled | Default ring | n/a |
| Site bar (`header nav a`) | 700, no underline | 3 px underline, 6 px offset | Not styled | Site ring | Current page: 3 px underline |
| Chip link (`.links a`) | Paper, 2 px rule | Lime fill | Not styled | Lime fill | Current: ink fill, paper text |
| Year grid / prev-next / "See all" (`.ygrid a`, `.ynav a`, `.seeall`) | Paper, ruled | Lime fill | Not styled | Lime fill | n/a |
| Ruler row (`.rrows a`) | 1 px grey bottom rule | Lime fill | Not styled | Lime fill | n/a |
| Browse heading (`.browse h3 a`) | No underline | Underline | Not styled | Site ring | n/a |
| Footer links | Paper on ink | Not styled | Not styled | Site ring in paper | n/a |
| Skip link (`.skip`) | Off screen | n/a | n/a | Drops in at top left, ink block | n/a |

**Cards**

| Variant | Rest | Hover | Pressed | Keyboard focus | Disabled |
|---|---|---|---|---|---|
| Film card (`.fcards a`) | 3 px rule, 16:9 still, title, strip | Lifts 3 px up-left with 8 px ink shadow (150 ms ease-out) | Not styled | Same lift and shadow | n/a |
| Record card (`.recs a`, `src/styles/numbers.css`) | 3 px rule, still with 10 px decade stripe | Text area lime | Not styled | Lime plus 3 px ink outline | n/a |
| Hover card (`.hc`) | Fixed, 380 px, still with burned-in caption, strip, language bars; 10 px shadow | n/a (it is the hover) | n/a | Not reachable by keyboard; `pointer-events: none` | n/a |
| Box (`.box`) | 3 px rule, ink header bar | n/a | n/a | n/a | n/a |

**Inputs**

| Variant | Rest | Hover | Pressed | Keyboard focus | Disabled |
|---|---|---|---|---|---|
| Search (`.search input`) | Paper, no border, 3 px ink rule under the field | Not styled | n/a | Lime fill plus 3 px ink outline (mouse focus: lime fill only) | Not styled |
| Search result (`.results a`) | 112 px still, title, year, strip, 3 px rule between | Lime fill | Not styled | `aria-selected=true`: lime fill | n/a |
| Strip slider (`.range`) | Invisible native range over each strip canvas | Canvas cursor crosshair / ew-resize | Drag scrubs | 3 px ink outline on the strip or track | n/a |

**Distinctive pieces**

- **The strip:** a canvas, one block per minute; white English, ink (or a language colour on film pages) other languages, era colour no one talking, grey after the end, hatch uncertain. A 1 px `--edge` line wherever white at least 4 px wide (`MIN_EDGED_PX` in `src/scripts/strip.js`) meets the era colour or the grey; white talk-lane bars at least 4 px wide get a 1 px `--edge` outline; thinner white is left unedged so it stays white; the hover card's close-up separates minutes with `--edge` hairlines. 2 px ink border. Playhead 3 px paper with 2 px ink outline.
- **The wall:** all 351 films as 5 px canvas rows in three era sections, each with an ink label column (150 px). A hovered row pops out as a taller copy with a 3 px rule and 6 px shadow.
- **Award chips (`.award`):** paper chip, 2 px rule, 15px 800 text with an 18 px icon; short form 13px on cards.
- **Tooltip (`.tip`):** ink box, paper 15px text, max 340 px, optional 220 px still.
- **Language chips (`.lang`, numbers page):** heard = ink fill, brief = pale fill, never = dashed border in muted text.

## 8. Motion

- **Film card lift:** `transform` and `box-shadow` 150 ms ease-out (`.fcards a`). Removed under `prefers-reduced-motion`.
- **Home hero labels:** `opacity 0.2s ease-out` as the playhead reaches each one.
- **Home playhead:** steps one minute every 70 ms on load and stops the moment the visitor touches the strip (`src/scripts/home.js`). This bends "nothing animates on first paint" by Joe's request (DECISIONS.md, 2026-12-01). Under reduced motion it jumps to the end with every label on.
- **Every-film dots:** x and y on separate layers, 1000 ms `cubic-bezier(0.65, 0, 0.35, 1)` and `cubic-bezier(0.3, 0.7, 0.4, 1)` so each dot travels an arc; old labels fade out over 150 ms, new labels and guides fade in over 250 ms after a 1300 ms delay (`src/styles/global.css`, `src/scripts/every-film.js`). Reduced motion: 0 s; on a touch screen a 200 ms fade covers the jump.
- **How it works:** scroll-driven steps redraw the sticky graphic with `requestAnimationFrame` (`src/scripts/how.js`). Reduced motion removes the sticky graphic and gives each step its own still drawing (`src/styles/how.css`).
- **Button press:** `scale: 0.97`, no transition. Full-width rows and text-like buttons don't scale.
- **Never animated:** page load layout, the site bar, the wall's rows, menus (the search results show and hide at once).

## 9. Do's and don'ts

From `DECISIONS.md`, newest first:

- **Do** fix every dataviz-reviewer finding with captions, labels and counts, not redesigns (2026-12-03).
- **Do** show every other-language moment in its own language and in English on the strip caption and scene cards, even if the card gets crowded: "The point is the language." Keep a lone scene card at a normal card's width (2026-12-03).
- **Don't** add a pre-push e2e hook; CI is the gate (2026-12-03).
- **Do** run every list newest first (2025 at the top); charts with time left to right keep 1970 on the left (2026-12-02).
- **Do** keep the site bar on one line: the wordmark's strip, the current link's underline and the search's rule share one bottom edge (2026-12-02).
- **Do** label the star and palm with "Best Picture" and "Cannes" chips, not bare icons (2026-12-02).
- **Do** keep the top bar to Films, Numbers, How it works; Genres, Directors, Years and Languages are reached from Every film's row (2026-12-02).
- **Do** keep the logo as `[Babel Strip]` with the strip starting and ending exactly at the brackets' ink, measured in pixels; never put the logo on a white box (2026-12-02).
- **Don't** put small text or unexplained big numbers on share cards; the headline is the question the page answers (2026-12-02).
- **Do** open the film's page when a film is picked on the home wall; no pinned panel, no zoom steps (2026-12-02).
- **Don't** add "how to use this" hint lines ("That thing fucking sucks"); don't over-explain (2026-12-01, 2026-12-02).
- **Don't** use tables for data on the numbers page; every chart has a key for every mark and colour, and its figures sit in a hidden table for screen readers (2026-12-01, 2026-12-02).
- **Do** keep the darker language colours, each at least 3:1 against every era colour (2026-12-01).
- **Do** keep a film page's strip inside its era-coloured band, labels standing straight above where each language is first heard (2026-12-01).
- **Do** keep English white, with a thin dark `--edge` line wherever white at least 4 px wide meets the era colour or the grey, so it clears 3:1; thinner white stays unedged (2026-12-08).
- **Do** keep English one white in every era (2026-11-30).
- **Don't** reuse Bechdel Script Test's or the blog post's look; the code is reused, not the palette (2026-11-30).
- **Don't** use white text in black boxes as a caption style; burned-in subtitles on real stills are the caption look (2026-11-30).
- **Do** keep the TMDB credit on the privacy page only (2026-12-01).

Patterns the code avoids on purpose: rounded corners, blurred shadows, gradients, dark mode, inline `style` attributes in HTML (the CSP blocks them, so fills are classes like `.bg-e1` and `.c3`), and layout shifts (every canvas reserves its height; the subtitle is pinned by `translate`, not `bottom`).

## 10. Example prompts

1. "Add a chart box to the numbers page: a `.box` with a 3 px ink rule and an ink header bar (22px, 800, paper text), one plain `p.say` sentence in 600 weight, a `.legend` naming every mark and colour with 22×12 px swatches bordered 2 px ink, decade colours from `--e1`/`--e2`/`--e3` (50% white mix for each era's first decade), and the figures in a `.data.sr-only` table. Reserve the chart's height in CSS before the script draws it."
2. "Add a new film-card list to a group page: reuse `.fcards` (auto-fill, min 220px, 20px gap, two columns under 760px), each card a 3 px ruled link with a 16:9 still, a 19px title, a 15px muted year line and its 16px strip canvas, lifting 3px with an 8px hard ink shadow on hover and focus-visible over 150ms ease-out, no lift under reduced motion. List it newest first."
3. "Add a toggle row above a chart: buttons in Bricolage 800 at 16px, 2px ink border, 5px 12px padding, `aria-pressed` with the pressed one in ink fill and paper text, hover ink fill, 44px tall under 760px. Lime `#c5f53d` stays the only highlight; don't use orange or blue for UI state."

## 11. Known gaps

- Body text links (in prose and notes) still get the browser's default focus ring; every button, the site bar, browse headings, footer links and How it works' `.button` use the site ring.
- Pressed (`:active`) states are styled only on `button` (scale); links and cards have none.
- Disabled is styled only on `button` (opacity 0.35); inputs have no disabled state.
- The hover card (`.hc`) and chart tooltips are pointer-only; their content reaches keyboard and screen-reader users through the hidden data tables, not the cards themselves.
- White against the era colours (2.49:1 orange, 2.28:1 blue, 1.27:1 lime) and the grey (1.48:1) is separated by the `--edge` line on the strips (2026-12-08). Not edged: white under 4 px wide (most single minutes on phones, and the film page strip's short windows, which stay faint on lime), the wall's 1 px gaps between rows (era colour above and below each row), the dimmed rows on group walls, and the speech windows How it works draws on its orange band before they become minutes.
- Share cards (`src/pages/share-cards/[...card].astro`) have their own scoped styles (58px question, 3 px text outlines in #111) and are only summarised here.
- The film strip's language labels (`.flab`, `global.css:179`) are 40 px tall buttons on a phone, under 44 px; they sit absolutely positioned on the strip, so growing them moves the strip's layout and waits for a design call. Inline links inside sentences (a film's year and genres, the numbers page's film lists) are text-height by design.
- Canvas drawing colours are duplicated as literals in scripts (`src/scripts/site.js`, `how.js`, `groups.js`, `strip.js`) rather than read from the CSS variables; a palette change has to touch both.

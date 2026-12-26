# ChangelogForge — DESIGN.md

The design system for the dark-forge studio. Drop this file into any AI
coding session (the getdesign.md pattern) and the output should look like
it belongs here. If a choice is not covered below, prefer the quieter one.

## Identity in one line

Black iron, molten orange, bone white. A release-engineering tool dressed
like a forge at night — cinematic photography, huge serif type, solid
colour. Never a generic SaaS dashboard.

## Colour tokens

| Token | Value | Use |
|---|---|---|
| `--iron` | `#080605` | Page background |
| `--iron-2` / `--iron-3` | `#100c09` / `#171209` | Raised bands, hover fills |
| `--panel` | `#120e0a` | Studio sheets, bento tiles |
| `--line` / `--line-2` | `#2b2118` / `#3d2d1e` | Hairlines, borders |
| `--bone` | `#f5ead9` | Primary text on dark |
| `--bone-2` / `--bone-3` | `#cbb99e` / `#97836a` | Secondary / muted text |
| `--molten` | `#ff5a1f` | The one accent: CTAs, stamps, emphasis |
| `--molten-2` | `#ff7a3d` | Accent text on dark (contrast-safe) |
| `--ember` | `#c93e0e` | Accent borders, underlines |
| `--coal` | `#140a05` | Text on molten fills |

Rules: solid colour only. No purple/blue gradients, no glassmorphism, no
neon. The single sanctioned gradient is the border-beam conic sweep on the
hero sample plate. Molten is rationed — if everything glows, nothing does.

## Typography

Self-hosted variable woff2 (no third-party font requests):

- **Fraunces** (serif, 400–900 + italic) — display headlines, version
  numbers, the footer wordmark. Italic molten word inside a bone headline
  is the signature move ("A release worth *shipping* out.").
- **Space Grotesk** (300–700) — UI and body text.
- **JetBrains Mono** (100–800) — eyebrows, labels, hashes, code, stamps.
  Eyebrows are uppercase, `letter-spacing: .3em`, molten-2.

Scale: hero `clamp(3.1rem, 9.2vw, 7.4rem)` / line-height `.98`;
section heads `clamp(2.6rem, 6vw, 4.6rem)`; sheet titles
`clamp(1.9rem, 4vw, 2.9rem)`; body `1rem–1.13rem`. Tight tracking
(`-.02em`) on display sizes only.

## Layout

- Max content width 1280px, side padding `clamp(1.1rem, 5vw, 4rem)`.
- Section rhythm: 120px vertical padding on desktop, 84px on mobile.
- Hero is `100svh`, full-bleed forge photograph, solid black shade
  (`rgba(8,6,5,.47)`) — never a gradient scrim.
- Studio modules are 26px-radius panels with a giant outlined ghost
  numeral (`-webkit-text-stroke`, molten at 16% alpha) top-right.
- Bento showcase: 4-column grid, wide tiles span 2, one molten tile max.
- Mobile (≤560px): single column, full-width CTAs, nav collapses to
  brand + one CTA. Nothing may overflow horizontally; the marquee is
  rotated −1.1° and scaled 1.02 to bleed safely.

## Motion rules

Motion is seasoning, not the meal. Everything below is disabled or
instant under `prefers-reduced-motion: reduce`.

- **Library:** Anime.js 3.2.2 via CDN (MIT), enhancing — never gating.
  If the CDN fails, CSS + IntersectionObserver reveals carry the page.
- **Hero entrance:** staggered rise (eyebrow → title lines → lede/CTAs →
  sample plate), `easeOutExpo`, plate settles on a spring
  `spring(1, 72, 11, 0)`.
- **Scroll reveals:** 34px rise + fade, 900ms, `--ease: cubic-bezier(.22,1,.36,1)`;
  grouped children (bento, method rules) stagger 90ms via Anime.js.
- **Magnetic buttons:** pull toward cursor (0.22×/0.32×), spring back
  `spring(1, 90, 12, 0)`. Fine pointers only.
- **Signature moment:** "Stamp this release" — stamp scales 2.6 → 0.9 →
  1.06 → 1 with rotation, sheet shudders, 18 ember sparks burst, then a
  1.15s pause before scrolling to the notes. Physics, not a fade.
- **Ambient:** canvas ember sparks rising over the hero photo, cursor
  spotlight (blurred solid molten disc), marquee 30s linear (pauses on
  hover), border beam 5.5s on the sample plate only.
- **Count-ups:** honest numbers only, once, 1.1s. Never animate a stat
  we cannot defend.

## Component patterns (original recreations)

Inspired by the pattern language of Aceternity UI / Magic UI / React Bits /
Motion Primitives — reimplemented from scratch in vanilla CSS/JS, no code
copied, no paid components: spotlight hero, marquee band, animated
rotating verb, bento grid, border beam, magnetic buttons, ghost numerals,
release timeline with molten nodes.

## Voice

Short, confident, workshop-plain. "Raw commits in. A release worth
shipping out." Honest numbers (7 modules, 6 drawers, 3 templates,
0 servers), sample data labelled as sample, limitations stated
(docs/METHOD.md). No lorem, no fake testimonials, no invented stats.

## Assets & attribution

- Photography: Unsplash (forge sparks / welder / tools), self-hosted as
  WebP. Credit line in the footer.
- Fonts: Fraunces, Space Grotesk, JetBrains Mono — SIL OFL 1.1.
- Icons: inline stroke SVGs in the Lucide style (ISC-licensed set);
  paths drawn for this project. Open Peeps (CC0) / unDraw / 3dicons were
  evaluated; the photographic direction won, so no illustration pack ships.
- Anime.js: MIT, via cdnjs.

## Don'ts

No gradients (except the one border beam), no glass cards, no emoji icons,
no stock "team smiling at laptop", no purple, no rounded-everything
dashboard chrome, no motion that blocks reading, no dark patterns.

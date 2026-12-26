# Contributing to ChangelogForge

Thanks for helping maintainers ship calmer releases.

## Setup
No build step. Clone, serve the folder with any static server, open it.
Run tests with `node --test tests/*.mjs` (Node 18+).

## Ground rules
- `parser.js` and `semver.js` stay pure (no DOM) so they remain unit-testable.
- Every new parse rule or bump rule needs a test in `tests/`.
- All user input must be escaped before reaching the DOM — use `esc()` from `utils.js`.
- Design language is letterpress: cream paper, ink, stamp red, serif display.
  No gradients-as-decoration, no glassmorphism, no emoji icons.
- Keep it dependency-free. If a feature needs a library, open an issue first.

## Pull requests
Small, focused PRs with a clear description and passing tests merge fastest.
Describe *what a maintainer can now do* that they could not before.

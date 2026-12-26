# Architecture

Static site, no build step, no dependencies, no server.

```
index.html                  seven numbered sections + adoption footer
assets/css/styles.css       letterpress design system (paper, ink, stamp red)
assets/js/
  parser.js   pure: git log / conventional commits -> structured commits, credits
  semver.js   pure: next version + explanation trail (docs/METHOD.md)
  charts.js   inline-SVG bar charts (no chart library)
  store.js    localStorage persistence (single versioned key)
  utils.js    escaping, safe markdown->HTML, download/copy helpers
  app.js      state, rendering, events — the only DOM-aware module
tests/        node --test suites for parser, semver, credits
```

## Decisions
- **Pure core, thin shell.** Parsing and versioning never touch the DOM, so the
  exact code the browser runs is the code Node tests.
- **Escape first.** The markdown preview escapes all HTML, then applies a small
  formatting subset to the escaped text. Raw HTML can never execute.
- **State is one object**, saved debounced to `localStorage` under a versioned
  key; archive import validates and coerces every field.
- **No framework.** Seven sections, one render pass per change; the page stays
  fast and view-source friendly — fitting for a maintainer tool.

# ChangelogForge — Release Engineering Studio

![License: MIT](https://img.shields.io/badge/license-MIT-1c1710)
![Tests](https://img.shields.io/badge/tests-node%20%2B%20unittest-ff5a1f)
![No build step](https://img.shields.io/badge/build-none-171209)
![Privacy](https://img.shields.io/badge/analytics-none-171209)

**Paste your commits. Get a stamped, versioned release sheet.**
ChangelogForge turns raw `git log` output into grouped release notes, works out the
next semantic version *and shows its working*, credits every contributor, and exports
a GitHub release draft — entirely in your browser. No account, no server, no tracking.

Live: https://changelog-forge-scorpion21.vercel.app/

## What it does

| No. | Module | What happens |
|---|---|---|
| 01 | Commit Intake | Parses `git log --oneline`, full `git log`, conventional commits (`feat!:` / `BREAKING CHANGE`) and plain lines |
| 02 | Grouping Board | Auto-sorts into Breaking / Features / Fixes / Performance / Docs / Chores; edit, move, exclude |
| 03 | Version, Worked Out | Semver calculator with pre-1.0 rules toggle and an explanation trail citing the deciding commits |
| 04 | Contributor Credits | Authors + `Co-authored-by:` counted, credits markdown generated |
| 05 | Release Notes | Markdown editor + live printed proof; Keep a Changelog, GitHub, and minimal templates |
| 06 | Release Draft | Suggested tag, GitHub release draft JSON, breaking-aware ship checklist |
| 07 | The Archive | Past releases in localStorage, search, SVG charts, import/export JSON |

## Quick start

```bash
git clone https://github.com/mohanrathodmr/changelog-forge.git
cd changelog-forge
# any static server works — there is no build step
python3 -m http.server 8000   # then open http://localhost:8000
node --test tests/*.mjs       # run the parser + semver test suite
```

Try it in 20 seconds: open the site, press **Load sample commits**, then
**Stamp this release**.

## Also in your terminal: the Python CLI

The same parser + semver engine, as a single dependency-free Python file
(standard library only, Python 3.9+):

```bash
./install.sh    # installs `changelog-forge` to ~/.local/bin
git log --oneline v1.4.2..HEAD | changelog-forge --current 1.4.2 --project my-lib
git log v1.4.2..HEAD | changelog-forge --current 1.4.2 --json | jq .next_version
python3 -m unittest discover -s cli -v   # CLI tests (mirror the JS suite)
```

Or with Docker — studio and CLI in one small Alpine image:

```bash
docker build -t changelog-forge .
docker run --rm -p 8080:8080 changelog-forge     # web studio on :8080
```

## Tech, honestly

| Layer | What it actually is |
|---|---|
| Web studio | Vanilla HTML/CSS/JS modules. No framework, no build step. Self-hosted Fraunces / Space Grotesk / JetBrains Mono (woff2) and forge photography (Unsplash) so first paint needs no third-party requests |
| Motion | CSS transitions + IntersectionObserver reveals, canvas ember sparks, magnetic buttons — all disabled under `prefers-reduced-motion` |
| Engine | `parser.js` + `semver.js`: pure, DOM-free, JSDoc-typed, unit-tested with Node's built-in runner |
| CLI | `cli/changelog_forge.py`: Python stdlib only (argparse/dataclasses), `unittest` suite mirroring the JS cases so the two engines cannot drift |
| Data | Browser `localStorage` archive; `db/schema.sql` documents the same model relationally (SQLite/Postgres subset) for a future server archive — no server runs it today |
| CI / ship | GitHub Actions: Node tests, Python 3.9 + 3.12 CLI tests, Docker build + smoke test. Deployed as static files on Vercel |


## Architecture

```mermaid
flowchart LR
  A[Paste git log] --> B[parser.js<br/>structured commits]
  B --> C[Grouping board<br/>edit / move / exclude]
  C --> D[semver.js<br/>next version + trail]
  C --> E[Credits<br/>authors + co-authors]
  D --> F[Notes editor<br/>3 templates, safe preview]
  E --> F
  F --> G[GitHub draft JSON<br/>+ checklist]
  G --> H[(Archive<br/>localStorage)]
  H --> I[charts.js<br/>inline SVG]
```

Pure modules (`parser.js`, `semver.js`) have no DOM access and are unit-tested with
Node's built-in runner. `app.js` wires them to the page; all user input is escaped
before it reaches the DOM (see `utils.js`).

## The method

Version bumps follow Semantic Versioning + Conventional Commits, with the pre-1.0
rules as an explicit toggle and docs/chore-only releases configurable. The full,
original write-up — including limitations — is in [docs/METHOD.md](docs/METHOD.md).
Why this exists, and how it differs from release-please / semantic-release /
git-cliff, is in [docs/RESEARCH.md](docs/RESEARCH.md) (honest version).

## Privacy

No analytics, no tracking — your data stays in your browser (`localStorage`).
Nothing is uploaded anywhere; exports are files you download yourself.

## Maintainer

Built and maintained by **Mohan Rathod** ([@mohanrathodmr](https://github.com/mohanrathodmr)).
Issues and pull requests welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).
If ChangelogForge saved you a release-day headache, a star helps other maintainers find it.

## License

MIT — see [LICENSE](LICENSE).

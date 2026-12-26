# The ChangelogForge Method

An original, deliberately small method for turning commits into a version and
release notes — designed so a maintainer can audit every decision.

## 1. Parsing
Input is detected in this order:
1. **Full `git log`** — blocks starting `commit <sha>`; `Author:` gives the
   author, the indented body is scanned for `BREAKING CHANGE` and
   `Co-authored-by:` trailers.
2. **Oneline / plain lines** — an optional 7–40 char hex hash prefix, then the
   subject. Lines starting with `#` are ignored.

Subjects are then read as Conventional Commits when they match
`type(scope)!: subject` with a known type. Anything else is kept verbatim as an
untyped change — the tool never invents a type it cannot see.

## 2. Grouping
Breaking changes always form their own group, whatever their type.
Otherwise: `feat` → Features, `fix`/`revert` → Fixes, `perf` → Performance,
`docs` → Documentation, everything else (including untyped) → Chores & Internal.
The maintainer can move, edit, or exclude any item; excluded items are invisible
to every later step.

## 3. Version bump
The highest-severity active change decides, exactly once:
- any breaking change → **major**
- else any `feat` → **minor**
- else any `fix`/`perf`/`revert` → **patch**
- else (docs/chores/untyped only) → **patch or none**, maintainer's setting

**Pre-1.0 rules** (SemVer spec item 4, on by default, toggleable): while the
major version is 0, breaking → minor and `feat` → patch. This is the single most
common source of "wrong version" surprises, so the UI states when it applied.

Prerelease suffixes are dropped on bump (`1.0.0-beta.1` + fix → `1.0.1`); the
tool does not guess prerelease increments.

## 4. The explanation trail
Every bump lists the exact commits that forced it and why. If the trail looks
wrong, the grouping board is where you fix it — the version follows.

## Limitations (honest)
- No repository access: hashes are shown, not linked, unless you add links in notes.
- Merge commits and squash messages are read as written; messy history gives messy groups.
- Author identity is name-based; the same person under two names counts twice.
- The bump is a recommendation from commit messages, not a substitute for
  knowing your public API surface.

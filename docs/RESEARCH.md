# Research: why another release tool?

## The problem
Release notes are usually written at the worst moment — after the work, under
time pressure, by scrolling `git log` and formatting by hand. The version bump
is often a gut call, contributors get forgotten, and breaking changes hide in
the middle of a list.

## Existing tools, honestly
- **semantic-release / release-please** — excellent, fully automated CI
  pipelines. They need repo setup, tokens, and buy-in to a workflow; they are
  not something you open for one release of a side project.
- **git-cliff** — a powerful Rust CLI with rich templating. Great if you live
  in the terminal and want a config file; overkill for a quick human-edited note.
- **GitHub's generated release notes** — one click, but flat: no grouping
  control, no version reasoning, no credits beyond PR authors.
- **Keep a Changelog** — a format, not a tool; someone still writes it by hand.

## The gap ChangelogForge fills
A zero-setup, human-in-the-loop studio: paste commits, *see and fix* the
grouping, read *why* the version is what it is, then export. It deliberately
does not publish anything — the maintainer stays the publisher. It works
offline, on private code, with nothing uploaded.

## What it is not
Not a CI pipeline, not a replacement for semantic-release on a large team, and
not magic: garbage commit messages still need a human edit on the board. That
edit step is the point.

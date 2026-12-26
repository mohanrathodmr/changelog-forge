# Security Policy

ChangelogForge runs entirely in the browser: no server, no accounts, no
analytics. Your commits and archive never leave your device unless you export
them yourself.

## Reporting a vulnerability
Please open a private report via GitHub Security Advisories on this repository,
or a regular issue if the problem is not sensitive (e.g. an XSS in the preview).
Include the exact input that triggers it. We aim to acknowledge within a week.

## Scope notes
- The markdown preview escapes HTML before applying formatting rules; raw HTML
  in notes is shown as text, never executed.
- Archive import validates shape and coerces fields before storing.

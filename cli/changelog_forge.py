#!/usr/bin/env python3
"""ChangelogForge CLI — the forge, in your terminal.

A dependency-free (Python 3.9+ standard library only) twin of the web
studio's parser and semver engine. Feed it `git log` output and it prints
grouped, versioned, credited release notes — and can show its working.

Examples:
    git log --oneline v1.4.2..HEAD | changelog-forge --current 1.4.2
    git log v1.4.2..HEAD > log.txt
    changelog-forge log.txt --current 1.4.2 --project my-lib -o RELEASE.md
    changelog-forge log.txt --current 0.9.0 --json | jq .next_version

Exit codes: 0 ok · 2 usage/input error (bad version, unreadable file).
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from dataclasses import asdict, dataclass, field
from datetime import date

GROUPS = [
    ("breaking", "Breaking Changes"),
    ("features", "Features"),
    ("fixes", "Fixes"),
    ("performance", "Performance"),
    ("docs", "Documentation"),
    ("chores", "Chores & Internal"),
]
TYPE_GROUP = {
    "feat": "features", "feature": "features", "fix": "fixes",
    "bugfix": "fixes", "perf": "performance", "docs": "docs", "doc": "docs",
    "chore": "chores", "refactor": "chores", "test": "chores", "ci": "chores",
    "build": "chores", "style": "chores", "revert": "fixes",
}
KNOWN_TYPES = {"feat", "fix", "perf", "docs", "chore", "refactor", "test",
               "ci", "build", "style", "revert"}
CONV = re.compile(r"^(\w+)(\(([^)]+)\))?(!)?:\s*(.+)$")
VERSION = re.compile(
    r"^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$")


@dataclass
class Commit:
    hash: str = ""
    type: str = ""
    scope: str = ""
    subject: str = ""
    breaking: bool = False
    author: str = ""
    co_authors: list = field(default_factory=list)

    @property
    def group(self) -> str:
        if self.breaking:
            return "breaking"
        return TYPE_GROUP.get(self.type.lower(), "chores")


def _make_commit(hash_="", subject="", author="", body=""):
    type_, scope, breaking, text = "", "", False, subject.strip()
    m = CONV.match(text)
    if m and (m.group(1).lower() in TYPE_GROUP
              or m.group(1).lower() in KNOWN_TYPES):
        type_ = m.group(1).lower()
        scope = m.group(3) or ""
        breaking = bool(m.group(4))
        text = m.group(5).strip()
    if re.search(r"BREAKING[ -]CHANGE", body, re.I) or \
            re.search(r"BREAKING[ -]CHANGE", subject, re.I):
        breaking = True
    co = [c.strip() for c in
          re.findall(r"Co-authored-by:\s*([^<\n]+)(?:<[^>]*>)?", body, re.I)]
    return Commit(
        hash=hash_[:12], type=type_, scope=scope, subject=text,
        breaking=breaking,
        author=re.sub(r"<[^>]*>", "", author).strip(),
        co_authors=list(dict.fromkeys(co)),
    )


def parse_commits(text: str) -> list:
    """Parse full `git log`, `--oneline`, conventional, or plain lines."""
    text = (text or "").replace("\r\n", "\n").strip()
    if not text:
        return []
    commits = []
    if re.search(r"^commit [0-9a-f]{7,40}\b", text, re.M):
        for block in re.split(r"\n(?=commit [0-9a-f]{7,40}\b)", text):
            lines = block.split("\n")
            m = re.match(r"^commit ([0-9a-f]+)", lines[0])
            hash_ = m.group(1) if m else ""
            author, body_lines, subject = "", [], ""
            for line in lines[1:]:
                if re.match(r"^Author:", line, re.I):
                    author = re.sub(r"^Author:\s*", "", line, flags=re.I)
                elif re.match(r"^(Date|Merge):", line, re.I):
                    continue
                else:
                    t = re.sub(r"^ {4}", "", line)
                    if not subject and t.strip():
                        subject = t.strip()
                    else:
                        body_lines.append(t)
            if subject:
                commits.append(_make_commit(hash_, subject, author,
                                            "\n".join(body_lines)))
        return commits
    for raw in text.split("\n"):
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        m = re.match(r"^([0-9a-f]{7,40})\s+(.+)$", line, re.I)
        if m and re.search(r"[0-9]", m.group(1)):
            commits.append(_make_commit(m.group(1), m.group(2)))
            continue
        commits.append(_make_commit(subject=re.sub(r"^[-*]\s+", "", line)))
    return commits


def extract_credits(commits) -> list:
    """Count authors and co-authors, most contributions first."""
    people = {}

    def add(name, role):
        key = name.strip().lower()
        if not key:
            return
        e = people.setdefault(key, {"name": name.strip(), "commits": 0,
                                    "co_authored": 0, "total": 0})
        e["commits" if role == "author" else "co_authored"] += 1
        e["total"] += 1

    for c in commits:
        if c.author:
            add(c.author, "author")
        for name in c.co_authors:
            add(name, "co")
    return sorted(people.values(), key=lambda e: (-e["total"], e["name"]))


def parse_version(v: str):
    m = VERSION.match(re.sub(r"^v", "", (v or "").strip(), flags=re.I))
    if not m:
        return None
    return {"major": int(m.group(1)), "minor": int(m.group(2)),
            "patch": int(m.group(3)), "pre": m.group(4) or ""}


def format_version(v) -> str:
    return f"{v['major']}.{v['minor']}.{v['patch']}" + \
        (f"-{v['pre']}" if v["pre"] else "")


def compute_next(current: str, commits, pre_one_rules=True,
                 chore_bump="patch") -> dict:
    """Next semver + the explanation trail (same rules as the web studio)."""
    cur = parse_version(current)
    if not cur:
        return {"error": "Enter a valid version like 1.4.2 "
                         "(optionally v1.4.2 or 1.0.0-beta.1)."}
    breaking = [c for c in commits if c.breaking]
    feats = [c for c in commits if not c.breaking and c.type == "feat"]
    fixes = [c for c in commits
             if not c.breaking and c.type in ("fix", "perf", "revert")]
    others = [c for c in commits
              if c not in breaking and c not in feats and c not in fixes]
    pre1 = cur["major"] == 0 and pre_one_rules
    bump, reasons = "none", []

    def cite(items, why):
        reasons.extend({"hash": c.hash or "—", "subject": c.subject,
                        "why": why} for c in items)

    if breaking:
        bump = "minor" if pre1 else "major"
        cite(breaking, "breaking change (pre-1.0: minor, not major)"
             if pre1 else "breaking change")
    elif feats:
        bump = "patch" if pre1 else "minor"
        cite(feats, "new feature (pre-1.0: patch)" if pre1 else "new feature")
    elif fixes:
        bump = "patch"
        cite(fixes, "fix / performance")
    elif others and chore_bump == "patch":
        bump = "patch"
        cite(others, "docs/chore only — patch by your setting")
    elif others:
        cite(others, "docs/chore only — no bump by your setting")

    nxt = dict(cur, pre="")
    if bump == "major":
        nxt.update(major=nxt["major"] + 1, minor=0, patch=0)
    elif bump == "minor":
        nxt.update(minor=nxt["minor"] + 1, patch=0)
    elif bump == "patch":
        nxt["patch"] += 1
    return {
        "current": format_version(cur), "next": format_version(nxt),
        "bump": bump,
        "pre1_applied": bool(pre1 and (breaking or feats)),
        "counts": {"breaking": len(breaking), "features": len(feats),
                   "fixes": len(fixes), "other": len(others),
                   "total": len(commits)},
        "reasons": reasons,
    }


def _cap(s: str) -> str:
    return s[:1].upper() + s[1:] if s else s


def _line(c: Commit, github=False) -> str:
    scope = f"**{c.scope}:** " if c.scope else ""
    hash_ = (f" ({c.hash})" if github else f" `{c.hash}`") if c.hash else ""
    return f"- {scope}{_cap(c.subject)}{hash_}"


def build_notes(project, current, sv, commits, template="keepachangelog",
                today=None) -> str:
    version = sv["next"]
    today = today or date.today().isoformat()
    credits = extract_credits(commits)
    grouped = [(gid, label, [c for c in commits if c.group == gid])
               for gid, label in GROUPS]
    grouped = [g for g in grouped if g[2]]

    def credits_md():
        lines = ["## Contributors", ""]
        for c in credits:
            extra = (f" ({c['co_authored']} co-authored)"
                     if c["co_authored"] else "")
            noun = "contribution" if c["total"] == 1 else "contributions"
            lines.append(f"- {c['name']} — {c['total']} {noun}{extra}")
        return "\n".join(lines) + "\n"

    if template == "minimal":
        out = f"# {project} {version} ({today})\n\n"
        for _, label, items in grouped:
            out += f"## {label}\n" + "\n".join(_line(c) for c in items) + "\n\n"
        if credits:
            out += credits_md()
        return out.strip() + "\n"
    if template == "github":
        out = f"## What's Changed in {version}\n\n"
        if any(gid == "breaking" for gid, _, _ in grouped):
            out += "> **Breaking:** read the migration notes before upgrading.\n\n"
        for _, label, items in grouped:
            out += f"### {label}\n" + \
                "\n".join(_line(c, github=True) for c in items) + "\n\n"
        if credits:
            out += "### Contributors\n" + "\n".join(
                f"- @{c['name'].replace(' ', '')} ({c['name']})"
                for c in credits) + "\n\n"
        out += f"**Full Changelog**: compare `v{current}...v{version}`\n"
        return out
    kacl = {"breaking": "Changed", "features": "Added", "fixes": "Fixed",
            "performance": "Changed", "docs": "Changed", "chores": "Changed"}
    merged = {}
    for gid, label, items in grouped:
        merged.setdefault(kacl[gid], []).extend((label, c) for c in items)
    out = (f"# Changelog\n\nAll notable changes to {project} are documented "
           f"here.\nFormat follows Keep a Changelog; versioning follows "
           f"Semantic Versioning.\n\n## [{version}] - {today}\n\n")
    for key in ("Added", "Changed", "Fixed"):
        if not merged.get(key):
            continue
        out += f"### {key}\n"
        for label, c in merged[key]:
            if label == "Breaking Changes":
                hash_ = f" `{c.hash}`" if c.hash else ""
                out += f"- **BREAKING:** {_cap(c.subject)}{hash_}\n"
            else:
                out += _line(c) + "\n"
        out += "\n"
    if credits:
        out += credits_md() + "\n"
    return out.strip() + "\n"


def main(argv=None) -> int:
    p = argparse.ArgumentParser(
        prog="changelog-forge",
        description="Turn git log output into grouped, versioned, "
                    "credited release notes.")
    p.add_argument("input", nargs="?", default="-",
                   help="git log file to read (default: stdin)")
    p.add_argument("--current", required=True,
                   help="current version, e.g. 1.4.2")
    p.add_argument("--project", default="your-project")
    p.add_argument("--template", default="keepachangelog",
                   choices=["keepachangelog", "github", "minimal"])
    p.add_argument("--no-pre-one", action="store_true",
                   help="disable pre-1.0 semver rules")
    p.add_argument("--chore-bump", default="patch",
                   choices=["patch", "none"],
                   help="bump when only docs/chores changed")
    p.add_argument("--json", action="store_true",
                   help="emit machine-readable JSON instead of markdown")
    p.add_argument("-o", "--output", help="write notes to this file")
    args = p.parse_args(argv)

    try:
        text = sys.stdin.read() if args.input == "-" else \
            open(args.input, encoding="utf-8").read()
    except OSError as e:
        print(f"changelog-forge: cannot read input: {e}", file=sys.stderr)
        return 2

    commits = parse_commits(text)
    sv = compute_next(args.current, commits,
                      pre_one_rules=not args.no_pre_one,
                      chore_bump=args.chore_bump)
    if "error" in sv:
        print(f"changelog-forge: {sv['error']}", file=sys.stderr)
        return 2
    notes = build_notes(args.project, sv["current"], sv, commits,
                        args.template)

    if args.json:
        payload = {
            "project": args.project, "current_version": sv["current"],
            "next_version": sv["next"], "bump": sv["bump"],
            "pre1_applied": sv["pre1_applied"], "counts": sv["counts"],
            "reasons": sv["reasons"],
            "credits": extract_credits(commits),
            "commits": [dict(asdict(c), group=c.group) for c in commits],
            "notes_markdown": notes,
        }
        print(json.dumps(payload, indent=2))
        return 0

    if args.output:
        with open(args.output, "w", encoding="utf-8") as f:
            f.write(notes)
        print(f"{args.project} {sv['current']} -> {sv['next']} "
              f"({sv['bump']} bump) written to {args.output}",
              file=sys.stderr)
    else:
        sys.stdout.write(notes)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

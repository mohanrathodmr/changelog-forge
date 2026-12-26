"""Unit tests for the ChangelogForge CLI (stdlib unittest, no deps).

Run:  python3 -m unittest discover -s cli -v
The cases mirror tests/parser.test.mjs + tests/semver.test.mjs so the
Python and JavaScript engines cannot silently drift apart.
"""
import json
import subprocess
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from changelog_forge import (  # noqa: E402
    build_notes, compute_next, extract_credits, parse_commits, parse_version,
)

SAMPLE = """a1b2c3d feat(parser): support git log --oneline input
e4f5a6b feat!: drop Node 16 support
7c8d9e0 fix(editor): escape HTML in live preview
1a2b3c4 perf(charts): render SVG in one pass
5d6e7f8 docs: document the semver method
9a0b1c2 chore(ci): pin actions to SHAs"""

SAMPLE_FULL = """commit 9f31ac2e77b04d1a
Author: Mohan Rathod <mohan@example.com>
Date:   Mon Dec 22 10:00:00 2026 +0530

    feat(api)!: rename /v1/notes to /v2/notes

    BREAKING CHANGE: clients must update the base path.
    Co-authored-by: Pawan Rathod <pawan@example.com>"""


class ParserTests(unittest.TestCase):
    def test_oneline_hash_type_scope(self):
        [c] = parse_commits("a1b2c3d feat(parser): support git log input")
        self.assertEqual((c.hash, c.type, c.scope, c.group),
                         ("a1b2c3d", "feat", "parser", "features"))

    def test_bang_marks_breaking(self):
        [c] = parse_commits("e4f5a6b feat!: drop Node 16 support")
        self.assertTrue(c.breaking)
        self.assertEqual(c.group, "breaking")

    def test_type_groups(self):
        commits = parse_commits(SAMPLE)
        self.assertEqual([c.group for c in commits],
                         ["features", "breaking", "fixes",
                          "performance", "docs", "chores"])

    def test_plain_lines_untyped(self):
        [c] = parse_commits("Tidy the release checklist")
        self.assertEqual((c.type, c.group), ("", "chores"))

    def test_empty_and_comments(self):
        self.assertEqual(parse_commits(""), [])
        self.assertEqual(parse_commits("# just a comment\n"), [])

    def test_full_log_author_breaking_coauthor(self):
        [c] = parse_commits(SAMPLE_FULL)
        self.assertEqual(c.author, "Mohan Rathod")
        self.assertTrue(c.breaking)
        self.assertEqual(c.co_authors, ["Pawan Rathod"])

    def test_credits_counted(self):
        credits = extract_credits(parse_commits(SAMPLE_FULL))
        self.assertEqual({c["name"]: c["total"] for c in credits},
                         {"Mohan Rathod": 1, "Pawan Rathod": 1})


class SemverTests(unittest.TestCase):
    def test_parse_version(self):
        self.assertEqual(parse_version("v1.4.2")["major"], 1)
        self.assertEqual(parse_version("1.0.0-beta.1")["pre"], "beta.1")
        self.assertIsNone(parse_version("banana"))

    def test_breaking_major(self):
        sv = compute_next("1.4.2", parse_commits(SAMPLE))
        self.assertEqual((sv["next"], sv["bump"]), ("2.0.0", "major"))

    def test_feat_minor_fix_patch(self):
        self.assertEqual(compute_next(
            "1.4.2", parse_commits("a1b2c3d feat: x"))["next"], "1.5.0")
        self.assertEqual(compute_next(
            "1.4.2", parse_commits("a1b2c3d fix: x"))["next"], "1.4.3")

    def test_pre_one_rules(self):
        sv = compute_next("0.9.0", parse_commits("e4f5a6b feat!: x"))
        self.assertEqual((sv["next"], sv["bump"]), ("0.10.0", "minor"))
        sv = compute_next("0.9.0", parse_commits("e4f5a6b feat!: x"),
                          pre_one_rules=False)
        self.assertEqual(sv["next"], "1.0.0")

    def test_chore_bump_setting(self):
        docs = parse_commits("5d6e7f8 docs: readme")
        self.assertEqual(compute_next("1.4.2", docs)["next"], "1.4.3")
        self.assertEqual(compute_next("1.4.2", docs,
                                      chore_bump="none")["next"], "1.4.2")

    def test_trail_cites_deciding_commit(self):
        sv = compute_next("1.4.2", parse_commits(SAMPLE))
        self.assertEqual(sv["reasons"][0]["hash"], "e4f5a6b")

    def test_invalid_version_is_error_not_guess(self):
        self.assertIn("error", compute_next("banana", []))


class NotesAndCliTests(unittest.TestCase):
    def test_keepachangelog_notes(self):
        commits = parse_commits(SAMPLE)
        sv = compute_next("1.4.2", commits)
        notes = build_notes("demo", "1.4.2", sv, commits,
                            today="2026-12-26")
        self.assertIn("## [2.0.0] - 2026-12-26", notes)
        self.assertIn("**BREAKING:** Drop Node 16 support", notes)
        self.assertIn("### Added", notes)

    def test_cli_json_end_to_end(self):
        cli = Path(__file__).parent / "changelog_forge.py"
        proc = subprocess.run(
            [sys.executable, str(cli), "--current", "1.4.2",
             "--project", "demo", "--json"],
            input=SAMPLE, capture_output=True, text=True, check=True)
        payload = json.loads(proc.stdout)
        self.assertEqual(payload["next_version"], "2.0.0")
        self.assertEqual(payload["counts"]["total"], 6)

    def test_cli_bad_version_exit_code(self):
        cli = Path(__file__).parent / "changelog_forge.py"
        proc = subprocess.run(
            [sys.executable, str(cli), "--current", "banana"],
            input=SAMPLE, capture_output=True, text=True)
        self.assertEqual(proc.returncode, 2)


if __name__ == "__main__":
    unittest.main()

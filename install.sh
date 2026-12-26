#!/usr/bin/env sh
# ChangelogForge CLI installer — copies the single-file Python CLI onto
# your PATH. No dependencies beyond Python 3.9+. Safe to re-run.
set -eu

SRC="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)/cli/changelog_forge.py"
DEST_DIR="${CHANGELOG_FORGE_BIN:-$HOME/.local/bin}"
DEST="$DEST_DIR/changelog-forge"

command -v python3 >/dev/null 2>&1 || {
  echo "install.sh: python3 not found — install Python 3.9+ first." >&2; exit 1; }
[ -f "$SRC" ] || { echo "install.sh: cannot find $SRC" >&2; exit 1; }

mkdir -p "$DEST_DIR"
cp "$SRC" "$DEST"
chmod +x "$DEST"
echo "Installed: $DEST"

case ":$PATH:" in
  *":$DEST_DIR:"*) ;;
  *) echo "Note: $DEST_DIR is not on your PATH. Add this to your shell profile:"
     echo "  export PATH=\"$DEST_DIR:\$PATH\"" ;;
esac

echo "Try it:  git log --oneline -20 | changelog-forge --current 1.4.2"

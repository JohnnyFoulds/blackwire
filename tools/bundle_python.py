#!/usr/bin/env python3
"""Bundle python/blackwire/*.py into web/py_bundle.json for Pyodide."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PKG = ROOT / "python" / "blackwire"
OUT = ROOT / "web" / "py_bundle.json"


def main() -> None:
    files: dict[str, str] = {}
    for path in sorted(PKG.rglob("*.py")):
        rel = f"blackwire/{path.relative_to(PKG).as_posix()}"
        files[rel] = path.read_text(encoding="utf-8")
    canonical = json.dumps(files, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    digest = hashlib.sha256(canonical.encode("utf-8")).hexdigest()[:16]
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({"hash": digest, "files": files}, separators=(",", ":")), encoding="utf-8")
    size_kb = OUT.stat().st_size / 1024.0
    print(f"Bundled {len(files)} Python modules -> {OUT.relative_to(ROOT)} ({size_kb:.1f} KB, hash {digest})")


if __name__ == "__main__":
    main()

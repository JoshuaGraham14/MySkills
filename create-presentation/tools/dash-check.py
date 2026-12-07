#!/usr/bin/env python3
"""dash-check.py [paths...]: list every en or em dash in authored files (the house style has none).

Defaults to src/, script/ and the markdown at the top level. Mirrored upstream docs are exempt.
"""
import pathlib, sys

roots = [pathlib.Path(p) for p in sys.argv[1:]] or [pathlib.Path("src"), pathlib.Path("script"), *pathlib.Path(".").glob("*.md")]
exts = {".ts", ".tsx", ".css", ".md", ".html", ".json", ".py", ".sh"}
bad = []
for root in roots:
    files = [root] if root.is_file() else [p for p in root.rglob("*") if p.suffix in exts and "node_modules" not in p.parts and "upstream" not in p.parts]
    for f in files:
        for i, line in enumerate(f.read_text(errors="ignore").splitlines(), 1):
            if "\u2013" in line or "\u2014" in line:
                bad.append(f"{f}:{i}: {line.strip()[:100]}")
print("\n".join(bad) if bad else "no dashes")
sys.exit(1 if bad else 0)

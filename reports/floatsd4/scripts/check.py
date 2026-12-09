#!/usr/bin/env python3
"""Check the report sources and build log. Run from reports/floatsd4/."""
import glob
import re
import sys

problems = []
files = ["main.tex"] + sorted(
    glob.glob("sections/*.tex") + glob.glob("figures/*.tex") + glob.glob("generated/*.tex")
)
cjk = re.compile("[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]")
ident = re.compile(r"\b[Bb]0\d{7}\b|ntu\.edu\.tw")

for path in files:
    try:
        with open(path, encoding="utf-8") as f:
            for n, line in enumerate(f, 1):
                if cjk.search(line):
                    problems.append(f"{path}:{n}: Chinese character")
                if ident.search(line):
                    problems.append(f"{path}:{n}: student ID or ntu.edu.tw address")
    except FileNotFoundError:
        problems.append(f"{path}: missing")

# Review Focus 2: Sparse PE must not read as finished silicon
try:
    with open("sections/sparse.tex", encoding="utf-8") as f:
        sparse = f.read()
    for phrase in ("implemented and verified", "we implemented the SparsePE"):
        if phrase.lower() in sparse.lower():
            problems.append(f"sections/sparse.tex: forbidden wording: {phrase!r}")
except FileNotFoundError:
    pass

# Review Focus 3: the MAC architecture must be credited to hsieh2021 in the first paragraph
try:
    with open("sections/mac.tex", encoding="utf-8") as f:
        mac = f.read()
    m = re.search(r"\\section\{[^}]*\}(?:\\label\{[^}]*\})?[ \t]*\n(.*?)(\n[ \t]*\n|\Z)", mac, re.S)
    if not m or not re.search(r"\\cite\{[^}]*hsieh2021[^}]*\}", m.group(1)):
        problems.append("sections/mac.tex: first paragraph does not cite hsieh2021")
except FileNotFoundError:
    pass

# stale build log
try:
    import os
    t = os.path.getmtime("main.log")
    srcs = ["main.tex"] + glob.glob("sections/*.tex") + glob.glob("figures/*.tex") + glob.glob("generated/*.tex")
    if any(os.path.getmtime(x) > t for x in srcs):
        problems.append("main.log is older than the sources: rebuild first")
except FileNotFoundError:
    pass

# undefined references/citations only (not "Font shape ... undefined")
undef = re.compile(r"(Reference|Citation|Label).*undefined|undefined (references|citations)", re.I)
try:
    with open("main.log", encoding="utf-8", errors="replace") as f:
        for n, line in enumerate(f, 1):
            if undef.search(line):
                problems.append(f"main.log:{n}: {line.strip()}")
except FileNotFoundError:
    problems.append("main.log missing: build first")

if problems:
    print("\n".join(problems))
    sys.exit(1)
print("OK")

#!/usr/bin/env python3
"""Check the GCN report sources and build log. Run from reports/gcn/."""
import pathlib, glob
import os
import re
import sys

problems = []
sections = sorted(glob.glob("sections/*.tex"))
figures = sorted(glob.glob("figures/*.tex"))
files = ["main.tex"] + sections + figures
text = {}
for path in files:
    try:
        with open(path, encoding="utf-8") as f:
            text[path] = f.read()
    except FileNotFoundError:
        problems.append(f"{path}: missing")
allsrc = "\n".join(text.values())

cjk = re.compile("[一-鿿　-〿＀-￯]")
ident = re.compile(r"\b[Bb]0\d{7}\b|ntu\.edu\.tw|\b09\d{2}-?\d{3}-?\d{3}\b|[\w.+-]+@[\w-]+\.[\w.]+")
# Review Focus 4: claims the draft does not make, and polar-code leftovers
forbidden = re.compile(r"20\s*\$?\s*(\\times|×|x)\b|20-fold|polar|\bCRC\b|\bSNR\b|frame error|implements?\s+GCoD", re.I)
# Review Focus 2: never read as measured silicon
measured = re.compile(r"measur|tested on|silicon results", re.I)
allowed = re.compile(r"plan|not reported|not measured", re.I)
# Review Focus 5: no part credited to one author
author = re.compile(r"Chuang|Chiu|Yeh")

for path, src in text.items():
    bib = src.find(r"\begin{thebibliography}") if path == "main.tex" else -1
    for n, line in enumerate(src.splitlines(), 1):
        if cjk.search(line):
            problems.append(f"{path}:{n}: Chinese character")
        if ident.search(line):
            problems.append(f"{path}:{n}: student ID, phone number or e-mail")
        if forbidden.search(line):
            problems.append(f"{path}:{n}: claim not in the draft or polar-code leftover: {line.strip()[:80]}")
        if measured.search(line) and not allowed.search(line):
            problems.append(f"{path}:{n}: reads as measured silicon: {line.strip()[:80]}")
        if path in sections and author.search(line):
            problems.append(f"{path}:{n}: author name in a section")
    # GCoD only in the introduction and the bibliography
    for m in re.finditer("GCoD", src):
        ok = path == "sections/intro.tex" or (path == "main.tex" and bib != -1 and m.start() > bib)
        if not ok:
            problems.append(f"{path}: GCoD outside the introduction and the bibliography")

# Review Focus 1: the draft's values, as typed in LaTeX
REQUIRED = ["67.06", "67.69", "11.3", "22.6", "4.9", "14.6", "16.2", "37.2", "1500.24", "1499.78", "23.9",
            "100~MHz", "1.8~V", "SB40", "40 pads", "0.18", "clk", "rst",
            r"i\_req", r"i\_cmd", r"i\_data", r"o\_valid", r"o\_result", r"o\_data"]
for value in REQUIRED:
    if value not in allsrc:
        problems.append(f"missing value from the draft: {value}")

# Review Focus 3: CSR vectors sit with their own names (the draft's row/column words are easy to swap)
VEC = {
    "values": (r"10,\s*20,\s*30,\s*40,\s*50,\s*60,\s*70,\s*80", r"values"),
    "column indices": (r"0,\s*1,\s*1,\s*3,\s*2,\s*3,\s*4,\s*5", r"column ind"),
    "row pointers": (r"0,\s*2,\s*4,\s*7,\s*8\b", r"row pointer"),
}
paragraphs = [(p, para) for p in sections for para in re.split(r"\n\s*\n", text.get(p, ""))]
for name, (vec, label) in VEC.items():
    found = [(p, para) for p, para in paragraphs if re.search(vec, para)]
    if not found:
        problems.append(f"CSR {name} vector not in the sections")
    for p, para in found:
        if not re.search(label, para, re.I):
            problems.append(f"{p}: CSR {name} vector in a paragraph that does not name it")

# final-review findings (2026-12-09): each must stay fixed
def text(path):
    return pathlib.Path(path).read_text(encoding="utf-8") if os.path.exists(path) else ""
alltext = {x: text(x) for x in files}
review = [
    (r"CMOS", "C1: CMOS does not trace; say 'TSMC 0.18-um process'"),
    (r"8, is the number of non-zeros", "C2: last-pointer meaning is not in the draft; state it of the example only"),
    (r"passed DRC", "I1: the draft says the remaining DRC flags are allowed, not that DRC passed"),
    (r"indices from 0", "M2: Fig. 3 labels rows 1-2; no 0-based indices in it"),
    (r"PE \(\$\+\$\)", "I5: the draft labels the stage-2 PEs plain 'PE'"),
    (r"o\\_rdy|o_rdy", "Eric, 2026-12-10: the end-of-output pin is o_valid, the name the design report's text uses"),
]
for pat, msg in review:
    for x, s in alltext.items():
        if re.search(pat, s):
            problems.append(f"{x}: {msg}")
intro = text("sections/intro.tex")
if "design report" in "".join(alltext.values()) and not re.search(r"design report[^.]*Chinese|Chinese[^.]*design report", intro):
    problems.append("I3: 'the design report' is used but the Introduction never says what it is")
if not re.search(r"does not show how", text("sections/pe.tex")):
    problems.append("I4: pe.tex must say the schematic does not show how Mult0's eleventh input bit is formed")
# figure review, Eric 2026-12-10: Fig. 4 labels the multiplexer inputs its caption names; Fig. 3(b) shows XW rows 1-2 only;
# the text says the FP16_multi schematic subtracts no exponent bias
pefig = text("figures/pe.tex")
if len(re.findall(r"\{0\}", pefig)) < 2 or len(re.findall(r"\{1\}", pefig)) < 2:
    problems.append("figures/pe.tex: label inputs 0 and 1 of both multiplexers, as the caption names them")
if re.search(r"\\matrix \(R\)[^;]*\\vdots", text("figures/dataflow.tex")):
    problems.append("figures/dataflow.tex: XW in (b) is rows 1-2 only; no dots under it")
if not re.search(r"no subtraction of the exponent bias", text("sections/pe.tex")):
    problems.append("sections/pe.tex: say that the FP16_multi schematic shows no subtraction of the exponent bias")
arch = text("figures/arch.tex")
if re.search(r"\(u2\) \|- \(p2a\.west\)", arch) and re.search(r"\(p2a\.east\) -\| \(d2\)", arch):
    problems.append("I5: arch.tex draws a Scheduler 2 -> PE path the draft does not show")

# stale build log
try:
    t = os.path.getmtime("main.log")
    if any(os.path.getmtime(x) > t for x in files if os.path.exists(x)):
        problems.append("main.log is older than the sources: rebuild first")
except FileNotFoundError:
    problems.append("main.log missing: build first")

# undefined references/citations only (not "Font shape ... undefined")
undef = re.compile(r"(Reference|Citation|Label).*undefined|undefined (references|citations)", re.I)
if os.path.exists("main.log"):
    with open("main.log", encoding="utf-8", errors="replace") as f:
        for n, line in enumerate(f, 1):
            if undef.search(line):
                problems.append(f"main.log:{n}: {line.strip()}")

if problems:
    print("\n".join(problems))
    sys.exit(1)
print("OK")

#!/usr/bin/env python3
"""Write generated/*.tex from data/synthesis.json and data/yolo.json. Run from reports/floatsd4/."""
import json
import os

SPECIAL = {"%": r"\%", "_": r"\_", "&": r"\&", "#": r"\#", "$": r"\$"}


def esc(s):
    return "".join(SPECIAL.get(c, c) for c in s)


def render(name, t):
    mono = t.get("mono_columns", False)
    cols = [r"\texttt{%s}" % esc(c) if mono else esc(c) for c in t["columns"]]
    align = "l" + "r" * len(cols)
    env = "table*" if t.get("wide") else "table"
    out = [
        r"\begin{%s}[t]" % env,
        r"\centering",
        r"\caption{%s}" % esc(t["caption"]),
        r"\label{tab:%s}" % name,
        r"\footnotesize",
        r"\setlength{\tabcolsep}{2pt}",
        r"\begin{tabular}{%s}" % align,
        r"\toprule",
        " & ".join([""] + cols) + r" \\",
        r"\midrule",
    ]
    for row in t["rows"]:
        assert len(row["values"]) == len(cols), (name, row["label"])
        out.append(" & ".join([esc(row["label"])] + [esc(v) for v in row["values"]]) + r" \\")
    out += [r"\bottomrule", r"\end{tabular}", r"\end{%s}" % env, ""]
    return "\n".join(out)


def main():
    os.makedirs("generated", exist_ok=True)
    n = 0
    for src in ("data/synthesis.json", "data/yolo.json"):
        with open(src, encoding="utf-8") as f:
            data = json.load(f)
        for name, t in data.items():
            with open("generated/%s.tex" % name, "w", encoding="utf-8") as g:
                g.write(render(name, t))
            n += 1
    print("wrote %d tables" % n)


if __name__ == "__main__":
    main()

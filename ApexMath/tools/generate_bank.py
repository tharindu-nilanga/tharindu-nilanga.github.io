"""
ApexMath bank generator — level 1 (foundations).

Answers are exact by construction (sympy), distractors are computed as real error
transforms rather than invented, and every question carries `working` as a list of
separate steps so the UI never has to cram a derivation onto one line.

Usage:
    python3 tools/generate_bank.py --count 40 --out data/trig/level-1-foundations.json
"""
import argparse
import json
import random
import re
from fractions import Fraction

from sympy import Rational, simplify

TRIPLES = [(3, 4, 5), (5, 12, 13), (8, 15, 17), (7, 24, 25), (20, 21, 29), (9, 40, 41), (12, 35, 37)]
QUAD_SIGN = {1: (1, 1), 2: (-1, 1), 3: (-1, -1), 4: (1, -1)}  # (cos, sin)
ROMAN = {1: "I", 2: "II", 3: "III", 4: "IV"}


def tex(r):
    """Sign outside the fraction, bare integers. SPEC §12.1."""
    r = Rational(r)
    sign = "-" if r < 0 else ""
    r = abs(r)
    return f"{sign}\\frac{{{r.p}}}{{{r.q}}}" if r.q != 1 else f"{sign}{r.p}"


def build(rng, idx):
    a, b, c = rng.choice(TRIPLES)
    q = rng.choice([1, 2, 3, 4])
    sgn_cos, sgn_sin = QUAD_SIGN[q]
    s = Rational(sgn_sin * a, c)
    co = Rational(sgn_cos * b, c)
    qr = ROMAN[q]
    kind = rng.choice(["double-sum", "double-diff", "plain-sum"])

    if kind == "double-sum":
        s2 = simplify(2 * s * co)
        c2 = simplify(co ** 2 - s ** 2)
        ans = simplify(s2 + c2)
        prompt = (f"Given $\\sin\\theta = {tex(s)}$ with $\\theta$ in Quadrant {qr}, "
                  f"find the exact value of $\\sin 2\\theta + \\cos 2\\theta$.")
        subtopic = "double-angle-identities"
        working = [
            f"$\\theta$ lies in Quadrant {qr}, so take the signs: $\\cos\\theta = {tex(co)}$",
            f"$\\sin 2\\theta = 2\\sin\\theta\\cos\\theta = 2\\left({tex(s)}\\right)\\left({tex(co)}\\right) = {tex(s2)}$",
            f"$\\cos 2\\theta = \\cos^2\\theta - \\sin^2\\theta = {tex(c2)}$",
            f"$\\sin 2\\theta + \\cos 2\\theta = {tex(s2)} + {tex(c2)} = {tex(ans)}$",
        ]
    elif kind == "double-diff":
        s2 = simplify(2 * s * co)
        c2 = simplify(co ** 2 - s ** 2)
        ans = simplify(c2 - s2)
        prompt = (f"Given $\\cos\\theta = {tex(co)}$ with $\\theta$ in Quadrant {qr}, "
                  f"find the exact value of $\\cos 2\\theta - \\sin 2\\theta$.")
        subtopic = "double-angle-identities"
        working = [
            f"$\\theta$ lies in Quadrant {qr}, so $\\sin\\theta = {tex(s)}$",
            f"$\\cos 2\\theta = \\cos^2\\theta - \\sin^2\\theta = {tex(c2)}$",
            f"$\\sin 2\\theta = 2\\sin\\theta\\cos\\theta = {tex(s2)}$",
            f"$\\cos 2\\theta - \\sin 2\\theta = {tex(c2)} - \\left({tex(s2)}\\right) = {tex(ans)}$",
        ]
    else:
        ans = simplify(s + co)
        prompt = (f"Given $\\sin\\theta = {tex(s)}$ with $\\theta$ in Quadrant {qr}, "
                  f"find the exact value of $\\sin\\theta + \\cos\\theta$.")
        subtopic = "exact-values"
        working = [
            f"$\\theta$ lies in Quadrant {qr}, so $\\cos\\theta = {tex(co)}$",
            f"$\\sin\\theta + \\cos\\theta = {tex(s)} + \\left({tex(co)}\\right) = {tex(ans)}$",
        ]

    ans = Rational(ans)

    # Distractors are error transforms, not random numbers.
    candidates = {
        "sign-flip": -ans,
        "factor-two": ans * 2,
        "reciprocal": Rational(1, ans) if ans != 0 else Rational(0),
        "quadrant-miss": simplify(co - s) if kind == "plain-sum" else simplify(s - co),
        "arithmetic": ans + Rational(1, c),
    }
    seen, chosen = {ans}, []
    for label, val in candidates.items():
        val = Rational(simplify(val))
        if val in seen:
            continue
        seen.add(val)
        chosen.append((label, val))
        if len(chosen) == 3:
            break

    options = [ans] + [v for _, v in chosen]
    order = list(range(4))
    rng.shuffle(order)
    options = [options[i] for i in order]
    correct = order.index(0)
    distractor_map = {
        str(options.index(v)): {"kind": k}
        for k, v in chosen
        if v in options
    }

    return {
        "id": f"trig-l1-{idx:04d}",
        "schemaVersion": 2,
        "topic": "trigonometry",
        "level": 1,
        "subtopic": subtopic,
        "prompt": prompt,
        "options": [tex(Rational(o)) for o in options],
        "correctIndex": correct,
        "answerExpr": f"{ans.p}/{ans.q}" if ans.q != 1 else str(ans.p),
        "distractors": distractor_map,
        "timeTargetSec": 90,
        "working": working,
        "explanation": " ".join(re.sub(r"[`$]", "", w) for w in working),
        "sourceRef": "generated:procedural-v1",
    }


def parse_tex(s):
    m = re.fullmatch(r"(-?)\\frac\{(\d+)\}\{(\d+)\}", s)
    if m:
        val = Rational(int(m.group(2)), int(m.group(3)))
        return -val if m.group(1) == "-" else val
    return Rational(int(s))


def verify(bank):
    """Gate: four distinct options, and the key matches answerExpr."""
    for q in bank:
        vals = [parse_tex(o) for o in q["options"]]
        assert len(set(vals)) == 4, f"duplicate options in {q['id']}"
        p, _, d = q["answerExpr"].partition("/")
        assert vals[q["correctIndex"]] == Rational(int(p), int(d or 1)), f"bad key in {q['id']}"
        assert q["distractors"], f"{q['id']} has no distractor kinds"
        assert all(str(i) != str(q["correctIndex"]) for i in q["distractors"]), f"{q['id']} tags the answer"
    return len(bank)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--count", type=int, default=40)
    ap.add_argument("--seed", type=int, default=20261207)
    ap.add_argument("--out", default="data/trig/level-1-foundations.json")
    args = ap.parse_args()

    rng = random.Random(args.seed)
    seen, bank = set(), []
    while len(bank) < args.count:
        q = build(rng, len(bank) + 1)
        if q["prompt"] in seen:
            continue
        seen.add(q["prompt"])
        bank.append(q)

    n = verify(bank)
    with open(args.out, "w", encoding="utf-8") as fh:
        json.dump(bank, fh, indent=2, ensure_ascii=False)

    print(f"wrote {n} questions to {args.out}")
    print("verification gate: passed (4 distinct options, key matches answerExpr, all distractors classified)")


if __name__ == "__main__":
    main()

"""
ApexMath bank generator — all five trigonometry levels.

Design rules (SPEC §12, §19):
  * answers are exact by construction (sympy), never typed by hand
  * distractors are error transforms of the real answer, then labelled by kind
  * `working` is a list of separate steps, one derivation per line
  * every record is verified after generation: four distinct options, the key
    matches `answerExpr`, and no distractor is tagged on the correct slot

Usage:
    python3 tools/generate_bank.py --per-level 40
"""
import argparse
import json
import os
import random

from sympy import (Rational, Integer, sqrt, pi, sin, cos, tan, latex, simplify,
                   solveset, Interval, symbols)

from texmath import equivalent

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data", "trig")

LEVEL_FILES = {
    1: "level-1-foundations.json",
    2: "level-2-identities.json",
    3: "level-3-equations-compound.json",
    4: "level-4-inverse-triangles.json",
    5: "level-5-advanced-analysis.json",
}
TIME_TARGET = {1: 90, 2: 120, 3: 150, 4: 165, 5: 180}

TRIPLES = [(3, 4, 5), (5, 12, 13), (8, 15, 17), (7, 24, 25), (20, 21, 29), (9, 40, 41)]
ROMAN = {1: "I", 2: "II", 3: "III", 4: "IV"}


def T(expr):
    """TeX with the conventions the UI expects (sign outside the fraction)."""
    return latex(expr)


def deg(tex_angle):
    return f"{tex_angle}^\\circ"


# ---------------------------------------------------------------- level 1

def l1_exact(rng):
    a, b, c = rng.choice(TRIPLES)
    q = rng.choice([1, 2, 3, 4])
    sgn_cos, sgn_sin = {1: (1, 1), 2: (-1, 1), 3: (-1, -1), 4: (1, -1)}[q]
    s = Rational(sgn_sin * a, c)
    co = Rational(sgn_cos * b, c)
    qr = ROMAN[q]
    ans = s + co
    return dict(
        subtopic="exact-values",
        prompt=(f"Given $\\sin\\theta = {T(s)}$ with $\\theta$ in Quadrant {qr}, find the exact "
                f"value of $\\sin\\theta + \\cos\\theta$."),
        ans=ans,
        working=[
            f"$\\theta$ is in Quadrant {qr}, so $\\cos\\theta = {T(co)}$",
            f"$\\sin\\theta + \\cos\\theta = {T(s)} + \\left({T(co)}\\right) = {T(ans)}$",
        ],
        distractors={"quadrant-miss": co - s, "factor-two": 2 * ans, "sign-flip": -ans},
    )


def l1_double(rng):
    a, b, c = rng.choice(TRIPLES)
    q = rng.choice([1, 2, 3, 4])
    sgn_cos, sgn_sin = {1: (1, 1), 2: (-1, 1), 3: (-1, -1), 4: (1, -1)}[q]
    s = Rational(sgn_sin * a, c)
    co = Rational(sgn_cos * b, c)
    qr = ROMAN[q]
    s2 = simplify(2 * s * co)
    c2 = simplify(co ** 2 - s ** 2)
    ans = simplify(s2 + c2)
    return dict(
        subtopic="double-angle-identities",
        prompt=(f"Given $\\sin\\theta = {T(s)}$ with $\\theta$ in Quadrant {qr}, find the exact "
                f"value of $\\sin 2\\theta + \\cos 2\\theta$."),
        ans=ans,
        working=[
            f"$\\theta$ is in Quadrant {qr}, so $\\cos\\theta = {T(co)}$",
            f"$\\sin 2\\theta = 2\\sin\\theta\\cos\\theta = 2\\left({T(s)}\\right)\\left({T(co)}\\right) = {T(s2)}$",
            f"$\\cos 2\\theta = \\cos^2\\theta - \\sin^2\\theta = {T(c2)}$",
            f"$\\sin 2\\theta + \\cos 2\\theta = {T(s2)} + {T(c2)} = {T(ans)}$",
        ],
        distractors={"sign-flip": -ans, "factor-two": 2 * ans, "reciprocal": 1 / ans, "arithmetic": s2 - c2},
    )


# ---------------------------------------------------------------- level 2

def l2_sum_product(rng):
    """sinθ + cosθ = k → sinθcosθ = (k²−1)/2. Squaring is the whole idea."""
    k = rng.choice([Rational(7, 5), Rational(5, 3), Rational(13, 10), Rational(17, 13),
                    Rational(8, 5), Rational(9, 7), Rational(11, 9), Rational(13, 12),
                    Rational(5, 4), Rational(6, 5)])
    ans = simplify((k ** 2 - 1) / 2)
    return dict(
        subtopic="pythagorean-identities",
        prompt=f"Given that $\\sin\\theta + \\cos\\theta = {T(k)}$, find the exact value of $\\sin\\theta\\cos\\theta$.",
        ans=ans,
        working=[
            f"Square both sides: $\\sin^2\\theta + 2\\sin\\theta\\cos\\theta + \\cos^2\\theta = {T(k ** 2)}$",
            f"Use $\\sin^2\\theta + \\cos^2\\theta = 1$",
            f"$2\\sin\\theta\\cos\\theta = {T(k ** 2)} - 1$",
            f"$\\sin\\theta\\cos\\theta = {T(ans)}$",
        ],
        distractors={"factor-two": simplify(k ** 2 - 1), "sign-flip": -ans, "arithmetic": simplify((k ** 2 + 1) / 2)},
    )


def l2_tan_double(rng):
    """tanθ = p/q → sin2θ = 2pq/(p²+q²)."""
    m, n = rng.choice([(3, 4), (5, 12), (8, 15), (7, 24), (4, 3), (12, 5), (9, 40), (20, 21), (15, 8), (24, 7)])
    ans = Rational(2 * m * n, m * m + n * n)
    return dict(
        subtopic="double-angle-identities",
        prompt=f"Given $\\tan\\theta = {T(Rational(m, n))}$ with $\\theta$ acute, find the exact value of $\\sin 2\\theta$.",
        ans=ans,
        working=[
            f"$\\sin 2\\theta = \\dfrac{{2\\tan\\theta}}{{1 + \\tan^2\\theta}}$",
            f"$\\tan^2\\theta = {T(Rational(m * m, n * n))}$, so $1 + \\tan^2\\theta = {T(Rational(m * m + n * n, n * n))}$",
            f"$\\sin 2\\theta = \\dfrac{{2 \\cdot \\tfrac{{{m}}}{{{n}}}}}{{\\tfrac{{{m * m + n * n}}}{{{n * n}}}}} = {T(ans)}$",
        ],
        distractors={"reciprocal": 1 / ans, "factor-two": 2 * ans, "complement": Rational(m * m - n * n, m * m + n * n)},
    )


def l2_cos_double(rng):
    a, c = rng.choice([(3, 5), (5, 13), (8, 17), (7, 25), (4, 5), (12, 13), (15, 17), (20, 29), (21, 29), (24, 25)])
    co = Rational(a, c)
    ans = simplify(2 * co ** 2 - 1)
    return dict(
        subtopic="double-angle-identities",
        prompt=f"Given $\\cos\\theta = {T(co)}$, find the exact value of $\\cos 2\\theta$.",
        ans=ans,
        working=[
            "$\\cos 2\\theta = 2\\cos^2\\theta - 1$",
            f"$\\cos^2\\theta = {T(co ** 2)}$",
            f"$\\cos 2\\theta = 2\\left({T(co ** 2)}\\right) - 1 = {T(ans)}$",
        ],
        distractors={"half-angle": simplify(1 - 2 * co ** 2), "factor-two": simplify(2 * co - 1), "arithmetic": simplify(co ** 2 - 1)},
    )


def l2_triple(rng):
    a, c = rng.choice([(3, 5), (5, 13), (4, 5), (12, 13), (8, 17), (15, 17), (7, 25)])
    s = Rational(a, c)
    ans = simplify(3 * s - 4 * s ** 3)
    return dict(
        subtopic="multiple-angle-identities",
        prompt=f"Given $\\sin\\theta = {T(s)}$, find the exact value of $\\sin 3\\theta$.",
        ans=ans,
        working=[
            "$\\sin 3\\theta = 3\\sin\\theta - 4\\sin^3\\theta$",
            f"$\\sin^3\\theta = {T(s ** 3)}$, so $4\\sin^3\\theta = {T(4 * s ** 3)}$",
            f"$\\sin 3\\theta = {T(3 * s)} - {T(4 * s ** 3)} = {T(ans)}$",
        ],
        distractors={"sign-flip": -ans, "factor-two": simplify(2 * ans), "arithmetic": simplify(3 * s + 4 * s ** 3)},
    )


def l2_difference(rng):
    k = rng.choice([Rational(7, 5), Rational(5, 3), Rational(13, 10), Rational(17, 13),
                    Rational(8, 5), Rational(9, 7), Rational(11, 9), Rational(5, 4)])
    ans = simplify((1 - k ** 2) / 2)
    return dict(
        subtopic="pythagorean-identities",
        prompt=f"Given that $\\sin\\theta - \\cos\\theta = {T(k)}$, find the exact value of $\\sin\\theta\\cos\\theta$.",
        ans=ans,
        working=[
            f"Square both sides: $\\sin^2\\theta - 2\\sin\\theta\\cos\\theta + \\cos^2\\theta = {T(k ** 2)}$",
            f"$1 - 2\\sin\\theta\\cos\\theta = {T(k ** 2)}$",
            f"$\\sin\\theta\\cos\\theta = \\dfrac{{1 - {T(k ** 2)}}}{{2}} = {T(ans)}$",
        ],
        distractors={"sign-flip": -ans, "factor-two": simplify(k ** 2 - 1), "arithmetic": simplify((k ** 2 - 1) / 2)},
    )


# ---------------------------------------------------------------- level 3

def l3_sin2theta(rng):
    k = rng.choice([Rational(7, 5), Rational(5, 3), Rational(17, 13), Rational(13, 10),
                    Rational(8, 5), Rational(9, 7), Rational(11, 9), Rational(6, 5)])
    ans = simplify(k ** 2 - 1)
    return dict(
        subtopic="double-angle-identities",
        prompt=f"Given that $\\sin\\theta + \\cos\\theta = {T(k)}$, find the exact value of $\\sin 2\\theta$.",
        ans=ans,
        working=[
            f"Square: $1 + \\sin 2\\theta = {T(k ** 2)}$",
            "$\\sin 2\\theta = \\left(\\sin\\theta + \\cos\\theta\\right)^2 - 1$",
            f"$\\sin 2\\theta = {T(k ** 2)} - 1 = {T(ans)}$",
        ],
        distractors={"half-angle": simplify((k ** 2 - 1) / 2), "sign-flip": -ans, "arithmetic": simplify(k ** 2)},
    )


def l3_period(rng):
    a = rng.choice([2, 3, 4, 5, 6, 8])
    b = rng.choice([1, 2, 3])
    ans = simplify(2 * pi / (a * b))
    return dict(
        subtopic="periodicity",
        prompt=f"Find the period of $f(\\theta) = \\sin\\left({a * b}\\theta\\right)$.",
        ans=ans,
        working=[
            "For $\\sin(k\\theta)$ the period is $\\dfrac{2\\pi}{k}$",
            f"Here $k = {a * b}$",
            f"Period $= \\dfrac{{2\\pi}}{{{a * b}}} = {T(ans)}$",
        ],
        distractors={"arithmetic": simplify(pi / (a * b)), "factor-two": simplify(4 * pi / (a * b)), "reciprocal": simplify(a * b / (2 * pi))},
    )


def l3_solution_count(rng):
    """Counted with solveset, so the number in the key is computed, not asserted."""
    a = rng.choice([1, 2, 3, 4])
    rhs = rng.choice([Rational(1, 2), Rational(1, 3), Rational(-1, 2)])
    theta = symbols("theta", real=True)
    sols = solveset(sin(a * theta) - rhs, theta, domain=Interval(0, 2 * pi))
    n = len(sols) if getattr(sols, "is_FiniteSet", False) else None
    if not n:
        return None
    ans = Integer(n)
    arg = "\\theta" if a == 1 else f"{a}\\theta"
    return dict(
        subtopic="trigonometric-equations",
        prompt=(f"How many solutions does $\\sin\\left({arg}\\right) = {T(rhs)}$ have "
                f"in the interval $[0, 2\\pi)$?"),
        ans=ans,
        working=[
            f"$\\sin({a}\\theta) = {T(rhs)}$ has two base positions per full cycle of the argument",
            f"$\\theta \\in [0, 2\\pi)$ means ${a}\\theta \\in [0, {2 * a}\\pi)$",
            f"Counting the matching positions gives ${n}$ solutions",
        ],
        distractors={"arithmetic": Integer(n - 1), "factor-two": Integer(2 * n), "quadrant-miss": Integer(max(1, n // 2))},
    )


def l3_half_from_double(rng):
    m, n = rng.choice([(7, 25), (-7, 25), (3, 5), (-3, 5), (17, 25), (-17, 25)])
    val = Rational(m, n)
    ans = simplify(sqrt((1 + val) / 2))
    return dict(
        subtopic="half-angle-identities",
        prompt=(f"Given $\\cos 2\\theta = {T(val)}$ with $\\theta$ in Quadrant I, find the exact "
                f"value of $\\cos\\theta$."),
        ans=ans,
        working=[
            "$\\cos 2\\theta = 2\\cos^2\\theta - 1$",
            f"$2\\cos^2\\theta = 1 + {T(val)} = {T(1 + val)}$",
            f"$\\cos^2\\theta = {T(simplify((1 + val) / 2))}$",
            f"$\\theta$ is in Quadrant I, so $\\cos\\theta = {T(ans)}$",
        ],
        distractors={"sign-flip": -ans, "factor-two": simplify(sqrt(2 * (1 + val))), "arithmetic": simplify((1 - val) / 2)},
    )


def l3_q3_double(rng):
    m, n = rng.choice([(3, 4), (5, 12), (8, 15)])
    ans = Rational(2 * m * n, m * m + n * n)
    return dict(
        subtopic="double-angle-identities",
        prompt=(f"Given $\\tan\\theta = {T(Rational(m, n))}$ with $\\theta$ in Quadrant III, find the exact "
                f"value of $\\sin 2\\theta$."),
        ans=ans,
        working=[
            "$\\sin 2\\theta = \\dfrac{2\\tan\\theta}{1 + \\tan^2\\theta}$",
            "In Quadrant III both $\\sin\\theta$ and $\\cos\\theta$ are negative, so their product is positive",
            f"$\\sin 2\\theta = \\dfrac{{2 \\cdot \\tfrac{{{m}}}{{{n}}}}}{{\\tfrac{{{m * m + n * n}}}{{{n * n}}}}} = {T(ans)}$",
        ],
        distractors={"sign-flip": -ans, "reciprocal": 1 / ans, "arithmetic": Rational(m * m - n * n, m * m + n * n)},
    )


# ---------------------------------------------------------------- level 4

def l4_arccos_cos(rng):
    p, q = rng.choice([(7, 6), (5, 4), (4, 3), (5, 3), (3, 2), (7, 4), (9, 5)])
    ans = simplify(2 * pi - Rational(p, q) * pi)
    return dict(
        subtopic="inverse-composition",
        prompt=f"Find the exact value of $\\arccos\\left(\\cos\\left(\\dfrac{{{p}\\pi}}{{{q}}}\\right)\\right)$.",
        ans=ans,
        working=[
            "$\\arccos$ always returns a value in $[0, \\pi]$",
            f"$\\dfrac{{{p}\\pi}}{{{q}}}$ is outside $[0, \\pi]$",
            f"$\\cos\\left(\\dfrac{{{p}\\pi}}{{{q}}}\\right) = \\cos\\left(2\\pi - \\dfrac{{{p}\\pi}}{{{q}}}\\right)$",
            f"so the answer is ${T(ans)}$",
        ],
        distractors={"arithmetic": simplify(2 * pi - ans), "sign-flip": -ans, "quadrant-miss": simplify(pi - ans)},
    )


def l4_arcsin_sin(rng):
    p, q = rng.choice([(5, 6), (3, 4), (7, 6), (4, 3), (5, 3), (9, 5), (11, 6)])
    raw = Rational(p, q) * pi
    ans = simplify(pi - raw) if raw > pi / 2 else raw
    return dict(
        subtopic="inverse-composition",
        prompt=f"Find the exact value of $\\arcsin\\left(\\sin\\left(\\dfrac{{{p}\\pi}}{{{q}}}\\right)\\right)$.",
        ans=ans,
        working=[
            "$\\arcsin$ returns a value in $\\left[-\\dfrac{\\pi}{2}, \\dfrac{\\pi}{2}\\right]$",
            f"$\\dfrac{{{p}\\pi}}{{{q}}}$ lies outside that range",
            f"$\\sin\\left(\\dfrac{{{p}\\pi}}{{{q}}}\\right) = \\sin\\left(\\pi - \\dfrac{{{p}\\pi}}{{{q}}}\\right)$",
            f"so the answer is ${T(ans)}$",
        ],
        distractors={"sign-flip": -ans, "arithmetic": simplify(2 * pi - ans), "reciprocal": simplify(pi / 2 - ans)},
    )


def l4_sin_arccos(rng):
    a, c = rng.choice([(3, 5), (5, 13), (8, 17), (7, 25), (12, 13), (15, 17), (20, 29)])
    ans = Rational(sqrt(c * c - a * a), c)          # a ratio, not a leg
    return dict(
        subtopic="inverse-composition",
        prompt=f"Find the exact value of $\\sin\\left(\\arccos\\left({T(Rational(a, c))}\\right)\\right)$.",
        ans=ans,
        working=[
            f"Let $\\alpha = \\arccos\\left({T(Rational(a, c))}\\right)$, so $\\cos\\alpha = {T(Rational(a, c))}$ and $\\alpha \\in [0, \\pi]$",
            f"$\\sin\\alpha = \\sqrt{{1 - \\cos^2\\alpha}} = \\sqrt{{\\dfrac{{{c * c - a * a}}}{{{c * c}}}}}$",
            f"$\\alpha$ is in the upper half plane, so $\\sin\\alpha = {T(ans)}$",
            f"the value of the expression is ${T(ans)}$",
        ],
        distractors={"quadrant-miss": -ans, "complement": Rational(a, c), "reciprocal": 1 / ans},
    )


def l4_tan_double_inverse(rng):
    m, n = rng.choice([(1, 2), (1, 3), (3, 4), (2, 3), (1, 5), (3, 5), (1, 4)])
    t = Rational(m, n)
    ans = simplify((1 - t ** 2) / (1 + t ** 2))
    return dict(
        subtopic="inverse-composition",
        prompt=f"Find the exact value of $\\cos\\left(2\\arctan\\left({T(t)}\\right)\\right)$.",
        ans=ans,
        working=[
            f"Let $\\alpha = \\arctan\\left({T(t)}\\right)$, so $\\tan\\alpha = {T(t)}$",
            "$\\cos 2\\alpha = \\dfrac{1 - \\tan^2\\alpha}{1 + \\tan^2\\alpha}$",
            f"$\\tan^2\\alpha = {T(t ** 2)}$",
            f"$\\cos 2\\alpha = \\dfrac{{1 - {T(t ** 2)}}}{{1 + {T(t ** 2)}}} = {T(ans)}$",
        ],
        distractors={"sign-flip": -ans, "reciprocal": simplify((1 + t ** 2) / (1 - t ** 2)), "double-angle": simplify(2 * t / (1 + t ** 2))},
    )


def l4_cosine_rule(rng):
    a, b = rng.choice([(7, 8), (5, 7), (6, 9), (8, 11), (3, 8), (4, 7), (10, 12)])
    c = rng.choice([60, 120])
    ans = simplify(sqrt(a * a + b * b - 2 * a * b * Rational(1, 2) * (1 if c == 60 else -1)))
    return dict(
        subtopic="cosine-rule",
        prompt=(f"In $\\triangle ABC$, $a = {a}$, $b = {b}$ and $C = {deg(c)}$. "
                f"Find the exact value of $c$."),
        ans=ans,
        working=[
            "$c^2 = a^2 + b^2 - 2ab\\cos C$",
            f"$\\cos {deg(c)} = {T(Rational(1, 2) if c == 60 else Rational(-1, 2))}$",
            f"$c^2 = {a * a} + {b * b} - 2({a})({b})\\left({T(Rational(1, 2) if c == 60 else Rational(-1, 2))}\\right) = {T(a * a + b * b - 2 * a * b * Rational(1, 2) * (1 if c == 60 else -1))}$",
            f"$c = {T(ans)}$",
        ],
        distractors={"arithmetic": sqrt(a * a + b * b), "factor-two": simplify(2 * ans),
                      "cosine-sign": simplify(sqrt(a * a + b * b + a * b))},
    )


def l4_triangle_area(rng):
    a, b = rng.choice([(5, 6), (7, 8), (4, 9), (6, 10), (3, 7), (8, 12), (9, 11)])
    ang = rng.choice([30, 45, 60, 150])
    s = {30: Rational(1, 2), 45: sqrt(2) / 2, 60: sqrt(3) / 2, 150: Rational(1, 2)}[ang]
    ans = simplify(Rational(a * b, 2) * s)
    return dict(
        subtopic="triangle-area",
        prompt=(f"In $\\triangle ABC$, $a = {a}$, $b = {b}$ and $C = {deg(ang)}$. "
                f"Find the exact area of the triangle."),
        ans=ans,
        working=[
            "$\\text{Area} = \\dfrac{1}{2}ab\\sin C$",
            f"$\\sin {deg(ang)} = {T(s)}$",
            f"$\\text{{Area}} = \\dfrac{{1}}{{2}}({a})({b})\\left({T(s)}\\right) = {T(ans)}$",
        ],
        distractors={"factor-two": simplify(2 * ans), "arithmetic": simplify(ans * s), "sign-flip": -ans},
    )


# ---------------------------------------------------------------- level 5

def l5_product_to_sum(rng):
    a, b = rng.choice([(75, 15), (45, 15), (75, 45), (15, 45), (60, 30), (30, 60), (45, 75),
                        (105, 15), (105, 45), (15, 105), (120, 30), (30, 120), (135, 45),
                        (150, 30), (60, 120), (45, 105)])
    p = sin(a * pi / 180) * sin(b * pi / 180)
    ans = simplify(p)
    return dict(
        subtopic="product-to-sum",
        prompt=f"Find the exact value of $\\sin {deg(a)}\\sin {deg(b)}$.",
        ans=ans,
        working=[
            "$\\sin A\\sin B = \\dfrac{1}{2}\\left[\\cos(A - B) - \\cos(A + B)\\right]$",
            f"$A - B = {deg(a - b)}$ and $A + B = {deg(a + b)}$",
            f"$\\sin {deg(a)}\\sin {deg(b)} = \\dfrac{{1}}{{2}}\\left[{T(simplify(cos((a - b) * pi / 180))) } - {T(simplify(cos((a + b) * pi / 180)))}\\right]$",
            f"$= {T(ans)}$",
        ],
        distractors={"factor-two": simplify(2 * ans), "sign-flip": -ans, "arithmetic": simplify(sin((a + b) * pi / 180) / 2)},
    )


def l5_sum_to_product(rng):
    a, b = rng.choice([(75, 15), (45, 15), (75, 45), (15, 75), (30, 90), (60, 30), (105, 15),
                        (120, 60), (135, 45), (150, 30), (165, 15), (15, 165)])
    ans = simplify(sin(a * pi / 180) + sin(b * pi / 180))
    return dict(
        subtopic="sum-to-product",
        prompt=f"Find the exact value of $\\sin {deg(a)} + \\sin {deg(b)}$.",
        ans=ans,
        working=[
            "$\\sin A + \\sin B = 2\\sin\\left(\\dfrac{A + B}{2}\\right)\\cos\\left(\\dfrac{A - B}{2}\\right)$",
            f"$\\dfrac{{A + B}}{{2}} = {deg((a + b) // 2)}$ and $\\dfrac{{A - B}}{{2}} = {deg((a - b) // 2)}$",
            f"$= 2\\left({T(simplify(sin((a + b) * pi / 360)))}\\right)\\left({T(simplify(cos((a - b) * pi / 360)))}\\right)$",
            f"$= {T(ans)}$",
        ],
        distractors={"factor-two": simplify(2 * ans), "arithmetic": simplify(sin((a + b) * pi / 180)), "sign-flip": -ans},
    )


def l5_half_angle(rng):
    m, n = rng.choice([(-7, 25), (-3, 5), (-15, 17), (-24, 25), (-4, 5), (-5, 13), (-20, 29)])
    co = Rational(m, n)
    ans = simplify(sqrt((1 - co) / 2))
    return dict(
        subtopic="half-angle-identities",
        prompt=(f"Given $\\cos\\theta = {T(co)}$ with $\\theta$ in Quadrant III, find the exact "
                f"value of $\\sin\\dfrac{{\\theta}}{{2}}$."),
        ans=ans,
        working=[
            "$\\sin\\dfrac{\\theta}{2} = \\sqrt{\\dfrac{1 - \\cos\\theta}{2}}$",
            f"$1 - \\cos\\theta = {T(1 - co)}$",
            f"$\\sin\\dfrac{{\\theta}}{{2}} = \\sqrt{{{T(simplify((1 - co) / 2))}}} = {T(ans)}$",
            "$\\dfrac{\\theta}{2}$ lands in Quadrant II, where sine is positive",
        ],
        distractors={"sign-flip": -ans, "factor-two": simplify(sqrt(2 * (1 - co))), "complement": simplify(sqrt((1 + co) / 2))},
    )


def l5_cos_diff(rng):
    a, b = rng.choice([(36, 72), (45, 135), (30, 90), (60, 120), (45, 90), (15, 75),
                        (105, 15), (150, 30), (120, 60), (165, 45)])
    ans = simplify(cos(a * pi / 180) - cos(b * pi / 180))
    return dict(
        subtopic="sum-to-product",
        prompt=f"Find the exact value of $\\cos {deg(a)} - \\cos {deg(b)}$.",
        ans=ans,
        working=[
            "$\\cos A - \\cos B = -2\\sin\\left(\\dfrac{A + B}{2}\\right)\\sin\\left(\\dfrac{A - B}{2}\\right)$",
            f"$\\dfrac{{A + B}}{{2}} = {deg((a + b) // 2)}$ and $\\dfrac{{A - B}}{{2}} = {deg((a - b) // 2)}$",
            f"$= -2\\left({T(simplify(sin((a + b) * pi / 360)))}\\right)\\left({T(simplify(sin((a - b) * pi / 360)))}\\right)$",
            f"$= {T(ans)}$",
        ],
        distractors={"sign-flip": -ans, "factor-two": simplify(2 * ans), "arithmetic": simplify(cos(a * pi / 180) + cos(b * pi / 180))},
    )


def l5_tan_half(rng):
    denom = rng.choice([8, 12, 24, 6])
    ans = simplify(tan(pi / denom))
    return dict(
        subtopic="half-angle-identities",
        prompt=f"Find the exact value of $\\tan\\left(\\dfrac{{\\pi}}{{{denom}}}\\right)$.",
        ans=ans,
        working=[
            f"Write $\\dfrac{{\\pi}}{{{denom}}}$ as a half angle: $2\\alpha = \\dfrac{{\\pi}}{{{denom // 2}}}$",
            "$\\tan\\alpha = \\dfrac{1 - \\cos 2\\alpha}{\\sin 2\\alpha}$",
            f"$\\cos\\left(\\dfrac{{\\pi}}{{{denom // 2}}}\\right) = {T(simplify(cos(pi / (denom // 2))))}$ and $\\sin\\left(\\dfrac{{\\pi}}{{{denom // 2}}}\\right) = {T(simplify(sin(pi / (denom // 2))))}$",
            f"$\\tan\\alpha = {T(ans)}$",
        ],
        distractors={"sign-flip": -ans, "reciprocal": simplify(1 / ans), "factor-two": simplify(2 * ans)},
    )


def l5_pi_over(rng):
    fn, denom = rng.choice([("sin", 6), ("cos", 6), ("sin", 8), ("cos", 8), ("tan", 8),
                            ("sin", 12), ("cos", 12), ("tan", 12), ("sin", 4), ("cos", 4)])
    arg = pi / denom
    expr = {"sin": sin, "cos": cos, "tan": tan}[fn]
    ans = simplify(expr(arg))
    trig = {"sin": "\\sin", "cos": "\\cos", "tan": "\\tan"}[fn]
    return dict(
        subtopic="exact-values",
        prompt=f"Find the exact value of ${trig}\\left(\\dfrac{{\\pi}}{{{denom}}}\\right)$.",
        ans=ans,
        working=[
            f"$\\dfrac{{\\pi}}{{{denom}}}$ is a standard position" + (f", built from $\\dfrac{{\\pi}}{{3}}$ and $\\dfrac{{\\pi}}{{4}}$" if denom == 12 else ""),
            f"Evaluate ${trig}$ there exactly, keeping the result in radical form",
            f"${trig}\\left(\\dfrac{{\\pi}}{{{denom}}}\\right) = {T(ans)}$",
        ],
        distractors={"sign-flip": -ans, "factor-two": simplify(2 * ans), "complement": simplify(expr(pi / 2 - arg)) if fn != "tan" else simplify(1 / ans) if ans != 0 else Integer(5)},
    )


def l5_cos_product(rng):
    a, b = rng.choice([(75, 15), (75, 45), (45, 15), (60, 30), (105, 15), (120, 60), (150, 30), (165, 15)])
    ans = simplify(cos(a * pi / 180) * cos(b * pi / 180))
    return dict(
        subtopic="product-to-sum",
        prompt=f"Find the exact value of $\\cos {deg(a)}\\cos {deg(b)}$.",
        ans=ans,
        working=[
            "$\\cos A\\cos B = \\dfrac{1}{2}\\left[\\cos(A - B) + \\cos(A + B)\\right]$",
            f"$A - B = {deg(a - b)}$ and $A + B = {deg(a + b)}$",
            f"$= \\dfrac{{1}}{{2}}\\left[{T(simplify(cos((a - b) * pi / 180)))} + {T(simplify(cos((a + b) * pi / 180)))}\\right]$",
            f"$= {T(ans)}$",
        ],
        distractors={"factor-two": simplify(2 * ans), "sign-flip": -ans, "arithmetic": simplify(sin(a * pi / 180) * sin(b * pi / 180))},
    )


def l3_smallest_solution(rng):
    k = rng.choice([1, 2, 3, 4, 5])
    ans = simplify(pi / (4 * k))
    return dict(
        subtopic="trigonometric-equations",
        prompt=("Find the smallest positive solution of "
                + (f"$\\tan\\theta = 1$." if k == 1 else f"$\\tan\\left({k}\\theta\\right) = 1$.")),
        ans=ans,
        working=[
            f"$\\tan\\alpha = 1$ first occurs at $\\alpha = \\dfrac{{\\pi}}{{4}}$",
            f"Set ${k}\\theta = \\dfrac{{\\pi}}{{4}}$",
            f"$\\theta = \\dfrac{{\\pi}}{{{4 * k}}} = {T(ans)}$",
        ],
        distractors={"factor-two": simplify(pi / (2 * k)), "arithmetic": simplify(pi / (4 * (k + 1))), "quadrant-miss": simplify(5 * pi / (4 * k))},
    )


def l3_sum_of_solutions(rng):
    a = rng.choice([1, 2])
    rhs = rng.choice([Rational(1, 2), Rational(-1, 2), sqrt(3) / 2])
    theta = symbols("theta", real=True)
    sols = solveset(cos(a * theta) - rhs, theta, domain=Interval(0, 2 * pi))
    if not getattr(sols, "is_FiniteSet", False) or len(sols) < 2:
        return None
    ans = simplify(sum(sols))
    arg = "\\theta" if a == 1 else f"{a}\\theta"
    return dict(
        subtopic="trigonometric-equations",
        prompt=(f"Find the sum of all solutions of $\\cos\\left({arg}\\right) = {T(rhs)}$ "
                f"in the interval $[0, 2\\pi)$."),
        ans=ans,
        working=[
            f"$\\cos\\alpha = {T(rhs)}$ has solutions symmetric about $\\alpha = \\pi$",
            f"With ${a}\\theta \\in [0, {2 * a}\\pi)$ there are ${len(sols)}$ solutions",
            f"Pairing them symmetrically gives a total of ${T(ans)}$",
        ],
        distractors={"factor-two": simplify(2 * ans), "arithmetic": simplify(ans / 2), "sign-flip": -ans},
    )


FAMILIES = {
    1: [l1_exact, l1_double],
    2: [l2_sum_product, l2_tan_double, l2_cos_double, l2_triple, l2_difference],
    3: [l3_sin2theta, l3_period, l3_solution_count, l3_half_from_double, l3_q3_double,
        l3_smallest_solution, l3_sum_of_solutions],
    4: [l4_arccos_cos, l4_arcsin_sin, l4_sin_arccos, l4_tan_double_inverse, l4_cosine_rule, l4_triangle_area],
    5: [l5_product_to_sum, l5_sum_to_product, l5_half_angle, l5_cos_diff, l5_tan_half,
        l5_pi_over, l5_cos_product],
}


def assemble(item, level, idx, rng):
    ans = item["ans"]
    seen = {str(simplify(ans))}
    options = [ans]
    kinds = {}
    for kind, expr in item.get("distractors", {}).items():
        try:
            val = simplify(expr)
        except Exception:
            continue
        if val.is_real is False:
            continue
        key = str(val)
        if key in seen:
            continue
        seen.add(key)
        options.append(val)
        kinds[len(options) - 1] = kind
        if len(options) == 4:
            break
    for kind, expr in (("factor-two", ans * 2), ("sign-flip", -ans),
                       ("reciprocal", 1 / ans if ans != 0 else Integer(7)),
                       ("arithmetic", ans + 1), ("arithmetic", ans - 1), ("factor-two", ans / 2)):
        if len(options) == 4:
            break
        try:
            val = simplify(expr)
        except Exception:
            continue
        if val.is_real is False:
            continue
        key = str(val)
        if key in seen:
            continue
        seen.add(key)
        options.append(val)
        kinds[len(options) - 1] = kind
    if len(options) < 4:
        return None

    order = list(range(4))
    rng.shuffle(order)
    options = [options[i] for i in order]
    correct = order.index(0)
    distractor_map = {
        str(new_idx): {"kind": kinds[old_idx]}
        for new_idx, old_idx in enumerate(order)
        if old_idx in kinds
    }

    return {
        "id": f"trig-l{level}-{idx:04d}",
        "schemaVersion": 2,
        "topic": "trigonometry",
        "level": level,
        "subtopic": item["subtopic"],
        "prompt": item["prompt"],
        "options": [T(o) for o in options],
        "correctIndex": correct,
        "answerExpr": str(ans),
        "distractors": distractor_map,
        "timeTargetSec": TIME_TARGET[level],
        "working": item["working"],
        "explanation": " ".join(w.replace("$", "").replace("\\left", "").replace("\\right", "") for w in item["working"]),
        "sourceRef": "generated:procedural-v2",
    }


def verify(records, level):
    problems = []
    for q in records:
        try:
            exprs = [parse_option(o) for o in q["options"]]
        except Exception as exc:
            problems.append(f"{q['id']}: unparseable option ({exc})")
            continue
        if len({str(e) for e in exprs}) != 4:
            problems.append(f"{q['id']}: duplicate options")
        from sympy import sympify
        target = sympify(q["answerExpr"])
        if not equivalent(q["options"][q["correctIndex"]], target):
            problems.append(f"{q['id']}: key does not match answerExpr")
        for idx in q["distractors"]:
            if int(idx) == q["correctIndex"]:
                problems.append(f"{q['id']}: a distractor is tagged on the answer")
            if equivalent(q["options"][int(idx)], target):
                problems.append(f"{q['id']}: distractor {idx} equals the answer")
        if len(q["working"]) < 2:
            problems.append(f"{q['id']}: fewer than two working steps")
        if len(q["prompt"]) > 460:
            problems.append(f"{q['id']}: prompt too long")
    return problems


def parse_option(tex):
    from texmath import parse_tex
    return parse_tex(tex)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--per-level", type=int, default=40)
    ap.add_argument("--seed", type=int, default=20261208)
    ap.add_argument("--only", type=int, default=0)
    args = ap.parse_args()

    os.makedirs(DATA, exist_ok=True)
    rng = random.Random(args.seed)
    grand_total = 0
    failures = 0

    for level, families in FAMILIES.items():
        if args.only and level != args.only:
            continue
        records, seen_prompts = [], set()
        guard = 0
        while len(records) < args.per_level and guard < args.per_level * 40:
            guard += 1
            fam = families[guard % len(families)]
            try:
                item = fam(rng)
            except Exception:
                continue
            if not item:
                continue
            if item["prompt"] in seen_prompts:
                continue
            rec = assemble(item, level, len(records) + 1, rng)
            if not rec:
                continue
            seen_prompts.add(item["prompt"])
            records.append(rec)

        problems = verify(records, level)
        if problems:
            failures += len(problems)
            print(f"  level {level}: {len(problems)} problem(s)")
            for p in problems[:5]:
                print("   -", p)
        path = os.path.join(DATA, LEVEL_FILES[level])
        with open(path, "w", encoding="utf-8") as fh:
            json.dump(records, fh, indent=2, ensure_ascii=False)
        grand_total += len(records)
        print(f"  level {level}: {len(records)} questions -> {os.path.basename(path)}")

    print(f"\ntotal: {grand_total} questions, {failures} verification problems")


if __name__ == "__main__":
    main()

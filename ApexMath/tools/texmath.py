"""
Minimal TeX → sympy for the subset ApexMath emits.

Deliberately not a general LaTeX parser. It accepts exactly what our generator
produces — \\frac / \\dfrac / \\tfrac, \\sqrt, \\pi, integers, implicit multiplication,
parentheses, a leading minus — so the verifier needs no external dependency and
has no parser ambiguity. Anything it cannot read is a hard error, which is the point.
"""
from sympy import Integer, sqrt, pi as PI, simplify

_STRIP = (r"\left", r"\right", r"\!", r"\;", r"\,", r"\ ", " ", r"\dfrac", r"\tfrac")


def _clean(text):
    s = str(text)
    for token in (r"\left", r"\right", r"\!", r"\;", r"\,", r"\ "):
        s = s.replace(token, "")
    s = s.replace(r"\dfrac", r"\frac").replace(r"\tfrac", r"\frac")
    return s.replace(" ", "").strip()


class Parser:
    def __init__(self, text):
        self.s = text
        self.i = 0

    def error(self, msg):
        raise ValueError(f"{msg} at index {self.i} in {self.s!r}")

    def peek(self, n=1):
        return self.s[self.i:self.i + n]

    def eat(self, token):
        if not self.s.startswith(token, self.i):
            self.error(f"expected {token!r}")
        self.i += len(token)

    def parse(self):
        if not self.s:
            raise ValueError("empty expression")
        value = self.expr()
        if self.i != len(self.s):
            self.error("trailing input")
        return value

    # expr := ['+'|'-']* term (('+'|'-') term)*
    def expr(self):
        sign = 1
        while self.peek() and self.peek() in "+-\u2212":
            if self.peek() in "-\u2212":
                sign = -sign
            self.i += 1
        value = sign * self.term()
        while self.peek() and self.peek() in "+-\u2212":
            op = self.peek()
            self.i += 1
            rhs = self.term()
            value = value + rhs if op == "+" else value - rhs
        return value

    # term := factor+
    def term(self):
        value = Integer(1)
        count = 0
        while self.i < len(self.s) and self.s[self.i] not in "+-\u2212})":
            value *= self.factor()
            count += 1
        if count == 0:
            self.error("empty term")
        return value

    def factor(self):
        s = self.s
        if s.startswith(r"\frac{", self.i):
            self.i += 6
            num = self.expr()
            self.eat("}")
            self.eat("{")
            den = self.expr()
            self.eat("}")
            if den == 0:
                self.error("zero denominator")
            return num / den
        if s.startswith(r"\sqrt{", self.i):
            self.i += 6
            inner = self.expr()
            self.eat("}")
            return sqrt(inner)
        if s.startswith(r"\pi", self.i):
            self.i += 3
            return PI
        if s.startswith(r"\cdot", self.i):
            self.i += 5
            return Integer(1)
        if s[self.i].isdigit():
            start = self.i
            while self.i < len(s) and s[self.i].isdigit():
                self.i += 1
            return Integer(int(s[start:self.i]))
        if s[self.i] == "(":
            self.i += 1
            value = self.expr()
            self.eat(")")
            return value
        self.error("unexpected character")


def parse_tex(text):
    return Parser(_clean(text)).parse()


def equivalent(tex, expr, digits=25):
    """True when a TeX string and a sympy expression are the same number."""
    try:
        left = parse_tex(tex)
    except Exception:
        return False
    try:
        if simplify(left - expr) == 0:
            return True
    except Exception:
        pass
    try:
        return abs(complex(left.evalf(digits) - expr.evalf(digits))) < 10 ** -(digits - 8)
    except Exception:
        return False

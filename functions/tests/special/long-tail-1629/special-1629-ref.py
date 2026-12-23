"""Reference values for the special functions of issue #1629.

Run:  python special-1629-ref.py   (writes special-1629-ref.json next to this file)

Every value is computed by mpmath at 30 digits or more, by SciPy, or by sympy; no value comes from
MathTS. A row with a SciPy name is also compared with SciPy here (`cross`), so that the argument
order and the conventions are the ones of SciPy. The rows with a Wolfram name have no engine here:
their values come from mpmath's function, from the defining integral or series, or from a classical
identity, which the comment next to the case names.

Each case is [row, function, arguments, expected, relative tolerance].
"""

import json
import platform
from pathlib import Path

import mpmath as mp
import numpy as np
import scipy
import scipy.special as sp
import sympy as sy
from mpmath import mpc, mpf

mp.mp.dps = 30
np.seterr(all="ignore")

CLOSED = 1e-12
ITERATIVE = 1e-9
families = {}
current = None


def family(name):
    global current
    current = families.setdefault(name, [])


def enc(v):
    if isinstance(v, (list, tuple)) or np.ndim(v) > 0:
        return [enc(x) for x in v]
    if isinstance(v, np.ndarray):
        v = v.item()
    if isinstance(v, dict):
        return {k: enc(x) for k, x in v.items()}
    if isinstance(v, (bool, str)) or v is None:
        return v
    if isinstance(v, (int, np.integer)):
        return int(v)
    if isinstance(v, (complex, np.complexfloating, mpc)):
        return {"re": enc(float(v.real)), "im": enc(float(v.imag))}
    x = float(v)
    if x != x:
        return "NaN"
    if x in (float("inf"), float("-inf")):
        return "Infinity" if x > 0 else "-Infinity"
    return 0 if x == 0 else x


def flat(v):
    """Every number of a nested value, as one complex vector."""
    if isinstance(v, (list, tuple)) or np.ndim(v) > 0:
        return np.concatenate([flat(x) for x in v])
    return np.array([complex(v)])


def close(a, b, tol):
    assert a.shape == b.shape, (a.shape, b.shape)
    for x, y in zip(a, b):
        same = abs(x - y) <= tol * max(abs(y), 1e-290) or (np.isinf(x) and x == y)
        assert same or (np.isnan(x) and np.isnan(y)), (x, y)


def case(row, fn, args, want, tol=CLOSED, cross=None, cross_tol=1e-9):
    if cross is not None:
        close(flat(want), flat(cross), cross_tol)
    current.append([row, fn, enc(args), enc(want), tol])


def F(x):
    """The exact value of a double."""
    return mpf(x) if not isinstance(x, complex) else mpc(x)


# ----------------------------------------------------------------------------- elementary
family("elementary")
for a, b in [(1.0, 2.0), (24.0, 6.0), (1e-10, 3.0)]:
    case(1, "agm", [a, b], mp.agm(F(a), F(b)), cross=sp.agm(a, b))
for x, l in [(2.0, 0.5), (2.0, 0.0), (5.0, -1.5), (0.0, 0.5), (1e300, 2.0), (3.0, 1e-9)]:
    want = mp.log(F(x)) if l == 0 else (F(x) ** F(l) - 1) / F(l)
    if abs(want) > 1e308:
        want = mp.inf
    case(27, "boxcoxTransform", [x, l], want, cross=sp.boxcox(x, l))
for x, l in [(1e-12, 0.5), (1.0, 0.5), (0.3, 0.0), (-0.5, 2.0), (1e-9, -3.0)]:
    want = mp.log1p(F(x)) if l == 0 else mp.expm1(F(l) * mp.log1p(F(x))) / F(l)
    case(28, "boxcox1p", [x, l], want, cross=sp.boxcox1p(x, l))
for x in [60.0, 90.0, 12.5, -200.0, 1e6 + 1]:
    want = mp.cospi(F(x) / 180)
    want = 0 if abs(want) < 1e-25 else want
    case(44, "cosdg", [x], want, cross=sp.cosdg(x), cross_tol=1e-11)
for x in [1e-9, 0.5, -3.0, 100.0, 0.0]:
    case(45, "cosm1", [x], -2 * mp.sin(F(x) / 2) ** 2, cross=sp.cosm1(x))
for x in [45.0, 90.0, 30.0, -60.0, 179.0, 400.25, 0.0]:
    want = mp.inf if x == 0 else (0 if x == 90 else mp.cospi(F(x) / 180) / mp.sinpi(F(x) / 180))
    case(46, "cotdg", [x], want, cross=sp.cotdg(x), cross_tol=1e-11)
for x, n in [(0.7, 5), (2.0, 4), (0.0, 7), (2 * np.pi, 4)]:
    s = mp.sin(F(x) / 2)
    want = mp.sin(n * F(x) / 2) / (n * s) if abs(s) > 1e-10 else (-1) ** (round(x / (2 * np.pi)) * (n - 1))
    case(49, "diric", [x, n], want, cross=sp.diric(x, n))
for p in [1e-300, 0.25, 1.0, 3.0, 1e10]:
    case(55, "ellipkm1", [p], mp.ellipk(1 - F(p)) if p > 1e-20 else mp.log(4 / mp.sqrt(F(p))),
         cross=sp.ellipkm1(p))
for x in [3.0, -2.5, 0.0, 300.5]:
    case(71, "exp10", [x], mpf(10) ** F(x), cross=sp.exp10(x))
for x in [3.0, -2.5, 0.0, 1000.5]:
    case(72, "exp2", [x], mpf(2) ** F(x), cross=sp.exp2(x))
for x in [1e-20, 1e-5, 1.0, -30.0, 714.0]:
    case(73, "exprel", [x], mp.expm1(F(x)) / F(x), cross=sp.exprel(x))
for n, k in [(7, 3), (10, 1), (9, 2), (100, 7), (0, 3), (-4, 3), (2, 5)]:
    case(74, "factorialk", [n, k], sp.factorialk(n, k, exact=True))


def ext(n, k):
    return mp.power(k, (n - 1) / k) * mp.gamma(n / k + 1) / mp.gamma(1 / k + 1)


for n, k in [(3.5, 2.0), (-1.5, 3.0), (2 + 1j, 3.0), (4.0, 1.5 - 0.5j)]:
    case(74, "factorialk", [n, k, {"extend": "complex"}], ext(F(n), F(k)),
         cross=sp.factorialk(n, k, exact=False, extend="complex"))
for x in [2.5, -0.5, -1.5, -2.5, 0.0, -3.0]:
    case(83, "gammasgn", [x], sp.gammasgn(x))

# ----------------------------------------------------------------------------- Dirichlet, polylog
family("zeta-polylog")


def beta(s):
    return mp.power(4, -s) * (mp.zeta(s, mpf(1) / 4) - mp.zeta(s, mpf(3) / 4))


for s in [2.0, 0.5, 3.0, -1.5, -4.0, 30.0, 0.0, 1 + 2j, 0.5 + 14.0j, -2.5 + 1j]:
    case(50, "DirichletBeta", [s], beta(F(s)))
case(50, "DirichletBeta", [1.0], mp.pi / 4)
for s in [2.0, 3.5, 0.5, -1.0, -2.0, 1 + 2j, 0.5 + 14.0j]:
    case(51, "DirichletLambda", [s], (1 - mp.power(2, -F(s))) * mp.zeta(F(s)))


def G(letters, z):
    """Iterated integral of the definition, for letters off the segment [0, z] (trailing one != 0)."""
    if len(letters) == 1:
        return mp.log(1 - z / letters[0])
    return mp.quad(lambda t: G(letters[1:], t) / (t - letters[0]), [0, z])


mp.mp.dps = 20
case(88, "GeneralizedPolyLog", [[0, 1], 0.5], -mp.polylog(2, mpf(0.5)))
case(88, "GeneralizedPolyLog", [[0, 0, 0, 1], -3.0], -mp.polylog(4, mpf(-3)))
case(88, "GeneralizedPolyLog", [[0, 0], 2.0], mp.log(2) ** 2 / 2)
case(88, "GeneralizedPolyLog", [[2.0], 0.5], mp.log(mpf(3) / 4))
for letters, z in [([2.0, 3.0], 1.5), ([-1.0, 2.0], 1.0), ([1j, 2.0], 1.0), ([2.0, -1.0, 3.0], 1.0)]:
    case(88, "GeneralizedPolyLog", [letters, z], G([F(a) for a in letters], F(z)))
mp.mp.dps = 30

# ----------------------------------------------------------------------------- polynomials
family("polynomials")
X = sy.symbols("x")


def poly(p, monic=False):
    p = sy.Poly(p, X)
    c = [sy.Rational(v) for v in p.all_coeffs()]
    return [float(v / c[0]) if monic else float(v) for v in c]


def cheb(kind, n):
    return {"t": lambda: sy.chebyshevt(n, X), "u": lambda: sy.chebyshevu(n, X),
            "c": lambda: sy.expand(2 * sy.chebyshevt(n, X / 2)),
            "s": lambda: sy.expand(sy.chebyshevu(n, X / 2))}[kind]()


for row, fn, kind in [(36, "chebyc", "c"), (37, "chebys", "s"), (38, "chebyt", "t"), (39, "chebyu", "u")]:
    for n in [0, 1, 2, 5, 12]:
        case(row, fn, [n], poly(cheb(kind, n)), 0, cross=[getattr(sp, fn)(n).c], cross_tol=np.inf)
        case(row, fn, [n, True], poly(cheb(kind, n), True))
for n, a in [(0, 0.5), (1, 0.5), (4, 1.5), (7, -0.25), (6, 2.0)]:
    q = sy.gegenbauer(n, sy.Rational(a), X)
    case(87, "gegenbauer", [n, a], poly(q), cross=[sp.gegenbauer(n, a).c], cross_tol=np.inf)
    case(87, "gegenbauer", [n, a, True], poly(q, True))
for n, a in [(0, 0.5), (1, 0.5), (4, 1.5), (7, -0.25), (6, 2.0)]:
    q = sy.assoc_laguerre(n, sy.Rational(a), X)
    case(89, "genlaguerre", [n, a], poly(q), cross=[sp.genlaguerre(n, a).c], cross_tol=np.inf)
    case(89, "genlaguerre", [n, a, True], poly(q, True))

values = {
    "evalChebyc": (63, sp.eval_chebyc, lambda n, x: 2 * mp.chebyt(n, x / 2)),
    "evalChebys": (64, sp.eval_chebys, lambda n, x: mp.chebyu(n, x / 2)),
    "evalShChebyt": (67, sp.eval_sh_chebyt, lambda n, x: mp.chebyt(n, 2 * x - 1)),
    "evalShChebyu": (68, sp.eval_sh_chebyu, lambda n, x: mp.chebyu(n, 2 * x - 1)),
    "evalShLegendre": (70, sp.eval_sh_legendre, lambda n, x: mp.legendre(n, 2 * x - 1)),
}
for fn, (row, scipy_fn, f) in values.items():
    for n, x in [(0, 0.3), (3, 0.3), (12, 0.9), (2.5, 0.3), (7, 0.05)]:
        case(row, fn, [n, x], f(F(n), F(x)), 1e-11, cross=scipy_fn(n, x))
for n, a, x in [(2.5, 0.5, 0.3), (4, 1.5, 3.0), (0, 2.0, 1.0), (10, 0.0, 12.0), (3, 1.0, -2.0)]:
    want = mp.laguerre(F(n), F(a), F(x))
    case(65, "evalGenlaguerre", [n, a, x], want, 1e-11, cross=sp.eval_genlaguerre(n, a, x))
    case(11, "assocLaguerre", [x, n, a], want, 1e-11, cross=sp.assoc_laguerre(x, n, a))
for n, x in [(0, 0.3), (3, 0.3), (10, 1.7), (31, -4.0)]:
    want = mp.power(2, -mpf(n) / 2) * mp.hermite(n, F(x) / mp.sqrt(2))
    case(66, "evalHermitenorm", [n, x], want, 1e-11, cross=sp.eval_hermitenorm(n, x))
for n, p, q, x in [(3, 3.0, 2.0, 0.3), (2.5, 3.0, 2.0, 0.3), (0, 1.0, 1.0, 0.4), (6, 4.5, 1.5, 0.8)]:
    n_, p_, q_, x_ = map(F, (n, p, q, x))
    # G_n^(p,q)(x) = n! Gamma(n + p) / Gamma(2n + p) P_n^(p-q, q-1)(2x - 1)
    want = mp.jacobi(n_, p_ - q_, q_ - 1, 2 * x_ - 1) / mp.binomial(2 * n_ + p_ - 1, n_)
    case(69, "evalShJacobi", [n, p, q, x], want, 1e-11, cross=sp.eval_sh_jacobi(n, p, q, x))


def legendre_table(n, m, z, **kw):
    """SciPy's [d][n][order] with the orders 0..m, -m..-1, moved to -m..m."""
    raw = sp.assoc_legendre_p_all(n, m, z, **kw)
    return [[[raw[d, i, k] for k in range(-m, m + 1)] for i in range(n + 1)] for d in range(raw.shape[0])]


for n, m, z, js, py in [
    (3, 2, 0.3, {}, {}),
    (3, 2, 0.3, {"diffN": 2}, {"diff_n": 2}),
    (4, 3, 1.5, {"branchCut": 3, "diffN": 1}, {"branch_cut": 3, "diff_n": 1}),
    (3, 3, -0.8, {"norm": True}, {"norm": True}),
    (3, 2, -0.5 + 0.3j, {"diffN": 1}, {"diff_n": 1}),
    (2, 2, 1.0, {"diffN": 2}, {"diff_n": 2}),
]:
    case(12, "assocLegendrePAll", [n, m, z, js], legendre_table(n, m, z, **py), 1e-11)

# ----------------------------------------------------------------------------- distributions
family("distributions")


def I(a, b, x):
    return mp.betainc(a, b, 0, x, regularized=True)


def P(s, x):
    return mp.gammainc(s, 0, x, regularized=True)


def ncx2(x, df, nc):
    f = lambda j: mp.exp(-nc / 2) * (nc / 2) ** j / mp.factorial(j) * P(df / 2 + j, x / 2)
    return mp.fsum(f(j) for j in range(200))


def invert(f, start):
    """Root of f next to the SciPy value, for the exact value of the double probability."""
    start = mpf(float(start))
    return mp.findroot(f, (start * (1 - mpf(10) ** -5), start * (1 + mpf(10) ** -5)), tol=1e-40)


for k, n, p in [(1, 5, 0.3), (0, 5, 0.3), (4, 5, 1e-3), (50, 100, 0.4), (-1, 5, 0.3), (5, 5, 0.3), (1.7, 5, 0.3)]:
    fk = mp.floor(k)
    want = 1 if fk < 0 else 0 if fk == n else I(fk + 1, n - fk, F(p))
    case(13, "bdtrc", [k, n, p], want, cross=sp.bdtrc(k, n, p))
for k, n, y in [(1, 5, 0.3), (0, 5, 0.3), (3, 20, 0.95), (40, 100, 1e-6)]:
    f = lambda p: I(n - k, k + 1, 1 - p) - F(y)
    case(14, "bdtri", [k, n, y], invert(f, sp.bdtri(k, n, y)), 1e-10)
for y, n, p in [(0.3, 5.0, 0.3), (0.9, 40.0, 0.25), (0.5, 12.5, 0.6)]:
    f = lambda k: I(F(n) - k, k + 1, 1 - F(p)) - F(y)
    case(15, "bdtrik", [y, n, p], invert(f, sp.bdtrik(y, n, p)), ITERATIVE)
for k, y, p in [(1.0, 0.3, 0.3), (7.0, 0.9, 0.25), (2.5, 0.05, 0.6)]:
    f = lambda n: I(n - F(k), F(k) + 1, 1 - F(p)) - F(y)
    case(16, "bdtrin", [k, y, p], invert(f, sp.bdtrin(k, y, p)), ITERATIVE)
for a, b, y in [(2.0, 3.0, 0.25), (0.5, 0.5, 0.9), (10.0, 2.0, 1e-5)]:
    f = lambda x: 1 - I(F(a), F(b), x) - F(y)
    case(24, "betainccinv", [a, b, y], invert(f, sp.betainccinv(a, b, y)), 1e-10)
for p, b, x in [(0.3, 2.0, 0.5), (0.95, 3.5, 0.2), (1e-4, 1.0, 0.7)]:
    f = lambda a: I(a, F(b), F(x)) - F(p)
    case(29, "btdtria", [p, b, x], invert(f, sp.btdtria(p, b, x)), ITERATIVE)
for a, p, x in [(2.0, 0.3, 0.5), (3.5, 0.95, 0.2), (1.0, 1e-4, 0.7)]:
    f = lambda b: I(F(a), b, F(x)) - F(p)
    case(30, "btdtrib", [a, p, x], invert(f, sp.btdtrib(a, p, x)), ITERATIVE)
for p, x in [(0.3, 2.0), (0.95, 10.0), (0.01, 0.5)]:
    f = lambda v: P(v / 2, F(x) / 2) - F(p)
    case(35, "chdtriv", [p, x], invert(f, sp.chdtriv(p, x)), ITERATIVE)
for x, p, nc in [(3.0, 0.3, 1.0), (20.0, 0.9, 5.0)]:
    f = lambda df: ncx2(F(x), df, F(nc)) - F(p)
    case(40, "chndtridf", [x, p, nc], invert(f, sp.chndtridf(x, p, nc)), ITERATIVE)
for x, df, p in [(3.0, 2.0, 0.3), (20.0, 4.0, 0.9)]:
    f = lambda nc: ncx2(F(x), F(df), nc) - F(p)
    case(41, "chndtrinc", [x, df, p], invert(f, sp.chndtrinc(x, df, p)), ITERATIVE)
for p, df, nc in [(0.3, 2.0, 1.0), (0.999, 3.5, 12.0)]:
    f = lambda x: ncx2(x, F(df), F(nc)) - F(p)
    case(42, "chndtrix", [p, df, nc], invert(f, sp.chndtrix(p, df, nc)), ITERATIVE)
for dfn, p, x in [(3.0, 0.5, 1.2), (5.0, 0.9, 3.0)]:
    f = lambda d: I(F(dfn) / 2, d / 2, F(dfn) * F(x) / (F(dfn) * F(x) + d)) - F(p)
    case(75, "fdtridfd", [dfn, p, x], invert(f, sp.fdtridfd(dfn, p, x)), ITERATIVE)
for a, y in [(2.0, 0.3), (0.5, 1e-8), (30.0, 0.99)]:
    f = lambda x: 1 - P(F(a), x) - F(y)
    case(82, "gammainccinv", [a, y], invert(f, sp.gammainccinv(a, y)), ITERATIVE)
for a, b, x in [(1.0, 2.0, 3.0), (0.5, 4.5, 60.0), (2.0, 3.0, 0.0)]:
    case(84, "gdtrc", [a, b, x], 1 - P(F(b), F(a) * F(x)) if x else 1, cross=sp.gdtrc(a, b, x))
for p, b, x in [(0.3, 2.0, 3.0), (0.99, 0.5, 2.0)]:
    f = lambda a: P(F(b), a * F(x)) - F(p)
    case(85, "gdtria", [p, b, x], invert(f, sp.gdtria(p, b, x)), ITERATIVE)
for a, p, x in [(1.0, 0.3, 3.0), (2.0, 0.95, 4.0)]:
    f = lambda b: P(b, F(a) * F(x)) - F(p)
    case(86, "gdtrib", [a, p, x], invert(f, sp.gdtrib(a, p, x)), ITERATIVE)

# Large parameters. SciPy 1.18.1 is wrong in the 10th digit or earlier for some of them (bdtrc(5e6, 1e7,
# 0.5) = 0.4985), so the values come from the power series of P and I_x at 40 digits.
def P_series(s, x):
    s, x = mpf(s), mpf(x)
    t = total = 1 / s
    n = 1
    while t > total * mpf(10) ** -38:
        t *= x / (s + n)
        total += t
        n += 1
    return total * mp.exp(-x + s * mp.log(x) - mp.loggamma(s))


def I_series(a, b, x):
    a, b, x = mpf(a), mpf(b), mpf(x)
    if x > (a + 1) / (a + b + 2):
        return 1 - I_series(b, a, 1 - x)
    t = total = mpf(1)
    n = 0
    while t > total * mpf(10) ** -38:
        t *= (a + b + n) * x / (a + 1 + n)
        total += t
        n += 1
    log_front = a * mp.log(x) + b * mp.log1p(-x) - mp.loggamma(a + 1) - mp.loggamma(b) + mp.loggamma(a + b)
    return total * mp.exp(log_front)


with mp.workdps(40):
    n = mpf(10) ** 7
    central = mp.exp(mp.loggamma(n + 1) - 2 * mp.loggamma(n / 2 + 1) - (n + 1) * mp.log(2))
    case(13, "bdtrc", [5000000, 10000000, 0.5], mpf(1) / 2 - central)
    case(13, "bdtrc", [3300, 10000, 0.33], I_series(3301, 6700, F(0.33)))
    case(84, "gdtrc", [1.0, 5e5, 499500.0], 1 - P_series(5e5, 499500))
    case(84, "gdtrc", [1.0, 5e5, 505000.0], 1 - P_series(5e5, 505000))
    case(86, "gdtrib", [1.0, 0.3, 5e5], invert(lambda b: P_series(b, 5e5) - F(0.3), sp.gdtrib(1.0, 0.3, 5e5)), 1e-12)
    case(35, "chdtriv", [0.99, 1e5], invert(lambda v: P_series(v / 2, 5e4) - F(0.99), sp.chdtriv(0.99, 1e5)), 1e-12)
    case(29, "btdtria", [0.3, 5e4, 0.5], invert(lambda a: I_series(a, 5e4, 0.5) - F(0.3), sp.btdtria(0.3, 5e4, 0.5)), 1e-12)
    case(14, "bdtri", [3000, 10000, 0.3], invert(lambda p: I_series(7000, 3001, 1 - p) - F(0.3), sp.bdtri(3000, 10000, 0.3)), 1e-12)
    case(24, "betainccinv", [2000.0, 3000.0, 1e-9], invert(lambda x: I_series(3000, 2000, 1 - x) - F(1e-9), sp.betainccinv(2000, 3000, 1e-9)), 1e-12)
    # p near 1 and a parameter near 0, where 1 - (lower tail) cancels
    for p, x in [(0.999999, 1e-3), (0.999, 1.0)]:
        case(35, "chdtriv", [p, x], invert(lambda v: 1 - P_series(v / 2, F(x) / 2) - (1 - F(p)), sp.chdtriv(p, x)), 1e-12)
    for p, b, x in [(0.999999999, 2.0, 0.1), (0.9999, 0.5, 0.01)]:
        case(29, "btdtria", [p, b, x], invert(lambda a: 1 - I_series(a, b, x) - (1 - F(p)), sp.btdtria(p, b, x)), 1e-12)
    case(41, "chndtrinc", [1e-3, 1.0, 1e-200], mp.findroot(lambda nc: mp.log(ncx2(F(1e-3), 1, nc)) + 200 * mp.log(10) - mp.log(F(1e-200) * mpf(10) ** 200), (850, 950)), 1e-12)

# ----------------------------------------------------------------------------- Bessel, Airy, Kelvin
family("bessel")
nt = 12
a = [mp.airyaizero(k) for k in range(1, nt + 1)]
ap = [mp.airyaizero(k, 1) for k in range(1, nt + 1)]
case(2, "aiZeros", [nt], [a, ap, [mp.airyai(z) for z in ap], [mp.airyai(z, derivative=1) for z in a]],
     cross=sp.ai_zeros(nt), cross_tol=1e-8)
b = [mp.airybizero(k) for k in range(1, nt + 1)]
bp = [mp.airybizero(k, 1) for k in range(1, nt + 1)]
case(25, "biZeros", [nt], [b, bp, [mp.airybi(z) for z in bp], [mp.airybi(z, derivative=1) for z in b]],
     cross=sp.bi_zeros(nt), cross_tol=1e-8)
for k in [1, 39, 40, 1000]:
    case(3, "AiryAiZero", [k], mp.airyaizero(k), 1e-14)
    case(4, "AiryBiZero", [k], mp.airybizero(k), 1e-14)
case(3, "AiryAiZero", [1, -3.0], mp.airyaizero(2), 1e-14)
case(4, "AiryBiZero", [2, -10.5], mp.airybizero(sum(mp.airybizero(k) >= -10.5 for k in range(1, 30)) + 2), 1e-14)
for z in [0.5, 10.0]:
    e = mp.exp(mpf(2) / 3 * F(z) ** 1.5)
    want = [mp.airyai(F(z)) * e, mp.airyai(F(z), derivative=1) * e, mp.airybi(F(z)) / e, mp.airybi(F(z), derivative=1) / e]
    case(5, "airye", [z], want, 1e-11, cross=sp.airye(z))
for nu, z in [(0.5, 1.0), (0.5, -1.0), (1.5, 10.0), (2.3, 50.0), (2.3, -50.0), (3, 2.0), (-0.7, 3.0), (10.5, 20.0),
              (0.5, 3 + 4j), (0.5, -60 + 20j), (2.5, 0.01), (20.5, 3.0), (0.5, 0.0)]:
    case(6, "AngerJ", [nu, z], mp.angerj(F(nu), F(z)) if z else mp.sin(mp.pi * nu) / (mp.pi * nu))


def besselpoly(a, l, n):
    a, l, n = map(F, (a, l, n))
    return a**n / mp.gamma(n + 1) / (l + n + 1) * mp.hyp1f2((l + n + 1) / 2, (l + n + 3) / 2, n + 1, -a * a)


for a_, l, n in [(1.0, 0.0, 0.0), (1.0, 1.5, 0.5), (30.0, 2.0, 1.0), (100.0, 1.0, 2.0), (3.0, 0.0, 20.0), (10.0, -1.2, 0.5)]:
    # SciPy loses digits for a large a
    case(23, "besselpoly", [a_, l, n], besselpoly(a_, l, n), 5e-12, cross=sp.besselpoly(a_, l, n) if a_ <= 3 else None)


def h1vp(nu, z, n):
    # J + iY cancels for a large Im z
    with mp.workdps(80):
        terms = [(-1) ** i * mp.binomial(n, i) * mp.hankel1(nu - n + 2 * i, z) for i in range(n + 1)]
        return mp.fsum(terms) / mpf(2) ** n


for args in [(0.0, 1.0), (2.5, 1 + 3j, 3), (-1.5, 2 - 1j, 2), (1.0, 20.0, 0), (0.5, 0.1 + 30j, 1), (3.0, 2.0, 4)]:
    n = args[2] if len(args) > 2 else 1
    case(90, "h1vp", list(args), h1vp(F(args[0]), F(args[1]), n), cross=sp.h1vp(*args))
w = mp.expjpi(mpf(3) / 4)
be = lambda x: mp.besselj(0, w * x) * mp.exp(-x / mp.sqrt(2))
de = lambda x: -w * mp.besselj(1, w * x) * mp.exp(-x / mp.sqrt(2))
for row, fn, name, f in [(20, "berZeros", "ber_zeros", lambda x: mp.re(be(x))),
                         (17, "beiZeros", "bei_zeros", lambda x: mp.im(be(x))),
                         (22, "berpZeros", "berp_zeros", lambda x: mp.re(de(x))),
                         (19, "beipZeros", "beip_zeros", lambda x: mp.im(de(x)))]:
    start = getattr(sp, name)(12)
    case(row, fn, [12], [mp.findroot(f, mpf(float(s))) for s in start], cross=[start], cross_tol=1e-8)
for x in [0.5, 5.0, 20.0]:
    grow = mp.exp(F(x) / mp.sqrt(2))
    case(18, "beip", [x], mp.im(de(F(x))) * grow, cross=sp.beip(x))
    case(21, "berp", [x], mp.re(de(F(x))) * grow, cross=sp.berp(x))
for L, eta, rho in [(0, 0.0, 1.0), (3, 5.0, 0.5), (2, -0.5, 10.0), (1.5, 3.0, 4.0), (10, 2.0, 3.0), (0, 3.0, 0.01), (2, -2.0, 0.1)]:
    case(47, "CoulombH2", [L, eta, rho], mpc(mp.coulombg(F(L), F(eta), F(rho)), -mp.coulombf(F(L), F(eta), F(rho))), 5e-12)

# ----------------------------------------------------------------------------- Appell, bilateral
family("hypergeometric")


def below(x):
    """x - i0 for a real x above 1."""
    return mpc(x, -mpf(10) ** -40) if x > 1 else x


for p in [(1, 2, 3, 5, 0.25, 0.1), (1, 2, 3, 5, 0.25, 0.5), (1.5, 0.5, 0.7, 2.2, -3.0, 0.9), (1.5, 0.5, 0.7, 2.2, -30.0, -40.0),
          (0.5, 0.5, 0.5, 1.5, 0.5, 0.5000001), (1, 0.3, 0.4, 2.5, 1.0, 0.5), (1, 0.3, 0.4, 2.5, 0.99, 0.999), (-3, 0.5, 0.5, 2.5, 4.0, 7.0)]:
    case(7, "AppellF1", list(p), mp.appellf1(*map(F, p)), 1e-11)


def f1_euler(a, b1, b2, c, x, y, mid):
    a, b1, b2, c, x, y = map(F, (a, b1, b2, c, x, y))
    f = lambda u: u ** (a - 1) * (1 - u) ** (c - a - 1) * (1 - u * x) ** -b1 * (1 - u * y) ** -b2
    return mp.gamma(c) / mp.gamma(a) / mp.gamma(c - a) * mp.quad(f, [0, mid, 1])


# Euler integral (DLMF 16.15.1); x - i0 puts its singular point above the path
for p in [(1, 0.5, 0.5, 2.5, 2.0, 3.0), (1, 0.5, 0.5, 2.5, 1 + 1j, -1 + 2j), (1, 0.5, 0.5, 2.5, 2.0, 0.3)]:
    case(7, "AppellF1", list(p), f1_euler(*p, mpc(0.3, -0.3)), 1e-11)


def euler(b, c, f):
    """Gamma(c) / (Gamma(b) Gamma(c-b)) integral of u^(b-1) (1-u)^(c-b-1) f(u, 1-u)."""
    g = lambda u: u ** (b - 1) * (1 - u) ** (c - b - 1) * f(u)
    return mp.gamma(c) / mp.gamma(b) / mp.gamma(c - b) * mp.quad(g, [0, 0.5, 1])


for p in [(1, 2, 3, 4, 5, 0.25, 0.1), (1, 2, 3, 4, 5, 0.25, 0.5), (1.5, 1.5, 0.7, 3.2, 1.3, -3.0, 0.9), (0.5, 1, 0.5, 2.5, 1.7, -2.0, -3.0),
          (1, 1, 0.4, 2.5, 1.2, 0.3, 0.69), (1, 1, 0.4, 2.5, 1.2, 1 + 1j, -1 + 2j)]:
    a_, b1, b2, c1, c2, x, y = map(F, p)
    # DLMF 16.15.2, with the inner integral as a 2F1
    want = euler(b1, c1, lambda u: (1 - u * x) ** -a_ * mp.hyp2f1(a_, b2, c2, y / (1 - u * x)))
    case(8, "AppellF2", list(p), want, 1e-11)
# F2(a; b1, c2; c1, c2; x, y) = (1-y)^-a 2F1(a, b1; c1; x / (1-y)), on the far side of the lines
for a_, b1, c1, c2, x, y in [(0.5, 0.3, 2.5, 1.2, 2.0, 3.0), (0.5, 0.3, 2.5, 1.2, 0.5, 4.0)]:
    want = (1 - below(F(y))) ** -F(a_) * mp.hyp2f1(F(a_), F(b1), F(c1), F(x) / (1 - F(y)))
    case(8, "AppellF2", [a_, b1, c2, c1, c2, x, y], want, 1e-11)
case(8, "AppellF2", [-2, 0.5, 0.7, 1.5, 2.5, 3.0, 4.0], mp.appellf2(-2, F(0.5), F(0.7), F(1.5), F(2.5), 3, 4))
for p in [(1, 2, 3, 4, 5, 0.25, 0.1), (1, 2, 3, 4, 5, 0.25, 0.5), (1.5, 0.5, 1.5, 2.2, 3.3, -3.0, 0.9), (0.5, 0.5, 1, 1.5, 2.7, -2.0, -3.0),
          (1, 0.3, 1, 1.5, 2.2, 0.5, -5.0), (1, 0.3, 1, 2.5, 2.7, 1 + 1j, -1 + 2j), (1, 0.3, 1, 2.5, 2.7, -1.0, 0.5), (1, 0.3, 1, 2.5, 2.7, 0.7, -0.7)]:
    a1, a2, b1, b2, c, x, y = map(F, p)
    # DLMF 16.15.3; the point (-1, 0.5) is on the curve x + y = x y, where F3 is regular
    want = euler(b1, c, lambda u: (1 - u * x) ** -a1 * mp.hyp2f1(a2, b2, c - b1, y * (1 - u)))
    case(9, "AppellF3", list(p), want, 1e-11)
# F3(a, c-a; b, c-b; c; x, y) = (1-y)^(a+b-c) 2F1(a, b; c; x + y - x y)
for a_, b_, c, x, y in [(0.5, 0.75, 2.25, 2.0, -4.0), (0.5, 0.75, 2.25, 0.5, 0.25)]:
    z = below(F(x) + F(y) - F(x) * F(y))
    want = (1 - F(y)) ** (F(a_) + F(b_) - F(c)) * mp.hyp2f1(F(a_), F(b_), F(c), z)
    case(9, "AppellF3", [a_, c - a_, b_, c - b_, c, x, y], want, 1e-11)
for p in [(1, 2, 3, 4, 0.1, 0.02), (1, 2, 3, 4, 0.1, 0.2), (1, 0.3, 1.4, 1.5, 0.25, 0.24), (-2, 0.3, 1.4, 1.5, 3.0, 4.0)]:
    case(10, "AppellF4", list(p), mp.appellf4(*map(F, p)), 1e-11)
# F4(a, b; c, a+b-c+1; X(1-Y), Y(1-X)) = 2F1(a, b; c; X) 2F1(a, b; a+b-c+1; Y) (DLMF 16.16.6)
for a_, b_, c, U, V in [(0.5, 0.75, 1.5, -1.0, -2.0), (0.5, 0.75, 1.5, 2.0, -0.5), (0.5, 0.75, 1.5, 0.5, 0.25)]:
    d = a_ + b_ - c + 1
    want = mp.hyp2f1(F(a_), F(b_), F(c), below(F(U))) * mp.hyp2f1(F(a_), F(b_), F(d), F(V))
    case(10, "AppellF4", [a_, b_, c, d, U * (1 - V), V * (1 - U)], want, 1e-11)

for a_, b_, z in [([0.2, 0.3], [1.5, 1.7], 1), ([0.2, 0.3], [1.5, 1.7], -1), ([0.2, 0.3, 0.4], [1.5, 1.7, 1.9], 1), ([0.2, 0.3], [2.0, 0.9], -0.7),
                  ([0.2], [1.5, 2.0], 3.0), ([0.2 + 0.5j, 0.3], [1.5, 1.7 + 0.1j], 1), ([10.5, 0.3], [12.5, 1.7], 1), ([1.5, 1.2], [1.9, 0.95], -1)]:
    case(26, "BilateralHypergeometricPFQ", [a_, b_, z], mp.bihyper(list(map(F, a_)), list(map(F, b_)), z), 5e-12)
# 1H1(a; b; z) = (1-z)^(b-a-1) (-z)^(1-b) Gamma(1-a) Gamma(b) / Gamma(b-a) on |z| = 1 (Ramanujan)
for a_, b_, z in [(0.2, 1.5, -1.0), (0.2, 1.5, 0.6 + 0.8j)]:
    A, B, Z = F(a_), F(b_), F(z)
    if z == 0.6 + 0.8j:
        Z = mpc(mpf(3) / 5, mpf(4) / 5)
    want = (1 - Z) ** (B - A - 1) * (-Z) ** (1 - B) * mp.gamma(1 - A) * mp.gamma(B) / mp.gamma(B - A)
    case(26, "BilateralHypergeometricPFQ", [[a_], [b_], z], want, 5e-12)


def dougall(a, b, c, d):
    g = mp.gamma
    a, b, c, d = map(F, (a, b, c, d))
    return g(c) * g(d) * g(1 - a) * g(1 - b) * g(c + d - a - b - 1) / (g(c - a) * g(c - b) * g(d - a) * g(d - b))


case(26, "BilateralHypergeometricPFQ", [[0.2, 0.3], [0.8, 0.9], 1], dougall(0.2, 0.3, 0.8, 0.9), 5e-12)

# ----------------------------------------------------------------------------- elliptic
family("elliptic")
for p in [(1.0, 2.0, 3.0), (0.0, 0.0, 2.0), (0.0, 1.0, 2.0), (1e-8, 5.0, 1e6), (1.0, 2.0, 3j), (-1 + 1j, 2.0, 3 - 4j), (3.0, 3.0, 3.0)]:
    for row, fn in [(32, "carlsonRG"), (56, "elliprg")]:
        case(row, fn, list(p), mp.elliprg(*map(F, p)), cross=sp.elliprg(*p))
for p in [(1.0, 1.0), (1.0, 2.0), (0.0, 2.0), (1 + 2j, 3.0)]:
    case(31, "carlsonRE", list(p), 4 / mp.pi * mp.elliprg(F(p[0]), F(p[1]), 0))
    case(33, "carlsonRK", list(p), 2 / mp.pi * mp.elliprf(F(p[0]), F(p[1]), 0))
for p in [(1.0, 1.0, 1.0), (1.0, 2.0, 3.0), (1.0, 2.0, -1.0), (2.0, 1.0, -0.3), (1.0, 5.0, -40.0), (1.0, 2.0, -1 + 0.5j), (1 + 1j, 1 - 1j, 2.0),
          (1.0, 1e6, 1e-4), (2.0, 3.0, 2.0)]:
    v = mp.elliprj(F(p[0]), F(p[1]), 0, F(p[2]))
    if not isinstance(p[2], complex) and p[2] < 0:
        v = mp.re(v)  # the principal value
    case(34, "carlsonRM", list(p), 4 / (3 * mp.pi) * v, 5e-12)
for t in [1j, 0.3 + 0.01j, 100.4 + 0.2j, -0.5 + 2j, 0.25 + 0.5j]:
    case(48, "DedekindEta", [t], mp.expjpi(F(t) / 12) * mp.qp(mp.expjpi(2 * F(t))), 5e-12)
for h2, k2, n, p in [(5.0, 8.0, 0, 1), (5.0, 8.0, 1, 2), (5.0, 8.0, 2, 1), (5.0, 8.0, 3, 4), (5.0, 8.0, 3, 7), (5.0, 8.0, 6, 9), (0.1, 3.0, 7, 12), (2.9, 3.0, 4, 6)]:
    for s in [1.2, 2.5, -6.0]:
        case(52, "ellipHarm", [h2, k2, n, p, s], sp.ellip_harm(h2, k2, n, p, s), 1e-11)
    case(52, "ellipHarm", [h2, k2, n, p, 2.5, -1, 1], sp.ellip_harm(h2, k2, n, p, 2.5, -1, 1), 1e-11)
    case(52, "ellipHarm", [h2, k2, n, p, 1.0, 1, -1], sp.ellip_harm(h2, k2, n, p, 1.0, 1, -1), 1e-11)
    case(53, "ellipHarm2", [h2, k2, n, p, 10.0], sp.ellip_harm_2(h2, k2, n, p, 10.0), 1e-11)
    case(53, "ellipHarm2", [h2, k2, n, p, 3.0], sp.ellip_harm_2(h2, k2, n, p, 3.0), 1e-10)
    case(54, "ellipNormal", [h2, k2, n, p], sp.ellip_normal(h2, k2, n, p), 1e-10)


def wp(u, a, b):
    """The point (x, y) = (P - a/3, P'/2) from the Jacobi functions (DLMF 23.6.21)."""
    root = mp.sqrt(a * a - 4 * b)
    e = [a / 3, (-a + root) / 2 + a / 3, (-a - root) / 2 + a / 3]
    if all(mp.im(v) == 0 for v in e):
        e = sorted((mp.re(v) for v in e), reverse=True)
    e1, e2, e3 = e
    s, m = mp.sqrt(e1 - e3), (e2 - e3) / (e1 - e3)
    sn, cn, dn = (mp.ellipfun(k, u * s, m=m) for k in ("sn", "cn", "dn"))
    x, y = e3 + (e1 - e3) / sn**2 - a / 3, -(s**3) * cn * dn / sn**3
    assert abs(y * y - x**3 - a * x * x - b * x) < 1e-20 * (1 + abs(x) ** 3)
    return x, y


for u, a, b in [(-0.5, 1.0, 2.0), (0.3, 0.0, 1.0), (-3.7, 1.0, 2.0), (0.4 + 0.7j, 1.0, 2.0), (0.9, -3.0, 2.0), (-2.0, 1 + 1j, 2j), (1e-3, 5.0, -4.0)]:
    x, y = wp(F(u), F(a), F(b))
    real = not any(isinstance(v, complex) for v in (u, a, b))
    fix = (lambda v: mp.re(v)) if real else (lambda v: v)
    case(57, "EllipticExp", [u, [a, b]], [fix(x), fix(y)], 5e-12)
    case(58, "EllipticExpPrime", [u, [a, b]], [fix(2 * y), fix(3 * x * x + 2 * F(a) * x + F(b))], 5e-12)
for x, sign, a, b in [(1.0, 1, 1.0, 2.0), (1.0, -1, 1.0, 2.0), (3.0, 1, -3.0, 2.0), (2.0, 1, -3.0, 2.0), (0.0, 1, 1.0, 2.0)]:
    # the defining integral 1/2 integral_inf^x, with t = x + w^2 and the cubic expanded around x
    X0, A, B = F(x), F(a), F(b)
    c0, c1, c2 = X0**3 + A * X0**2 + B * X0, 3 * X0**2 + 2 * A * X0 + B, 3 * X0 + A
    f = lambda w: 1 / mp.sqrt((c0 / w**2 if c0 else 0) + c1 + c2 * w**2 + w**4)
    want = -sign * mp.quad(f, [0, 1, 4, mp.inf])
    y = sign * mp.sqrt(F(x) ** 3 + F(a) * F(x) ** 2 + F(b) * F(x))
    case(59, "EllipticLog", [[x, float(y)], [a, b]], want)
for m in [0.5, 0.0, 1.0, -3.0, 2.0, 1e5, 1 + 1j, -2 + 0.5j, 1e-5 + 1e-5j, 3 - 1j]:
    want = 1 if m == 1 else 0 if m == 0 else mp.exp(-mp.pi * mp.ellipk(1 - F(m)) / mp.ellipk(F(m)))
    want = mp.re(want) if not isinstance(m, complex) and m <= 1 else want
    case(60, "EllipticNomeQ", [m], want)
for a_, u, q in [(1, 0.5, 0.2), (2, 0.5, 0.2), (3, 0.5, 0.2), (4, 0.5, 0.2), (1, 0.5, 0.9), (2, 1.5, 0.9), (3, 20.0, 0.7), (4, 0.5, -0.8), (3, 0.5, -0.1)]:
    case(61, "EllipticThetaPrime", [a_, u, q], mp.jtheta(a_, F(u), F(q), 1), 5e-12)
for q in [0.2, 0.8]:
    case(61, "EllipticThetaPrime", [1, q], mp.jtheta(1, 0, F(q), 1), 5e-12)

# ----------------------------------------------------------------------------- erf, Fresnel
family("erf-fresnel")
zeros = {}
for row, fn, name, f in [(62, "erfZeros", "erf_zeros", mp.erf), (77, "fresnelcZeros", "fresnelc_zeros", mp.fresnelc),
                         (80, "fresnelsZeros", "fresnels_zeros", mp.fresnels)]:
    start = getattr(sp, name)(10)
    zeros[fn] = [mp.findroot(f, mpc(complex(s))) for s in start]
    case(row, fn, [10], zeros[fn], cross=[start], cross_tol=1e-8)
case(76, "fresnelZeros", [10], [zeros["fresnelsZeros"], zeros["fresnelcZeros"]],
     cross=sp.fresnel_zeros(10), cross_tol=1e-8)
for z in [0.0, 0.5, 2.0, 4.99, 5.01, 30.0, -1.0, -7.0, 1 + 1j, 3 - 6j, 20 + 3j, -1 + 2j, 5 + 5j]:
    with mp.workdps(220):
        t, c, s = mp.pi * F(z) ** 2 / 2, mp.fresnelc(F(z)), mp.fresnels(F(z))
        f = (0.5 - s) * mp.cos(t) - (0.5 - c) * mp.sin(t)
        g = (0.5 - c) * mp.cos(t) + (0.5 - s) * mp.sin(t)
    case(78, "FresnelF", [z], f)
    case(79, "FresnelG", [z], g)

# ----------------------------------------------------------------------------- poles (sympy)
family("poles")
Z = sy.symbols("z")
PI = sy.pi


def poles(expression, locations, region=None):
    """The poles at the given exact points, with the order and residue of sympy's Laurent series."""
    e = sy.sympify(expression, locals={"z": Z, "i": sy.I, "gamma": sy.gamma, "zeta": sy.zeta})
    want = []
    for p in locations:
        order = next(k for k in range(1, 12) if sy.limit(e * (Z - p) ** k, Z, p).is_finite)
        want.append([complex(p), order, complex(sy.N(sy.residue(e, Z, p), 25))])
    want.sort(key=lambda w: (round(w[0].real, 12), w[0].imag))
    text = str(expression).replace("**", "^")
    case(81, "functionPoles", [text, "z"] + ([{"region": region}] if region else []), want, 1e-11)


strip = {"re": [-7, 7], "im": [-1, 1]}
poles("1/(z**2+1)", [sy.I, -sy.I])
poles("(1-cos(z))/z**4", [0])
poles("1/(z**2-2*z+1)", [1])
poles("exp(z)/((z-1)**3*(z+2))", [1, -2])
poles("tan(z)", [PI / 2, -PI / 2, 3 * PI / 2, -3 * PI / 2], strip)
poles("1/(exp(z)-1)", [0, 2 * PI * sy.I, -2 * PI * sy.I])
poles("1/(1-cos(z))", [0, 2 * PI, -2 * PI], strip)
poles("gamma(z)", [0, -1, -2, -3], {"re": [-3.5, 2], "im": [-1, 1]})
poles("1/(z-i)**2+1/z", [sy.I, 0])
poles("1/(z*sin(z))", [0, PI, -PI], {"re": [-4, 4], "im": [-1, 1]})
poles("1/(z-sqrt(2))", [sy.sqrt(2)])
for removable in ["sin(z)/z", "(z^2-1)/(z-1)", "exp(1/z)", "log(z)/z", "z^2+3", "sqrt(z)/z"]:
    case(81, "functionPoles", [removable, "z"], [], 0)

# Contour integrals: mpmath quadrature along the contour
def along(f, points):
    return mp.fsum(mp.quad(f, [points[i], (points[i] + points[i + 1]) / 2, points[i + 1]]) for i in range(len(points) - 1))


def circle(f, c, r, turns=1):
    g = lambda t: f(c + r * mp.expj(t)) * 1j * r * mp.expj(t)
    n = 8
    return turns * mp.fsum(mp.quad(g, [2 * mp.pi * k / n, 2 * mp.pi * (k + 1) / n]) for k in range(n))


for text, f, c, r, turns, method in [
    ("exp(z)/z^3", lambda z: mp.exp(z) / z**3, 0, 1, 1, "residues"),
    ("1/z", lambda z: 1 / z, 0, 1, -2, "residues"),
    ("tan(z)", mp.tan, 0, 5, 1, "residues"),
    ("1/(z^2+1)", lambda z: 1 / (z * z + 1), 1j, 1, 1, "residues"),
    ("exp(1/z)", lambda z: mp.exp(1 / z), 0, 1, 1, "quadrature"),
    ("log(z)", lambda z: mp.log(z), 0, 1, 1, "quadrature"),
]:
    want = circle(f, c, r, turns) if text != "log(z)" else -2j * mp.pi  # the cut starts at -1
    case(43, "contourIntegrate", [text, "z", {"center": c, "radius": r, "turns": turns}], [method, mpc(want)], 1e-11)
half = [mpf(-5), mpf(5), mpc(5, 5), mpc(-5, 5), mpf(-5)]
case(43, "contourIntegrate", ["1/(z^2+1)", "z", {"points": [-5, 5, 5 + 5j, -5 + 5j], "closed": True}],
     ["residues", mpc(along(lambda z: 1 / (z * z + 1), half))], 1e-11)
case(43, "contourIntegrate", ["z^2", "z", [0, 1 + 1j]], ["quadrature", mpc(1, 1) ** 3 / 3], 1e-11)
case(43, "contourIntegrate", ["1/z", "z", [1, 1j]], ["quadrature", mpc(0, mp.pi / 2)], 1e-11)

out = {
    "generator": "special-1629-ref.py",
    "engines": {
        "python": platform.python_version(),
        "mpmath": mp.__version__,
        "scipy": scipy.__version__,
        "numpy": np.__version__,
        "sympy": sy.__version__,
    },
    "families": families,
}
path = Path(__file__).with_name("special-1629-ref.json")
body = json.dumps(out, allow_nan=False)
path.write_text(body + "\n")
rows = sorted({c[0] for f in families.values() for c in f})
print(len(rows), "rows,", sum(map(len, families.values())), "cases; missing:", sorted(set(range(1, 91)) - set(rows)))

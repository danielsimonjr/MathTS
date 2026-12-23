"""Reference values of the #1631 distribution tails and parameter inverses.

scipy.special gives a start value. mpmath (dps=30) then solves the defining equation: the incomplete
beta and gamma functions, the Poisson mixture of the noncentral F CDF and, for the noncentral t CDF,
its mixture integral over the chi density. So no value depends on the accuracy of SciPy.
Run: python distributions-ref.py
"""
import mpmath as mp
import scipy.special as sp
from refkit import Ref

mp.mp.dps = 30
M = mp.mpf
r = Ref()
inf = float("inf")


def Ix(a, b, x):
    return mp.betainc(a, b, 0, x, regularized=True)


def Ixc(a, b, x):
    return mp.betainc(a, b, x, 1, regularized=True)


def P(a, x):
    return mp.gammainc(a, 0, x, regularized=True)


def solve(f, x0, y):
    return mp.findroot(lambda x: f(x) / M(y) - 1, (M(x0), M(x0) * (1 + mp.mpf(10) ** -6) + mp.mpf(10) ** -12), solver="secant", tol=mp.mpf(10) ** -36)


for k, n, p in [(2, 3, 0.5), (10, 4.5, 0.1), (0, 1, 0.9), (50, 3, 0.4), (2.9, 3, 0.25)]:
    r.add("nbdtrc", [k, n, p], Ixc(M(n), M(int(k)) + 1, M(p)))
for a in [(-1.0, 3, 0.5), (2, 3, 0.0), (2, 3, 1.0), (2, 3, 1.5), (2, -3, 0.5)]:
    r.add("nbdtrc", a, float(sp.nbdtrc(*a)))
for k, n, y in [(2, 3, 0.5), (2, 3, 0.3), (10, 4, 1e-8), (0, 5, 0.999)]:
    r.add("nbdtri", [k, n, y], solve(lambda p: Ix(M(n), M(k) + 1, p), sp.nbdtri(k, n, y), y))
for a in [(2, 3, 0.0), (2, 3, 1.0), (2, 3, -1.0)]:
    r.add("nbdtri", a, float(sp.nbdtri(*a)))
for y, n, p in [(0.5, 3, 0.5), (0.2, 3, 0.5), (0.5, 2.5, 0.1), (0.999, 4, 0.3), (0.01, 40, 0.5)]:
    r.add("nbdtrik", [y, n, p], solve(lambda k: Ix(M(n), k + 1, M(p)), sp.nbdtrik(y, n, p), y))
for a in [(0.01, 3, 0.5), (0.0, 3, 0.5), (1.0, 3, 0.5), (1.2, 3, 0.5)]:
    r.add("nbdtrik", a, float(sp.nbdtrik(*a)))
for k, y, p in [(3, 0.5, 0.5), (3.7, 0.5, 0.5), (3, 1e-10, 0.5), (20, 0.95, 0.2), (1, 0.3, 0.99)]:
    r.add("nbdtrin", [k, y, p], solve(lambda n: Ix(n, M(k) + 1, M(p)), sp.nbdtrin(k, y, p), y))

for k, m in [(2, 3.0), (2.7, 3.0), (0, 1e-9), (100, 80.0), (5, 0.01)]:
    r.add("pdtrc", [k, m], P(M(int(k)) + 1, M(m)))
for a in [(-1, 2.0), (2, 0.0), (2, -1.0), (2, inf)]:
    r.add("pdtrc", a, float(sp.pdtrc(*a)))
for k, y in [(2, 0.3), (0, 0.5), (40, 1e-6), (7, 0.99)]:
    r.add("pdtri", [k, y], solve(lambda m: 1 - P(M(k) + 1, m), sp.pdtri(k, y), y))
r.add("pdtri", [2, 1.2], float(sp.pdtri(2, 1.2)))
for p, m in [(0.5, 3.0), (0.9, 25.5), (0.3, 1.5), (0.999999, 10.0)]:
    r.add("pdtrik", [p, m], solve(lambda k: 1 - P(k + 1, M(m)), sp.pdtrik(p, m), p))
for a in [(0.001, 3.0), (0.0, 3.0), (0.9, 1e-3)]:
    r.add("pdtrik", a, float(sp.pdtrik(*a)))


def ndtri(p):
    return mp.sqrt(2) * mp.erfinv(2 * M(p) - 1)


for p, s, x in [(0.3, 2.0, 1.0), (0.975, 0.5, -3.0), (1e-9, 1.5, 0.0)]:
    r.add("nrdtrimn", [p, s, x], M(x) - M(s) * ndtri(p))
for m, p, x in [(1.0, 0.3, 0.0), (0.0, 0.975, 2.0), (1.0, 0.3, 2.0), (5.0, 1e-9, -4.0)]:
    r.add("nrdtrisd", [m, p, x], (M(x) - M(m)) / ndtri(p))


def ncf_cdf(f, d1, d2, nc):
    lam = nc / 2
    x = d1 * f / (d1 * f + d2)
    s = M(0)
    for j in range(0, int(lam + 14 * mp.sqrt(lam) + 60)):
        s += mp.exp(-lam) * lam ** j / mp.factorial(j) * Ix(d1 / 2 + j, d2 / 2, x)
    return s


for d1, d2, nc, p in [(2.0, 3.0, 1.5, 0.5), (4.0, 10.0, 0.0, 0.95), (3.5, 7.0, 20.0, 0.01), (1.0, 50.0, 6.0, 0.999)]:
    r.add("ncfdtri", [d1, d2, nc, p], solve(lambda f: ncf_cdf(f, M(d1), M(d2), M(nc)), sp.ncfdtri(d1, d2, nc, p), p))
for a in [(2.0, 3.0, 1.5, 0.0), (2.0, 3.0, 1.5, 1.0), (2.0, 3.0, -1.0, 0.5)]:
    r.add("ncfdtri", a, float(sp.ncfdtri(*a)))
for d1, p, nc, f in [(2.0, 0.5, 1.5, 1.7), (3.0, 0.12, 4.0, 0.9), (5.0, 0.9, 1.0, 4.0)]:
    r.add("ncfdtridfd", [d1, p, nc, f], solve(lambda d: ncf_cdf(M(f), M(d1), d, M(nc)), sp.ncfdtridfd(d1, p, nc, f), p), 1e-11)
for p, d2, nc, f in [(0.5, 3.0, 1.5, 1.7), (0.3, 3.0, 1.5, 0.7), (0.9, 12.0, 2.0, 2.6)]:
    r.add("ncfdtridfn", [p, d2, nc, f], solve(lambda d: ncf_cdf(M(f), d, M(d2), M(nc)), sp.ncfdtridfn(p, d2, nc, f), p), 1e-11)
for d1, d2, p, f in [(2.0, 3.0, 0.5, 1.7), (2.0, 3.0, 1e-6, 1.7), (6.0, 15.0, 0.25, 3.0)]:
    r.add("ncfdtrinc", [d1, d2, p, f], solve(lambda n: ncf_cdf(M(f), M(d1), M(d2), n), sp.ncfdtrinc(d1, d2, p, f), p), 1e-11)
r.add("ncfdtridfd", [2.0, 0.99, 1.5, 1.7], "nan")
r.add("ncfdtridfn", [0.99, 3.0, 1.5, 1.7], "nan")
r.add("ncfdtrinc", [2.0, 3.0, 0.99, 1.7], "nan")


def nct_cdf(t, df, nc):
    h = df / 2
    c = 2 * h ** h / mp.gamma(h)
    top = 1 + 14 / mp.sqrt(df) + 8 / df
    return mp.quad(lambda s: mp.ncdf(t * s - nc) * c * s ** (df - 1) * mp.exp(-h * s * s), mp.linspace(0, top, 16))


mp.mp.dps = 25
for df, nc, p in [(5.0, 1.0, 0.5), (5.0, -3.0, 0.2), (12.0, 4.0, 0.99), (2.5, 0.0, 0.05), (30.0, 25.0, 1e-4)]:
    r.add("nctdtrit", [df, nc, p], solve(lambda t: nct_cdf(t, M(df), M(nc)), sp.nctdtrit(df, nc, p), p))
r.add("nctdtrit", [5.0, 1.0, 1.0], "inf")
r.add("nctdtrit", [5.0, 1.0, 0.0], "-inf")
for p, nc, t in [(0.5, 1.0, 1.1), (0.51, 1.0, 1.1), (0.9, 0.5, 2.2), (0.82, -2.0, -1.2)]:
    x0 = sp.nctdtridf(p, nc, t)
    r.add("nctdtridf", [p, nc, t], solve(lambda d: nct_cdf(M(t), d, M(nc)), x0, p), 1e-11)
r.add("nctdtridf", [0.99, 1.0, 1.1], "nan")
for df, p, t in [(5.0, 0.5, 1.1), (5.0, 0.5, -3.0), (20.0, 1e-5, 2.0), (3.0, 0.999, 0.7)]:
    r.add("nctdtrinc", [df, p, t], solve(lambda n: nct_cdf(M(t), M(df), n), sp.nctdtrinc(df, p, t), p), 1e-11)

mp.mp.dps = 30


def marcum(m, a, b):
    lam = M(a) ** 2 / 2
    y = M(b) ** 2 / 2
    return sum(
        mp.exp(-lam) * lam ** j / mp.factorial(j) * mp.gammainc(M(m) + j, y, mp.inf, regularized=True)
        for j in range(0, int(lam + 14 * mp.sqrt(lam) + 60))
    )


for m, a, b in [(1, 1.0, 2.0), (2, 0.5, 0.25), (3, 4.0, 12.0), (1.5, 2.0, 3.0), (1, 0.0, 2.0), (5, 10.0, 4.0)]:
    r.add("MarcumQ", [m, a, b], marcum(m, a, b))
for m, a, b, c in [(1, 1.0, 1.5, 2.0), (2, 3.0, 8.0, 12.0), (1, 2.0, 0.5, 0.500001)]:
    r.add("MarcumQ", [m, a, b, c], marcum(m, a, b) - marcum(m, a, c), 1e-12 if c < 1 else None)
r.write(__file__)

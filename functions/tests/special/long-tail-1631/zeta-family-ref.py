"""Reference values of the #1631 Barnes, Riemann-Siegel, xi, multiple zeta and multiple polylog functions.

mpmath (dps=40): barnesg with loggamma for the branch, siegeltheta, and the xi product with zeta. The nested
sums come from closed forms (ln^k/k!, zeta(3), pi^4/360, the stuffle product) or from nested sums whose tails
are Hurwitz zeta values (mpmath.nsum).
Run: python zeta-family-ref.py
"""
import mpmath as mp
from refkit import Ref

mp.mp.dps = 40
M = mp.mpf
r = Ref()


def lnG(z):
    """ln G on the branch analytic off the negative axis: up to a large argument, then the expansion."""
    s = M(0)
    while abs(z) < 60 or mp.re(z) < 1:
        s -= mp.loggamma(z)
        z = z + 1
    w = z - 1
    t = w * w / 2 * mp.log(w) - 3 * w * w / 4 + w / 2 * mp.log(2 * mp.pi) - mp.log(w) / 12 + mp.zeta(-1, derivative=1)
    t += sum(mp.bernoulli(2 * k + 2) / (4 * k * (k + 1) * w ** (2 * k)) for k in range(1, 20))
    return s + t


for x in [5, 1, 2, 3, 0.5, 1.0000001, 2.25, 3.0001, 7.7, 14.2, 30.5, 1000.0, 1e8, 1e-6]:
    v = lnG(M(x))
    r.add("logBarnesG", [x], 0 if x in (1, 2, 3) else v, 1e-12)
    if x < 40:
        assert mp.almosteq(mp.exp(v), mp.barnesg(x), 1e-25)
for x in [-0.5, -3.3]:
    r.add("logBarnesG", [x], mp.mpc(lnG(mp.mpc(x, mp.mpf(10) ** -38))), 1e-12)
for z in [mp.mpc(1, 1), mp.mpc(2.5, 0.25), mp.mpc(-4.5, 2), mp.mpc(3, -20), mp.mpc(0.75, 0.5)]:
    r.add("logBarnesG", [z], lnG(z), 1e-12)
for x in [0, -4]:
    r.add("logBarnesG", [x], "-inf")

for t in [0.0, 1.0, 1e-9, 0.05, 0.3, 10.0, 17.8, 29.0, 31.0, 1000.0, 1e9, -5.0]:
    r.add("riemannSiegelTheta", [t], mp.siegeltheta(M(t)), 1e-11 if t == 17.8 else 1e-13)
for z in [mp.mpc(2, 0.3), mp.mpc(0.01, 0.02), mp.mpc(-7, -0.25), mp.mpc(40, 3)]:
    r.add("riemannSiegelTheta", [z], mp.siegeltheta(z), 1e-13)


def xi(s):
    s = s if mp.re(s) > 0 else 1 - s
    return s * (s - 1) / 2 * mp.pi ** (-s / 2) * mp.gamma(s / 2) * mp.zeta(s)


for s in [2.0, 0.5, 0.3, 1.0000001, -1.5, 7.0, 40.0, -20.0, 0.999]:
    r.add("riemannXi", [s], xi(M(s)), 1e-13)
r.add("riemannXi", [0.0], 0.5)
r.add("riemannXi", [1.0], 0.5)
for s in [mp.mpc(0.5, 10), mp.mpc(0.5, 0.1), mp.mpc(2, 3), mp.mpc(-1, 5)]:
    r.add("riemannXi", [s], mp.mpc(xi(s)), 1e-12)

z = mp.zeta
r.add("MultipleZeta", [[2]], z(2))
r.add("MultipleZeta", [[2, 1]], z(3))
r.add("MultipleZeta", [[2, 1, 1]], z(4))
r.add("MultipleZeta", [[2, 2]], mp.pi ** 4 / 120)
r.add("MultipleZeta", [[2, 2, 2]], mp.pi ** 6 / 5040)
r.add("MultipleZeta", [[3, 1]], mp.pi ** 4 / 360)
r.add("MultipleZeta", [[3, 1, 3, 1]], 2 * mp.pi ** 8 / mp.factorial(10))
r.add("MultipleZeta", [[4, 1]], 2 * z(5) - z(2) * z(3))
r.add("MultipleZeta", [[3, 2]], 3 * z(2) * z(3) - M(11) / 2 * z(5))
r.add("MultipleZeta", [[2.5, 2.5]], (z(2.5) ** 2 - z(5)) / 2)
r.add("MultipleZeta", [[1.25, 1.25]], (z(1.25) ** 2 - z(2.5)) / 2)
r.add("MultipleZeta", [[]], 1)
r.add("MultipleZeta", [[2.5, 0.5]], mp.nsum(lambda n: n ** M(-0.5) * z(M(2.5), n + 1), [1, mp.inf]))
s = mp.mpc(2, 1)
r.add("MultipleZeta", [[s, s]], (z(s) ** 2 - z(2 * s)) / 2)

r.add("MultiplePolyLog", [[2], [0.5]], mp.polylog(2, 0.5))
r.add("MultiplePolyLog", [[1.5], [-1]], mp.polylog(1.5, -1))
r.add("MultiplePolyLog", [[1], [0.99]], -mp.log(1 - M(0.99)))
r.add("MultiplePolyLog", [[1, 1], [0.5, 1]], mp.log(2) ** 2 / 2)
r.add("MultiplePolyLog", [[1, 1, 1], [0.9, 1, 1]], -mp.log(1 - M(0.9)) ** 3 / 6)
# Stuffle product: Li_a(x) Li_b(y) = Li_{a,b}(x,y) + Li_{b,a}(y,x) + Li_{a+b}(xy) with a = b and x = y.
for a, x in [(2, -1), (2, mp.mpc(0, 1)), (1, mp.mpc(0.6, 0.8)), (3, 0.7), (0.5, 0.25)]:
    r.add("MultiplePolyLog", [[a, a], [x, x]], (mp.polylog(a, x) ** 2 - mp.polylog(2 * a, mp.mpmathify(x) ** 2)) / 2, 1e-12)
# Direct double sums.
for (a, b), (x, y) in [((2, 1), (0.5, -0.5)), ((1, 2), (0.3, 3.0)), ((-1, 2), (0.4, 0.9))]:
    x_, y_ = M(x), M(y)
    v, inner = M(0), M(0)
    for n in range(1, 900):
        v += x_ ** n / M(n) ** a * inner
        inner += y_ ** n / M(n) ** b
    r.add("MultiplePolyLog", [[a, b], [x, y]], v)
r.write(__file__)

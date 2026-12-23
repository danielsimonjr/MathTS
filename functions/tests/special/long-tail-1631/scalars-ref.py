"""Reference values of the #1631 scalar helpers.

mpmath (dps=40) evaluates the defining formula; scipy.special gives the conventions at the edges.
Run: python scalars-ref.py
"""
import mpmath as mp
import scipy.special as sp
from refkit import Ref

inf = float("inf")
r = Ref()
M = mp.mpf

for x in [-1000.0, -40.0, -1.5, -1e-9, 0.0, 0.3, 5.0, 36.0, 50.0, 700.0]:
    r.add("logExpit", [x], -mp.log(1 + mp.exp(-M(x))) if x > -500 else M(x))
for x in [inf, -inf]:
    r.add("logExpit", [x], sp.log_expit(x))

for a, d in [(5.0, 1), (3.2, 2), (10.5, 5), (0.6, 2), (120.25, 7), (4.0, 7)]:
    v = M(d * (d - 1)) / 4 * mp.log(mp.pi) + sum(mp.loggamma(M(a) + M(1 - j) / 2) for j in range(1, d + 1))
    r.add("multigammaln", [a, d], v)

for x, y in [(2.0, 1e-20), (1.0000001, 3.0), (0.5, 0.1), (3.0, 4.0), (3.0, -4.0), (-2.0, 4.0), (-2.0, 3.0),
             (0.999, 1e-3), (1e-300, 1e-5), (10.0, 300.0), (7.5, 0.75)]:
    v = mp.power(M(x), M(y)) - 1
    r.add("powm1", [x, y], mp.re(v))
for x, y in [(0.0, 0.0), (0.0, 2.0), (0.0, -1.0), (5.0, 0.0), (1.0, inf), (inf, 1.0), (2.0, -inf), (-2.0, 0.5)]:
    r.add("powm1", [x, y], sp.powm1(x, y))

for d, x in [(1.0, 2.0), (0.5, 1e-9), (2.5, -7.0), (1e-3, 40.0), (3.0, 3.0), (1e200, 1.0), (1.0, 1e200)]:
    d_, x_ = M(d), M(x)
    r.add("pseudoHuber", [d, x], x_ ** 2 / (1 + mp.sqrt(1 + (x_ / d_) ** 2)))
for d, x in [(-1.0, 1.0), (0.0, 3.0), (2.0, 0.0), (2.0, inf)]:
    r.add("pseudoHuber", [d, x], sp.pseudo_huber(d, x))

for d, m, s in [(180.0, 0.0, 0.0), (1.0, 2.0, 3.0), (-33.0, 59.5, 0.25), (0.0, 0.0, 1.0)]:
    r.add("radian", [d, m, s], (M(d) + M(m) / 60 + M(s) / 3600) * mp.pi / 180)

for x, y in [(0.5, 0.9), (0.5, 0.1), (1.0, 1.0000001), (3e-310, 2e300), (1e300, 1e-10), (7.0, 6.999)]:
    r.add("relEntr", [x, y], M(x) * mp.log(M(x) / M(y)))
for x, y in [(0.0, 0.0), (0.0, 3.0), (1.0, 0.0), (-1.0, 1.0), (1.0, -1.0), (0.0, -1.0), (inf, 1.0)]:
    r.add("relEntr", [x, y], sp.rel_entr(x, y))

for x in [5.0, 0.5, 1e-10, -0.5, -3.0, 0.0, -7.25, 170.5, 171.0, 172.0, 175.3, -170.2, -160.7, -175.4, 30.0, 1.4616321]:
    r.add("rgamma", [x], mp.rgamma(M(x)))
for z in [mp.mpc(1, 2), mp.mpc(-2.5, 0.5), mp.mpc(0.1, -8), mp.mpc(20, 3)]:
    r.add("rgamma", [z], mp.rgamma(z), 1e-13)

for y in [-1e-20, -1e-5, -0.1, -0.5, -0.6931471805599453, -0.6931, -0.7, -1.0, -2.0, -3.9, -4.1, -10.0, -800.0, -1000.0, -1e6, -1e20]:
    y_ = M(y)

    def lncdf(x):
        return mp.log(mp.erfc(-x / mp.sqrt(2)) / 2)

    if y > -0.6931471805599453:
        t = mp.log(-mp.expm1(y_))
        x0 = -mp.sqrt(-2 * t) if t < -4 else M(-0.1)
        x = -mp.findroot(lambda x: lncdf(x) - t, x0)
    else:
        x0 = M(sp.ndtri_exp(y))
        x = mp.findroot(lambda x: lncdf(x) - y_, x0) if y > -1e5 else x0
    r.add("ndtriExp", [y], x, 1e-13 if y > -1e5 else 1e-12)
for y in [0.0, -inf]:
    r.add("ndtriExp", [y], sp.ndtri_exp(y))
r.write(__file__)

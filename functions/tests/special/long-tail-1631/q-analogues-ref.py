"""Reference values of the #1631 q-analogues from mpmath (dps=40): qp, qgamma, qfac and qhyper.

QBinomial is a ratio of qfac or the q-Pascal recurrence in exact integers, and QPolyGamma is the
derivative of log(qgamma) by mpmath.diff.
Run: python q-analogues-ref.py
"""
from fractions import Fraction

import mpmath as mp
from refkit import Ref

mp.mp.dps = 40
M = mp.mpf
r = Ref()


def conv(v):
    return v if isinstance(v, mp.mpc) else M(v)


r.add("QPochhammer", [0.5], mp.qp(M(0.5)))
for a in [(0.5, 0.25, 2), (0.3, 0.9), (-4.5, 0.6), (3.0, 1.5, 5), (0.7, 0.4, -3), (0.7, 0.999), (0.2, -0.5), (mp.mpc(0.3, 0.4), 0.8), (0.4, mp.mpc(0.3, 0.6)), (0.3, 0.5, 0), (2.0, 0.0), (0.9, 0.0, 3)]:
    b = [conv(v) for v in a[:2]] + list(a[2:])
    if len(a) == 3 and a[2] < 0:
        v = 1 / mp.qp(b[0] * b[1] ** a[2], b[1], -a[2])
    elif b[1] == 0:
        v = 1 - b[0]
    else:
        v = mp.qp(*b, maxterms=200000)
    r.add("QPochhammer", list(a), v, 1e-11 if a[1] == 0.999 else None)
r.add("QPochhammer", [0.3, 0.5, 2.5], mp.qp(M(0.3), M(0.5)) / mp.qp(M(0.3) * M(0.5) ** M(2.5), M(0.5)))

for z, q in [(4, 2.0), (2.5, 0.5), (-1.5, 0.3), (0.25, 0.99), (3.7, 1.8), (6.0, 0.998), (mp.mpc(1.5, 2), 0.7), (3, -0.5), (2.5, mp.mpc(0.4, 0.3))]:
    r.add("QGamma", [z, q], mp.qgamma(conv(z), conv(q), maxterms=2000000), 1e-11 if q == 0.998 else None)
r.add("QGamma", [4.5, 1.0], mp.gamma(4.5))
r.add("QGamma", [-2, 0.5], "inf")
r.add("QGamma", [2.5, -0.5], mp.mpc(mp.qgamma(M(2.5), mp.mpc(-0.5))))
for n, q in [(3, 2.0), (0, 0.3), (10, 0.5), (7, -1.5), (2.5, 0.5), (170, 1.0)]:
    r.add("QFactorial", [n, q], mp.factorial(n) if q == 1 else mp.qfac(M(n), M(q)))
r.add("QFactorial", [5, -1.0], 0)
r.add("QFactorial", [-1, 0.5], "inf")


def gauss(n, m, q):
    row = [1] + [0] * m
    for i in range(1, n + 1):
        for j in range(min(i, m), 0, -1):
            row[j] = row[j - 1] + q ** j * row[j]
    return row[m]


for n, m, q in [(4, 2, 2), (10, 3, -1), (12, 5, 3), (4, 2, -1), (6, 0, 2), (30, 15, 1), (5, 6, 2), (5, -1, 2)]:
    r.add("QBinomial", [n, m, q], gauss(n, m, q) if 0 <= m <= n else 0)
r.add("QBinomial", [9, 4, 0.5], M(gauss(9, 4, Fraction(1, 2)).numerator) / gauss(9, 4, Fraction(1, 2)).denominator)
w = mp.mpc(0, 1)
r.add("QBinomial", [6, 2, w], mp.mpc(gauss(6, 2, w)))
for n, m, q in [(4.5, 2, 0.5), (4.5, 1.25, 0.5), (3.5, 2.25, 2.0)]:
    r.add("QBinomial", [n, m, q], mp.qfac(M(n), M(q)) / mp.qfac(M(m), M(q)) / mp.qfac(M(n) - M(m), M(q)))


def psi(n, z, q):
    f = lambda t: mp.log(mp.qgamma(t, q, maxterms=200000))
    return mp.diff(f, z, n + 1, h=mp.mpf(10) ** -14)


mp.mp.dps = 80
for n, z, q in [(0, 2.5, 0.5), (0, 1.0, 0.9), (1, 2.5, 0.5), (2, 0.75, 0.3), (0, 2.5, 3.0), (1, 2.5, 3.0), (3, 1.5, 2.0), (0, 0.5, 0.99)]:
    v = psi(n, M(z), M(q))
    r.add("QPolyGamma", [n, z, q], v, 1e-11 if q == 0.99 else 1e-12)
mp.mp.dps = 40
r.add("QPolyGamma", [2.5, 0.5], psi(0, M(2.5), M(0.5)), 1e-12)
r.add("QPolyGamma", [2, 1.5, 1.0], mp.psi(2, 1.5))
r.add("QPolyGamma", [1.0, 1.0], mp.psi(0, 1))

for a, b, q, z in [([], [], 0.5, 0.25), ([0.3], [], 0.5, 0.25), ([0.3, 0.7], [0.2], 0.8, 0.5), ([0.3, 0.7], [0.2], 0.5, -0.9), ([], [0.4], 0.5, 3.0), ([0.2], [0.4, 0.6], 0.3, -2.0), ([0.5], [0.25], 0.9, 1.5)]:
    r.add("QHypergeometricPFQ", [a, b, q, z], mp.qhyper([M(v) for v in a], [M(v) for v in b], M(q), M(z)))
# Terminating (a = q^-3): the q-Chu-Vandermonde sum (c/b; q)_n b^n / (c; q)_n with z = q.
q, b, c = M(0.5), M(0.3), M(0.7)
r.add("QHypergeometricPFQ", [[8.0, 0.3], [0.7], 0.5, 0.5], mp.qp(c / b, q, 3) * b ** 3 / mp.qp(c, q, 3))
z = mp.mpc(0.2, 0.4)
r.add("QHypergeometricPFQ", [[0.3, 0.7], [0.2], 0.8, z], mp.qhyper([M(0.3), M(0.7)], [M(0.2)], M(0.8), z))
r.write(__file__)

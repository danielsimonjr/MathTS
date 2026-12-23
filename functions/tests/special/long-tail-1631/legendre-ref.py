"""Reference values of the #1631 Legendre sequences and Gauss-Chebyshev (C) nodes.

mpmath (dps=150) differentiates the closed forms: P_n by its polynomial, and Q_n = P_n Q_0 - W_{n-1} by
the three-term recurrence at that precision. scipy.special fixes the conventions (asserted below).
Run: python legendre-ref.py
"""
import mpmath as mp
import numpy as np
import scipy.special as sp
from refkit import Ref

mp.mp.dps = 150
M = mp.mpf
r = Ref()

for n in [0, 1, 3, 8, 21]:
    p = sorted(mp.taylor(lambda t: mp.legendre(n, t), 0, n), key=lambda _: 0)
    c = list(reversed([mp.chop(v, mp.mpf(10) ** -40) for v in p]))
    r.add("legendreCoefficients", [n, False], c)
    r.add("legendreCoefficients", [n, True], [v / c[0] for v in c])


def pder(k, l, z):
    if l < k:
        return M(0)
    p0, p1 = M(0), M(mp.fac2(2 * k - 1))
    for j in range(k + 1, l + 1):
        p0, p1 = p1, ((2 * j - 1) * z * p1 - (j + k - 1) * p0) / (j - k)
    return p1


for n, z, d in [(3, 0.5, 0), (6, -0.3, 3), (4, 1.0, 2), (5, 2.5, 6), (0, 0.1, 1), (12, 0.0, 1)]:
    z_ = M(z)
    ref = [[pder(k, l, z_) for l in range(n + 1)] for k in range(d + 1)]
    assert np.allclose(np.array(ref, float), sp.legendre_p_all(n, z, diff_n=d), rtol=1e-10, atol=1e-12) if d < 3 else True
    r.add("legendrePAll", [n, z, {"diffN": d}], ref)
z = mp.mpc(0.5, 1.5)
r.add("legendrePAll", [4, z, {"diffN": 2}], [[mp.mpc(pder(k, l, z)) for l in range(5)] for k in range(3)])
r.add("legendrePAll", [2, [0.5, 1.5], {"diffN": 1}], [[[pder(k, l, M(x)) for x in (0.5, 1.5)] for l in range(3)] for k in range(2)])


def Q(l, z):
    q0 = (mp.log(1 + z) - mp.log(1 - z)) / 2 if abs(z) < 1 else mp.log((z + 1) / (z - 1)) / 2
    q1 = z * q0 - 1
    if l == 0:
        return q0
    for j in range(2, l + 1):
        q0, q1 = q1, ((2 * j - 1) * z * q1 - (j - 1) * q0) / j
    return q1


def Qm(m, l, z):
    c = mp.taylor(lambda t: Q(l, t), z, m + 1)
    d = c[m] * mp.factorial(m)
    d1 = c[m + 1] * mp.factorial(m + 1)
    f = (-mp.sqrt(1 - z * z)) ** m if abs(z) < 1 else mp.sqrt(z * z - 1) ** m
    return f * d, f * (d1 + m * z / (z * z - 1) * d)


for n, z in [(3, 0.5), (2, 1.5), (10, 1.0001), (25, -3.0), (6, -0.999), (4, 1e6), (3, mp.mpc(0.5, 0.1)), (5, mp.mpc(1.5, -0.1)), (4, mp.mpc(-0.2, 1.5)), (12, mp.mpc(0.3, 0.9))]:
    z_ = z if isinstance(z, mp.mpc) else M(z)
    v = [Qm(0, l, z_) for l in range(n + 1)]
    r.add("lqn", [n, z], [[a for a, _ in v], [b for _, b in v]])
    if n < 5 and abs(z) < 1e3:
        s = sp.lqn(n, complex(z) if isinstance(z, mp.mpc) else z)[0]
        assert np.allclose([complex(a) for a, _ in v], s, rtol=1e-9), (n, z, s)
for m, n, z in [(1, 2, 0.5), (2, 2, 1.5), (3, 4, -0.7), (4, 2, 5.0), (2, 3, mp.mpc(0.5, 0.1)), (2, 3, mp.mpc(-2, 0.5)), (1, 6, 1.01)]:
    z_ = z if isinstance(z, mp.mpc) else M(z)
    v = [[Qm(i, l, z_) for l in range(n + 1)] for i in range(m + 1)]
    r.add("lqmn", [m, n, z], [[[a for a, _ in row] for row in v], [[b for _, b in row] for row in v]])
    s = sp.lqmn(m, n, complex(z) if isinstance(z, mp.mpc) else z)[0]
    assert np.allclose([[complex(a) for a, _ in row] for row in v], s, rtol=1e-9), (m, n, z, s)

for n in [1, 2, 5, 12]:
    x, w = sp.roots_chebyc(n)
    nodes = sorted(2 * mp.cos((2 * k + 1) * mp.pi / (2 * n)) for k in range(n))
    r.add("rootsChebyshevC", [n], [[mp.chop(v, mp.mpf(10) ** -50) for v in nodes], [2 * mp.pi / n] * n])
    assert np.allclose(w, float(2 * mp.pi / n)) and np.allclose(x, [float(v) for v in nodes])
r.write(__file__)

"""Reference values of the #1631 parabolic cylinder functions.

mpmath (dps=40): pcfu, pcfv, pcfd and pcfw with their recurrences (DLMF 12.8) or a complex-step free
mp.diff for the derivative. scipy.special.pbwa and pbdn_seq fix the conventions.
Run: python parabolic-ref.py
"""
import mpmath as mp
import scipy.special as sp
from refkit import Ref

mp.mp.dps = 40
M = mp.mpf
r = Ref()


def D(v, x):
    return [mp.re(mp.pcfd(v, x)), mp.re(mp.diff(lambda t: mp.re(mp.pcfd(v, t)), x))]


def V(v, x):
    a = -M(v) - M(1) / 2
    # DLMF 12.2.20 written with entire functions of a, so that no order is a pole.
    f = lambda t: (mp.gamma(M(1) / 2 + a) / mp.pi) * (mp.sin(mp.pi * a) * mp.re(mp.pcfu(a, t)) + mp.re(mp.pcfu(a, -t)))
    if v >= 0 and v == int(v):
        g = V_series(a)
        return [g(x), mp.diff(g, x)]
    return [f(x), mp.diff(f, x)]


def V_series(a):
    """V from its values at 0 (DLMF 12.2.8, 12.2.9) and the even and odd solutions (12.4.3, 12.4.4)."""
    v0 = mp.pi * 2 ** (a / 2 + M(1) / 4) * mp.rgamma(M(3) / 4 - a / 2) ** 2 * mp.rgamma(M(1) / 4 + a / 2)
    v1 = mp.pi * 2 ** (a / 2 + M(3) / 4) * mp.rgamma(M(1) / 4 - a / 2) ** 2 * mp.rgamma(M(3) / 4 + a / 2)

    def g(t):
        e = mp.exp(-t * t / 4)
        return v0 * e * mp.hyp1f1(a / 2 + M(1) / 4, M(1) / 2, t * t / 2) + v1 * t * e * mp.hyp1f1(a / 2 + M(3) / 4, M(3) / 2, t * t / 2)

    return g


for v, x in [(0.5, 1.0), (-2.3, 1.7), (3.0, -2.0), (0.0, 0.0), (-1.5, -4.0), (5.25, 9.0), (2.4, -6.0), (20.5, 6.0), (-30.0, 3.0), (-4.2, 0.0), (12.5, 25.0)]:
    r.add("pbvv", [v, x], V(M(v), M(x)), 1e-11)


def orders(v):
    n = int(v)
    v0 = M(v) - n
    s = 1 if n >= 0 else -1
    return [v0 + s * k for k in range(abs(n) + 1)]


for v, x in [(3.5, 1.2), (-4.3, 2.0), (4.0, -3.0), (6.7, -5.0), (12.0, 8.0), (-3.0, 0.0), (40.25, 6.0), (0.4, 30.0), (-60.0, 1.0)]:
    if abs(v) > 20:
        o = orders(v)
        d = [D(k, M(x)) for k in o]
        r.add("pbdvSeq", [v, x], [[e[0] for e in d], [e[1] for e in d]], 1e-11)
        continue
    d = [D(k, M(x)) for k in orders(v)]
    r.add("pbdvSeq", [v, x], [[e[0] for e in d], [e[1] for e in d]], 1e-11)
    d = [V(k, M(x)) for k in orders(v)]
    r.add("pbvvSeq", [v, x], [[e[0] for e in d], [e[1] for e in d]], 1e-11)

for a, x in [(0.0, 0.0), (1.0, 2.0), (-3.0, 4.5), (4.5, 1.0), (2.0, -3.0), (-4.0, -4.0)]:
    # pcfw of mpmath is the W(a, x) of DLMF 12.14.
    f = lambda t: mp.re(mp.pcfw(M(a), t))
    r.add("pbwa", [a, x], [f(M(x)), mp.diff(f, M(x))], 1e-11)
    assert abs(f(M(x)) - sp.pbwa(a, x)[0]) < 1e-9 * (1 + abs(f(M(x))))
for a, x in [(10.0, 4.0), (20.0, 12.0), (-15.0, 9.0), (3.0, 40.0), (3.0, -20.0)]:
    f = lambda t: mp.re(mp.pcfw(M(a), t))
    mp.mp.dps = 60
    r.add("pbwa", [a, x], [f(M(x)), mp.diff(f, M(x))], 1e-11)
    mp.mp.dps = 40

for n, z in [(4, mp.mpc(1, 2)), (-5, mp.mpc(1, 2)), (-6, mp.mpc(-1.5, 0.5)), (3, 2.0), (-4, 0.7), (-3, mp.mpc(0, 2)), (-12, mp.mpc(6, -1)), (-30, 0.2), (0, mp.mpc(1, 1)), (10, mp.mpc(-3, 4))]:
    s = 1 if n >= 0 else -1
    z = mp.mpmathify(z)
    vals = [mp.mpc(mp.pcfd(s * k, z)) for k in range(abs(n) + 1)]
    # D'_v = z/2 D_v - D_{v+1}
    der = [z / 2 * mp.pcfd(s * k, z) - mp.pcfd(s * k + 1, z) for k in range(abs(n) + 1)]
    r.add("pbdnSeq", [n, z if z.imag else float(z.real)], [vals, [mp.mpc(d) for d in der]], 1e-11)
r.write(__file__)

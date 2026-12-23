"""Reference values of the #1631 Bessel sequences, Wright function, modified Fresnel integrals and
Lommel functions. mpmath evaluates each definition; scipy.special gives the edge conventions.
Run: python bessel-ref.py
"""
import mpmath as mp
import numpy as np
import scipy.special as sp
from refkit import Ref

mp.mp.dps = 40
M = mp.mpf
r = Ref()

for v, x in [(1, 2.0), (3.5, 7.0), (0, 0.5), (6, 25.0), (4.25, 1e-3), (12, 60.0), (2, -3.0), (40, 35.0), (0.3, 1000.0)]:
    n = int(v)
    v0 = v - n
    val, der = [], []
    for k in range(n + 1):
        o = M(v0) + k
        lam = lambda t, o=o: mp.hyp0f1(o + 1, -t * t / 4)
        val.append(lam(M(x)))
        der.append(-M(x) / (2 * (o + 1)) * mp.hyp0f1(o + 2, -M(x) ** 2 / 4))
    r.add("lmbda", [v, x], [val, der], 1e-11 if x in (60.0, 1000.0) else None)
# Identity: 0F1(; v+1; 0) = 1 for every order. (SciPy 1.18.1 returns 0 for the orders above 0 at x = 0.)
r.add("lmbda", [2, 0.0], [[1, 1, 1], [0, 0, 0]])


def sj(k, x):
    return x * mp.sqrt(mp.pi / (2 * x)) * mp.besselj(k + M(1) / 2, x)


def sy(k, x):
    return x * mp.sqrt(mp.pi / (2 * x)) * mp.bessely(k + M(1) / 2, x)


for n, x in [(1, 1.0), (6, 0.2), (8, 5.5), (30, 12.0), (4, 100.0), (3, 1e-4)]:
    X = M(x)
    r.add("riccatiJn", [n, x], [[sj(k, X) for k in range(n + 1)],
                                [sj(k - 1, X) - k / X * sj(k, X) if k else mp.cos(X) for k in range(n + 1)]])
    r.add("riccatiYn", [n, x], [[sy(k, X) for k in range(n + 1)],
                                [sy(k - 1, X) - k / X * sy(k, X) if k else mp.sin(X) for k in range(n + 1)]])
for n, x in [(4, -2.5)]:
    r.add("riccatiJn", [n, x], [a.tolist() for a in sp.riccati_jn(n, x)])
    # x y_k(x) has the parity of k, and its derivative the opposite one. (SciPy 1.18.1 returns 1e300 for x < 0.)
    r.add("riccatiYn", [n, x], [[(-1) ** k * sy(k, -M(x)) for k in range(n + 1)],
                                [(-1) ** (k + 1) * (sy(k - 1, -M(x)) + k / M(x) * sy(k, -M(x)) if k else mp.sin(-M(x))) for k in range(n + 1)]])
r.add("riccatiJn", [3, 0.0], [a.tolist() for a in sp.riccati_jn(3, 0.0)])

for a, b, x in [(1.0, 1.1, 2.0), (0.5, 0.0, 3.0), (0.1, 2.5, 50.0), (2.0, 10.0, 1e4), (0.25, 1.0, 1e-3), (1.0, 1.0, 1e6), (5.0, 0.3, 1e3)]:
    A, B, X = M(a), M(b), M(x)
    s, k = M(0), 0
    peak = float((X / A ** A) ** (1 / (1 + A)))
    while k < peak * 3 + 400:
        s += X ** k / mp.factorial(k) * mp.rgamma(A * k + B)
        k += 1
        if k > peak + 20 * peak ** 0.5 + 200:
            break
    r.add("logWrightBessel", [a, b, x], mp.log(s), 1e-13)
# Phi(1, 1; x) = I_0(2 sqrt(x)); its logarithm for a large x from the Hankel expansion.
X = M(10) ** 24
r.add("logWrightBessel", [1.0, 1.0, 1e24], 2 * mp.sqrt(X) - mp.log(4 * mp.pi * mp.sqrt(X)) / 2 + mp.log(1 + 1 / (16 * mp.sqrt(X))), 1e-13)
for a, b, x in [(0.0, 2.0, 3.0), (1.5, 2.0, 0.0), (0.0, 0.0, 3.0), (1.0, 0.0, 0.0), (-1.0, 1.0, 1.0), (1.0, 1.0, float("inf"))]:
    r.add("logWrightBessel", [a, b, x], float(sp.log_wright_bessel(a, b, x)))

for x in [0.0, 0.3, 1.0, 2.5, 6.0, 40.0, -0.7, -3.0]:
    X = M(x)
    fp = mp.sqrt(mp.pi) / 2 * mp.expjpi(M(1) / 4) * mp.erfc(mp.expjpi(-M(1) / 4) * X)
    kp = mp.exp(-1j * (X * X + mp.pi / 4)) / mp.sqrt(mp.pi) * fp
    r.add("modfresnelp", [x], [mp.mpc(fp), mp.mpc(kp)])
    r.add("modfresnelm", [x], [mp.conj(fp), mp.conj(kp)])


def s1(m, n, z):
    return z ** (m + 1) / ((m + 1) ** 2 - n ** 2) * mp.hyp1f2(1, (m - n + 3) / 2, (m + n + 3) / 2, -z * z / 4)


def t1(m, n, z):
    return z ** (m + 1) / ((m + 1) ** 2 - n ** 2) * mp.hyp1f2(1, (m - n + 3) / 2, (m + n + 3) / 2, z * z / 4)


def c(m, n):
    return 2 ** (m - 1) * mp.gamma((m - n + 1) / 2) * mp.gamma((m + n + 1) / 2)


def s2(m, n, z):
    p = (m - n) * mp.pi / 2
    return s1(m, n, z) + c(m, n) * (mp.sin(p) * mp.besselj(n, z) - mp.cos(p) * mp.bessely(n, z))


def t2(m, n, z):
    return t1(m, n, z) - c(m, n) * mp.besseli(n, z)


for m, n, z in [(1.5, 0.5, 2.0), (0.0, 0.0, 1.0), (2.0, 1.0, 10.0), (-0.5, 0.25, 30.0), (3.2, 7.1, 5.0), (0.5, 2.0, 80.0),
                (1.0, 3.3, 0.01), (-2.3, 0.4, 3.0), (4.0, 0.0, 200.0), (0.0, 1.0 / 3.0, 700.0)]:
    m_, n_, z_ = M(m), M(n), M(z)
    r.add("LommelS1", [m, n, z], s1(m_, n_, z_), 1e-11)
    r.add("LommelS2", [m, n, z], s2(m_, n_, z_), 1e-11)
    if z < 100:
        r.add("LommelT1", [m, n, z], t1(m_, n_, z_), 1e-12)
    mp.mp.dps = 700
    r.add("LommelT2", [m, n, z], t2(M(m), M(n), M(z)), 1e-11)
    mp.mp.dps = 40
# mu - nu = -1: the gamma factor of S has a pole, and S is the limit in mu.
mp.mp.dps = 60
for m, n, z in [(-1.0, 0.0, 2.0), (0.5, 1.5, 4.0), (-1.0, 2.0, 5.0)]:
    e = M(10) ** -20
    r.add("LommelS2", [m, n, z], (s2(M(m) + e, M(n), M(z)) + s2(M(m) - e, M(n), M(z))) / 2, 1e-11)
r.write(__file__)

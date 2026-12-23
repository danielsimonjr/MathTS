"""Reference values of the #1631 Mathieu functions.

- Fourier coefficients: scipy.special.mathieu_even_coef and mathieu_odd_coef for the sign, and the
  eigenvectors of the recurrence matrix in mpmath (dps=40) for the digits.
- Modified functions: the Bessel-product series DLMF 28.24.2-28.24.13 in mpmath with these coefficients.
  scipy.special agrees to about 1e-9 (asserted).
- Characteristic exponent and the derivatives of C and S: the fundamental solutions by mpmath.odefun,
  the exponent from cos(pi nu) = w_1(pi), and the DLMF 28.12 normalisation as the integral
  (1/pi) int_0^pi (C^2 + S^2) = 1. This route shares no formula with the implementation.
Run: python mathieu-ref.py
"""
import mpmath as mp
import scipy.special as sp
from refkit import Ref

mp.mp.dps = 40
M = mp.mpf
r = Ref()


def coef(odd, m, q, size=56):
    q = M(q)
    A = mp.zeros(size)
    first = (2 if odd else 0) if m % 2 == 0 else 1
    for k in range(size):
        A[k, k] = M(first + 2 * k) ** 2
        if k + 1 < size:
            A[k, k + 1] = A[k + 1, k] = q
    if m % 2:
        A[0, 0] += -q if odd else q
    elif not odd:
        A[0, 1] = A[1, 0] = q * mp.sqrt(2)
    E, V = mp.eigsy(A)
    order = sorted(range(size), key=lambda i: E[i])
    j = order[(m - (2 if first == 2 else first)) // 2]
    v = [V[k, j] for k in range(size)]
    if first == 0:
        v = [v[0]] + [mp.sqrt(2) * x for x in v[1:]]
        n = mp.sqrt(2 * v[0] ** 2 + sum(x * x for x in v[1:]))
    else:
        n = mp.sqrt(sum(x * x for x in v))
    v = [x / n for x in v]
    s = (sp.mathieu_odd_coef if odd else sp.mathieu_even_coef)(m, float(q))
    i = max(range(6), key=lambda k: abs(v[k]))
    if v[i] * s[i] < 0:
        v = [-x for x in v]
    return E[j], v


for m, q in [(0, 5.0), (2, 5.0), (1, 30.0), (5, 30.0), (7, 0.1), (2, 40.0)]:
    r.add("mathieuEvenCoef", [m, q], [x for x in coef(False, m, q)[1]][:8], 1e-13)
for m, q in [(1, 5.0), (2, 5.0), (3, 30.0), (6, 12.0)]:
    r.add("mathieuOddCoef", [m, q], [x for x in coef(True, m, q)[1]][:8], 1e-13)


def modified(odd, kind, m, q, z):
    h = mp.sqrt(M(q))
    v = coef(odd, m, q)[1]
    C = mp.besselj if kind == 1 else mp.bessely
    s = max(range(4), key=lambda k: abs(v[k]))
    off = {(0, False): 0, (1, False): 1, (1, True): 1, (0, True): 2}[(m % 2, odd)]
    sg = -1 if odd else 1
    half = (m - off) // 2
    eps = 2 if off == 0 and s == 0 else 1

    def f(x):
        a, b = h * mp.exp(-x), h * mp.exp(x)
        t = sum((-1) ** l * v[l] * (mp.besselj(l - s, a) * C(l + s + off, b) + sg * mp.besselj(l + s + off, a) * C(l - s, b)) for l in range(48))
        return (-1) ** half * t / (eps * v[s])

    return [f(M(z)), mp.diff(f, M(z))]


pts = [(2, 5.0, 1.0), (1, 5.0, 0.3), (2, 5.0, -0.4), (3, 0.7, 0.0), (6, 2.0, 0.05), (4, 30.0, 1.7), (5, 1.0, 2.5), (1, 20.0, -1.2)]
for odd, kind, name, ref in [(False, 1, "mathieuModcem1", sp.mathieu_modcem1), (False, 2, "mathieuModcem2", sp.mathieu_modcem2), (True, 1, "mathieuModsem1", sp.mathieu_modsem1), (True, 2, "mathieuModsem2", sp.mathieu_modsem2)]:
    for m, q, z in pts + ([] if odd else [(0, 5.0, 0.8)]):
        v = modified(odd, kind, m, q, z)
        # Values that vanish by parity come out as rounding noise of the series.
        v = [M(0) if abs(x) < mp.mpf(10) ** -25 else x for x in v]
        r.add(name, [m, q, z], v, 1e-11)
        assert all(abs(float(a) - b) < 1e-7 * (1 + abs(b)) for a, b in zip(v, ref(m, q, z))), (name, m, q, z, v, ref(m, q, z))


def general(a, q, z):
    mp.mp.dps = 25
    a, q = M(a), M(q)
    F = lambda x, y: [y[1], -(a - 2 * q * mp.cos(2 * x)) * y[0], y[3], -(a - 2 * q * mp.cos(2 * x)) * y[2], y[0] ** 2, y[2] ** 2]
    sol = mp.odefun(F, 0, [1, 0, 0, 1, 0, 0])
    w1, d1, w2, d2, i1, i2 = sol(mp.pi)
    r2 = -d1 / w2
    N = (i1 + r2 * i2) / mp.pi
    c0 = 1 / mp.sqrt(mp.mpc(N))
    if c0.real < 0 or (c0.real == 0 and c0.imag < 0):
        c0 = -c0
    s0 = mp.sqrt(mp.mpc(r2)) * c0
    # The exponents nu and -nu give S and -S: S'(0) is positive, or i times positive.
    if mp.re(s0) < -mp.mpf(10) ** -15 or (abs(mp.re(s0)) < mp.mpf(10) ** -15 and mp.im(s0) < 0):
        s0 = -s0
    y = sol(M(z))
    out = [c0 * y[1], s0 * y[3]]
    mp.mp.dps = 40
    return w1, [mp.re(v) if abs(mp.im(v)) < 1e-18 else mp.mpc(0, mp.im(v)) if abs(mp.re(v)) < 1e-18 else v for v in out]


for a, q, n in [(2.0, 1.0, 1), (2.0, -1.0, 1), (-3.0, 1.0, None), (1.0, 1.0, "b1"), (30.0, 2.0, 5), (3.0, 5.0, "b2"), (-0.3, 1.0, 0), (17.5, 9.0, 4), (-12.0, 4.0, None)]:
    w1, (cp, spr) = general(a, q, 0.7)
    if isinstance(n, int):
        f = mp.acos(w1) / mp.pi
        nu = n + (f if n % 2 == 0 else 1 - f)
    elif n is None:
        nu = mp.mpc(0, mp.acosh(w1) / mp.pi)
    else:
        nu = mp.mpc(int(n[1]), mp.acosh(abs(w1)) / mp.pi)
    r.add("mathieuCharacteristicExponent", [a, q], nu, 1e-11)
    r.add("mathieuCPrime", [a, q, 0.7], cp, 1e-11)
    r.add("mathieuSPrime", [a, q, 0.7], spr, 1e-11)
r.add("mathieuCharacteristicExponent", [7.0, 0.0], mp.sqrt(7))
r.add("mathieuCharacteristicExponent", [-7.0, 0.0], mp.mpc(0, mp.sqrt(7)))
z = mp.mpc(0.5, 0.25)
r.add("mathieuCPrime", [7.0, 0.0, z], -mp.sqrt(7) * mp.sin(mp.sqrt(7) * z))
r.add("mathieuSPrime", [7.0, 0.0, z], mp.sqrt(7) * mp.cos(mp.sqrt(7) * z))
r.add("mathieuSPrime", [4.0, 0.0, 0.5], 2 * mp.cos(1))
r.add("mathieuSPrime", [-1.0, 0.0, 0.5], mp.mpc(0, mp.cosh(0.5)))
r.write(__file__)

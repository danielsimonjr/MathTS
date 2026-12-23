#!/usr/bin/env python3
"""
Reference values for the special functions whose series, continued fractions or quadratures had a
fixed number of terms and returned a wrong value without a message.

Every value comes from mpmath at 40 digits or more, never from MathTS. A row is
``[args, re, im, sensitivity]``; ``sensitivity`` is the relative change of the value per relative
change of a real, non-integer argument, so the test can allow for the rounding of the arguments.
A complex argument is ``{"re": .., "im": ..}``.

Run from the repository root:
    python3 functions/tests/special/convergence-grid/convergence-grid-ref.py
"""
from __future__ import annotations

import json
import random
import signal
from pathlib import Path

import mpmath as mp
import scipy
import scipy.special as sc
from mpmath import mpc, mpf

random.seed(1872)
mp.mp.dps = 40
OUT: dict[str, list] = {}


class TooSlow(Exception):
    pass


def alarm(*_):
    raise TooSlow()


signal.signal(signal.SIGALRM, alarm)


def value(x):
    if isinstance(x, tuple):
        return mpc(*x)
    return x if isinstance(x, (int, list)) else mpf(x)


def encode(x):
    return {"re": x[0], "im": x[1]} if isinstance(x, tuple) else x


def add(name, args, f, digits=40):
    """Append one row; a value outside the range of a double, or a slow one, is left out."""
    signal.setitimer(signal.ITIMER_REAL, 20)
    try:
        with mp.workdps(digits):
            a = [value(x) for x in args]
            v = mpc(f(*a))
            if v != 0 and not 1e-290 < abs(v) < 1e300:
                return
            change = mpf(0)
            step = mpf(10) ** -14
            for i, x in enumerate(a):
                if v == 0 or not isinstance(x, (mpf, mpc)) or x == 0:
                    continue
                b = list(a)
                b[i] = x * (1 + step)
                change = max(change, abs(mpc(f(*b)) - v) / abs(v) / step)
            row = [[encode(x) for x in args], mp.nstr(v.real, 20), mp.nstr(v.imag, 20), float(change)]
        OUT.setdefault(name, []).append(row)
    except TooSlow:
        print("slow, left out:", name, args)
    finally:
        signal.setitimer(signal.ITIMER_REAL, 0)


# --- Struve ------------------------------------------------------------------
for nu in (-7.3, -2.5, -1, 0, 0.3, 2.5, 33.3, 170):
    for x in (0.01, 3.0, 19.0, 25.0, 61.0, 300.0):
        add("struveH", [nu, x], mp.struveh, 80)
        add("struveL", [nu, x], mp.struvel, 80)

# --- Generalized hypergeometric ----------------------------------------------
for a, b in (
    ([1, 1, 1], [2, 2]),
    ([0.5, 0.7, 1.3, 2.2], [1.9, 2.6, 3.1]),
    ([0.5], [1.2, 3]),
    ([], [1.5, 2.5]),
    ([12.5, 3], [1.1, 2.2]),
    ([0.3, -1.7, 2.5], [0.9, 1.4]),
):
    for z in (-1e8, -300.0, -40.0, -1.5, -0.97, 0.5, 0.97, 30.0):
        if len(a) == len(b) + 1 and z > 1:
            continue
        if len(a) <= len(b) and z < -1000:
            continue  # no method for an entire function there; MathTS returns NaN
        add("pFq", [a, b, z], lambda a, b, z: mp.hyper([mpf(t) for t in a], [mpf(t) for t in b], z))
for a, b, z in (
    (0.7, 1.9, -500.0),
    (20.0, 4.5, -80.0),
    (-1.5, 25.0, 300.0),
    ((1, 2), (3, -1), (20, 50)),
    ((1, 30), (2, 0), (5, 5)),
    ((0.5, 50), (1, 0), (0, 40)),
):
    add("hyp1f1", [a, b, z], mp.hyp1f1, 80)
for a, b, c, z in (
    (0.5, 0.7, 2.2, -1000.0),
    (0.5, 1.5, 2.5, 0.99),
    (-3.5, 20.0, 4.0, 0.7),
    (30.0, 40.0, 5.0, -0.9),
    (50.0, -40.5, 10.0, 0.95),
    (1.0, 1.0, 2.0, 0.9999999),
):
    add("hyp2f1", [a, b, c, z], mp.hyp2f1, 80)

# --- Confluent of the second kind, Whittaker ----------------------------------
for a, b, z in (
    (0.3, 0.5, 1e-4),
    (7.0, 3.7, 0.1),
    (-3.3, -1.5, 8.0),
    (20.0, 12.0, 60.0),
    (-37.25, 4.5, 21.0),
    (44.5, 30.25, 3.0),
    (2.5, 3, 1.0),
    (-12, 2.25, 12.0),
    (1.5, 1.5, 300.0),
):
    add("HypergeometricU", [a, b, z], mp.hyperu, 80)
for k, m, z in ((0.3, 0.5, 1e-3), (-2.0, 2.2, 15.0), (5.0, 0.1, 60.0), (-35.5, 1.25, 7.0), (30.5, 4.75, 40.0)):
    add("whittakerM", [k, m, z], mp.whitm, 80)
    add("whittakerW", [k, m, z], mp.whitw, 80)

# --- Polygamma, polylogarithm, Lerch, zeta -------------------------------------
for n in (1, 2, 5, 100, 171, 250):
    for x in (1e-5, -0.5, -2.5, -2.9999, 0.7, 25.0, 170.0, 900.0):
        add(
            "polygamma",
            [n, x],
            lambda n, x: (-1) ** (n + 1) * mp.factorial(n) * mp.zeta(n + 1, x),
            400,
        )
for s in (-25, -12.5, -3, -0.5, 0.5, 1, 2, 2 + 1e-9, 3.0001, 8.7, 30.2, (2, 3), (-6, 4)):
    for z in (-1e6, -100.0, -5.0, -1.05, -0.95, -0.3, 0.3, 0.65, 0.9, 0.9999, (0.6, 0.8), (-1, 2), (50, -20)):
        add("polylog", [s, z], mp.polylog)


def lerch(z, s, a):
    """The defining series, for |z| < 1."""
    total, power, k = mpc(0), mpf(1), 0
    while True:
        term = power * (a + k) ** (-s)
        total += term
        k += 1
        power *= z
        if k > 60 and abs(term) < mpf(10) ** -45 * abs(total):
            return total


for z in (-0.95, -0.3, 0.2, 0.66, 0.97, (0.6, 0.7), (0, 0.9)):
    for s in (-12.5, -2, 0.5, 1, 2.5, 9.7, (0.5, 6)):
        for a in (1e-3, 0.5, 2.5, 200.0):
            add("lerchPhi", [z, s, a], lerch, 60)
for z, s, a in ((-1.5, 2.5, 0.3), (-40.0, 0.5, 1.02), (-3.0, 5.5, 20.0), ((-2, 3), 1.4, 5.0), (-1, 0.5, 2.5)):
    add("lerchPhi", [z, s, a], mp.lerchphi, 30)
for s in (1.001, 1.5, 2.5, 60):
    for a in (1e-3, 0.25, 1.7, 30.0, 2e4):
        add("hurwitzZeta", [s, a], mp.zeta, 120)
for s in (-60.5, -20.5, -3, -0.5, 0, 0.5, 0.999999, 1, 1.5, 3, 50):
    add("dirichletEta", [s], mp.altzeta)
for n in (0, 1, 2, 5, 15, 20, 40, 100, 200):
    for x in (0.0, 0.25, 0.5, 0.77, 1.5, 9.0, 100.0, -3.7):
        add("bernoulliPolynomial", [n, x], lambda n, x: mp.bernpoly(n, x), 250)
        add(
            "eulerPolynomial",
            [n, x],
            lambda n, x: mpf(2) / (n + 1) * (mp.bernpoly(n + 1, x) - mpf(2) ** (n + 1) * mp.bernpoly(n + 1, x / 2)),
            250,
        )
# The exact zeros above are a rounding of the 250-digit arithmetic.
for name in ("bernoulliPolynomial", "eulerPolynomial"):
    for row in OUT[name]:
        if abs(mpf(row[1])) < mpf(10) ** -100:
            row[1], row[3] = "0.0", 0

# --- Parabolic cylinder --------------------------------------------------------
for n in (-33.7, -10, -3.3, -0.5, 0, 0.3, 4, 9.5, 30, 36.2):
    for x in (-30.0, -7.0, -1.0, 0.1, 3.0, 5.9, 6.1, 12.0, 41.0):
        add("parabolicCylinderD", [n, x], mp.pcfd, 90)
        add("parabolicCylinderDPrime", [n, x], lambda n, x: x / 2 * mp.pcfd(n, x) - mp.pcfd(n + 1, x), 90)

# --- Bessel functions of complex and of large argument --------------------------
for nu in (0, 0.5, 2.3, -7.7, 12, 50, 120.4):
    for z in ((0.3, 0.2), (12, 0.5), (15, 18), (-22, 9), (0, 30), (400, -250), (3e4, 100)):
        add("besselJe", [nu, z], lambda n, z: mp.besselj(n, z) * mp.exp(-abs(z.imag)), 60)
        add("besselYe", [nu, z], lambda n, z: mp.bessely(n, z) * mp.exp(-abs(z.imag)), 60)
        add("besselIe", [nu, z], lambda n, z: mp.besseli(n, z) * mp.exp(-abs(z.real)), 60)
        add("besselKe", [nu, z], lambda n, z: mp.besselk(n, z) * mp.exp(z), 60)

# --- Kelvin --------------------------------------------------------------------
C3, C1 = mp.expjpi(mpf(3) / 4), mp.expjpi(mpf(1) / 4)


def kelvin(part, second, slope):
    def f(nu, x):
        if second:
            z, front = x * mp.expjpi(mpf(1) / 4), mp.expjpi(-nu / mpf(2))
            v = front * mp.besselk(nu, z)
            if slope:
                v = -front * mp.expjpi(mpf(1) / 4) * (mp.besselk(nu - 1, z) + mp.besselk(nu + 1, z)) / 2
        else:
            z = x * mp.expjpi(mpf(3) / 4)
            v = mp.besselj(nu, z)
            if slope:
                v = mp.expjpi(mpf(3) / 4) * (mp.besselj(nu - 1, z) - mp.besselj(nu + 1, z)) / 2
        return v.real if part == "re" else v.imag

    return f


KELVIN = {
    "kelvinBer": ("re", False, False),
    "kelvinBei": ("im", False, False),
    "kelvinKer": ("re", True, False),
    "kelvinKei": ("im", True, False),
    "kelvinBerp": ("re", False, True),
    "kelvinBeip": ("im", False, True),
    "kelvinKerp": ("re", True, True),
}
for name, spec in KELVIN.items():
    for nu in (0, 1, 2.3, -3, 40):
        for x in (1e-8, 1e-5, 1e-2, 0.3, 1.0, 1.71854, 2.84892, 5.02622, 9.0, 40.0):
            add(name, [nu, x], kelvin(*spec), 80)

# --- Coulomb -------------------------------------------------------------------


def coulomb(which):
    def f(l, eta, rho):
        if which == "F":
            return mp.coulombf(l, eta, rho).real
        if which == "G":
            return mp.coulombg(l, eta, rho).real
        # DLMF 33.4.4
        g = mp.coulombf if which == "Fp" else mp.coulombg
        s = (l + 1) / rho + eta / (l + 1)
        r = mp.sqrt((l + 1) ** 2 + eta**2) / (l + 1)
        return (s * g(l, eta, rho) - r * g(l + 1, eta, rho)).real

    return f


for l, eta, rho in (
    (3, 5.0, 0.5),
    (0, 5.0, 0.01),
    (0, 1.0, 2.0),
    (10, -1.0, 0.05),
    (20, 0.1, 1.0),
    (2.3, 20.0, 5.0),
    (0.5, -5.0, 10.0),
    (5, 20.0, 60.0),
    (3, 0.0, 0.001),
    (1, -20.0, 45.0),
):
    for which in ("F", "Fp", "G", "Gp"):
        add("coulomb" + which, [l, eta, rho], coulomb(which), 120)

# --- Elliptic ------------------------------------------------------------------
for x, y, z, p in ((0, 1, 2, 3), (0.1, 2, 1, 1e-3), (1e5, 1e-5, 30, 50), (0, 1e6, 1e-7, 1), (2, 3, 4, 5)):
    add("carlsonRJ", [float(x), float(y), float(z), float(p)], mp.elliprj)
for a, b in ((1.0, 1e-300), (1e-10, 2.0), (1e150, 1e200), (3.0, 1.0)):
    add("agm", [a, b], mp.agm)


def jacobi_zeta(u, m):
    k = mp.ellipk(m)
    n = mp.nint(u / (2 * k))
    phi = mp.asin(mp.ellipfun("sn", u - 2 * k * n, m=m)) + n * mp.pi
    return mp.ellipe(phi, m) - u * mp.ellipe(m) / k


for m in (1e-12, 1e-9, 0.1, 0.9, 0.999):
    for u in (1e-3, 0.5, 3.0, 10.0, -2.2):
        add("jacobiZeta", [u, m], jacobi_zeta)


def weierstrass(z, g2, g3):
    e1, e2, e3 = sorted(mp.polyroots([4, 0, -g2, -g3], maxsteps=200, extraprec=200), key=lambda x: -x.real)
    sn = mp.ellipfun("sn", z * mp.sqrt(e1 - e3), m=(e2 - e3) / (e1 - e3))
    return (e3 + (e1 - e3) / sn**2).real


for g2, g3 in ((10.0, 3.0), (1.0, 0.1), (3.0, 1.0001), (100.0, -20.0), (1.0, -1.0)):
    for z in (1e-5, 1e-3, 0.05, 0.3, 1.0):
        add("WeierstrassP", [z, g2, g3], weierstrass)

# --- Meijer G ------------------------------------------------------------------
for a, b, z in (
    ([[], []], [[0], []], 0.5),
    ([[], []], [[0], []], 20.0),
    ([[], []], [[0], []], 300.0),
    ([[], []], [[0, 0.3], []], 60.0),
    ([[], [1.5]], [[0, 0.4], []], 20.0),
    ([[], [2.5]], [[0, 1.2, 0.3], []], 20.0),
    ([[0.5, 0.5], []], [[0], [0]], 1e-4),
    ([[1], []], [[0.5], [0]], 5.0),
    ([[0.3], [2]], [[0.1, 0.7], [-0.5]], 0.4),
    ([[], []], [[0], [0.5]], 30.0),
):
    add("meijerG", [a, b, z], mp.meijerg)

# --- Exponential integrals, Lambert W ------------------------------------------
for x in (-0.36787944117144233, -0.3678, -0.1, -1e-10, 1e-10, 1.0, 10.0, 1e10, 1e290):
    add("lambertW", [x], mp.lambertw)
for x in (-600.0, -40.0, -1.0, -1e-3, 1e-8, 0.3725074, 0.5, 5.0, 39.0, 41.0, 150.0, 600.0):
    add("expIntegralEi", [x], mp.ei)
for x in (1e-5, 0.1, 0.9, 0.9999, 1.0001, 1.45, 2.0, 10.0, 1e10, 1e100):
    add("logIntegral", [x], mp.li)
for y in (1e-300, 1e-12, 0.01, 0.5, 0.7, 0.999999, 1.000001, 1.5, 1.9999999):
    add(
        "erfcinv",
        [y],
        lambda y: mp.erfinv(1 - y)
        if y > 1e-20
        else mp.findroot(lambda t: mp.log(mp.erfc(t)) - mp.log(y), mp.sqrt(-mp.log(y))),
    )

# --- Zeros of Bessel functions ---------------------------------------------------
# A row holds the zeros 1, 2, ... in the place of the real part. SciPy brackets them (its values
# are the start for the 40-digit root), so no zero is skipped.
for nu in (0, 1, 4, 20, 50, 300):
    start = sc.jn_zeros(nu, 20)
    assert all(0 < b - a < 25 for a, b in zip(start, start[1:]))
    zeros = [mp.nstr(mp.findroot(lambda t: mp.besselj(nu, t), mpf(float(t0))), 20) for t0 in start]
    OUT.setdefault("besselJZeros", []).append([[nu, 20], zeros, "0.0", 0])

here = Path(__file__).resolve().parent
versions = {"mpmath": mp.__version__, "scipy": scipy.__version__}
(here / "convergence-grid-ref.json").write_text(json.dumps({"versions": versions, "rows": OUT}, separators=(",", ":")) + "\n")
print({k: len(v) for k, v in OUT.items()}, sum(len(v) for v in OUT.values()))

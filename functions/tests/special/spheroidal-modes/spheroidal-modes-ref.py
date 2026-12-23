#!/usr/bin/env python3
"""
Prolate spheroidal wave functions at 70 digits: the eigenvalue of the tridiagonal problem by a
Sturm count, the angular function as a sum of Gegenbauer polynomials and the radial function of the
first kind as a sum of spherical Bessel functions (DLMF 30.8, 30.11). Every eigenvalue is checked
against `scipy.special.pro_cv`, and the radial function against `scipy.special.pro_rad1` where
SciPy has the digits (c <= 10).

The angular function has the scale of Flammer: the value (n - m even) or slope (n - m odd) of the
Ferrers function `P_n^m` at 0. The continued function is the multiple of the radial one that
continues the angular function without `(-1)^m`.

A case holds rows `[eta, S]` and `[xi, R1, R1', S, S']`.

Run from the repository root:
    python3 functions/tests/special/spheroidal-modes/spheroidal-modes-ref.py
"""
import json
from pathlib import Path

import mpmath as mp
import scipy
import scipy.special as sc
from mpmath import mpf

mp.mp.dps = 70


def mode(m, n, c):
    """The eigenvalue and the coefficients d_r of the Gegenbauer sum."""
    size = int((n - m) / 2 + c) + 45
    c2 = mpf(c) ** 2
    rs = [(n - m) % 2 + 2 * i for i in range(size)]
    diagonal, above, below = [], [], []
    for r in rs:
        l = m + r
        diagonal.append(l * (l + 1) + c2 * mpf(2 * l * (l + 1) - 2 * m * m - 1) / ((2 * l - 1) * (2 * l + 3)))
        above.append(c2 * mpf((l + m + 1) * (l + m + 2)) / ((2 * l + 3) * (2 * l + 5)))
        below.append(c2 * mpf((l - m) * (l - m - 1)) / ((2 * l - 3) * (2 * l - 1)))

    def count(x):
        k, p = 0, mpf(1)
        for i in range(size):
            p = diagonal[i] - x - (above[i - 1] * below[i] / p if i else 0)
            k += p < 0
        return k

    index = (n - m) // 2
    low, high = mpf(n * (n + 1)) - 1, mpf(n * (n + 1)) + c2 + 1
    for _ in range(215):
        mid = (low + high) / 2
        if count(mid) > index:
            high = mid
        else:
            low = mid
    lam = (low + high) / 2
    # The decaying solution from both ends, joined where the pivot is smallest.
    f, b = [0] * size, [0] * size
    for i in range(size):
        f[i] = diagonal[i] - lam - (above[i - 1] * below[i] / f[i - 1] if i else 0)
    for i in reversed(range(size)):
        b[i] = diagonal[i] - lam - (above[i] * below[i + 1] / b[i + 1] if i < size - 1 else 0)
    k = min(range(size), key=lambda i: abs(f[i] + b[i] - (diagonal[i] - lam)))
    d = [mpf(0)] * size
    d[k] = mpf(1)
    for i in range(k - 1, -1, -1):
        d[i] = -above[i] * d[i + 1] / f[i]
    for i in range(k + 1, size):
        d[i] = -below[i] * d[i - 1] / b[i]
    return lam, rs, d


def gegenbauer(m, count, x):
    """The values and slopes of C_r^(m + 1/2)(x)."""
    c, s = [mpf(1), (2 * m + 1) * x], [mpf(0), mpf(2 * m + 1)]
    for r in range(1, count + 1):
        c.append(((2 * m + 2 * r + 1) * x * c[r] - (2 * m + r) * c[r - 1]) / (r + 1))
        s.append(((2 * m + 2 * r + 1) * (c[r] + x * s[r]) - (2 * m + r) * s[r - 1]) / (r + 1))
    return c, s


def close(a, b, tolerance):
    return abs(mpf(float(a)) - b) <= tolerance * max(abs(b), mpf(10) ** -3)


CASES = [
    (0, 0, 0.5), (0, 1, 2), (1, 1, 3), (2, 5, 10), (0, 0, 20), (0, 10, 40), (3, 8, 60), (1, 4, 0.001),
    (0, 3, 1), (2, 2, 5), (5, 9, 7), (0, 30, 15), (1, 2, 25), (0, 2, 100), (12, 40, 30),
]
out = []
for m, n, c in CASES:
    lam, rs, d = mode(m, n, c)
    assert close(sc.pro_cv(m, n, c), lam, 1e-7), (m, n, c)
    values, slopes = gegenbauer(m, rs[-1], mpf(0))
    pick = values if (n - m) % 2 == 0 else slopes
    scale = pick[n - m] / mp.fsum(d[j] * pick[r] for j, r in enumerate(rs))
    d = [x * scale for x in d]
    odd = mp.fac2(2 * m - 1) if m else mpf(1)
    angular = []
    for x in ("0", "0.1", "0.7", "-0.9", "0.999", "1"):
        eta = mpf(float(x))
        c0, _ = gegenbauer(m, rs[-1], eta)
        total = mp.fsum(d[j] * c0[r] for j, r in enumerate(rs))
        value = (-1) ** m * odd * (1 - eta * eta) ** (mpf(m) / 2) * total
        angular.append([float(x), mp.nstr(value, 20)])
    weight = [mp.rf(mpf(r + 1), 2 * m) / mp.factorial(2 * m) for r in rs]
    at_one = mp.fsum(a * b for a, b in zip(d, weight))

    def radial(x):
        """R1 / (x^2 - 1)^(m/2)"""
        z = mpf(c) * x
        total = mp.fsum(
            (-1) ** ((r + m - n) // 2) * d[j] * weight[j] * mp.sqrt(mp.pi / (2 * z)) * mp.besselj(m + r + mpf(1) / 2, z)
            for j, r in enumerate(rs)
        )
        return total / at_one / x**m

    rows = []
    start = radial(mpf(1))
    for x in (1.01, 1.5, 3.0, 20.0):
        xi, e = mpf(x), mpf(10) ** -20
        h, slope = radial(xi), (radial(xi + e) - radial(xi - e)) / (2 * e)
        front = (xi * xi - 1) ** (mpf(m) / 2)
        r1 = front * h
        r1p = front * (slope + m * xi * h / (xi * xi - 1))
        if c <= 10 and c >= 0.5 and x >= 1.5:
            assert close(sc.pro_rad1(m, n, c, x)[0], r1, 1e-9), (m, n, c, x)
        k = at_one * odd / start
        rows.append([x] + [mp.nstr(v, 20) for v in (r1, r1p, k * r1, k * r1p)])
    out.append({"m": m, "n": n, "c": c, "lambda": mp.nstr(lam, 20), "angular": angular, "radial": rows})

path = Path(__file__).resolve().parent / "spheroidal-modes-ref.json"
versions = {"mpmath": mp.__version__, "scipy": scipy.__version__}
path.write_text(json.dumps({"versions": versions, "cases": out}, separators=(",", ":")) + "\n")
print(len(out))

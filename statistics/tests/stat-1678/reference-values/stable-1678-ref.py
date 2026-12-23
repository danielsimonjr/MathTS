"""Reference values for `stableDist` (#1678). Writes stable-1678-ref.json.

The density and the CDF come from Fourier inversion of the S0 characteristic function in mpmath
(30 digits). MathTS integrates the Zolotarev representation, so the two methods share nothing.
Quantiles and the S1 shift are checked against SciPy `levy_stable`.
Run: python stable-1678-ref.py
"""

import json
import os

import mpmath as mp
import scipy
from scipy.stats import levy_stable

mp.mp.dps = 30


def exponent(t, a, b):
    """-ln of the S0 characteristic function at t > 0."""
    if a == 1:
        return t * (1 + 1j * b * 2 / mp.pi * mp.log(t))
    w = mp.tan(mp.pi * a / 2)
    return t**a * (1 + 1j * b * w * (t ** (1 - a) - 1))


def inversion(x, a, b):
    a, b, x = mp.mpf(a), mp.mpf(b), mp.mpf(x)
    top = mp.mpf(75) ** (1 / a)
    period = mp.pi / max(abs(x), 1)
    cuts = [mp.mpf(0)] + [mp.mpf(10) ** -k for k in range(16, 0, -2)]
    n = min(int(top / period), 4000)
    grid = [min(top, period * k) for k in range(1, n + 1)]
    cuts = sorted(set(cuts + grid + [top]))
    def phase(t):
        e = exponent(t, a, b)
        return mp.exp(-mp.re(e)), -mp.im(e) - t * x
    def density(t):
        if t == 0:
            return mp.mpf(1)
        r, p = phase(t)
        return r * mp.cos(p)
    def gil(t):
        r, p = phase(t)
        return r * mp.sin(p) / t
    pdf = mp.quad(density, cuts, maxdegree=8) / mp.pi
    cdf = mp.mpf(1) / 2 - mp.quad(gil, cuts, maxdegree=8) / mp.pi
    return pdf, cdf


cases = []
for a, b in [(1.5, 0), (1.5, 0.5), (1.2, -1), (1, 0.5), (1, 1), (1.001, 0.7), (1.9, 1), (0.8, 0.3), (1.05, -0.4)]:
    for x in [-6, -1, 0, 0.7, 4, 25]:
        pdf, cdf = inversion(x, a, b)
        cases.append(dict(alpha=a, beta=b, x=x, pdf=float(pdf), cdf=float(cdf), sf=float(1 - cdf)))
    print(a, b)

quantiles = []
levy_stable.parameterization = "S0"
for a, b in [(1.5, 0.5), (0.8, 0.3), (1.9, -0.6)]:
    for p in [0.05, 0.4, 0.95]:
        quantiles.append(dict(alpha=a, beta=b, p=p, q=float(levy_stable.ppf(p, a, b))))
levy_stable.parameterization = "S1"
s1 = [dict(alpha=a, beta=b, gamma=g, delta=d, x=x, cdf=float(levy_stable.cdf(x, a, b, d, g)))
      for a, b, g, d, x in [(1.5, 0.5, 2, 1, 0.3), (1, 0.5, 3, -1, 2), (0.8, -0.7, 0.5, 0, -1)]]

with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "stable-1678-ref.json"), "w") as fh:
    json.dump(dict(generated_by="stable-1678-ref.py", engines=dict(mpmath=mp.__version__, scipy=scipy.__version__),
                   cases=cases, quantiles=quantiles, s1=s1), fh, indent=1)
    fh.write("\n")

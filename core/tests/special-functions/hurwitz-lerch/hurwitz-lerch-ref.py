#!/usr/bin/env python3
"""
Reference values of the complex Hurwitz zeta function, the Riemann zeta function, the Lerch
transcendent and log-gamma, from mpmath at 60 digits or more.

mpmath's own `lerchphi` is wrong at some points, so a Lerch value comes from the defining series
(|z| < 1) or from the integral `1/Gamma(s) int t^(s-1) e^(-a t) / (1 - z e^(-t)) dt` (DLMF 25.14.5).

Run from the repository root:
    python3 core/tests/special-functions/hurwitz-lerch/hurwitz-lerch-ref.py
"""
import json
from pathlib import Path

import mpmath as mp
from mpmath import mpc, mpf

mp.mp.dps = 60


def number(x):
    return mpc(*x) if isinstance(x, tuple) else mpf(x)


def pair(x):
    return list(x) if isinstance(x, tuple) else [x, 0]


def row(args, v):
    v = mpc(v)
    return [[pair(x) for x in args], mp.nstr(v.real, 20), mp.nstr(v.imag, 20)]


out = {"hurwitz": [], "zeta": [], "lerch": [], "lgamma": []}
S = [-40.3, -12.7, -3, -0.7, 0.5, 1.001, 2.5, 60, (0.5, 14), (0.5, 100), (-2.5, 6), (3, 40), (1, 1)]
A = [1e-3, 0.25, 1, 5.5, 300.0, 2e4, -0.4, -7.3, (0.5, 2), (10, 20)]
with mp.workdps(120):
    for s in S:
        out["zeta"].append(row([s], mp.zeta(number(s))))
        for a in A:
            out["hurwitz"].append(row([s, a], mp.zeta(number(s), number(a))))


def series(z, s, a):
    total, power, k = mpc(0), mpf(1), 0
    while True:
        term = power * (a + k) ** (-s)
        total += term
        k += 1
        power *= z
        if k > 60 and abs(term) < mpf(10) ** -50 * abs(total):
            return total


def integral(z, s, a):
    f = lambda t: t ** (s - 1) * mp.exp(-a * t) / (1 - z * mp.exp(-t))
    return mp.quad(f, [0, 0.5, 1, 2, 4, 8, 16, 32, 64, 200]) / mp.gamma(s)


for z in (-0.95, -0.3, 0.66, 0.97, (0.6, 0.7), (0, 0.9)):
    for s in (-12.5, -2, 0.5, 1, 2.5, 9.7, (0.5, 6)):
        for a in (1e-3, 2.5, 200.0, -0.5, (0.5, 2)):
            out["lerch"].append(row([z, s, a], series(number(z), number(s), number(a))))
for z in (-1, -1.5, -40, (-2, 3), (0, 1), (0.6, 0.8), (2, -1), (3, 2)):
    for s in (1, 2.5, 3, 5.5):
        for a in (0.5, 2.5, 20.0):
            out["lerch"].append(row([z, s, a], integral(number(z), number(s), number(a))))
for x in (-5e-7, -0.3, -2.0000001, -7.5, -33.25, 2.5, 1e-9, -1, -4):
    for y in (1e-9, -1e-12, 0.3, -20, 150):
        out["lgamma"].append(row([(x, y)], mp.loggamma(mpc(x, y))))

path = Path(__file__).resolve().parent / "hurwitz-lerch-ref.json"
path.write_text(json.dumps({"versions": {"mpmath": mp.__version__}, "rows": out}, separators=(",", ":")) + "\n")
print({k: len(v) for k, v in out.items()})

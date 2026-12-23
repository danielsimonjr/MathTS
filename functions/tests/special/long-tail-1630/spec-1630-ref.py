#!/usr/bin/env python3
"""
Differential oracle generator for GitHub issue #1630 (special functions, long tail part 2/4).

Writes `spec-1630-ref.json`. The tests read the checked-in JSON; no Python runs at test time.

Every value is computed with mpmath at 40 digits from the definition of the function (integral,
series or ODE), not from the algorithm of the TypeScript code. `check_scipy` compares it with the
SciPy function of the row, so the argument order and the conventions are those of SciPy. Its
tolerance is loose where SciPy uses the specfun library (`itairy` is wrong by 1.3% at x = -7).

Re-run from the repository root:
    python3 functions/tests/special/long-tail-1630/spec-1630-ref.py
"""
from __future__ import annotations

import json
import math
import time
from pathlib import Path

import mpmath as mp
import numpy as np
import scipy
import scipy.special as sp

mp.mp.dps = 40

cases: dict[str, list] = {}
mismatches: list = []
_clock = time.time()


def section(name):
    """Print the run time of the section before, so that a slow oracle is visible."""
    global _clock
    now = time.time()
    print(f"{now - _clock:7.1f} s  -> {name}", flush=True)
    _clock = now


def encode(v):
    """A JSON value: number, "Infinity"/"NaN" strings, {re, im}, or a list of them."""
    if isinstance(v, (list, tuple, np.ndarray)):
        return [encode(x) for x in v]
    if isinstance(v, bool):
        return v
    if isinstance(v, (int, np.integer)):
        return int(v)
    if isinstance(v, (complex, mp.mpc, np.complexfloating)):
        return {"re": encode(float(v.real)), "im": encode(float(v.imag))}
    f = float(v)
    if math.isnan(f):
        return "NaN"
    if math.isinf(f):
        return "Infinity" if f > 0 else "-Infinity"
    return f


def close(a, b, tol):
    a, b = np.atleast_1d(np.array(a, dtype=complex)), np.atleast_1d(np.array(b, dtype=complex))
    return np.all(np.abs(a - b) <= tol * np.maximum(np.abs(b), 1e-300))


def add(name, args, value, scipy_value=None, tol=1e-11):
    if scipy_value is not None:
        if not close(scipy_value, encode_plain(value), tol):
            mismatches.append((name, args, scipy_value, value))
    cases.setdefault(name, []).append([encode(args), encode(value)])


def encode_plain(v):
    if isinstance(v, (list, tuple)):
        return [encode_plain(x) for x in v]
    return complex(v)


def quad(f, pts):
    return mp.quad(f, pts)


# ---------------------------------------------------------------- BES: scaled and derivatives
section("BES: scaled and derivatives")
POINTS = [-30.0, -2.0, -0.4, 0.0, 1e-3, 0.7, 2.0, 9.5, 40.0, 800.0]
for x in POINTS:
    a = abs(mp.mpf(x))
    add("i0e", [x], mp.besseli(0, x) * mp.exp(-a), sp.i0e(x))
    add("i1e", [x], mp.besseli(1, x) * mp.exp(-a), sp.i1e(x))
    if x > 0:
        add("k0e", [x], mp.besselk(0, x) * mp.exp(a), sp.k0e(x))
        add("k1e", [x], mp.besselk(1, x) * mp.exp(a), sp.k1e(x))

ZS = [2.0, 0.3, 45.0, 1 + 2j, 1 - 2j, -3 + 0.5j, -3 - 0.5j, 0.2 + 30j, 0.2 - 30j]
for nu in [0, 1, 2.5, -1.5, 7]:
    for z in ZS:
        zm = mp.mpmathify(z)
        add("hankel1e", [nu, z], mp.mpc(mp.hankel1(nu, zm) * mp.exp(-1j * zm)), sp.hankel1e(nu, z), 1e-9)
        add("hankel2e", [nu, z], mp.mpc(mp.hankel2(nu, zm) * mp.exp(1j * zm)), sp.hankel2e(nu, z), 1e-9)
        add("jve", [nu, z], mp.besselj(nu, zm) * mp.exp(-abs(mp.im(zm))), sp.jve(nu, z), 1e-9)
        add("ive", [nu, z], mp.besseli(nu, zm) * mp.exp(-abs(mp.re(zm))), sp.ive(nu, z), 1e-9)
        add("kve", [nu, z], mp.besselk(nu, zm) * mp.exp(zm), sp.kve(nu, z), 1e-9)

for nu in [0, 1, 2.5]:
    for z in [0.8, 25.0, 1.5 + 1j, 2 - 3j]:
        for n in [0, 1, 2, 5]:
            zm = mp.mpmathify(z)
            real = isinstance(z, float)

            def d(f):
                # Numerical differentiation at a raised working precision.
                v = f(zm) if n == 0 else mp.diff(f, zm, n)
                return mp.re(v) if real else mp.mpc(v)

            add("jvp", [nu, z, n], d(lambda w: mp.besselj(nu, w)), sp.jvp(nu, z, n), 1e-9)
            add("ivp", [nu, z, n], d(lambda w: mp.besseli(nu, w)), sp.ivp(nu, z, n), 1e-9)
            add("kvp", [nu, z, n], d(lambda w: mp.besselk(nu, w)), sp.kvp(nu, z, n), 1e-9)
            real = False
            h = d(lambda w: mp.hankel2(nu, w))
            add("h2vp", [nu, z, n], mp.mpc(h), sp.h2vp(nu, z, n), 1e-9)

# ---------------------------------------------------------------- BES: zeros
section("BES: zeros")
def polish(f, x):
    return mp.findroot(f, mp.mpf(float(x)))


for n, nt in [(0, 5), (1, 4), (5, 4), (40, 5)]:
    jn, jnp, yn, ynp = sp.jnyn_zeros(n, nt)
    J = [polish(lambda t: mp.besselj(n, t), x) for x in jn]
    JP = [polish(lambda t: mp.besselj(n, t, 1), x) for x in jnp]
    Y = [polish(lambda t: mp.bessely(n, t), x) for x in yn]
    YP = [polish(lambda t: mp.bessely(n, t, 1), x) for x in ynp]
    add("jnpZeros", [n, nt], JP, sp.jnp_zeros(n, nt), 1e-9)
    add("jnynZeros", [n, nt], [J, JP, Y, YP], [jn, jnp, yn, ynp], 1e-9)

for nt in [1, 6, 60]:
    zo, n, m, t = sp.jnjnp_zeros(nt)
    exact = [
        mp.mpf(0) if x == 0 else polish(lambda v, k=int(k), d=int(d): mp.besselj(k, v, d), x)
        for x, k, d in zip(zo, n, t)
    ]
    assert close(zo, encode_plain(exact), 1e-9)
    add("jnjnpZeros", [nt], [exact, [int(v) for v in n], [int(v) for v in m], [int(v) for v in t]])

# ---------------------------------------------------------------- BES/STRUVE: integrals
section("BES/STRUVE: integrals")
def k0_over_t_tail(z):
    """int_z^inf K_0(w)/w dw from the logarithmic series, with digits for its cancellation."""
    with mp.workdps(40 + int(abs(z))):
        q, lg = z * z / 4, mp.log(z / 2)
        total = (lg + mp.euler) ** 2 / 2 + mp.pi**2 / 24
        k, power = 1, mp.mpf(1)
        while True:
            power *= q / k**2
            t = power * (mp.psi(0, k + 1) + mp.mpf(1) / (2 * k) - lg) / (2 * k)
            total -= t
            if k > abs(z) and abs(t) < mp.eps * abs(total):
                return total
            k += 1


# K_0(w) = int_0^inf exp(-w cosh t) dt gives the same tail as an integral of E_1.
_check = mp.quad(lambda t: mp.e1(2 * mp.cosh(t)), [0, 1, 2, 4])
assert abs(_check - k0_over_t_tail(mp.mpf(2))) < 1e-20
# SciPy is not compared for itstruve0 at x >= 30 (it returns 3.678 instead of 3.214 at 35.5) and
# for it2i0k0 at x >= 20 (specfun has an absolute error of 1e-16 there).
# Closed forms: Struve products (DLMF 10.22.2, 10.43.2) and hypergeometric integrals of the series.
for x in [0.01, 1.0, 2.9, 3.1, 8.0, 35.5, 250.0]:
    xm = mp.mpf(x)
    w = xm * xm / 4
    pair = lambda c: xm * c(0) + mp.pi * xm / 2 * (c(1) * mp.struveh(0, xm) - c(0) * mp.struveh(1, xm))
    add("itj0y0", [x], [pair(lambda n: mp.besselj(n, xm)), pair(lambda n: mp.bessely(n, xm))], sp.itj0y0(x), 1e-6)
    add("iti0k0", [x], [
        xm * mp.hyper([0.5], [1, 1.5], w),
        mp.pi * xm / 2 * (mp.besselk(0, xm) * mp.struvel(-1, xm) + mp.besselk(1, xm) * mp.struvel(0, xm)),
    ], sp.iti0k0(x), 1e-5)
    add("it2j0y0", [x], [w / 2 * mp.hyper([1, 1], [2, 2, 2], -w), -2 / mp.pi * mp.re(k0_over_t_tail(-1j * xm))], sp.it2j0y0(x), 1e-5)
    add("it2i0k0", [x], [w / 2 * mp.hyper([1, 1], [2, 2, 2], w), k0_over_t_tail(xm)],
        sp.it2i0k0(x) if x < 20 else None, 1e-5)
    add("itstruve0", [x], 4 * w / mp.pi * mp.hyper([1, 1], [1.5, 1.5, 2], -w), sp.itstruve0(x) if x < 30 else None, 1e-6)
    add("itmodstruve0", [x], 4 * w / mp.pi * mp.hyper([1, 1], [1.5, 1.5, 2], w), sp.itmodstruve0(x), 1e-6)
    add("it2struve0", [x], mp.pi / 2 - 2 * xm / mp.pi * mp.hyper([0.5, 1], [1.5, 1.5, 1.5], -w), sp.it2struve0(x), 1e-5)
C1, C2 = mp.airyai(0), -mp.airyai(0, derivative=1)
def airy_f(x): return x * mp.hyper([mp.mpf(1) / 3], [mp.mpf(2) / 3, mp.mpf(4) / 3], x**3 / 9)
def airy_g(x): return x * x / 2 * mp.hyper([mp.mpf(2) / 3], [mp.mpf(4) / 3, mp.mpf(5) / 3], x**3 / 9)
def airy_ai(x): return C1 * airy_f(x) - C2 * airy_g(x)
def airy_bi(x): return mp.sqrt(3) * (C1 * airy_f(x) + C2 * airy_g(x))
for x in [0.01, 1.0, 2.1, 2.3, 6.0, 12.5, -1.5, -7.0]:
    xm = mp.mpf(x)
    add("itairy", [x], [airy_ai(xm), airy_bi(xm), -airy_ai(-xm), -airy_bi(-xm)], sp.itairy(x), 2e-2)

# ---------------------------------------------------------------- KELV
section("KELV")
KELVIN = {
    "ker": lambda x: mp.ker(0, x), "kei": lambda x: mp.kei(0, x),
    "ber": lambda x: mp.ber(0, x), "bei": lambda x: mp.bei(0, x),
}
def kelvin_derivative(which):
    # ber' + i bei' = d/dx J_0(x e^{3 pi i/4}), ker' + i kei' = d/dx K_0(x e^{pi i/4})
    def f(x):
        if which[0] == "b":
            c = mp.expjpi(mp.mpf(3) / 4)
            v = -c * mp.besselj(1, c * x)
        else:
            c = mp.expjpi(mp.mpf(1) / 4)
            v = -c * mp.besselk(1, c * x)
        return mp.re(v) if which in ("berp", "kerp") else mp.im(v)
    return f


for k in ["berp", "beip", "kerp", "keip"]:
    KELVIN[k] = kelvin_derivative(k)
for x in [1e-3, 0.5, 1.0, 4.0, 9.9, 10.1, 30.0, 200.0]:
    for k in ["ker", "kei", "kerp", "keip"]:
        add(k, [x], KELVIN[k](mp.mpf(x)), getattr(sp, k)(x), 1e-5)
for nu, x in [(0, 2.0), (1, 2.0), (2.5, 4.0), (3, 0.5)]:
    add("kelvinKer", [nu, x], mp.ker(nu, x))
    add("kelvinKei", [nu, x], mp.kei(nu, x))
ORDER = ["ber", "bei", "ker", "kei", "berp", "beip", "kerp", "keip"]
zeros = sp.kelvin_zeros(12)
exact = [[polish(KELVIN[k], x) for x in zs] for k, zs in zip(ORDER, zeros)]
add("kelvinZeros", [12], exact, zeros, 1e-7)
for k in ["ker", "kei", "kerp", "keip"]:
    add(k + "Zeros", [12], exact[ORDER.index(k)], getattr(sp, k + "_zeros")(12), 1e-7)

# ---------------------------------------------------------------- SCAL
section("SCAL")
for y, lm in [(1.5, 2.0), (1.5, 0.0), (-0.3, -1.5), (1e-9, 3.0), (2.0, 1e-20), (0.4, 0.5)]:
    ym, l = mp.mpf(y), mp.mpf(lm)
    v = mp.exp(ym) if lm == 0 else (1 + l * ym) ** (1 / l)
    add("invBoxcox", [y, lm], v, sp.inv_boxcox(y, lm))
    add("invBoxcox1p", [y, lm], v - 1, sp.inv_boxcox1p(y, lm))
for d, r in [(1.0, 3.0), (1.0, 0.5), (1.0, -3.0), (0.0, 2.0), (2.5, 2.5), (-1.0, 1.0)]:
    v = mp.inf if d < 0 else (mp.mpf(r) ** 2 / 2 if abs(r) <= d else mp.mpf(d) * (abs(mp.mpf(r)) - mp.mpf(d) / 2))
    assert float(v) == sp.huber(d, r)
    add("huber", [d, r], v)

# ---------------------------------------------------------------- DIST
section("DIST")
def kolmogorov(y):
    return 2 * mp.nsum(lambda j: (-1) ** (int(j) - 1) * mp.exp(-2 * j * j * y * y), [1, mp.inf], method="d")


for y in [0.0, 0.1, 0.3, 0.8, 0.83, 1.0, 2.0, 5.0, 12.0]:
    v = mp.mpf(1) if y == 0 else mp.fsum(
        [mp.mpf(1)] + [-mp.sqrt(2 * mp.pi) / y * mp.exp(-((2 * j - 1) * mp.pi / y) ** 2 / 8) for j in range(1, 60)]
    ) if y < 0.5 else 2 * mp.fsum((-1) ** (j - 1) * mp.exp(-2 * j * j * mp.mpf(y) ** 2) for j in range(1, 60))
    add("kolmogorov", [y], v, sp.kolmogorov(y))
for y in [0.05, 0.25, 0.81, 0.83, 1.7, 9.0]:
    p = float(sp.kolmogorov(y))
    pm = mp.mpf(p)
    K = lambda t: 2 * mp.fsum((-1) ** (j - 1) * mp.exp(-2 * j * j * t * t) for j in range(1, 90))
    if p < 1:
        add("kolmogi", [p], mp.findroot(lambda t: mp.log(K(t) / pm), mp.mpf(y)), sp.kolmogi(p))

# ---------------------------------------------------------------- JAC
section("JAC")
KINDS = ["sn", "cn", "dn", "ns", "nc", "nd", "sc", "sd", "cs", "cd", "ds", "dc"]
def pq(kind, u, m): return mp.ellipfun(kind, u, m=m)


for u, m in [(0.5, 0.3), (2.1, 0.7), (-1.3, 0.99), (0.9, 1 - 1e-9), (0.6, -2.0), (3.0, -0.5), (0.7, 1.6), (2.0, 9.0)]:
    for kind in KINDS[3:]:
        add("jacobi" + kind.upper(), [u, m], mp.re(pq(kind, mp.mpf(u), mp.mpf(m))))
# The inverse is defined by the round trip, so the reference is the root u of pq(u) = v.
for m in [0.0, 0.3, 0.95, 1.0, -1.5]:
    for f in [0.02, 0.4, 0.9]:
        K = mp.ellipk(m) if m < 1 else mp.mpf(3)
        for kind in KINDS:
            if (m == 0 and kind in ("dn", "nd")) or (m == 1 and kind in ("cd", "dc")):
                continue
            even = kind in ("cn", "nc", "cd", "dc")
            for g in ([f, 2 - f] if even and m < 1 else [f, -f] if kind not in ("dn", "nd", "cn", "nc") else [f]):
                u = g * K
                v = float(mp.re(pq(kind, u, mp.mpf(m))))
                # Correct u for the rounding of v.
                ex = u - (mp.re(pq(kind, u, mp.mpf(m))) - v) / mp.diff(lambda t: mp.re(pq(kind, t, mp.mpf(m))), u)
                cond = abs(v / mp.diff(lambda t: mp.re(pq(kind, t, mp.mpf(m))), u) / u)
                if cond < 300:
                    add("InverseJacobi" + kind.upper(), [v, m], ex)
# Outside the real range: principal value from E/F of a complex amplitude.
for v, m in [(2.0, 0.3), (1.2, 0.5), (0.4 + 0.7j, 0.6), (-0.8 - 0.3j, 0.2), (3j, 0.5)]:
    vm = mp.mpmathify(v)
    amp = mp.asin(vm) if mp.im(vm) != 0 else mp.conj(mp.asin(vm))
    F = mp.ellipf(amp, m)
    F = mp.conj(F) if mp.im(vm) == 0 and mp.im(F) > 0 else F
    if abs(pq("sn", F, m) - vm) < 1e-25:
        add("InverseJacobiSN", [v, m], mp.mpc(F))
for u, m in [(0.5, 0.3), (2.0, 0.8), (-7.5, 0.95), (1.2, 1.0), (0.8, -3.0), (1.5, 2.5), (40.0, 0.5), (0.7, 0.0)]:
    um, mm = mp.mpf(u), mp.mpf(m)
    eps = quad(lambda t: mp.re(pq("dn", t, mm)) ** 2, [um * k / 40 for k in range(41)])
    add("JacobiEpsilon", [u, m], eps)
    if m < 1:
        add("JacobiZN", [u, m], eps - um * mp.ellipe(mm) / mp.ellipk(mm))
    elif m > 1:
        add("JacobiZN", [u, m], mp.mpc(eps - um * mp.ellipe(mm) / mp.ellipk(mm)))
for p, m in [(0.5, 0.3), (1.5, 0.9), (-2.5, 0.6), (4.0, -2.0), (0.3, 1e-8), (0.7, 1.0), (1.2, 1 - 1e-10)]:
    pm, mm = mp.mpf(p), mp.mpf(m)
    v = mp.sin(pm) if m == 1 else mp.ellipe(pm, mm) - mp.ellipe(mm) / mp.ellipk(mm) * mp.ellipf(pm, mm)
    add("JacobiZeta", [p, m], v)
for t in [2j, 1j, 0.5 + 0.9j, 0.3 + 0.05j, -4.2 + 1.3j, 0.31 + 0.95j, 0.2 + 6j]:
    add("KleinInvariantJ", [t], mp.mpc(mp.kleinj(mp.mpmathify(t))))

# ---------------------------------------------------------------- HEUN
section("HEUN")
mp.mp.dps = 24


def heun_equation(kind, p):
    """(P0, P1, P2) as lists of ascending polynomial coefficients, from the Wolfram definition."""
    pm = [mp.mpmathify(v) for v in p]
    if kind == "G":
        a, q, al, be, ga, de = pm
        ep = al + be + 1 - ga - de
        return (
            [-q, al * be],
            [ga * a, -ga * (1 + a) - de * a - ep, ga + de + ep],
            [0, a, -(1 + a), 1],
        )
    q, al, ga, de, ep = pm
    return {
        "C": ([-q, al], [-ga, ga + de - ep, ep], [0, -1, 1]),
        "B": ([-q, al], [ga, de, ep], [0, 1]),
        "D": ([-q, al], [ga, de, ep], [0, 0, 1]),
        "T": ([-q, al], [ga, de, ep], [1]),
    }[kind]


def heun(kind, p, path):
    """[y, y'] by a linear solve for the Taylor polynomial at the start and mpmath's `odefun`."""
    P0, P1, P2 = heun_equation(kind, p)
    ev = lambda c, z: mp.polyval(c[::-1], z)
    if kind in "GCB":
        n = 40
        z0 = path[0] / abs(path[0]) * mp.mpf("0.02")
        A = mp.matrix(n, n)
        rhs = mp.matrix(n, 1)
        for deg in range(n + 1):  # residual coefficient of z^r for each unknown c_deg
            for P, d in ((P0, 0), (P1, 1), (P2, 2)):
                f = mp.ff(deg, d)
                for j, c in enumerate(P):
                    r = deg - d + j
                    if f and 0 <= r < n:
                        if deg == 0:
                            rhs[r] -= c * f
                        else:
                            A[r, deg - 1] += c * f
        c = [mp.mpf(1)] + list(mp.lu_solve(A, rhs))
        y = [ev(c, z0), ev([k * v for k, v in enumerate(c)][1:], z0)]
    else:
        z0, y = mp.mpf(1 if kind == "D" else 0), [mp.mpf(1), mp.mpf(0)]
    for z1 in path:
        d = z1 - z0
        a = z0

        def rhs_f(t, s):
            z = a + t * d
            return [d * s[1], -d * (ev(P1, z) * s[1] + ev(P0, z) * s[0]) / ev(P2, z)]

        y = mp.odefun(rhs_f, 0, y)(1)
        z0 = z1
    return y


def add_heun(kind, p, z, path=None):
    y = heun(kind, p, [mp.mpmathify(v) for v in (path or [z])])
    cplx = path is not None or any(isinstance(v, complex) for v in [*p, z])
    fix = mp.mpc if cplx else mp.re
    add("Heun" + kind, [*p, z], fix(y[0]))
    add("Heun" + kind + "Prime", [*p, z], fix(y[1]))
    return y


GP = (2.5, 0.7, 0.3, 1.4, 1.1, 0.6)
for z in [0.3, 0.95, -4.0, 0.5 + 1.5j]:
    add_heun("G", GP, z)
add_heun("G", GP, 1.8, [0.7, 1 - 0.3j, 1.3, 1.8])
add_heun("G", GP, 3.5, [0.7, 1 - 0.3j, 1.3, 1.9, 2.5 - 0.6j, 3.1, 3.5])
add_heun("G", (0.4 + 0.9j, 0.7, 0.3, 1.4, 1.1, 0.6), 0.8)
CP = (0.7, 1.3, 1.6, 0.4, 2.2)
for z in [0.3, 0.97, -3.0, 1 + 2j]:
    add_heun("C", CP, z)
add_heun("C", CP, 2.5, [0.7, 1 - 0.3j, 1.3, 2.5])
for z in [0.3, 2.5, -2.0, 1 + 2j]:
    add_heun("B", (0.7, 1.3, 1.6, 0.4, 0.9), z)
    add_heun("T", (0.7, 1.3, 1.6, 0.4, 0.3), z)
add_heun("B", (0.7 + 1j, 1.3, 1.6, 0.4, 0.9), 1.5)
DP = (0.7, 1.3, 1.6, 0.4, 0.9)
for z in [0.4, 1.0, 3.0, 0.3 + 1j]:
    add_heun("D", DP, z)
add_heun("D", DP, -2.0, [0.5 + 1j, -2.0])
# Reductions to classical functions check the parameter conventions of the reference itself.
a, b, c, d = 0.3, 1.4, 1.1, 0.6
near = lambda x, y: abs(x - y) < 1e-17 * abs(y)
z = mp.mpf("0.6")
am_, bm, cm = mp.mpf(a), mp.mpf(b), mp.mpf(c)
assert near(heun("G", (2.5, 2.5 * am_ * bm, a, b, c, am_ + bm + 1 - cm), [z])[0], mp.hyp2f1(am_, bm, cm, z))
assert near(heun("C", (-am_ * bm, 0, c, am_ + bm + 1 - cm, 0), [z])[0], mp.hyp2f1(am_, bm, cm, z))
assert near(heun("B", (0.5, 0, 1.25, 2, 0), [z])[0], mp.hyp1f1(-0.25, 1.25, -2 * z))
air = lambda x: mp.airybi(0, derivative=1) * mp.airyai(x) - mp.airyai(0, derivative=1) * mp.airybi(x)
assert near(heun("T", (0, -1, 0, 0, 0), [z])[0], mp.pi * air(z))

# ---------------------------------------------------------------- LAME
section("LAME")
mp.mp.dps = 30


def lame(sine, nu, j, m):
    """DLMF 29.6: the trigonometric series in phi = pi/2 - am(z), a tridiagonal eigenproblem."""
    m, N = mp.mpf(m), mp.mpf(nu) * (mp.mpf(nu) + 1)
    parity = j % 2
    first = 2 if sine and parity == 0 else parity
    # The coefficients decay by this ratio per harmonic.
    root = mp.sqrt(1 - m)
    size = 12 + int(50 / -mp.log(abs((1 - root) / (1 + root))))
    low, diag, up = [], [], []
    for i in range(size):
        r = first + 2 * i
        diag.append(N * m / 2 + (1 - m / 2) * r * r + ((-1 if sine else 1) * m * N / 4 if r == 1 else 0))
        p = r - 2
        low.append(-m / 4 * (p * p + p - N) * (2 if p == 0 else 1) if i > 0 else mp.mpf(0))
        p = r + 2
        up.append(-m / 4 * (p * p - p - N) if i < size - 1 else mp.mpf(0))
    dense = np.diag([float(x) for x in diag])
    for i in range(1, size):
        dense[i, i - 1], dense[i - 1, i] = float(low[i]), float(up[i - 1])
    start = sorted(np.linalg.eigvals(dense).real)[(j - first) // 2]
    # Inverse iteration at 60 digits, with an elimination that needs no pivoting off the eigenvalue.
    with mp.workdps(60):
        shift, v = mp.mpf(float(start)) + mp.mpf(10) ** -9, [mp.mpf(1)] * size
        for _ in range(8):
            c, d = [], []
            for i in range(size):
                w = diag[i] - shift - (low[i] * c[i - 1] if i else 0)
                c.append(up[i] / w)
                d.append((v[i] - (low[i] * d[i - 1] if i else 0)) / w)
            x = [mp.mpf(0)] * size
            for i in reversed(range(size)):
                x[i] = d[i] - (c[i] * x[i + 1] if i < size - 1 else 0)
            big = max(range(size), key=lambda i: abs(x[i]))
            h, v = shift + v[big] / x[big], [y / x[big] for y in x]
    norm = mp.sqrt(sum(c * c * (2 if first + 2 * i == 0 else 1) for i, c in enumerate(v)))
    sign = mp.sign(sum(c * ((first + 2 * i) if sine else 1) for i, c in enumerate(v)))
    return h, [c * sign / norm for c in v], first


def amplitude(z, m):
    K = mp.ellipk(m)
    turns = mp.nint(z / (2 * K))
    r = z - 2 * K * turns
    s = mp.asin(mp.re(mp.ellipfun("sn", r, m=mp.mpf(m))))
    return s + mp.pi * turns


for nu, j, m in [(1.0, 0, 0.5), (1.0, 1, 0.5), (2.5, 3, 0.7), (2.5, 2, 0.95), (-0.5, 1, 0.3), (7.3, 5, 0.6), (3.2, 4, -1.5), (0.4, 6, 0.9)]:
    for sine in (False, True):
        if sine and j == 0:
            continue
        h, v, first = lame(sine, nu, j, m)
        add("LameEigenvalue" + ("B" if sine else "A"), [nu, j, m], h)
        for z in [0.0, 0.7, -3.3]:
            zm = mp.mpf(z)
            phi = mp.pi / 2 - amplitude(zm, m)
            dn = mp.re(mp.ellipfun("dn", zm, m=mp.mpf(m)))
            trig, slope = (mp.sin, mp.cos) if sine else (mp.cos, lambda t: -mp.sin(t))
            y = mp.fsum(c * trig((first + 2 * i) * phi) for i, c in enumerate(v))
            dy = -dn * mp.fsum(c * (first + 2 * i) * slope((first + 2 * i) * phi) for i, c in enumerate(v))
            name = "LameS" if sine else "LameC"
            for fn, val in ((name, y), (name + "Prime", dy)):
                if abs(val) > 1e-20:  # symmetry zeros are tested separately
                    add(fn, [nu, j, z, m], val)
h = mp.mpf("0.5")
assert near(lame(False, 1, 0, h)[0], h) and near(lame(False, 1, 1, h)[0], 1 + h) and near(lame(True, 1, 1, h)[0], 1)

# ---------------------------------------------------------------- HYP: pFq regularized, U, Lerch
section("HYP")
mp.mp.dps = 40


def pfq_reg(a, b, z):
    if any(v == int(v) and v <= 0 for v in b if not isinstance(v, complex)):
        zm = mp.mpmathify(z)
        return mp.nsum(
            lambda k: mp.fprod(mp.rf(v, k) for v in a) * mp.fprod(mp.rgamma(v + k) for v in b) * zm**k / mp.factorial(k),
            [0, mp.inf],
            method="d",
        )
    return mp.hyper(a, b, z) * mp.fprod(mp.rgamma(v) for v in b)


for a, b, z in [
    ([1, 1, 1], [2, 2], -1.0), ([1, 1, 1], [2, 2], 0.3), ([0.5, 0.7, 1.2], [1.5, 2.3], 0.99),
    ([0.5, 0.7, 1.2], [1.5, 2.3], -30.0), ([0.5, 0.7, 1.2], [1.5, 2.3], 1.0), ([1, 1, 1, 1], [2, 2, 2], 1.0),
    ([0.5, 0.7, 1.2], [1.5, 2.3], 0.4 + 2j), ([0.5, 1.5], [2.5, 0.7], -40.0), ([0.5, 1.5], [2.5, 0.7], 25.0),
    ([0.5], [1.5, 0.7], -60.0), ([], [1.5, 0.7, 2.2], 100.0), ([], [2.5], -9.0), ([1.3], [2.5], 6.0),
    ([], [], 1.5), ([0.5], [], 0.4), ([0.3, 0.7], [1.2], 0.6), ([-3, 1.5, 2.5], [0.5, 1.7], 4.0),
    ([-3, 1.5, 2.5, 1.1], [0.5], 2.0), ([0.5 + 1j, 0.7], [1.5, 2 - 0.5j], 3.0),
]:
    v = pfq_reg(a, b, z)
    cplx = any(isinstance(x, complex) for x in [*a, *b, z])
    add("HypergeometricPFQRegularized", [a, b, z], mp.mpc(v) if cplx else mp.re(v))
for a, b, z in [([0.5, 1.5], [-2], 0.4), ([1, 1.5], [-1, 0.5], 3.0), ([0.5], [0, -3], -2.0), ([-1], [-3], 2.0), ([2], [-1], 0.7)]:
    add("HypergeometricPFQRegularized", [a, b, z], pfq_reg(a, b, z))
# On the cut: 3F2(1, 1, 1; 2, 2; z) = Li_2(z) / z, with Li_2 from below.
add("HypergeometricPFQRegularized", [[1, 1, 1], [2, 2], 3.0], mp.mpc(mp.conj(mp.polylog(2, mp.mpc(3, 0)))) / 3
    if mp.im(mp.polylog(2, mp.mpc(3, 0))) > 0 else mp.mpc(mp.polylog(2, mp.mpc(3, 0))) / 3)

for a, b, z in [(1.5, 2.0, 3.0), (0.5, 0.5, 0.2), (3.0, 1.0, 10.0), (0.3, -1.5, 5.0), (2.5, 4.0, 60.0), (-2.0, 3.0, 1.5), (0.7, 1.2, 500.0)]:
    add("hyperu", [a, b, z], mp.hyperu(a, b, z), sp.hyperu(a, b, z), 1e-9)
for z, s, a in [(0.5, 2.0, 1.0), (-1.0, 1.5, 0.4), (0.9, 0.5, 2.5), (-3.0, 2.0, 1.5), (0.99, 3.0, 0.2), (0.3, 2.0, -1.5)]:
    add("HurwitzLerchPhi", [z, s, a], mp.re(mp.lerchphi(z, s, a)))
add("HurwitzLerchPhi", [0.5 + 0.5j, 2.0, 1.5], mp.mpc(mp.lerchphi(0.5 + 0.5j, 2, 1.5)))

# ---------------------------------------------------------------- HYPERFACTORIAL
section("HYPERFACTORIAL")
for z in [0, 1, 5, 20, -1, -4, -7, 0.5, 2.5, -0.3, 11.9, 26.5, 1e-9]:
    add("Hyperfactorial", [z], mp.hyperfac(z))
for z in [-1.5, -4.2, 2 + 3j, -3 + 0.5j, 0.1 - 8j]:
    zm = mp.mpmathify(z)
    if isinstance(z, float):  # the limit from above of the cut
        zm = mp.mpc(z, mp.mpf(10) ** -38)
    add("Hyperfactorial", [z], mp.mpc(mp.hyperfac(zm)))

# ---------------------------------------------------------------- HPL
section("HPL")
mp.mp.dps = 22
KERNEL = {0: lambda t: 1 / t, 1: lambda t: 1 / (1 - t), -1: lambda t: 1 / (1 + t)}


def hpl(word, x, corner=None):
    """Nested quadrature along 0 -> x, or 0 -> corner -> x around a singular point."""
    lead = {0: mp.log, 1: lambda t: -mp.log(1 - t), -1: lambda t: mp.log(1 + t)}
    if len(word) == 1:
        return lead[word[0]](x)
    if set(word) == {0}:
        return mp.log(x) ** len(word) / mp.factorial(len(word))

    def inner(t):
        beyond = corner is not None and (mp.re(t) - mp.re(corner)) * mp.re(corner) > 0
        return hpl(word[1:], t, corner if beyond else None)

    pts = [mp.mpf(0), x] if corner is None else [mp.mpf(0), corner, x]
    return mp.quad(lambda t: KERNEL[word[0]](t) * inner(t), pts)


for word, x in [
    ([0, 1], 0.5), ([1, 1], 0.9), ([-1, 0], 0.7), ([1, -1], -0.8), ([0, -1], 1.0), ([1, 0], 0.3),
    ([1, 0], 1.0), ([-1, 1], 1.0), ([0, 1, 0], 0.6), ([0, 1, 1], 0.95), ([1, -1, 0], 0.35), ([-1, 0, 1], 0.8), ([0, 0], 5.0),
]:
    add("HarmonicPolyLog", [word, x], mp.re(hpl(word, mp.mpf(x))))
for word, x in [([0, 1], 0.5 + 1.5j), ([1, 0, -1], -0.4 + 2j), ([-1, 1], 3 - 2j)]:
    add("HarmonicPolyLog", [word, x], mp.mpc(hpl(word, mp.mpmathify(x))))
for word, x, corner in [([0, 1], 2.0, 1 - 0.5j), ([1, 0], 4.0, 1 - 0.5j), ([-1, 1], 3.0, 1 - 0.5j), ([0, -1], -2.5, -1 + 0.5j), ([1, -1], -2.0, -1 + 0.5j)]:
    v = hpl(word, mp.mpf(x), mp.mpmathify(corner)) if not (word[-1] == 1 and x > 1) else None
    if v is None:
        # log(1 - t) from below the cut is the conjugate of mpmath's value on it.
        v = mp.quad(lambda t: KERNEL[word[0]](t) * -mp.log(1 - t), [0, mp.mpmathify(corner), mp.mpf(x)])
    add("HarmonicPolyLog", [word, x], mp.mpc(v))
for x in [-0.5]:
    add("HarmonicPolyLog", [[1, 0], x], mp.mpc(hpl([1, 0], mp.mpf(x))))
z2, z3, z4 = mp.zeta(2), mp.zeta(3), mp.zeta(4)
for word, v in [([0, 1], z2), ([0, 1, 1], z3), ([0, 0, 1], z3), ([0, 0, 1, 1], z4 / 4), ([0, 1, 0, 1], 3 * z4 / 4),
                ([0, 1, 1, 1], z4), ([0, 0, 0, -1], mp.mpf(7) / 8 * z4), ([-1, -1, -1], mp.log(2) ** 3 / 6)]:
    add("HarmonicPolyLog", [word, 1.0], v)
add("HarmonicPolyLog", [[0] * 9 + [1], 0.8], mp.polylog(10, mp.mpf(0.8)))
add("HarmonicPolyLog", [[1] * 6, 0.9], (-mp.log(1 - mp.mpf(0.9))) ** 6 / 720)
for word, x, x0 in [([1, 0], 0.8, 0.2), ([0, -1], 3.0, 2.0), ([-1, 1], 4.0, 1.5)]:
    A = {0: mp.log, 1: lambda t: -mp.log(abs(1 - t)), -1: lambda t: mp.log(1 + t)}[word[1]]
    b0 = mp.mpf(x0)
    add("HarmonicPolyLog", [word, x, x0], mp.quad(lambda t: KERNEL[word[0]](t) * (A(t) - A(b0)), [b0, mp.mpf(x)]))
# ---------------------------------------------------------------- ORTHOPOLY
section("ORTHOPOLY")
import sympy as sy  # noqa: E402

X = sy.Symbol("x")


def coefficients(expr, monic):
    c = sy.Poly(expr, X).all_coeffs()
    return [mp.mpf(sy.Rational(v / c[0] if monic else v).p) / sy.Rational(v / c[0] if monic else v).q for v in c]


for n in [1, 2, 7, 12]:
    for monic in [False, True]:
        for name, poly, args in [
            ("hermite", sy.hermite(n, X), [n]),
            ("hermitenorm", sy.expand(2 ** sy.Rational(-n, 2) * sy.hermite(n, X / sy.sqrt(2))), [n]),
            ("laguerre", sy.laguerre(n, X), [n]),
            ("jacobi", sy.jacobi(n, sy.Rational(1, 2), sy.Rational(3, 4), X), [n, 0.5, 0.75]),
            ("jacobi", sy.jacobi(n, sy.Rational(-3, 4), sy.Rational(5, 2), X), [n, -0.75, 2.5]),
        ]:
            exact = coefficients(poly, monic)
            reference = getattr(sp, name)(*args, monic=monic).coeffs
            assert np.allclose(reference, [float(v) for v in exact], rtol=1e-7, atol=1e-7 * float(max(map(abs, exact))))
            add(name + ".coeffs", [*args, monic], exact)

assert not mismatches, mismatches
out = {
    "versions": {"mpmath": mp.__version__, "scipy": scipy.__version__, "numpy": np.__version__},
    "cases": cases,
}
path = Path(__file__).with_name("spec-1630-ref.json")
path.write_text(json.dumps(out, separators=(",", ":")) + "\n")
print({k: len(v) for k, v in cases.items()})

#!/usr/bin/env python3
"""
Generate pinned differential-test oracle fixtures for MathTS issue #1670
(FN-FIN-1: Finance and actuarial — all 28 rows).

Uses high-precision mpmath (50 decimal digits), SymPy, SciPy, and NumPy
to compute exact/reference values and writes `finance-1670-ref.json`.
"""

import datetime
import json
import math
from pathlib import Path

import mpmath as mp
import numpy as np
import scipy
import scipy.integrate
import scipy.optimize
import scipy.stats
import sympy

mp.mp.dps = 50


def f(x):
    return float(mp.mpf(x))


def pv_mp(rate, nper, pmt, fv=0, when=0):
    r, n, p, F, t = map(mp.mpf, (rate, nper, pmt, fv, when))
    if r == 0:
        return -(F + p * n)
    disc = (1 + r) ** (-n)
    return -(F * disc + p * (1 + r * t) * (1 - disc) / r)


def fv_mp(rate, nper, pmt, pv=0, when=0):
    r, n, p, P, t = map(mp.mpf, (rate, nper, pmt, pv, when))
    if r == 0:
        return -(P + p * n)
    g = (1 + r) ** n
    return -(P * g + p * (1 + r * t) * (g - 1) / r)


def pmt_mp(rate, nper, pv, fv=0, when=0):
    r, n, P, F, t = map(mp.mpf, (rate, nper, pv, fv, when))
    if r == 0:
        return -(P + F) / n
    g = (1 + r) ** n
    return -(P * g + F) / ((1 + r * t) * (g - 1) / r)


def ipmt_mp(rate, per, nper, pv, fv=0, when=0):
    r, k, n, P, F, t = map(mp.mpf, (rate, per, nper, pv, fv, when))
    if r == 0 or (t == 1 and k == 1):
        return mp.mpf(0)
    p = pmt_mp(r, n, P, F, t)
    if t == 0:
        return fv_mp(r, k - 1, p, P, 0) * r
    return fv_mp(r, k - 2, p, P + p, 0) * r


def ppmt_mp(rate, per, nper, pv, fv=0, when=0):
    return pmt_mp(rate, nper, pv, fv, when) - ipmt_mp(rate, per, nper, pv, fv, when)


def nper_mp(rate, pmt, pv, fv=0, when=0):
    r, p, P, F, t = map(mp.mpf, (rate, pmt, pv, fv, when))
    if r == 0:
        return -(P + F) / p
    num = p * (1 + r * t) - F * r
    den = p * (1 + r * t) + P * r
    return mp.log(num / den) / mp.log(1 + r)


def rate_mp(nper, pmt, pv, fv=0, when=0, guess=0.1):
    n, p, P, F, t = map(mp.mpf, (nper, pmt, pv, fv, when))

    def obj(r):
        if r == 0:
            return P + p * n + F
        g = (1 + r) ** n
        return P * g + p * (1 + r * t) * (g - 1) / r + F

    return mp.findroot(obj, mp.mpf(guess))


def cumint_mp(rate, nper, pv, start, end, when=0):
    return mp.fsum(ipmt_mp(rate, k, nper, pv, 0, when) for k in range(start, end + 1))


def cumprn_mp(rate, nper, pv, start, end, when=0):
    return mp.fsum(ppmt_mp(rate, k, nper, pv, 0, when) for k in range(start, end + 1))


def npv_mp(rate, vals):
    r = mp.mpf(rate)
    return mp.fsum(mp.mpf(v) / ((1 + r) ** (i + 1)) for i, v in enumerate(vals))


def fvc_mp(rate, vals):
    r = mp.mpf(rate)
    n = len(vals)
    return mp.fsum(mp.mpf(v) * ((1 + r) ** (n - 1 - i)) for i, v in enumerate(vals))


def fvadj_mp(princ, sched):
    acc = mp.mpf(princ)
    for r in sched:
        acc *= 1 + mp.mpf(r)
    return acc


def irr_mp(vals, guess=0.1):
    def obj(r):
        return mp.fsum(mp.mpf(v) / ((1 + r) ** i) for i, v in enumerate(vals))

    return mp.findroot(obj, mp.mpf(guess))


def mirr_mp(vals, fin, reinv):
    rf, rr = mp.mpf(fin), mp.mpf(reinv)
    n = len(vals)
    pv_neg = mp.fsum(mp.mpf(v) / ((1 + rf) ** i) for i, v in enumerate(vals) if v < 0)
    fv_pos = mp.fsum(mp.mpf(v) * ((1 + rr) ** (n - 1 - i)) for i, v in enumerate(vals) if v > 0)
    return (-fv_pos / pv_neg) ** (mp.mpf(1) / (n - 1)) - 1


def bs_european(opt_type, S, K, T, r, sigma, q=0.0):
    sqrtT = math.sqrt(T)
    d1 = (math.log(S / K) + (r - q + 0.5 * sigma * sigma) * T) / (sigma * sqrtT)
    d2 = d1 - sigma * sqrtT
    df_r = math.exp(-r * T)
    df_q = math.exp(-q * T)
    phi_d1 = scipy.stats.norm.pdf(d1)
    gamma = df_q * phi_d1 / (S * sigma * sqrtT)
    vega = S * df_q * phi_d1 * sqrtT
    if opt_type == "Call":
        nd1 = scipy.stats.norm.cdf(d1)
        nd2 = scipy.stats.norm.cdf(d2)
        val = S * df_q * nd1 - K * df_r * nd2
        delta = df_q * nd1
        theta = -S * df_q * phi_d1 * sigma / (2 * sqrtT) - r * K * df_r * nd2 + q * S * df_q * nd1
        rho = K * T * df_r * nd2
    else:
        nnd1 = scipy.stats.norm.cdf(-d1)
        nnd2 = scipy.stats.norm.cdf(-d2)
        val = K * df_r * nnd2 - S * df_q * nnd1
        delta = -df_q * nnd1
        theta = -S * df_q * phi_d1 * sigma / (2 * sqrtT) + r * K * df_r * nnd2 - q * S * df_q * nnd1
        rho = -K * T * df_r * nnd2
    return {
        "value": float(val),
        "delta": float(delta),
        "gamma": float(gamma),
        "theta": float(theta),
        "vega": float(vega),
        "rho": float(rho),
    }


def crr_american(opt_type, S, K, T, r, sigma, q=0.0, steps=200):
    dt = T / steps
    u = math.exp(sigma * math.sqrt(dt))
    d = 1.0 / u
    disc = math.exp(-r * dt)
    p = (math.exp((r - q) * dt) - d) / (u - d)
    vals = [
        max((S * (u ** j) * (d ** (steps - j)) - K) if opt_type == "Call" else (K - S * (u ** j) * (d ** (steps - j))), 0.0)
        for j in range(steps + 1)
    ]
    for i in range(steps - 1, -1, -1):
        for j in range(i + 1):
            cont = disc * (p * vals[j + 1] + (1.0 - p) * vals[j])
            spot = S * (u ** j) * (d ** (i - j))
            exer = max((spot - K) if opt_type == "Call" else (K - spot), 0.0)
            vals[j] = max(cont, exer)
    return float(vals[0])


def bond_mp(face, coupon, maturity, settlement, coupon_interval, y):
    F, c, T_mat, T_set, q, yld = map(mp.mpf, (face, coupon, maturity, settlement, coupon_interval, y))
    T = T_mat - T_set
    yp = yld * q
    cpn = F * c * q
    raw = T / q
    n = int(mp.nint(raw)) if abs(raw - mp.nint(raw)) < mp.mpf("1e-11") else int(mp.ceil(raw))
    t1 = T - (n - 1) * q
    ai = mp.mpf(0) if c == 0 else max(mp.mpf(0), 1 - t1 / q) * cpn
    dirty = mp.mpf(0)
    wt = mp.mpf(0)
    conv = mp.mpf(0)
    for k in range(n):
        tk = t1 + k * q
        cf = cpn + F if k == n - 1 else cpn
        pv_cf = cf * ((1 + yp) ** (-tk / q))
        dirty += pv_cf
        wt += tk * pv_cf
        conv += tk * (tk + q) * pv_cf
    clean = dirty - ai
    mac = wt / dirty
    mod = mac / (1 + yp)
    convexity = conv / (dirty * (1 + yp) ** 2)
    return {
        "cleanPrice": f(clean),
        "dirtyPrice": f(dirty),
        "accruedInterest": f(ai),
        "macaulayDuration": f(mac),
        "modifiedDuration": f(mod),
        "convexity": f(convexity),
    }


def hp_qx(x, A, B, C, D, E, F_p, G, H):
    if x >= 119:
        return 1.0
    t1 = A ** ((x + B) ** C)
    t2 = 0.0 if x == 0 else D * math.exp(-E * (math.log(x / F_p) ** 2))
    t3 = G * (H ** x)
    odds = t1 + t2 + t3
    return min(0.999999, odds / (1.0 + odds))


def build_us_table(gender):
    mp_params = (0.00038, 0.03, 0.14, 0.00145, 4.0, 25.0, 0.000046, 1.0965)
    fp_params = (0.00030, 0.03, 0.14, 0.00050, 4.2, 26.0, 0.000022, 1.1015)
    if gender == "Male":
        qx = [hp_qx(x, *mp_params) for x in range(120)]
    elif gender == "Female":
        qx = [hp_qx(x, *fp_params) for x in range(120)]
    else:
        qm = [hp_qx(x, *mp_params) for x in range(120)]
        qf = [hp_qx(x, *fp_params) for x in range(120)]
        qx = [1.0 if x == 119 else 0.5 * (qm[x] + qf[x]) for x in range(120)]
    l = [100000.0]
    for q in qx:
        l.append(l[-1] * (1.0 - q))
    d = [l[i] - l[i + 1] for i in range(120)]
    L = [l[i] - (0.9 if i == 0 else 0.5) * d[i] for i in range(120)]
    T = [0.0] * 120
    acc = 0.0
    for i in range(119, -1, -1):
        acc += L[i]
        T[i] = acc
    e = [T[i] / l[i] for i in range(120)]
    return {"q": qx, "l": l, "d": d, "L": L, "T": T, "e": e}


def main():
    # Symbolic verification via SymPy for annuity & force of interest integrals
    t_sym = sympy.Symbol("t", positive=True)
    # Continuous annuity: integral_0^10 (100 * exp(-0.05 * t)) dt = 100*(1 - exp(-0.5))/0.05
    # With effective rate r = 0.06, delta = ln(1.06): integral_0^10 (100 * (1.06)**(-t)) dt
    cont_annuity_val = float(sympy.integrate(100 * (sympy.Rational(106, 100) ** (-t_sym)), (t_sym, 0, 10)).evalf(30))
    # Force of interest delta(u) = 0.04 + 0.01*u: TimeValue(1000, delta, 5) = 1000 * exp(integral_0^5 (0.04 + 0.01*u) du)
    force_val = float((1000 * sympy.exp(sympy.integrate(sympy.Rational(4, 100) + sympy.Rational(1, 100) * t_sym, (t_sym, 0, 5)))).evalf(30))
    # Functional continuous annuity: p(u) = 100 * (1 + 0.02 * u) over [0, 5] at r = 0.06, evaluated at t = 0
    func_cont_val = float(
        sympy.integrate(100 * (1 + sympy.Rational(2, 100) * t_sym) * (sympy.Rational(106, 100) ** (-t_sym)), (t_sym, 0, 5)).evalf(30)
    )

    # Gompertz-Makeham exact scipy.integrate.quad life expectancy
    A_gm, B_gm, c_gm = 0.00022, 2.7e-6, 1.124
    ln_c = math.log(c_gm)

    def gm_cond_surv(x, t):
        return math.exp(-(A_gm * t + (B_gm / ln_c) * (c_gm ** x) * math.expm1(t * ln_c)))

    gm_e40, _ = scipy.integrate.quad(lambda t: gm_cond_surv(40, t), 0, 150, epsabs=1e-13, epsrel=1e-13)
    gm_e65, _ = scipy.integrate.quad(lambda t: gm_cond_surv(65, t), 0, 150, epsabs=1e-13, epsrel=1e-13)

    us_male = build_us_table("Male")
    us_female = build_us_table("Female")
    us_total = build_us_table("Total")

    fixtures = {
        "versions": {
            "scipy": scipy.__version__,
            "sympy": sympy.__version__,
            "mpmath": mp.__version__,
            "numpy": np.__version__,
        },
        "pv": {
            "standard": f(pv_mp(mp.mpf("0.05") / 12, 120, -100, 0, 0)),
            "due": f(pv_mp(mp.mpf("0.05") / 12, 120, -100, 0, 1)),
            "withFv": f(pv_mp(mp.mpf("0.06") / 12, 60, -200, -5000, 0)),
            "zeroRate": f(pv_mp(0, 60, -100, -1000, 0)),
            "tinyRate": f(pv_mp(mp.mpf("1e-12"), 120, -100, -500, 0)),
            "negRate": f(pv_mp(mp.mpf("-0.02"), 10, -100, 0, 0)),
        },
        "fv": {
            "standard": f(fv_mp(mp.mpf("0.05") / 12, 120, -100, -100, 0)),
            "due": f(fv_mp(mp.mpf("0.05") / 12, 120, -100, -100, 1)),
            "zeroRate": f(fv_mp(0, 60, -100, -1000, 0)),
            "tinyRate": f(fv_mp(mp.mpf("1e-12"), 120, -100, -500, 0)),
            "negRate": f(fv_mp(mp.mpf("-0.01"), 24, -100, -1000, 0)),
        },
        "pmt": {
            "mathcadLoan": f(pmt_mp(mp.mpf("0.06") / 12, 60, 10000, 0, 0)),
            "mortgage30y": f(pmt_mp(mp.mpf("0.075") / 12, 360, 200000, 0, 0)),
            "due": f(pmt_mp(mp.mpf("0.06") / 12, 60, 10000, 0, 1)),
            "withBalloon": f(pmt_mp(mp.mpf("0.06") / 12, 60, 10000, -2000, 0)),
            "zeroRate": f(pmt_mp(0, 60, 10000, 0, 0)),
            "tinyRate": f(pmt_mp(mp.mpf("1e-12"), 60, 10000, 0, 0)),
            "largeNper": f(pmt_mp(mp.mpf("0.05"), 5000, 100000, 0, 0)),
        },
        "ipmt": {
            "loanP1": f(ipmt_mp(mp.mpf("0.06") / 12, 1, 60, 10000, 0, 0)),
            "loanP36": f(ipmt_mp(mp.mpf("0.06") / 12, 36, 60, 10000, 0, 0)),
            "loanP60": f(ipmt_mp(mp.mpf("0.06") / 12, 60, 60, 10000, 0, 0)),
            "dueP1": f(ipmt_mp(mp.mpf("0.06") / 12, 1, 60, 10000, 0, 1)),
            "dueP2": f(ipmt_mp(mp.mpf("0.06") / 12, 2, 60, 10000, 0, 1)),
            "dueP36": f(ipmt_mp(mp.mpf("0.06") / 12, 36, 60, 10000, 0, 1)),
            "withFv": f(ipmt_mp(mp.mpf("0.06") / 12, 12, 60, 10000, -2000, 0)),
        },
        "ppmt": {
            "loanP1": f(ppmt_mp(mp.mpf("0.06") / 12, 1, 60, 10000, 0, 0)),
            "loanP36": f(ppmt_mp(mp.mpf("0.06") / 12, 36, 60, 10000, 0, 0)),
            "loanP60": f(ppmt_mp(mp.mpf("0.06") / 12, 60, 60, 10000, 0, 0)),
            "dueP1": f(ppmt_mp(mp.mpf("0.06") / 12, 1, 60, 10000, 0, 1)),
            "dueP2": f(ppmt_mp(mp.mpf("0.06") / 12, 2, 60, 10000, 0, 1)),
            "dueP36": f(ppmt_mp(mp.mpf("0.06") / 12, 36, 60, 10000, 0, 1)),
        },
        "nper": {
            "standard": f(nper_mp(mp.mpf("0.07") / 12, -150, 8000, 0, 0)),
            "due": f(nper_mp(mp.mpf("0.07") / 12, -150, 8000, 0, 1)),
            "withFv": f(nper_mp(mp.mpf("0.06") / 12, -200, -1000, 20000, 0)),
            "zeroRate": f(nper_mp(0, -150, 8000, 0, 0)),
            "tinyRate": f(nper_mp(mp.mpf("1e-12"), -150, 8000, 0, 0)),
        },
        "rate": {
            "mathcadLoan": f(rate_mp(60, pmt_mp(mp.mpf("0.06") / 12, 60, 10000), 10000, 0, 0, 0.01)),
            "due": f(rate_mp(60, pmt_mp(mp.mpf("0.06") / 12, 60, 10000, 0, 1), 10000, 0, 1, 0.01)),
            "withBalloon": f(rate_mp(48, -200, 10000, -2500, 0, 0.01)),
            "negRate": f(rate_mp(10, -80, 1000, 0, 0, -0.05)),
            "lumpSum": f((mp.mpf(2000) / mp.mpf(1000)) ** (mp.mpf(1) / 10) - 1),
        },
        "cumint": {
            "fullLoan": f(cumint_mp(mp.mpf("0.06") / 12, 60, 10000, 1, 60, 0)),
            "firstYear": f(cumint_mp(mp.mpf("0.06") / 12, 60, 10000, 1, 12, 0)),
            "year2": f(cumint_mp(mp.mpf("0.06") / 12, 60, 10000, 13, 24, 0)),
            "dueFull": f(cumint_mp(mp.mpf("0.06") / 12, 60, 10000, 1, 60, 1)),
            "dueP2to12": f(cumint_mp(mp.mpf("0.06") / 12, 60, 10000, 2, 12, 1)),
        },
        "cumprn": {
            "fullLoan": f(cumprn_mp(mp.mpf("0.06") / 12, 60, 10000, 1, 60, 0)),
            "firstYear": f(cumprn_mp(mp.mpf("0.06") / 12, 60, 10000, 1, 12, 0)),
            "year2": f(cumprn_mp(mp.mpf("0.06") / 12, 60, 10000, 13, 24, 0)),
            "dueFull": f(cumprn_mp(mp.mpf("0.06") / 12, 60, 10000, 1, 60, 1)),
            "dueP2to12": f(cumprn_mp(mp.mpf("0.06") / 12, 60, 10000, 2, 12, 1)),
        },
        "cnper": {
            "double7pct": f(mp.log(2) / mp.log(mp.mpf("1.07"))),
            "tinyGrowth": f(mp.log(mp.mpf("1000.0009765625") / mp.mpf("1000")) / mp.log(mp.mpf("1.05"))),
            "negRate": f(mp.log(mp.mpf("0.5")) / mp.log(mp.mpf("0.95"))),
        },
        "crate": {
            "double10y": f(mp.mpf(2) ** (mp.mpf(1) / 10) - 1),
            "tinyGrowth": f((mp.mpf("1000.0009765625") / mp.mpf("1000")) ** (mp.mpf(1) / 5) - 1),
            "shrink": f(mp.mpf("0.5") ** (mp.mpf(1) / 8) - 1),
        },
        "npv": {
            "standard": f(npv_mp(mp.mpf("0.1"), [-1000, 500, 600, 400])),
            "positive": f(npv_mp(mp.mpf("0.08"), [100, 200, 300, 400])),
            "zeroRate": 500.0,
        },
        "fvc": {
            "uniform": f(fvc_mp(mp.mpf("0.05"), [100, 100, 100])),
            "mixed": f(fvc_mp(mp.mpf("0.08"), [500, -200, 300, 400])),
        },
        "fvadj": {
            "standard": f(fvadj_mp(1000, ["0.05", "0.06", "0.04"])),
            "mixed": f(fvadj_mp(2500, ["-0.02", "0.08", "0.03", "-0.01"])),
            "tinyMany": f(mp.mpf(1000) * (1 + mp.mpf("1e-9")) ** 100),
        },
        "irr": {
            "standard": f(irr_mp([-1000, 400, 400, 400], 0.1)),
            "irregular": f(irr_mp([-100, 39, 59, 55, 20], 0.2)),
            "negative": f(irr_mp([-1000, 200, 200, 200], -0.2)),
            "high": f(irr_mp([-100, 300, 400], 2.0)),
        },
        "mirr": {
            "excelExample": f(mirr_mp([-120000, 39000, 30000, 21000, 37000, 46000], "0.1", "0.12")),
            "multiNeg": f(mirr_mp([-1000, 500, -300, 800, 600], "0.08", "0.05")),
        },
        "eff": {
            "monthly6": f((1 + mp.mpf("0.06") / 12) ** 12 - 1),
            "quarterly8": f((1 + mp.mpf("0.08") / 4) ** 4 - 1),
            "daily5": f((1 + mp.mpf("0.05") / 365) ** 365 - 1),
            "tiny": f((1 + mp.mpf("1e-10") / 12) ** 12 - 1),
            "continuous6": f(mp.expm1(mp.mpf("0.06"))),
        },
        "nom": {
            "monthlyFromEff": f(12 * ((1 + mp.mpf("0.06167781186449828")) ** (mp.mpf(1) / 12) - 1)),
            "quarterlyFromEff": f(4 * ((1 + mp.mpf("0.08243216")) ** (mp.mpf(1) / 4) - 1)),
            "tiny": f(12 * ((1 + mp.mpf("1e-10")) ** (mp.mpf(1) / 12) - 1)),
            "continuous": f(mp.log1p(mp.expm1(mp.mpf("0.06")))),
        },
        "EffectiveInterest": {
            "monthly": f((1 + mp.mpf("0.06") / 12) ** 12 - 1),
            "fiveYear": f((1 + mp.mpf("0.06") * 5) ** (mp.mpf(1) / 5) - 1),
            "continuous": f(mp.expm1(mp.mpf("0.06"))),
            "cagr": f((mp.mpf("1.05") * mp.mpf("1.10") * mp.mpf("1.08")) ** (mp.mpf(1) / 3) - 1),
        },
        "TimeValue": {
            "lumpSum5y": f(100 * mp.mpf("1.06") ** 5),
            "annuityPV": f(mp.fsum(1000 / (mp.mpf("1.06") ** k) for k in range(1, 11))),
            "annuityFV": f(mp.fsum(1000 * (mp.mpf("1.06") ** (10 - k)) for k in range(1, 11))),
            "annuityMid25": f(mp.fsum(100 * (mp.mpf("1.08") ** (mp.mpf("2.5") - k)) for k in range(1, 6))),
            "annuitySemiannual": f(mp.fsum(500 / (mp.mpf("1.06") ** (mp.mpf(k) / 2)) for k in range(1, 21))),
            "annuityPerpetuity": f(100 / (mp.mpf("1.05") ** mp.mpf("0.5") - 1)),
            "annuityDuePV": f(mp.fsum(1000 / (mp.mpf("1.06") ** k) for k in range(0, 10))),
            "annuityDueDelayed": f(mp.fsum(1000 * ((1 + mp.mpf("0.08") / 4) ** (4 * (-5 - k))) for k in range(0, 7))),
            "annuityDuePerpetuityHalf": f(1 / (1 - mp.mpf("1.05") ** (mp.mpf("-0.5")))),
            "continuousAnnuity": cont_annuity_val,
            "functionalContinuous": func_cont_val,
            "forceOfInterest": force_val,
            "cashflowSchedule": f(mp.mpf(-1000) + mp.mpf(600) / mp.mpf("1.08") + mp.mpf(600) / (mp.mpf("1.08") ** 2)),
            "rateSchedule": f(1000 * mp.mpf("1.04") * mp.mpf("1.05") * mp.mpf("1.06")),
        },
        "FinancialBond": {
            "annual30y": bond_mp(1000, "0.0575", 30, 0, 1, "0.06"),
            "semiannualBetweenCoupons": bond_mp(1000, "0.0575", 10, mp.mpf(9) / 12, mp.mpf("0.5"), "0.05"),
            "zeroCoupon5y": bond_mp(1000, 0, 5, 0, 1, "0.04"),
            "consol": {
                "price": f(mp.mpf(1000) * mp.mpf("0.05") / mp.mpf("0.04")),
                "modifiedDuration": f(mp.mpf(1) / mp.mpf("0.04")),
                "convexity": f(mp.mpf(2) / (mp.mpf("0.04") ** 2)),
            },
        },
        "FinancialDerivative": {
            "euroCallATM": bs_european("Call", 100.0, 100.0, 1.0, 0.05, 0.20, 0.0),
            "euroPutATM": bs_european("Put", 100.0, 100.0, 1.0, 0.05, 0.20, 0.0),
            "euroCallDiv": bs_european("Call", 110.0, 100.0, 0.5, 0.04, 0.25, 0.02),
            "euroPutDiv": bs_european("Put", 90.0, 100.0, 0.5, 0.04, 0.25, 0.02),
            "americanPut200": crr_american("Put", 100.0, 105.0, 1.0, 0.05, 0.25, 0.0, 200),
            "americanCallDiv200": crr_american("Call", 105.0, 100.0, 1.0, 0.05, 0.25, 0.06, 200),
            "digitalCall": float(
                math.exp(-0.05) * scipy.stats.norm.cdf((math.log(100.0 / 100.0) + (0.05 - 0.5 * 0.04)) / 0.2)
            ),
        },
        "DayCount": {
            "actActLeap": (datetime.date(2024, 7, 1) - datetime.date(2024, 1, 1)).days / 366.0,
            "actActSpan": (
                (datetime.date(2025, 1, 1) - datetime.date(2024, 7, 1)).days / 366.0
                + (datetime.date(2025, 7, 1) - datetime.date(2025, 1, 1)).days / 365.0
            ),
            "act360": (datetime.date(2024, 7, 1) - datetime.date(2024, 1, 1)).days / 360.0,
            "act365": (datetime.date(2024, 7, 1) - datetime.date(2024, 1, 1)).days / 365.0,
        },
        "MortalityData": {
            "usMale65": {
                "q": us_male["q"][65],
                "l": us_male["l"][65],
                "d": us_male["d"][65],
                "e": us_male["e"][65],
                "deathRate": us_male["d"][65] / us_male["L"][65],
                "survTo80": us_male["l"][80] / us_male["l"][65],
            },
            "usFemale65": {
                "q": us_female["q"][65],
                "l": us_female["l"][65],
                "e": us_female["e"][65],
            },
            "usTotal0": {
                "q": us_total["q"][0],
                "e": us_total["e"][0],
            },
            "gm40": {
                "mu": A_gm + B_gm * (c_gm ** 40),
                "p1": gm_cond_surv(40, 1.0),
                "p20": gm_cond_surv(40, 20.0),
                "e": gm_e40,
            },
            "gm65": {
                "mu": A_gm + B_gm * (c_gm ** 65),
                "p10": gm_cond_surv(65, 10.0),
                "e": gm_e65,
            },
        },
    }

    out_path = Path(__file__).with_name("finance-1670-ref.json")
    out_path.write_text(json.dumps(fixtures, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path}")


if __name__ == "__main__":
    main()

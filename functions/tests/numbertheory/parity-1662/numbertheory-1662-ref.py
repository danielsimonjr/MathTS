#!/usr/bin/env python3
"""
Oracle reference fixture generator for Issue #1662 (FN-NT-1: Number theory).

Generates `numbertheory-1662-ref.json` using SymPy 1.14.0 and mpmath 1.3.0.
No live Python is executed at test time; Vitest tests load the pinned JSON fixture.
"""
from __future__ import annotations

import json
import math
from fractions import Fraction
from pathlib import Path

import mpmath
import sympy
from sympy.ntheory.residue_ntheory import is_primitive_root

mpmath.mp.dps = 40


def compute_tau(limit: int) -> list[int]:
    """Compute exact Ramanujan tau(0..limit) via Jacobi's identity Delta = q * (sum (-1)^k (2k+1) q^(k(k+1)/2))^8."""
    s = [0] * limit
    k = 0
    while True:
        e = k * (k + 1) // 2
        if e >= limit:
            break
        s[e] = ((-1) ** k) * (2 * k + 1)
        k += 1

    def mul(a: list[int], b: list[int]) -> list[int]:
        c = [0] * limit
        for i, ai in enumerate(a):
            if ai == 0:
                continue
            for j in range(limit - i):
                c[i + j] += ai * b[j]
        return c

    s2 = mul(s, s)
    s4 = mul(s2, s2)
    s8 = mul(s4, s4)
    return [0] + s8


def ramanujan_tau_L_mp(s: mpmath.mpc, tau: list[int]) -> mpmath.mpc:
    """High-precision Lavrik formula for L_tau(s)."""
    twopi = 2 * mpmath.pi
    total = mpmath.mpc(0)
    for n in range(1, min(len(tau), 80)):
        x = twopi * n
        t1 = mpmath.power(x, -s) * mpmath.gammainc(s, x)
        t2 = mpmath.power(x, -(12 - s)) * mpmath.gammainc(12 - s, x)
        total += tau[n] * (t1 + t2)
    return mpmath.power(twopi, s) / mpmath.gamma(s) * total


def partitions_q_table(max_n: int) -> list[int]:
    """Exact distinct partitions q(0..max_n) via prod_{k=1..max_n} (1 + x^k)."""
    dp = [0] * (max_n + 1)
    dp[0] = 1
    for k in range(1, max_n + 1):
        for i in range(max_n, k - 1, -1):
            dp[i] += dp[i - k]
    return dp


def squares_r_table(d: int, max_n: int) -> list[int]:
    """Exact r_d(0..max_n) via theta_3(q)^d."""
    theta = [0] * (max_n + 1)
    theta[0] = 1
    k = 1
    while k * k <= max_n:
        theta[k * k] = 2
        k += 1

    def mul(a: list[int], b: list[int]) -> list[int]:
        c = [0] * (max_n + 1)
        for i, ai in enumerate(a):
            if ai == 0:
                continue
            for j in range(max_n + 1 - i):
                c[i + j] += ai * b[j]
        return c

    res = [0] * (max_n + 1)
    res[0] = 1
    base = theta
    exp = d
    while exp > 0:
        if exp & 1:
            res = mul(res, base)
        exp >>= 1
        if exp > 0:
            base = mul(base, base)
    return res


def dirichlet_L_mp(k: int, chi_vals: list[complex], s: mpmath.mpc) -> mpmath.mpc:
    """High-precision Dirichlet L(s, chi) via Hurwitz zeta (or digamma at s=1)."""
    if s == 1:
        # Non-principal: -1/k * sum chi(a) * psi(a/k)
        total = mpmath.mpc(0)
        for a in range(1, k + 1):
            c = chi_vals[a % k]
            if c != 0:
                total += mpmath.mpc(c.real, c.imag) * mpmath.psi(0, mpmath.mpf(a) / k)
        return -total / k
    total = mpmath.mpc(0)
    for a in range(1, k + 1):
        c = chi_vals[a % k]
        if c != 0:
            total += mpmath.mpc(c.real, c.imag) * mpmath.hurwitz(s, mpmath.mpf(a) / k)
    return mpmath.power(k, -s) * total


def main() -> None:
    tau = compute_tau(80)

    # 1. Primes list
    primes_cases = {str(n): list(sympy.primerange(2, n + 1)) for n in [0, 1, 2, 10, 30, 100, 200]}

    # 2. isPrimitiveRoot cases
    prim_root_cases = []
    for a, p in [
        (1, 2), (2, 3), (3, 4), (1, 4), (-1, 4), (2, 5), (3, 5), (4, 5),
        (3, 7), (5, 7), (2, 7), (3, 8), (5, 8), (2, 9), (5, 9), (4, 9),
        (3, 14), (5, 14), (2, 11), (6, 11), (3, 11), (2, 13), (5, 15), (7, 18), (2, 25),
    ]:
        expected = False if math.gcd(a, p) != 1 else bool(is_primitive_root(a, p))
        prim_root_cases.append({"a": a, "n": p, "expected": expected})

    # 3. gcdExtended & quotientRemainder & rem
    gcd_ext_cases = []
    for a, b in [(12, 18), (240, 46), (-12, 18), (12, -18), (-12, -18), (0, 5), (5, 0), (0, 0), (17, 31)]:
        u, v, g = sympy.gcdex(a, b)
        gcd_ext_cases.append({"a": a, "b": b, "gcd": int(g), "u": int(u), "v": int(v)})

    qr_cases = []
    for m, n in [(17, 5), (-17, 5), (17, -5), (-17, -5), (0, 7), (15, 5), (-15, 5)]:
        q, r = divmod(m, n)
        qr_cases.append({"m": m, "n": n, "q": q, "r": r})

    rem_cases = []
    for x, y in [(5, 3), (-5, 3), (5, -3), (-5, -3), (6, 3), (-6, 3), (5.5, 2.0), (-5.5, 2.0)]:
        r = math.fmod(x, y)
        if r == 0.0:
            r = 0.0
        rem_cases.append({"x": x, "y": y, "expected": r})

    # 4. factorIntegerPower
    fip_cases = []
    for n in [1, 2, 4, 8, 9, 16, 27, 36, 63, 64, 81, 100, 125, 256, 729, 1024]:
        pp = sympy.perfect_power(n)
        if pp:
            fip_cases.append({"n": n, "base": int(pp[0]), "exp": int(pp[1])})
        else:
            fip_cases.append({"n": n, "base": n, "exp": 1})

    # 5. PartitionsQ
    pq = partitions_q_table(200)
    partitions_q_cases = {str(n): pq[n] for n in list(range(26)) + [50, 100, 200]}

    # 6. SquaresR
    squares_r_cases = {}
    for d in [1, 2, 3, 4, 5, 6, 7, 8]:
        tbl = squares_r_table(d, 25)
        squares_r_cases[str(d)] = tbl

    # 7. RiemannR via mpmath.riemannr
    riemann_r_cases = []
    for x in [0.5, 1.0, 2.0, 5.0, 10.0, 50.0, 100.0, 1000.0, 1e6, 1e9]:
        riemann_r_cases.append({"x": x, "expected": float(mpmath.riemannr(mpmath.mpf(x)))})

    # 8. RamanujanTau, RamanujanTauL, RamanujanTauTheta, RamanujanTauZ
    ramanujan_tau_cases = tau[1:31]
    ramanujan_tau_L_real = []
    for s in [14.0, 13.0, 12.0, 7.0, 6.0, 5.0, 2.0, 0.5]:
        val = ramanujan_tau_L_mp(mpmath.mpc(s), tau)
        ramanujan_tau_L_real.append({"s": s, "expected": float(mpmath.re(val))})

    ramanujan_tau_crit = []
    for t in [0.0, 1.0, 5.0, 9.222379399921102, 14.359, 20.0]:
        tm = mpmath.mpf(repr(t))
        sm = mpmath.mpc(6, tm)
        lv = ramanujan_tau_L_mp(sm, tau)
        th = mpmath.im(mpmath.loggamma(sm)) - tm * mpmath.log(2 * mpmath.pi)
        zv = mpmath.re(mpmath.exp(1j * th) * lv)
        ramanujan_tau_crit.append({
            "t": t,
            "L_re": float(mpmath.re(lv)),
            "L_im": float(mpmath.im(lv)),
            "theta": float(th),
            "Z": float(zv),
        })

    # 9. DirichletL reference values for canonical characters
    # k=1 j=1: chi(n)=1 (Riemann zeta)
    # k=3 j=2: chi(1)=1, chi(2)=-1, chi(0)=0
    # k=4 j=2: chi(1)=1, chi(3)=-1, chi(even)=0
    # k=5 j=2: chi(1)=1, chi(2)=i, chi(3)=-i, chi(4)=-1, chi(0)=0
    # k=5 j=3: chi(1)=1, chi(2)=-1, chi(3)=-1, chi(4)=1, chi(0)=0
    dirichlet_specs = [
        (1, 1, [1]),
        (3, 2, [0, 1, -1]),
        (4, 2, [0, 1, 0, -1]),
        (5, 2, [0, 1, 1j, -1j, -1]),
        (5, 3, [0, 1, -1, -1, 1]),
    ]
    dirichlet_L_cases = []
    for k, j, chi in dirichlet_specs:
        s_list = [2.0, 3.0, 0.5, 0.0, -1.0, -2.0]
        if j > 1:
            s_list = [1.0] + s_list
        for sr in s_list:
            v = dirichlet_L_mp(k, chi, mpmath.mpc(sr))
            dirichlet_L_cases.append({
                "k": k, "j": j, "sr": sr, "si": 0.0,
                "re": float(mpmath.re(v)), "im": float(mpmath.im(v)),
            })
        # Also complex point s = 0.5 + 3j and 2 + 1.5j
        for sr, si in [(0.5, 3.0), (2.0, 1.5)]:
            v = dirichlet_L_mp(k, chi, mpmath.mpc(sr, si))
            dirichlet_L_cases.append({
                "k": k, "j": j, "sr": sr, "si": si,
                "re": float(mpmath.re(v)), "im": float(mpmath.im(v)),
            })

    # 10. Thue-Morse & Rudin-Shapiro (0..31)
    thue_morse = [bin(n).count("1") % 2 for n in range(32)]
    rudin_shapiro = [1 if bin(n & (n >> 1)).count("1") % 2 == 0 else -1 for n in range(32)]

    # 11. Continued fraction reconstructions
    cf_cases = []
    for terms in [[0, 1, 3], [3, 7, 15, 1], [-2, 1, 2, 3], [1, 1, 1, 1, 1, 1, 1]]:
        frac = sympy.ntheory.continued_fraction_reduce(terms)
        cf_cases.append({"terms": terms, "num": int(frac.p), "den": int(frac.q)})

    # 12. Real quadratic regulators (high precision)
    regulators = []
    for D, u, v, den in [
        (2, 1, 1, 1), (3, 2, 1, 1), (5, 1, 1, 2), (6, 5, 2, 1),
        (7, 8, 3, 1), (10, 3, 1, 1), (13, 3, 1, 2), (21, 5, 1, 2),
    ]:
        eps = (mpmath.mpf(u) + mpmath.mpf(v) * mpmath.sqrt(D)) / den
        regulators.append({"D": D, "u": u, "v": v, "den": den, "regulator": float(mpmath.log(eps))})

    data = {
        "meta": {
            "generator": "functions/tests/numbertheory/parity-1662/numbertheory-1662-ref.py",
            "sympy": sympy.__version__,
            "mpmath": mpmath.__version__,
        },
        "primes": primes_cases,
        "isPrimitiveRoot": prim_root_cases,
        "gcdExtended": gcd_ext_cases,
        "quotientRemainder": qr_cases,
        "rem": rem_cases,
        "factorIntegerPower": fip_cases,
        "partitionsQ": partitions_q_cases,
        "squaresR": squares_r_cases,
        "riemannR": riemann_r_cases,
        "ramanujanTau": ramanujan_tau_cases,
        "ramanujanTauLReal": ramanujan_tau_L_real,
        "ramanujanTauCrit": ramanujan_tau_crit,
        "dirichletL": dirichlet_L_cases,
        "thueMorse": thue_morse,
        "rudinShapiro": rudin_shapiro,
        "fromContinuedFraction": cf_cases,
        "quadraticRegulators": regulators,
    }

    out_path = Path(__file__).with_name("numbertheory-1662-ref.json")
    out_path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({len(json.dumps(data))} bytes)")


if __name__ == "__main__":
    main()

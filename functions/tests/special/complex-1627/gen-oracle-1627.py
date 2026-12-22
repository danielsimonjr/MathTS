#!/usr/bin/env python3
"""
Differential oracle generator for GitHub issue #1627 (FN-SPEC-1: Special functions:
complex and extended domains).

Generates `oracle-1627-ref.json` pinned to SciPy 1.18.1, mpmath 1.3.0, SymPy 1.14.0,
and NumPy 2.5.5. Tests read the checked-in JSON fixture directly (no live Python at
test time).

Re-run from repository root:
    python3 functions/tests/special/complex-1627/gen-oracle-1627.py
"""
from __future__ import annotations

import json
import math
from pathlib import Path
import mpmath as mp
import numpy as np
import scipy
import scipy.special as sp
import sympy

mp.mp.dps = 40


def cx(val) -> list[float]:
    c = complex(val)
    return [float(c.real), float(c.imag)]


def flt(val) -> float:
    return float(val)


def main() -> None:
    out: dict = {
        "versions": {
            "scipy": scipy.__version__,
            "mpmath": mp.__version__,
            "sympy": sympy.__version__,
            "numpy": np.__version__,
        }
    }

    # 1. Faddeeva wofz & complex erf / erfc / erfi / erfcx / dawson / fresnel
    z_erf_pts = [
        [0.0, 0.0],
        [0.5, 0.0],
        [-1.2, 0.0],
        [0.0, 1.5],
        [0.0, -2.5],
        [1.0, 1.0],
        [-1.0, 1.0],
        [1.0, -1.0],
        [-1.0, -1.0],
        [0.3, 2.7],
        [-2.3, 0.4],
        [2.5, -1.5],
        [4.0, 3.0],
        [-3.5, -2.5],
        [0.05, 0.05],
        [6.0, 0.5],
    ]
    out["faddeeva"] = []
    for zr, zi in z_erf_pts:
        z = complex(zr, zi)
        mz = mp.mpc(zr, zi)
        fc, fs = mp.fresnelc(mz), mp.fresnels(mz)
        out["faddeeva"].append(
            {
                "z": [zr, zi],
                "wofz": cx(sp.wofz(z)),
                "erf": cx(mp.erf(mz)),
                "erfc": cx(mp.erfc(mz)),
                "erfi": cx(mp.erfi(mz)),
                "erfcx": cx(sp.erfcx(z)),
                "dawson": cx(sp.dawsn(z)),
                "fresnelC": cx(fc),
                "fresnelS": cx(fs),
            }
        )

    # 2. Complex & scaled Bessel J, Y, I, K + J0/J1/Y0/Y1
    bessel_pts = [
        (0.0, [1.0, 1.0]),
        (1.0, [1.0, 1.0]),
        (2.0, [2.0, -1.5]),
        (0.5, [-1.0, 0.0]),
        (0.5, [1.5, 2.0]),
        (-0.5, [1.5, -1.0]),
        (1.5, [-2.0, 1.5]),
        (-1.5, [0.5, 0.8]),
        (2.3, [3.0, -2.0]),
        (0.0, [10.0, 5.0]),
        (3.0, [12.0, -4.0]),
        (1.0, [-3.0, -2.0]),
    ]
    out["besselComplex"] = []
    for nu, (zr, zi) in bessel_pts:
        z = complex(zr, zi)
        out["besselComplex"].append(
            {
                "nu": nu,
                "z": [zr, zi],
                "J": cx(sp.jv(nu, z)),
                "Y": cx(sp.yv(nu, z)),
                "I": cx(sp.iv(nu, z)),
                "K": cx(sp.kv(nu, z)),
                "Je": cx(sp.jve(nu, z)),
                "Ye": cx(sp.yve(nu, z)),
                "Ie": cx(sp.ive(nu, z)),
                "Ke": cx(sp.kve(nu, z)),
            }
        )

    bessel_real_scaled = [
        (0.0, 0.5),
        (0.0, 10.0),
        (1.0, 5.0),
        (2.5, 15.0),
        (0.5, 40.0),
        (3.0, 100.0),
        (5.0, 200.0),
    ]
    out["besselRealScaled"] = []
    for nu, x in bessel_real_scaled:
        out["besselRealScaled"].append(
            {
                "nu": nu,
                "x": x,
                "Je": flt(sp.jve(nu, x)),
                "Ye": flt(sp.yve(nu, x)),
                "Ie": flt(sp.ive(nu, x)),
                "Ke": flt(sp.kve(nu, x)),
            }
        )

    # 3. Airy (real + complex, derivatives, 4-tuple airy & airye)
    airy_real_xs = [-20.0, -10.0, -5.0, -2.0, -0.5, 0.0, 0.5, 2.0, 5.0, 10.0, 20.0]
    out["airyReal"] = []
    for x in airy_real_xs:
        ai, aip, bi, bip = sp.airy(x)
        aie, aipe, bie, bipe = sp.airye(x)
        out["airyReal"].append(
            {
                "x": x,
                "airy": [flt(ai), flt(aip), flt(bi), flt(bip)],
                "airye": [
                    None if math.isnan(aie) else flt(aie),
                    None if math.isnan(aipe) else flt(aipe),
                    None if math.isnan(bie) else flt(bie),
                    None if math.isnan(bipe) else flt(bipe),
                ],
            }
        )

    airy_cx_pts = [
        [0.0, 0.0],
        [1.0, 1.0],
        [-2.0, 0.0],
        [-2.0, 3.0],
        [-3.0, -2.0],
        [4.0, -3.0],
        [0.5, -1.5],
        [6.0, 4.0],
        [-8.0, 1.0],
    ]
    out["airyComplex"] = []
    for zr, zi in airy_cx_pts:
        z = complex(zr, zi)
        ai, aip, bi, bip = sp.airy(z)
        aie, aipe, bie, bipe = sp.airye(z)
        out["airyComplex"].append(
            {
                "z": [zr, zi],
                "airy": [cx(ai), cx(aip), cx(bi), cx(bip)],
                "airye": [cx(aie), cx(aipe), cx(bie), cx(bipe)],
            }
        )

    # 4. Elliptic K/E (m < 0 + complex) and complete ellipticPi(n, m)
    ellip_neg_m = [-0.01, -0.1, -0.5, -1.0, -2.0, -5.0, -10.0, -100.0, -1000.0, 0.0, 0.5, 0.9]
    out["ellipticReal"] = [
        {"m": m, "K": flt(mp.ellipk(m)), "E": flt(mp.ellipe(m))} for m in ellip_neg_m
    ]

    ellip_cx_pts = [
        [0.5, 0.5],
        [-1.0, 2.0],
        [2.0, 0.5],
        [0.3, -1.5],
        [-3.0, -4.0],
        [1.5, -0.8],
        [0.0, 1.0],
    ]
    out["ellipticComplex"] = [
        {
            "m": [mr, mi],
            "K": cx(mp.ellipk(mp.mpc(mr, mi))),
            "E": cx(mp.ellipe(mp.mpc(mr, mi))),
        }
        for mr, mi in ellip_cx_pts
    ]

    ellip_pi_pts = [
        (0.0, 0.5),
        (0.5, 0.5),
        (-0.5, 0.5),
        (0.7, 0.3),
        (0.5, -0.5),
        (-1.0, -2.0),
        (0.3, -5.0),
        (1.5, 0.5),  # Cauchy PV (n > 1)
        (2.0, 0.3),  # Cauchy PV (n > 1)
        (3.0, -0.5),  # Cauchy PV (n > 1, m < 0)
    ]
    out["ellipticPiComplete"] = [
        {"n": n, "m": m, "val": flt(mp.re(mp.ellippi(n, m)))} for n, m in ellip_pi_pts
    ]

    # 5. Lambert W (complex & multi-branch k = -2..2)
    lambert_pts = [
        ([0.0, 0.0], 0),
        ([-1.0, 0.0], 0),
        ([-2.0, 0.0], 0),
        ([-0.2, 0.0], -1),
        ([1.0, 1.0], 0),
        ([1.0, 1.0], 1),
        ([1.0, 1.0], -1),
        ([1.0, 1.0], 2),
        ([1.0, 1.0], -2),
        ([-1.0, 2.0], 0),
        ([-1.0, -2.0], 0),
        ([-1.0, -2.0], -1),
        ([5.0, -3.0], 1),
        ([0.1, -0.2], 2),
        ([100.0, 50.0], 0),
    ]
    out["lambertW"] = [
        {"z": z, "k": k, "val": cx(mp.lambertw(mp.mpc(z[0], z[1]), k))}
        for z, k in lambert_pts
    ]

    # 6. Gamma incomplete, scaled, upper, betainc upper, loggamma
    loggamma_pts = [
        [0.5, 0.0],
        [5.0, 0.0],
        [-0.5, 0.0],
        [-1.5, 0.0],
        [-2.5, 0.0],
        [-3.5, 0.0],
        [1.0, 1.0],
        [-1.5, 2.0],
        [-2.5, -1.5],
        [5.0, -3.0],
        [50.0, 20.0],
    ]
    out["loggamma"] = [
        {"z": [zr, zi], "val": cx(sp.loggamma(complex(zr, zi)))} for zr, zi in loggamma_pts
    ]

    gammainc_pts = [
        (0.5, 1.0),
        (2.0, 1.0),
        (5.0, 3.0),
        (10.0, 12.0),
        (20.0, 5.0),
        (1.5, 0.05),
    ]
    out["gammainc"] = []
    for a, x in gammainc_pts:
        P = mp.gammainc(a, 0, x, regularized=True)
        Q = mp.gammainc(a, x, mp.inf, regularized=True)
        scale = mp.gamma(a + 1) * mp.exp(x) / mp.power(x, a)
        out["gammainc"].append(
            {
                "a": a,
                "x": x,
                "lower": flt(P),
                "upper": flt(Q),
                "scaledlower": flt(P * scale),
                "scaledupper": flt(Q * scale),
                "gammaUpper": flt(mp.gammainc(a, x)),
            }
        )

    gamma_upper_nonpos = [
        (0.0, 1.0),
        (0.0, 2.5),
        (-0.5, 1.0),
        (-1.0, 1.5),
        (-2.0, 2.0),
        (-2.5, 0.8),
    ]
    out["gammaUpperNonPos"] = [
        {"a": a, "x": x, "val": flt(mp.gammainc(a, x))} for a, x in gamma_upper_nonpos
    ]

    betainc_pts = [(2.0, 3.0, 0.4), (0.5, 0.5, 0.25), (5.0, 2.0, 0.8), (10.0, 10.0, 0.7)]
    out["betainc"] = [
        {"a": a, "b": b, "x": x, "lower": flt(sp.betainc(a, b, x)), "upper": flt(sp.betaincc(a, b, x))}
        for a, b, x in betainc_pts
    ]

    # 7. Hypergeometric 0F1, 1F1, 2F1, pFq (complex & analytic continuation)
    out["hyp0f1"] = [
        {"b": b, "z": z, "val": cx(mp.hyp0f1(mp.mpc(*b), mp.mpc(*z)))}
        for b, z in [
            ([2.0, 0.0], [1.0, 1.0]),
            ([1.5, 0.5], [-2.0, 1.5]),
            ([0.5, -0.5], [3.0, -2.0]),
        ]
    ]
    out["hyp1f1"] = [
        {"a": a, "b": b, "z": z, "val": cx(mp.hyp1f1(mp.mpc(*a), mp.mpc(*b), mp.mpc(*z)))}
        for a, b, z in [
            ([1.0, 0.0], [2.0, 0.0], [1.0, 1.0]),
            ([0.5, 0.0], [1.5, 0.0], [-2.0, 1.0]),
            ([1.0, 0.5], [2.5, -0.5], [1.5, -2.0]),
            ([2.0, 0.0], [3.0, 0.0], [-10.0, 0.0]),
            ([1.5, 0.0], [2.0, 0.0], [25.0, 5.0]),
            ([-3.0, 0.0], [2.0, 0.0], [2.0, -1.0]),
        ]
    ]
    out["hyp2f1"] = [
        {
            "a": a,
            "b": b,
            "c": c,
            "z": z,
            "val": cx(mp.hyp2f1(mp.mpc(*a), mp.mpc(*b), mp.mpc(*c), mp.mpc(*z))),
        }
        for a, b, c, z in [
            ([1.0, 0.0], [1.0, 0.0], [2.0, 0.0], [-1.5, 0.0]),
            ([1.0, 0.0], [2.0, 0.0], [3.0, 0.0], [1.5, 0.0]),
            ([1.0, 0.0], [1.0, 0.0], [2.0, 0.0], [2.0, 0.0]),
            ([0.5, 0.0], [1.5, 0.0], [2.5, 0.0], [-5.0, 0.0]),
            ([0.5, 0.0], [0.5, 0.0], [1.0, 0.0], [-3.0, 0.0]),
            ([0.25, 0.0], [0.75, 0.0], [1.5, 0.0], [3.0, 0.0]),
            ([1.0, 0.0], [2.0, 0.0], [3.0, 0.0], [0.5, 0.8660254037844386]),  # corner e^{i pi/3}
            ([0.5, 0.0], [1.2, 0.0], [2.3, 0.0], [0.5, -0.8660254037844386]),  # corner e^{-i pi/3}
            ([0.5, 0.5], [1.0, -0.5], [2.5, 0.25], [1.2, 0.7]),
            ([1.5, 0.0], [2.5, 0.0], [4.0, 0.0], [0.99, 0.0]),
            ([-2.0, 0.0], [3.0, 0.0], [1.5, 0.0], [5.0, 0.0]),
        ]
    ]
    out["pFq"] = [
        {
            "a": a,
            "b": b,
            "z": z,
            "val": cx(mp.hyper([mp.mpc(*x) for x in a], [mp.mpc(*x) for x in b], mp.mpc(*z))),
        }
        for a, b, z in [
            ([[1.0, 0.0], [1.0, 0.0], [1.0, 0.0]], [[2.0, 0.0], [2.0, 0.0]], [0.5, 0.25]),
            ([[0.5, 0.2], [1.0, -0.1]], [[2.0, 0.3]], [0.4, -0.3]),
        ]
    ]

    # 8. Polylog & LerchPhi (analytic continuation + complex)
    out["polylog"] = [
        {"s": s, "z": z, "val": cx(mp.polylog(mp.mpc(*s), mp.mpc(*z)))}
        for s, z in [
            ([2.0, 0.0], [1.0, 0.0]),
            ([2.0, 0.0], [-1.0, 0.0]),
            ([2.0, 0.0], [-1.5, 0.0]),
            ([2.0, 0.0], [2.0, 0.0]),
            ([2.0, 0.0], [5.0, 0.0]),
            ([3.0, 0.0], [2.0, 0.0]),
            ([3.0, 0.0], [-2.0, 0.0]),
            ([2.0, 0.0], [1.0, 1.0]),
            ([2.0, 0.0], [-2.0, 3.0]),
            ([2.5, 0.0], [0.8, 0.6]),
            ([1.5, 0.5], [0.5, -0.5]),
            ([1.5, 0.0], [2.0, -1.0]),
            ([0.0, 0.0], [2.0, 1.0]),
            ([-1.0, 0.0], [0.5, 0.5]),
            ([-2.0, 0.0], [2.0, 0.0]),
        ]
    ]
    out["lerchPhi"] = [
        {"z": z, "s": s, "a": a, "val": cx(mp.lerchphi(mp.mpc(*z), mp.mpc(*s), mp.mpc(*a)))}
        for z, s, a in [
            ([1.0, 0.0], [2.0, 0.0], [1.0, 0.0]),
            ([-1.0, 0.0], [2.0, 0.0], [1.0, 0.0]),
            ([-1.2, 0.0], [2.0, 0.0], [1.0, 0.0]),
            ([2.0, 0.0], [1.0, 0.0], [1.0, 0.0]),
            ([2.0, 0.0], [2.0, 0.0], [1.5, 0.0]),
            ([-3.0, 0.0], [1.5, 0.0], [0.5, 0.0]),
            ([1.0, 1.0], [2.0, 0.0], [1.5, 0.0]),
            ([-1.0, 2.0], [2.5, 0.0], [0.75, 0.0]),
            ([0.5, 0.8], [1.5, 0.5], [1.2, 0.0]),
            ([1.5, 0.5], [1.5, 0.0], [1.0, 0.5]),
        ]
    ]

    # 9. Kelvin (arbitrary order + derivatives + SciPy 4-tuple)
    out["kelvinOrder"] = []
    for nu, x in [(0.0, 2.0), (1.0, 2.0), (2.0, 3.0), (0.5, 1.5), (1.5, 4.0), (0.0, 8.0), (2.0, 8.0)]:
        h = mp.mpf("1e-12")
        ber = mp.ber(nu, x)
        bei = mp.bei(nu, x)
        ker = mp.ker(nu, x)
        kei = mp.kei(nu, x)
        berp = mp.diff(lambda t: mp.ber(nu, t), x)
        beip = mp.diff(lambda t: mp.bei(nu, t), x)
        kerp = mp.diff(lambda t: mp.ker(nu, t), x)
        keip = mp.diff(lambda t: mp.kei(nu, t), x)
        out["kelvinOrder"].append(
            {
                "nu": nu,
                "x": x,
                "ber": flt(ber),
                "bei": flt(bei),
                "ker": flt(ker),
                "kei": flt(kei),
                "berp": flt(berp),
                "beip": flt(beip),
                "kerp": flt(kerp),
                "keip": flt(keip),
            }
        )

    out["kelvinTuple"] = []
    for x in [0.5, 2.0, 5.0]:
        Be, Ke, Bep, Kep = sp.kelvin(x)
        out["kelvinTuple"].append(
            {"x": x, "Be": cx(Be), "Ke": cx(Ke), "Bep": cx(Bep), "Kep": cx(Kep)}
        )

    # 10. Mathieu cem/sem (SciPy takes degrees for x, but ALREADY returns derivative d/dx in radians!)
    rad_to_deg = 180.0 / math.pi
    out["mathieu"] = []
    for m, q, x in [(0, 1.0, 0.5), (1, 2.0, 1.0), (2, 0.5, 0.7), (3, 1.5, 1.2)]:
        ce, cep = sp.mathieu_cem(m, q, x * rad_to_deg)
        row = {"m": m, "q": q, "x": x, "ce": flt(ce), "cep": flt(cep)}
        if m >= 1:
            se, sep = sp.mathieu_sem(m, q, x * rad_to_deg)
            row["se"] = flt(se)
            row["sep"] = flt(sep)
        out["mathieu"].append(row)

    # 11. Parabolic cylinder D & pbdv (including large |x|)
    out["pbdv"] = []
    for v, x in [(0.0, 1.0), (1.0, 2.0), (2.5, 1.0), (-0.5, 2.0), (1.0, 10.0), (2.0, 12.0), (0.5, -8.0), (3.0, -6.0)]:
        d, dp = sp.pbdv(v, x)
        out["pbdv"].append({"v": v, "x": x, "d": flt(d), "dp": flt(dp)})

    # 12. Prolate spheroidal radial pro_rad1
    out["proRad1"] = []
    for m, n, c, xi in [(0, 0, 1.0, 1.5), (0, 2, 1.5, 2.0), (1, 2, 1.0, 1.8), (1, 3, 2.0, 2.5)]:
        r, rp = sp.pro_rad1(m, n, c, xi)
        out["proRad1"].append({"m": m, "n": n, "c": c, "xi": xi, "r": flt(r), "rp": flt(rp)})

    # 13. Associated Legendre (legendreP 3-arg, MATLAB legendre, SciPy assoc_legendre_p)
    out["assocLegendre"] = []
    for n, m, x, norm, bc, diff_n in [
        (2, 1, 0.5, False, 2, 0),
        (3, 2, 0.4, False, 2, 1),
        (4, 2, -0.3, True, 2, 2),
        (3, -1, 0.5, False, 2, 0),
        (3, -2, 0.5, True, 2, 1),
        (2, 1, 2.0, False, 3, 0),
        (3, 2, 1.5, False, 3, 2),
    ]:
        res = sp.assoc_legendre_p(n, m, x, branch_cut=bc, norm=norm, diff_n=diff_n)
        arr = np.asarray(res, dtype=float).ravel()
        vals = [flt(v) for v in arr] if diff_n > 0 else flt(arr[0])
        out["assocLegendre"].append(
            {"n": n, "m": m, "x": x, "norm": norm, "branchCut": bc, "diffN": diff_n, "val": vals}
        )

    # 14. SciPy aliases, comb, bernoulli, logsumexp
    out["comb"] = [
        {"N": N, "k": k, "exact": exact, "rep": rep, "val": flt(sp.comb(N, k, exact=exact, repetition=rep))}
        for N, k, exact, rep in [
            (5.5, 2.0, False, False),
            (5.5, 2.5, False, False),
            (10, 3, True, False),
            (4, 2, False, True),
            (5.5, 2.0, False, True),
            (1000, 500, False, False),
        ]
    ]
    out["bernoulliNumbers"] = {
        "n10": [flt(mp.bernoulli(k)) for k in range(11)],
    }
    arr2d = np.array([[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]])
    w_neg = np.array([[1.0, -2.0, 1.0], [-1.0, 1.0, 1.0]])
    lse_neg, sgn_neg = sp.logsumexp(arr2d, axis=1, b=w_neg, return_sign=True)
    out["logsumexp"] = {
        "all": flt(sp.logsumexp(arr2d)),
        "axis0": [flt(v) for v in sp.logsumexp(arr2d, axis=0)],
        "axis1": [flt(v) for v in sp.logsumexp(arr2d, axis=1)],
        "axis1Keepdims": [[flt(v) for v in row] for row in sp.logsumexp(arr2d, axis=1, keepdims=True)],
        "negWeights": {"val": [flt(v) for v in lse_neg], "sign": [flt(v) for v in sgn_neg]},
        "bBroadcast": [flt(v) for v in sp.logsumexp(arr2d, axis=1, b=np.array([1.0, 2.0, 3.0]))],
    }
    out["scipyAliases"] = {
        "betaincinv": [
            {"a": a, "b": b, "y": y, "val": flt(sp.betaincinv(a, b, y))}
            for a, b, y in [(2.0, 3.0, 0.5), (0.5, 2.5, 0.2), (5.0, 1.5, 0.9)]
        ],
        "gammaincinv": [
            {"a": a, "y": y, "val": flt(sp.gammaincinv(a, y))}
            for a, y in [(2.0, 0.5), (0.5, 0.8), (5.0, 0.25)]
        ],
        "gammainccinv": [
            {"a": a, "y": y, "val": flt(sp.gammainccinv(a, y))}
            for a, y in [(2.0, 0.5), (0.5, 0.2), (5.0, 0.75)]
        ],
        "bdtr": [
            {"k": k, "n": n, "p": p, "val": flt(sp.bdtr(k, n, p))}
            for k, n, p in [(3, 10, 0.4), (0, 5, 0.2), (5, 5, 0.7)]
        ],
        "chdtri": [
            {"v": v, "y": y, "val": flt(sp.chdtri(v, y))}
            for v, y in [(4.0, 0.05), (10.0, 0.5), (1.0, 0.95)]
        ],
        "entr": [
            {"x": x, "val": flt(sp.entr(x))} for x in [0.0, 0.25, 0.5, 1.0, 2.5]
        ],
        "gdtr": [
            {"a": a, "b": b, "x": x, "val": flt(sp.gdtr(a, b, x))}
            for a, b, x in [(2.0, 3.0, 1.5), (0.5, 2.0, 4.0)]
        ],
        "gdtrix": [
            {"a": a, "b": b, "p": p, "val": flt(sp.gdtrix(a, b, p))}
            for a, b, p in [(2.0, 3.0, 0.5), (0.5, 2.0, 0.8)]
        ],
        "klDiv": [
            {"x": x, "y": y, "val": flt(sp.kl_div(x, y))}
            for x, y in [(0.5, 0.5), (0.5, 0.25), (2.0, 3.0), (0.0, 1.5)]
        ],
        "nbdtr": [
            {"k": k, "n": n, "p": p, "val": flt(sp.nbdtr(k, n, p))}
            for k, n, p in [(3, 5, 0.4), (0, 2, 0.5), (6, 4, 0.6)]
        ],
        "pdtr": [
            {"k": k, "m": m, "val": flt(sp.pdtr(k, m))}
            for k, m in [(3, 2.5), (0, 1.0), (5, 4.0)]
        ],
    }

    target = Path(__file__).with_name("oracle-1627-ref.json")
    target.write_text(json.dumps(out, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {target} ({target.stat().st_size} bytes)")


if __name__ == "__main__":
    main()

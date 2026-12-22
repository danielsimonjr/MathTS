#!/usr/bin/env python3
"""
Differential oracle generator for GitHub Issue #1628 (FN-SPEC-2):
Special functions: everyday missing functions (64 rows).

Engine versions pinned at generation time:
  - Python 3.12
  - mpmath 1.3.0 (mp.dps = 30)
  - scipy 1.18.1
  - sympy 1.14.0
  - numpy 2.5.5

Outputs JSON containing high-precision reference values for all numeric rows of #1628.
Run: python3 functions/tests/golden/gen_parity_1628_special.py
"""

import json
import math
import mpmath as mp
import numpy as np
import scipy
import scipy.special as sp
import sympy as sy

mp.mp.dps = 30


def cpair(z):
    """Convert an mpmath or complex value to a `[re, im]` float pair."""
    return [float(mp.re(z)), float(mp.im(z))]


def generate():
    """Generate high-precision differential oracle reference values for Issue #1628."""
    out = {
        "versions": {
            "mpmath": mp.__version__,
            "scipy": scipy.__version__,
            "sympy": sy.__version__,
            "numpy": np.__version__,
            "dps": 30,
        }
    }

    # 1. binom (scipy + mpmath generalized)
    out["binom"] = [
        {"n": n, "k": k, "v": float(mp.binomial(mp.mpf(str(n)), mp.mpf(str(k))))}
        for n, k in [
            (5, 2),
            (60, 30),
            (5.5, 2.5),
            (0.5, 3),
            (-3, 2),
            (-3, 3),
            (-2.5, 1.5),
            (4, 0),
            (4, 5),
            (4, -1),
            (-5, -2),
        ]
    ]

    # 2. betaln, betaincc, betaincinv, gammaincinv, InverseGammaRegularized
    out["betaln"] = [
        {"a": a, "b": b, "v": float(sp.betaln(a, b))}
        for a, b in [(0.5, 0.5), (2, 3), (10, 20), (100, 200), (1000, 1000), (0.01, 5.5)]
    ]
    out["betaincc"] = [
        {"a": a, "b": b, "x": x, "v": float(sp.betaincc(a, b, x))}
        for a, b, x in [
            (2, 3, 0.5),
            (2, 3, 0.9999),
            (2, 3, 1 - 1e-12),
            (0.5, 0.5, 0.99),
            (10, 2, 0.999),
            (1, 5, 0.001),
        ]
    ]
    out["betaincinv"] = [
        {"a": a, "b": b, "y": y, "v": float(sp.betaincinv(a, b, y))}
        for a, b, y in [
            (2, 3, 0.5),
            (2, 3, 0.01),
            (2, 3, 0.99),
            (0.5, 0.5, 0.25),
            (5, 2, 1e-6),
            (5, 2, 1 - 1e-6),
            (0.2, 0.3, 0.7),
        ]
    ]
    out["gammaincinv"] = [
        {
            "a": a,
            "y": y,
            "lower": float(sp.gammaincinv(a, y)),
            "upper": float(sp.gammainccinv(a, y)),
        }
        for a, y in [
            (1, 0.5),
            (2.5, 0.1),
            (2.5, 0.9),
            (0.5, 0.95),
            (10, 1e-4),
            (10, 1 - 1e-4),
            (50, 0.5),
        ]
    ]

    # 3. log_ndtr, logit, expit, xlogy, xlog1py, spence, ssinint
    out["log_ndtr"] = [
        {"x": x, "v": float(sp.log_ndtr(x))}
        for x in [-40.0, -25.0, -10.0, -5.0, -1.0, 0.0, 1.0, 5.0, 10.0, 25.0]
    ]
    out["logit"] = [
        {"p": p, "v": float(sp.logit(p))}
        for p in [1e-12, 1e-6, 0.1, 0.25, 0.5, 0.75, 0.9, 1 - 1e-6, 1 - 1e-12]
    ]
    out["expit"] = [
        {"x": x, "v": float(sp.expit(x))} for x in [-50.0, -5.0, -1.0, 0.0, 1.0, 5.0, 50.0]
    ]
    out["spence"] = [
        {"z": z, "v": float(sp.spence(z))}
        for z in [0.0, 0.1, 0.5, 1.0, 1.5, 2.0, 3.0, 10.0, 100.0]
    ]
    out["ssinint"] = [
        {"x": x, "v": float(mp.si(mp.mpf(str(x))) - mp.pi / 2)}
        for x in [-20.0, -5.0, 0.0, 1.0, 5.0, 10.0, 30.0, 100.0, 1000.0]
    ]

    # 4. Constants
    out["constants"] = {
        "eulergamma": float(mp.euler),
        "catalan": float(mp.catalan),
    }

    # 5. softmax & log_softmax (1D, 2D, 3D with axis)
    a2 = np.array([[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]])
    a3 = np.arange(1.0, 9.0).reshape(2, 2, 2)
    out["softmax"] = {
        "1d": sp.softmax([1.0, 2.0, 3.0]).tolist(),
        "2d_none": sp.softmax(a2).tolist(),
        "2d_ax0": sp.softmax(a2, axis=0).tolist(),
        "2d_ax1": sp.softmax(a2, axis=1).tolist(),
        "3d_axm2": sp.softmax(a3, axis=-2).tolist(),
    }
    out["log_softmax"] = {
        "1d": sp.log_softmax([1.0, 2.0, 3.0]).tolist(),
        "2d_none": sp.log_softmax(a2).tolist(),
        "2d_ax0": sp.log_softmax(a2, axis=0).tolist(),
        "3d_ax1": sp.log_softmax(a3, axis=1).tolist(),
    }

    # 6. wofz & wrightOmega
    out["wofz"] = [
        {"re": x, "im": y, "v": [float(w.real), float(w.imag)]}
        for x, y in [
            (0.0, 0.0),
            (1.0, 0.0),
            (0.0, 1.0),
            (1.5, 0.5),
            (-1.5, 0.5),
            (1.5, -0.5),
            (-1.5, -0.5),
            (10.0, 0.1),
            (0.1, 10.0),
            (3.0, 4.0),
            (-2.0, -3.0),
            (1.0, 1e-10),
        ]
        for w in [sp.wofz(complex(x, y))]
    ]
    out["wrightOmega_real"] = [
        {"x": x, "v": float(sp.wrightomega(x))} for x in [-20.0, -5.0, -1.0, 0.0, 1.0, 2.0, 10.0, 50.0]
    ]
    out["wrightOmega_complex"] = [
        {"re": x, "im": y, "v": [float(w.real), float(w.imag)]}
        for x, y in [
            (0.0, 1.0),
            (1.0, 2.0),
            (-2.0, 1.0),
            (-1.5, 3.14),
            (-1.5, 3.15),
            (-1.0, math.pi),
            (-2.0, math.pi),
            (-2.0, -math.pi),
            (5.0, -3.0),
            (-5.0, 4.0),
        ]
        for w in [sp.wrightomega(complex(x, y))]
    ]

    # 7. DAi, DBi, chebyshevU, BesselYZero
    out["airy_deriv"] = [
        {
            "x": x,
            "DAi": float(mp.airyai(mp.mpf(str(x)), derivative=1)),
            "DBi": float(mp.airybi(mp.mpf(str(x)), derivative=1)),
        }
        for x in [-20.0, -10.0, -5.0, -1.0, 0.0, 1.0, 5.0, 10.0, 20.0]
    ]
    out["chebyshevU"] = [
        {"n": n, "x": x, "v": float(mp.chebyu(mp.mpf(str(n)), mp.mpf(str(x))))}
        for n, x in [
            (0, 0.5),
            (1, 0.5),
            (2, 0.5),
            (5, 0.3),
            (10, -0.7),
            (4, 2.0),
            (-1, 0.5),
            (-3, 0.5),
            (2.5, 0.4),
        ]
    ]
    out["BesselYZero"] = [
        {"nu": nu, "k": k, "v": float(mp.besselyzero(mp.mpf(str(nu)), k))}
        for nu, k in [(0, 1), (0, 5), (0, 20), (1, 1), (1, 10), (0.5, 1), (2.5, 3), (5, 2), (10, 1)]
    ]

    # 8. AGM, ellipticCK/CE/CPi, nome, theta, Jacobi, Weierstrass
    out["agm"] = [
        {"a": a, "b": b, "v": float(mp.agm(mp.mpf(str(a)), mp.mpf(str(b))))}
        for a, b in [(1, 2), (1, 1), (0.5, 4.5), (10, 100), (1e-6, 1)]
    ]
    out["ellipticCK_CE"] = [
        {
            "m": m,
            "CK": float(mp.ellipk(1 - mp.mpf(str(m)))),
            "CE": float(mp.ellipe(1 - mp.mpf(str(m)))),
        }
        for m in [1e-12, 1e-6, 0.1, 0.5, 0.9, 1 - 1e-6, 1 - 1e-12]
    ]
    out["ellipticCPi"] = [
        {"n": n, "m": m, "v": float(mp.re(mp.ellippi(mp.mpf(str(n)), 1 - mp.mpf(str(m)))))}
        for n, m in [(0.3, 0.5), (-0.5, 0.2), (0.8, 0.9), (0.5, 1e-6), (0.5, 1 - 1e-6), (2.0, 0.5)]
    ]
    out["ellipticNome"] = [
        {"m": m, "q": float(mp.qfrom(m=mp.mpf(str(m))))}
        for m in [-1.0, -0.5, 0.0, 1e-8, 0.1, 0.5, 0.9, 0.9999]
    ]
    out["InverseEllipticNomeQ"] = [
        {"q": q, "m": float(mp.mfrom(q=mp.mpf(str(q))))}
        for q in [-0.5, -0.1, 0.0, 1e-6, 0.1, 0.3, 0.5, 0.8]
    ]
    out["EllipticTheta"] = [
        {
            "a": a,
            "u": u,
            "q": q,
            "v": float(mp.jtheta(a, mp.mpf(str(u)), mp.mpf(str(q)))),
        }
        for a in [1, 2, 3, 4]
        for u, q in [(0.0, 0.2), (0.5, 0.2), (1.2, 0.45), (0.5, 0.9), (1.1, 0.8)]
    ]

    # 9. Jacobi amplitude, 9 ratios, zeta
    jacobi_rows = []
    for u, m in [(0.5, 0.3), (1.5, 0.7), (-0.8, 0.5), (2.3, 0.99), (0.4, 0.0)]:
        um, mm = mp.mpf(str(u)), mp.mpf(str(m))
        sn = mp.ellipfun("sn", um, mm)
        cn = mp.ellipfun("cn", um, mm)
        dn = mp.ellipfun("dn", um, mm)
        # Compute continuous Jacobi amplitude via K periodicity
        K = mp.ellipk(mm)
        k_half = int(mp.nint(um / (2 * K)))
        u_red = um - 2 * k_half * K
        sn_r = mp.ellipfun("sn", u_red, mm)
        cn_r = mp.ellipfun("cn", u_red, mm)
        am = mp.atan2(sn_r, cn_r) + k_half * mp.pi
        zeta_j = mp.ellipe(am, mm) - (mp.ellipe(mm) / K) * um
        jacobi_rows.append(
            {
                "u": u,
                "m": m,
                "am": float(am),
                "cd": float(cn / dn),
                "cs": float(cn / sn),
                "dc": float(dn / cn),
                "ds": float(dn / sn),
                "nc": float(1 / cn),
                "nd": float(1 / dn),
                "ns": float(1 / sn),
                "sc": float(sn / cn),
                "sd": float(sn / dn),
                "zeta": float(zeta_j),
            }
        )
    out["jacobi"] = jacobi_rows

    # 10. Confluent Hypergeometric U, Whittaker M & W, Meijer G
    out["HypergeometricU"] = [
        {"a": a, "b": b, "z": z, "v": float(mp.hyperu(mp.mpf(str(a)), mp.mpf(str(b)), mp.mpf(str(z))))}
        for a, b, z in [
            (0.5, 1.0, 0.5),
            (1.5, 2.0, 3.0),
            (1.5, 2.5, 3.0),
            (-2, 3.0, 1.5),
            (-1.5, 2.0, 3.0),
            (2.0, -3.0, 1.5),
            (5.0, 2.0, 10.0),
            (0.25, 0.5, 50.0),
        ]
    ]
    out["whittaker"] = [
        {
            "kappa": kap,
            "mu": mu,
            "z": z,
            "M": float(mp.whitm(mp.mpf(str(kap)), mp.mpf(str(mu)), mp.mpf(str(z)))),
            "W": float(mp.whitw(mp.mpf(str(kap)), mp.mpf(str(mu)), mp.mpf(str(z)))),
        }
        for kap, mu, z in [
            (1.5, 0.5, 2.0),
            (0.5, 0.25, 1.5),
            (-1.0, 1.0, 3.0),
            (2.0, 0.75, 0.5),
            (0.0, 0.5, 4.0),
        ]
    ]
    out["MeijerG"] = [
        {"name": "exp(-2)", "v": float(mp.meijerg([[], []], [[0], []], 2))},
        {"name": "ln(1+2)", "v": float(mp.meijerg([[1, 1], []], [[1], [0]], 2))},
        {"name": "J0(2)", "v": float(mp.meijerg([[], []], [[0], [0]], 1))},
        {"name": "K0(2)", "v": float(mp.mpf("0.5") * mp.meijerg([[], []], [[0, 0], []], 1))},
        {"name": "erfc(1.5)", "v": float(mp.meijerg([[], [1]], [[0, mp.mpf("0.5")], []], mp.mpf("2.25")) / mp.sqrt(mp.pi))},
        {"name": "(1+3)^(-2)", "v": float(mp.meijerg([[-1], []], [[0], []], 3))},
    ]

    # 11. PrimeZetaP, StieltjesGamma, ZetaZero
    out["PrimeZetaP"] = [
        {"s": s, "v": float(mp.primezeta(mp.mpf(str(s))))}
        for s in [1.1, 1.5, 2.0, 3.0, 5.0, 10.0, 30.0]
    ]
    out["StieltjesGamma"] = [
        {"n": n, "a": a, "v": float(mp.stieltjes(n, mp.mpf(str(a))))}
        for n, a in [(0, 1), (1, 1), (2, 1), (5, 1), (10, 1), (20, 1), (25, 1), (0, 2.5), (1, 2.5), (2, 2.5), (3, 0.25)]
    ]
    out["ZetaZero"] = [
        {"k": k, "v": cpair(mp.zetazero(k))} for k in [1, 2, 3, 5, 10, 50, 126, 127, 128, -1]
    ]

    return out


if __name__ == "__main__":
    print(json.dumps(generate(), indent=2))

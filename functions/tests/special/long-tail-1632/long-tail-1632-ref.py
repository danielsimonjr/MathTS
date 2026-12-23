"""Reference values for the special functions of issue #1632.

Run:  python functions/tests/special/long-tail-1632/long-tail-1632-ref.py
It writes `<topic>-1632-ref.json` files next to this script. The tests read only the JSON files.

Sources (the versions are recorded in each file):
- SciPy for every scipy.special row.
- mpmath at 40 or more digits where SciPy is less accurate than the function under test, and for
  the Wolfram rows that mpmath has (Scorer, Weber, Whittaker, Hankel).
- Independent derivations with mpmath for the Wolfram rows that no available engine has:
  Weierstrass functions from Jacobi theta functions and period integrals, the Siegel theta function
  from the plain lattice sum over a box, spheroidal functions from the power series of the
  differential equation, Wigner D from the matrix exponential of J_y.
"""

import json
import math
import platform
from pathlib import Path

import mpmath as mp
import numpy as np
import scipy
import scipy.special as sc

HERE = Path(__file__).parent
VERSIONS = {
    "python": platform.python_version(),
    "numpy": np.__version__,
    "scipy": scipy.__version__,
    "mpmath": mp.__version__,
}
mp.mp.dps = 40
I = mp.mpc(0, 1)


def enc(v):
    """A JSON value: number, "nan"/"inf"/"-inf", {re, im} or nested lists."""
    if isinstance(v, (list, tuple, np.ndarray)):
        return [enc(x) for x in v]
    if isinstance(v, (complex, np.complexfloating, mp.mpc)):
        return {"re": enc(float(v.real)), "im": enc(float(v.imag))}
    if isinstance(v, bool):
        return v
    if isinstance(v, (int, np.integer)):
        return int(v)
    f = float(v)
    if math.isnan(f):
        return "nan"
    if math.isinf(f):
        return "inf" if f > 0 else "-inf"
    return f


def rows(fn, cases):
    return [{"args": enc(list(c)), "value": enc(fn(*c))} for c in cases]


def write(topic, sections):
    text = json.dumps({"versions": VERSIONS, **sections}, indent=1)
    (HERE / f"{topic}-1632-ref.json").write_text(text + "\n")


# ---------------------------------------------------------------- polynomials and quadrature
def polynomials():
    out = {}
    ns = [1, 2, 3, 7, 20]

    def rule(fn, params):
        return [
            {"args": enc([n, *p]), "value": enc([r.tolist() for r in fn(n, *p)])}
            for n in ns
            for p in params
        ]

    out["rootsChebys"] = rule(sc.roots_chebys, [()])
    out["rootsGegenbauer"] = rule(sc.roots_gegenbauer, [(-0.25,), (0,), (0.5,), (1,), (2.5,), (7,)])
    out["rootsGenlaguerre"] = rule(sc.roots_genlaguerre, [(-0.5,), (0,), (0.5,), (3,)])
    out["rootsHermitenorm"] = rule(sc.roots_hermitenorm, [()])
    out["rootsShChebyt"] = rule(sc.roots_sh_chebyt, [()])
    out["rootsShChebyu"] = rule(sc.roots_sh_chebyu, [()])
    out["rootsShJacobi"] = rule(sc.roots_sh_jacobi, [(1, 1), (2, 1.5), (3, 2), (4.5, 1), (0.6, 0.5)])
    out["rootsShLegendre"] = rule(sc.roots_sh_legendre, [()])
    # Coefficients, highest power first, by exact arithmetic from the explicit sums; the script
    # checks SciPy's (rounded) coefficients against them.
    def chebyt(n):
        base = mp.taylor(lambda x: mp.chebyt(n, 2 * x - 1), 0, n)
        return [mp.nint(c) for c in base][::-1]

    def chebyu(n):
        base = mp.taylor(lambda x: mp.chebyu(n, 2 * x - 1), 0, n)
        return [mp.nint(c) for c in base][::-1]

    def legendre(n):
        return [(-1) ** (n + k) * mp.binomial(n, k) * mp.binomial(n + k, k) for k in range(n, -1, -1)]

    def jacobi(n, p, q):
        # G_n(p, q, x) = Gamma(q+n)/Gamma(p+2n) sum (-1)^j C(n,j) Gamma(p+2n-j)/Gamma(q+n-j) x^(n-j)
        p, q = mp.mpf(p), mp.mpf(q)
        f = mp.gamma(q + n) / mp.gamma(p + 2 * n)
        return [
            f * (-1) ** j * mp.binomial(n, j) * mp.gamma(p + 2 * n - j) * mp.rgamma(q + n - j)
            for j in range(n + 1)
        ]

    def table(exact, scipy_fn, cases):
        res = []
        for args in cases:
            for monic in (False, True):
                c = exact(*args)
                if monic:
                    c = [v / c[0] for v in c]
                s = scipy_fn(*args, monic=monic).coef
                assert max(abs(float(a) - b) / max(1, abs(b)) for a, b in zip(c, s)) < 1e-5, (args, c, s)
                res.append({"args": enc([*args, monic]), "value": enc(c)})
        return res

    degrees = [(0,), (1,), (2,), (5,), (12,)]
    out["shChebyt"] = table(chebyt, sc.sh_chebyt, degrees)
    out["shChebyu"] = table(chebyu, sc.sh_chebyu, degrees)
    out["shLegendre"] = table(legendre, sc.sh_legendre, degrees)
    out["shJacobi"] = table(jacobi, sc.sh_jacobi, [(0, 1, 1), (2, 3, 2), (5, 2.5, 0.5), (8, 1, 1.5)])

    def zernike(n, m, r):
        m = abs(m)
        if (n - m) % 2 or n < m:
            return mp.mpf(0)
        return mp.fsum(
            (-1) ** k * mp.binomial(n - k, k) * mp.binomial(n - 2 * k, (n - m) // 2 - k) * mp.mpf(r) ** (n - 2 * k)
            for k in range((n - m) // 2 + 1)
        )

    out["ZernikeR"] = rows(
        zernike,
        [(n, m, r) for n, m in [(0, 0), (1, 1), (2, 0), (2, 2), (4, 2), (5, -3), (3, 2), (2, 4), (30, 4), (60, 0)]
         for r in (0, 0.25, 0.8, 1, 1.3)],
    )
    write("polynomials", out)


# ---------------------------------------------------------------- scalars and distributions
def scalars():
    out = {}
    nan, inf = math.nan, math.inf
    out["sindg"] = rows(sc.sindg, [(x,) for x in (0, 30, 45, 90, 180, 270, 360, -30, 12.5, -725.25, 1e6, nan, inf)])
    out["tandg"] = rows(sc.tandg, [(x,) for x in (0, 30, 45, 60, 90, 135, 180, 270, -45, -90, 12.5, -725.25, nan, inf)])
    out["softplus"] = rows(
        lambda x: mp.log1p(mp.exp(x)) if math.isfinite(x) else float(sc.softplus(x)),
        [(float(x),) for x in (-800, -50, -1, 0, 1e-9, 0.5, 3, 40, 800, inf, -inf, nan)],
    )

    def voigt(x, s, g):
        ref = float(sc.voigt_profile(x, s, g))
        if not all(map(math.isfinite, (x, s, g))) or s == 0:
            return ref
        z = mp.mpc(x, g) / (s * mp.sqrt(2))
        w = mp.exp(-z * z) * mp.erfc(-I * z)
        v = (w / (s * mp.sqrt(2 * mp.pi))).real
        assert abs(v - ref) <= 1e-12 * abs(v)
        return v

    out["voigtProfile"] = rows(
        voigt,
        [(0, 1, 1), (2, 1, 1), (-3, 0.5, 2), (1, 2, 0), (0, 0, 0), (1, 0, 0), (1, 0, 2), (30, 1, 0.01), (0.1, 3, 5),
         (inf, 1, 1), (1, inf, 1), (nan, 1, 1)],
    )
    out["zetac"] = rows(
        lambda x: mp.nsum(lambda k: mp.mpf(k) ** -x, [2, mp.inf]) if x == 200 else mp.zeta(x) - 1 if math.isfinite(x) and x != 1 else float(sc.zetac(x)),
        [(float(x),) for x in (-170.5, -21, -20, -7.5, -1, -1e-9, 0, 1e-12, 0.5, 0.999, 1, 1.001, 1.5, 2, 5, 20, 55, 61, 200, inf, -inf, nan)],
    )

    def smirnov(n, d):
        ref = float(sc.smirnov(n, d))
        if not (0 < d < 1):
            return ref
        d = mp.mpf(d)
        v = mp.fsum(
            d * mp.binomial(n, j) * (d + mp.mpf(j) / n) ** (j - 1) * (1 - d - mp.mpf(j) / n) ** (n - j)
            for j in range(int(mp.floor(n * (1 - d))) + 1)
        )
        assert abs(v - ref) <= 1e-10 * abs(v), (n, d, v, ref)
        return v

    out["smirnov"] = rows(
        smirnov,
        [(1, 0.3), (3, 0.3), (3, 0.9), (10, 0.05), (10, 0.5), (57, 0.1), (400, 0.03), (2000, 0.04), (5, 0), (5, 1),
         (5, -0.1), (5, 1.5), (5, nan)],
    )

    def smirnovi(n, p):
        if not (0 < p < 1):
            return float(sc.smirnovi(n, p))
        return mp.findroot(lambda d: smirnov_raw(n, d) - p, float(sc.smirnovi(n, p)))

    def smirnov_raw(n, d):
        return mp.fsum(
            d * mp.binomial(n, j) * (d + mp.mpf(j) / n) ** (j - 1) * (1 - d - mp.mpf(j) / n) ** (n - j)
            for j in range(int(mp.floor(n * (1 - d))) + 1)
        )

    out["smirnovi"] = rows(
        smirnovi, [(1, 0.7), (3, 0.4), (10, 0.9), (10, 1e-6), (57, 0.05), (400, 0.5), (5, 0), (5, 1), (5, 1.1), (5, nan)]
    )

    def stdtridf(p, t):
        ref = float(sc.stdtridf(p, t))

        def cdf(df):
            df = mp.mpf(df)
            half = mp.betainc(0.5, df / 2, 0, t * t / (df + t * t), regularized=True) / 2
            return 0.5 + (half if t > 0 else -half)

        v = mp.exp(mp.findroot(lambda u: cdf(mp.exp(u)) - mp.mpf(p), mp.log(ref)))
        assert abs(v - ref) < 1e-6 * v, (p, t, v, ref)
        return v

    out["stdtridf"] = rows(stdtridf, [(0.75, 1), (0.9, 2), (0.6, 0.4), (0.99, 3), (0.3, -0.8), (0.55, 5), (0.975, 1.97)])

    def tklmbda(x, lam):
        ref = float(sc.tklmbda(x, lam))
        if not math.isfinite(x) or (lam > 0 and abs(x) >= 1 / lam) or x == 0:
            return ref
        lam_ = mp.mpf(lam)
        q = (lambda p: mp.log(p / (1 - p))) if lam == 0 else (lambda p: (p**lam_ - (1 - p) ** lam_) / lam_)
        lo, hi = mp.mpf(10) ** -350, 1 - mp.mpf(10) ** -35
        if x < 0:
            hi = mp.mpf(1) / 2
        else:
            lo = mp.mpf(1) / 2
        for _ in range(1500):  # bisection, geometric in the tail
            mid = mp.sqrt(lo * hi) if x < 0 else (lo + hi) / 2
            if q(mid) < x:
                lo = mid
            else:
                hi = mid
            if hi - lo < mp.mpf(10) ** -30 * lo:
                break
        assert abs(lo - ref) < 1e-9, (x, lam, lo, ref)
        return lo

    out["tklmbda"] = rows(
        tklmbda,
        [(0.3, 2), (0.5, 0.14), (-2, 0.14), (1.5, -0.5), (-40, -0.5), (3, 0), (-20, 0), (0, 1), (1, 1), (-0.5, 2), (-3, 2),
         (0.1, 5), (inf, 0), (-inf, 0.5)],
    )
    out["wrightOmega"] = rows(sc.wrightomega, [(float(x),) for x in (-30, -2, 0, 1, 5, 100)]) + rows(
        sc.wrightomega, [(complex(a, b),) for a, b in ((1, 2), (-3, 1), (0.5, -4))]
    )
    out["whittakerM"] = rows(mp.whitm, [(0.5, 0.25, 1.5), (1, 0.75, 2), (-0.3, 1.2, 4), (2, 0.1, 0.4)])
    out["whittakerW"] = rows(mp.whitw, [(0.5, 0.25, 1.5), (1, 0.75, 2), (-0.3, 1.2, 4), (2, 0.1, 0.4)])
    out["yve"] = rows(sc.yve, [(0, 1.5), (1, 4), (2.5, 3), (7, 2), (0.3, 60)])
    write("scalars", out)


# ---------------------------------------------------------------- Bessel family
def bessel():
    out = {}
    nan, inf = math.nan, math.inf
    real = [-60, -12.5, -5, -1.5, -0.2, 0, 0.3, 1, 2.7, 6, 14, 40]
    plane = [complex(a, b) for a, b in
             ((1, 1), (-2, 3), (4, -0.5), (0, 5), (-6, 0.01), (-5, -9), (3, 8), (0.2, -0.1), (-20, 12), (10, 18), (-1, 1.7320508), (30, 1))]
    gi = lambda z: mp.scorergi(z)
    hi = lambda z: mp.scorerhi(z)

    def derivative(f):
        def g(z):
            with mp.workdps(60):
                return mp.diff(f, mp.mpmathify(z), h=mp.mpf(10) ** -18)
        return g

    def scorer(f):
        res = []
        for z in real:
            res.append({"args": [z], "value": enc(mp.re(f(z)))})
        for z in plane:
            res.append({"args": enc([z]), "value": enc(mp.mpc(f(z)))})
        return res

    out["ScorerGi"] = scorer(gi)
    out["ScorerHi"] = scorer(hi)
    out["ScorerGiPrime"] = scorer(derivative(gi))
    out["ScorerHiPrime"] = scorer(derivative(hi))
    out["WeberE"] = rows(
        lambda v, z: mp.re(mp.webere(v, z)),
        [(0, 1), (0, -3), (0.5, 2), (1, 0), (2, 5), (-1.3, 4), (3.7, 30), (12, 8), (0.25, 100)],
    ) + rows(lambda v, z: mp.mpc(mp.webere(v, z)), [(0, 1 + 1j), (0.5, -2 + 3j), (2, 5j), (-1.5, 6 - 8j)])

    def hankel(kind):
        def h(n, z):
            z = mp.mpmathify(z)
            k, flip = kind, 1
            if isinstance(z, mp.mpc) and z.real < 0:  # h1_n(-z) = (-1)^n h2_n(z)
                k, flip, z = 3 - kind, (-1) ** n, -z
            f = mp.hankel1 if k == 1 else mp.hankel2
            return mp.mpc(flip * mp.sqrt(mp.pi / (2 * z)) * f(mp.mpf(n) + 0.5, z))

        return h

    # For a negative real z the principal branches of sqrt and H give a value on the cut of a
    # function that is single valued for integer n, so Re z < 0 uses the parity relation.
    cases = [(0, 1), (0, 0.01), (2, 3.5), (5, 1), (10, 40), (0, 1 + 1j), (3, 2 - 5j), (8, 0.5 + 0.1j), (20, 10 + 1j), (50, 50 + 0.1j), (20, 20j), (25, 6 - 9j), (0, -2 + 1j), (3, -4 - 0.5j),
             (0.5, 2), (1.3, 4 + 2j), (-0.7, 3)]
    out["SphericalHankelH1"] = rows(hankel(1), cases)
    out["SphericalHankelH2"] = rows(hankel(2), cases)

    def yvp(v, z, n):
        with mp.workdps(60):
            r = mp.bessely(v, z, derivative=n) if n else mp.bessely(v, z)
        s = sc.yvp(v, z, n)
        assert abs(complex(r) - s) < 1e-9 * abs(s), (v, z, n, r, s)
        return mp.mpc(r) if isinstance(z, complex) else mp.re(r)

    def yvp_sum(v, z, n):
        with mp.workdps(60):
            r = mp.fsum((-1) ** k * mp.binomial(n, k) * mp.bessely(v - n + 2 * k, z) for k in range(n + 1)) / mp.mpf(2) ** n
        s = sc.yvp(v, z, n)
        assert abs(complex(r) - s) < 1e-8 * abs(s), (v, z, n, r, s)
        return mp.mpc(r) if isinstance(z, complex) else mp.re(r)

    out["yvp"] = rows(
        yvp_sum,
        [(0, 1.0, 1), (1, 2.5, 1), (2, 10.0, 0), (2.5, 3.0, 2), (0.3, 0.2, 3), (7, 6.0, 5), (1, 2 + 1j, 1), (0.5, 3 - 4j, 2)],
    )
    # The derivative itself, by numerical differentiation, for the first rows.
    for r in out["yvp"][:4]:
        v, z, n = r["args"]
        d = mp.diff(lambda t: mp.bessely(v, t), z, n) if n else mp.bessely(v, z)
        assert abs(float(d) - r["value"]) < 1e-12 * abs(r["value"])

    dy = lambda n, z: (mp.bessely(n - 1, z) - mp.bessely(n + 1, z)) / 2

    def polish(f, starts):
        res = []
        for s in starts:
            z = mp.findroot(f, mp.mpmathify(s))
            # SciPy stops its Newton iteration early: its zeros have errors up to about 2e-8.
            assert abs(complex(z) - complex(s)) < 1e-6, (z, s)
            res.append(z)
        return res

    def zeros(fn, f, value):
        res = []
        for nt, cplx in ((6, False), (12, True)):
            z, val = fn(nt, complex=cplx)
            pts = polish(f, z)
            vals = [value(p) for p in pts]
            # SciPy 1.18.1 returns Y1(z) = -Y0'(z) from y0_zeros, but its documentation promises
            # Y0'(z). The reference holds the documented quantity.
            sign = -1 if fn is sc.y0_zeros else 1
            assert np.allclose([sign * complex(v) for v in vals], val, rtol=1e-6)
            if cplx:
                pts, vals = [mp.mpc(p) for p in pts], [mp.mpc(v) for v in vals]
            else:
                pts, vals = [mp.re(p) for p in pts], [mp.re(v) for v in vals]
            res.append({"args": [nt, cplx], "zeros": enc(pts), "values": enc(vals)})
        return res

    out["y0Zeros"] = zeros(sc.y0_zeros, lambda z: mp.bessely(0, z), lambda z: -mp.bessely(1, z))
    out["y1Zeros"] = zeros(sc.y1_zeros, lambda z: mp.bessely(1, z), lambda z: mp.bessely(0, z))
    out["y1pZeros"] = zeros(sc.y1p_zeros, lambda z: dy(1, z), lambda z: mp.bessely(1, z))
    out["ynZeros"] = [
        {"args": [n, nt], "value": enc([mp.re(z) for z in polish(lambda z: mp.bessely(n, z), sc.yn_zeros(n, nt))])}
        for n, nt in ((0, 4), (3, 6), (17, 5), (60, 3))
    ]
    out["ynpZeros"] = [
        {"args": [n, nt], "value": enc([mp.re(z) for z in polish(lambda z: dy(n, z), sc.ynp_zeros(n, nt))])}
        for n, nt in ((0, 4), (3, 6), (17, 5), (60, 3))
    ]

    def wright(a, b, x):
        ref = float(sc.wright_bessel(a, b, x))
        if not (0 < x < inf and a >= 0 and b >= 0 and math.isfinite(ref)):
            return ref
        total, k, peak = mp.mpf(0), 0, mp.mpf(0)
        while True:
            t = mp.mpf(x) ** k / mp.factorial(k) * mp.rgamma(mp.mpf(a) * k + b)
            total += t
            peak = max(peak, t)
            if k > 5 and t < peak * mp.mpf(10) ** -30:
                break
            k += 1
        assert abs(total - ref) < 1e-9 * total, (a, b, x, total, ref)
        return total

    out["wrightBessel"] = rows(
        wright,
        [(1, 1, 1), (0.5, 2, 3), (0, 2, 1.5), (2, 0, 4), (1.5, 1, 0), (1, 0, 0), (0.1, 1, 10), (3, 5, 100), (0.5, 1.1, 0.01),
         (0.01, 3, 20), (1, 1, 5000), (5, 1, 1e8), (0.2, 1, 1e4), (-1, 1, 1), (1, -1, 1), (1, 1, -1), (nan, 1, 1), (1, 1, inf)],
    )
    write("bessel", out)


# ---------------------------------------------------------------- spherical harmonics, Wigner D
def spherical():
    out = {}

    def leg(n, m, t, d):
        v = sc.sph_legendre_p(n, m, t, diff_n=d)
        return [float(x) for x in np.ravel(v)]

    out["sphLegendreP"] = rows(
        leg,
        [(n, m, t, 2) for n, m in ((0, 0), (1, 0), (1, 1), (1, -1), (4, 2), (5, -3), (3, 5), (12, 7)) for t in (0.0, 0.4, 1.9, math.pi, -0.7, 5.0)],
    )
    # High degree: the closed form at 40 digits.
    def closed(n, m, t):
        x = mp.cos(mp.mpf(t))
        with mp.workdps(120):
            p = mp.legenp(n, m, x, type=2)
        return mp.re(mp.sqrt((2 * n + 1) / (4 * mp.pi) * mp.factorial(n - m) / mp.factorial(n + m)) * p)

    out["sphLegendrePHigh"] = rows(closed, [(200, 3, 0.7), (200, 150, 0.7), (300, 290, 1.2)])
    out["sphLegendrePAll"] = [
        {"args": [n, m, t, 2], "value": enc(np.array(sc.sph_legendre_p_all(n, m, t, diff_n=2)))}
        for n, m, t in ((3, 2, 0.8), (2, 4, 2.2), (0, 0, 1.0))
    ]
    allh = []
    for n, m, t, p in ((3, 2, 0.8, 1.1), (2, 3, 2.2, -0.4)):
        y, g, h = sc.sph_harm_y_all(n, m, t, p, diff_n=2)
        allh.append({"args": [n, m, t, p], "value": enc(y), "gradient": enc(g), "hessian": enc(h)})
    out["sphHarmYAll"] = allh

    def wigner(j, m1, m2, psi, theta, phi):
        # <j m1| exp(-i theta J_y) |j m2> by a matrix exponential, then Wolfram's phases.
        dim = int(2 * j + 1)
        ms = [mp.mpf(j) - k for k in range(dim)]
        gen = mp.zeros(dim)  # -i J_y = (J_- - J_+)/2
        for a in range(dim):
            for b in range(dim):
                if ms[a] == ms[b] + 1:
                    gen[a, b] = -mp.sqrt(j * (j + 1) - ms[a] * ms[b]) / 2
                elif ms[a] == ms[b] - 1:
                    gen[a, b] = mp.sqrt(j * (j + 1) - ms[a] * ms[b]) / 2
        d = mp.expm(gen * mp.mpf(theta))[int(j - m1), int(j - m2)]
        return mp.mpc((-1) ** int(m1 - m2) * d * mp.exp(I * (m1 * mp.mpf(psi) + m2 * mp.mpf(phi))))

    out["WignerD"] = rows(
        wigner,
        [(j, j - a, j - b, 0.3, t, -1.1) for j, t in ((0.5, 0.7), (1, 2.1), (1.5, -0.9), (2, 4.0)) for a in range(int(2 * j + 1)) for b in range(int(2 * j + 1))]
        + [(8, 3, -5, 0.3, 1.2, 0.5), (12, 0, 7, 1, 2.9, 0)],
    )
    write("spherical", out)


# ---------------------------------------------------------------- Weierstrass and Siegel theta
def lattice_functions(w1, w3):
    """g2, g3, eta1, eta3 and z -> (P', zeta, sigma) of a lattice from Jacobi theta functions."""
    w1, w3 = mp.mpmathify(w1), mp.mpmathify(w3)
    q = mp.exp(I * mp.pi * w3 / w1)
    th = lambda k, d=0, z=0: mp.jtheta(k, z, q, d)
    u = mp.pi / (2 * w1)
    a, b, c = th(2) ** 4, th(3) ** 4, th(4) ** 4
    e1 = u**2 / 3 * (b + c)
    e2 = u**2 / 3 * (a - c)  # at w1 + w3
    e3 = -(u**2) / 3 * (a + b)
    g2 = 2 * (e1**2 + e2**2 + e3**2)
    g3 = 4 * e1 * e2 * e3
    eta1 = -(mp.pi**2) / (12 * w1) * th(1, 3) / th(1, 1)
    eta3 = (eta1 * w3 - I * mp.pi / 2) / w1

    def at(z):
        z = mp.mpmathify(z)
        t = [th(1, d, u * z) for d in range(4)]
        sigma = mp.exp(eta1 * z * z / (2 * w1)) * t[0] / (u * th(1, 1))
        l1 = t[1] / t[0]
        l2 = t[2] / t[0] - l1**2
        l3 = t[3] / t[0] - 3 * t[2] * t[1] / t[0] ** 2 + 2 * l1**3
        zeta = eta1 * z / w1 + u * l1
        prime = -(u**3) * l3
        p = -eta1 / w1 - u**2 * l2
        assert abs(prime**2 - (4 * p**3 - g2 * p - g3)) <= mp.mpf(10) ** -20 * (1 + abs(prime) ** 2)
        return prime, zeta, sigma

    return {"g": (g2, g3), "e": (e1, e2, e3), "eta": (eta1, -eta1 - eta3, eta3), "at": at}


def real_half_periods(g2, g3):
    """The conventional half-periods for real invariants from the period integrals (DLMF 23.6)."""
    g2, g3 = mp.mpf(g2), mp.mpf(g3)
    r = mp.polyroots([4, 0, -g2, -g3], maxsteps=500, extraprec=200)
    real = sorted((mp.re(e) for e in r if abs(mp.im(e)) < mp.mpf(10) ** -25), reverse=True)

    def half(roots):  # integral from the largest real root to infinity, t = e + s^2
        e = max(mp.re(x) for x in roots if abs(mp.im(x)) < mp.mpf(10) ** -25)
        others = sorted((x for x in roots if x != min(roots, key=lambda y: abs(y - e))), key=lambda x: (mp.re(x), mp.im(x)))
        f = lambda s: 1 / mp.sqrt((s * s + e - others[0]) * (s * s + e - others[1]))
        return mp.re(mp.quad(f, [0, 1, 4, 20, mp.inf]))

    w = half(r)
    v = half([-x for x in r])  # g3 -> -g3 turns the lattice by 90 degrees
    if len(real) == 3:
        return w, mp.mpc(0, v)
    return w, mp.mpc(w / 2, v / 2)


def weierstrass():
    out = {"real": [], "complex": [], "fromPeriods": [], "siegel": []}
    zs = [0.3, 1.1, -2.6, 7.9, complex(0.4, 0.7), complex(-3, 2.2)]
    for g2, g3 in ((4, 0), (3, 0.5), (10, 2), (1, 1), (-2, 3), (0, 1), (0, -1), (5, -2.0), (60, 80), (-1, 0), (0.01, 0.002), (12, 7.9)):
        w1, w3 = real_half_periods(g2, g3)
        lat = lattice_functions(w1, w3)
        assert abs(lat["g"][0] - g2) + abs(lat["g"][1] - g3) < mp.mpf(10) ** -18 * 100, (g2, g3, lat["g"])
        values = []
        for z in zs:
            prime, zeta, sigma = lat["at"](z)
            box = (lambda v: mp.mpc(v)) if isinstance(z, complex) else mp.re
            values.append({"z": enc(z), "prime": enc(box(prime)), "zeta": enc(box(zeta)), "sigma": enc(box(sigma))})
        out["real"].append(
            {"g": [g2, g3], "w1": enc(w1), "w3": enc(w3), "e": enc([mp.mpc(e) for e in lat["e"]]),
             "eta": enc([mp.mpc(e) for e in lat["eta"]]), "values": values}
        )
    # Complex lattices are given by their half-periods; the invariants follow.
    for w1, w3 in ((1, complex(0.3, 1.2)), (complex(1, 0.5), complex(-0.2, 1.4)), (complex(0.6, -0.8), complex(1.5, 1)),
                   (complex(2, 1), complex(5.3, 4.1))):
        lat = lattice_functions(w1, w3)
        values = []
        for z in zs:
            prime, zeta, sigma = lat["at"](z)
            values.append({"z": enc(z), "prime": enc(mp.mpc(prime)), "zeta": enc(mp.mpc(zeta)), "sigma": enc(mp.mpc(sigma))})
        out["complex"].append(
            {"w1": enc(complex(w1)), "w3": enc(w3), "g": enc([mp.mpc(x) for x in lat["g"]]),
             "e": enc([mp.mpc(e) for e in lat["e"]]), "eta": enc([mp.mpc(e) for e in lat["eta"]]), "values": values}
        )
    # The invariants from the plain lattice sum (slow but independent), to about 1e-6.
    w = [mp.mpf(1), mp.mpc(0.5, 0.8)]
    s4 = s6 = 0
    for m in range(-60, 61):
        for n in range(-60, 61):
            if m or n:
                p = complex(2 * m * w[0] + 2 * n * w[1])
                s4 += p**-4
                s6 += p**-6
    lat = lattice_functions(*w)
    assert abs(60 * s4 - lat["g"][0]) < 1e-2 and abs(140 * s6 - lat["g"][1]) < 1e-5
    out["fromPeriods"] = [
        {"w1": enc(a), "w3": enc(b), "g": enc([mp.re(x) for x in lattice_functions(a, b)["g"]])}
        for a, b in ((1, 1j), (1, 2j), (1, complex(0.5, 0.8)), (2.5, 0.3j), (1, complex(-0.5, 1.5)))
    ]

    # Siegel theta: the plain sum over the box |n_i| <= 25.
    def siegel(omega, s, nu1=None, nu2=None, bound=14):
        p = len(s)
        nu1, nu2 = nu1 or [0] * p, nu2 or [0] * p
        with mp.workdps(30):
            total = mp.mpc(0)
            om = [[mp.mpmathify(v) for v in row] for row in omega]
            rng = [mp.mpf(k) for k in range(-bound, bound + 1)]

            def walk(prefix):
                nonlocal total
                if len(prefix) == p:
                    t = [a + b for a, b in zip(prefix, nu1)]
                    q = mp.fsum(om[i][j] * t[i] * t[j] for i in range(p) for j in range(p))
                    l = mp.fsum(t[i] * (mp.mpmathify(s[i]) + nu2[i]) for i in range(p))
                    total += mp.exp(I * mp.pi * (q + 2 * l))
                    return
                for k in rng:
                    walk([*prefix, k])

            walk([])
            return total

    cases = [
        ([[1j]], [0], None, None, 14),
        ([[0.3 + 0.8j]], [0.2 - 0.6j], None, None, 14),
        ([[0.3 + 0.8j]], [0.2 - 0.6j], [0.25], [-0.4], 14),
        ([[0.05j]], [0.1], None, None, 40),
        ([[1j, 0.5 + 0.2j], [0.5 + 0.2j, 0.4 + 1.5j]], [0.3, 0.1 + 0.4j], None, None, 12),
        ([[1j, 0.5 + 0.2j], [0.5 + 0.2j, 0.4 + 1.5j]], [0.3, 0.1 + 0.4j], [0.5, 0.25], [0.1, 0.7], 12),
        ([[1.1j, 0.3j, 0.1], [0.3j, 1.4j, 0.2 + 0.1j], [0.1, 0.2 + 0.1j, 0.5 + 0.9j]], [0.1, 0.2, 0.3 + 0.1j], None, None, 7),
    ]
    for omega, s, n1, n2, bound in cases:
        out["siegel"].append(
            {"omega": enc([[complex(v) for v in row] for row in omega]), "s": enc([complex(v) for v in s]),
             "nu1": enc(n1) if n1 else None, "nu2": enc(n2) if n2 else None, "value": enc(siegel(omega, s, n1, n2, bound))}
        )
    # The genus-1 sum is theta_3.
    assert abs(siegel([[0.3 + 0.8j]], [0.2 - 0.6j]) - mp.jtheta(3, mp.pi * mp.mpc(0.2, -0.6), mp.exp(I * mp.pi * mp.mpc(0.3, 0.8)))) < 1e-14
    write("weierstrass-theta", out)


# ---------------------------------------------------------------- spheroidal functions
class Spheroidal:
    """Spheroidal functions from the power series of the ODE at 0, at 200 digits.

    PS = (1 - x^2)^(m/2) v(x) with an entire v = sum c_k x^k of parity n - m. The eigenvalue makes
    c_K vanish for a large K. The expansion coefficients a^m_{n,k} are projections on P_l^m.
    """

    def __init__(self, n, m, g2):
        self.n, self.m, self.g2 = n, m, mp.mpf(g2)
        self.par = (n - m) % 2
        self.K = 340
        # scipy's cv is lambda + g^2 (prolate) with (1-x^2) S'' ... + (cv - c^2 x^2 - ...) S
        cv = sc.pro_cv(m, n, math.sqrt(g2)) if g2 >= 0 else sc.obl_cv(m, n, math.sqrt(-g2))
        start = mp.mpf(float(cv)) - self.g2
        # Secant iteration on the last coefficient as a function of lambda.
        a, b = start, start + mp.mpf(10) ** -9
        fa, fb = self.series(a)[-1], self.series(b)[-1]
        for _ in range(60):
            if fb == fa or abs(b - a) < mp.mpf(10) ** -185:
                break
            a, b, fa = b, b - fb * (b - a) / (fb - fa), fb
            fb = self.series(b)[-1]
        self.lam = b
        assert abs(self.lam - start) < 1e-6 * (1 + abs(start)), (n, m, g2, self.lam, start)
        self.c = self.series(self.lam)[:230]
        norm = self.moment(self.c, self.c)
        want = mp.mpf(2) / (2 * n + 1) * mp.factorial(n + m) / mp.factorial(n - m)
        f = mp.sqrt(want / norm)
        self.c = [f * v for v in self.c]
        ref = self.ferrers(n)
        if g2 >= 0:
            flip = self.c[self.par] * ref[self.par] < 0
        else:
            flip = sum(self.c) * sum(ref) < 0
        if flip:
            self.c = [-v for v in self.c]
        ls = list(range(m + self.par, 180, 2))
        self.a = {}
        for l in ls:
            p = self.ferrers(l)
            proj = self.moment(self.c, p) * mp.mpf(2 * l + 1) / 2 * mp.factorial(l - m) / mp.factorial(l + m)
            if l > n and abs(proj) < mp.mpf(10) ** -140:
                break  # below the absolute accuracy of the projection
            self.a[l] = (-1) ** ((l - n) // 2) * proj
        self.am = {
            l: v * mp.factorial(n - m) * mp.factorial(l + m) / (mp.factorial(n + m) * mp.factorial(l - m))
            for l, v in self.a.items()
        }
        self.A = mp.fsum((-1) ** ((l - n) // 2) * v for l, v in self.a.items())
        self.Am = mp.fsum((-1) ** ((l - n) // 2) * v for l, v in self.am.items())

    def series(self, lam, start=None, size=None):
        m, g2, K = self.m, self.g2, size or self.K
        mu = lam - m * (m + 1) + g2
        c = [mp.mpf(0)] * (K + 1)
        c[self.par if start is None else start] = mp.mpf(1)
        for k in range(0, K - 1):
            v = (k * (k - 1) + 2 * (m + 1) * k - mu) * c[k] + (g2 * c[k - 2] if k >= 2 else 0)
            if k + 2 > 1 and v != 0:
                c[k + 2] = v / ((k + 2) * (k + 1))
        return c if (K - self.par) % 2 == 0 or start is not None else c[:-1]

    def ferrers(self, l):
        """Coefficients of P_l^m / (1 - x^2)^(m/2): (-1)^m d^m/dx^m P_l."""
        c = [mp.mpf(0)] * (l + 1)
        for k in range(l // 2 + 1):
            c[l - 2 * k] = (-1) ** k * mp.binomial(l, k) * mp.binomial(2 * l - 2 * k, l) / mp.mpf(2) ** l
        for _ in range(self.m):
            c = [(i + 1) * c[i + 1] for i in range(len(c) - 1)]
        return [(-1) ** self.m * v for v in c]

    def moment(self, a, b):
        """integral of (1 - x^2)^m a(x) b(x) over [-1, 1]."""
        prod = [mp.mpf(0)] * (len(a) + len(b))
        for i, x in enumerate(a):
            if x:
                for j, y in enumerate(b):
                    prod[i + j] += x * y
        return mp.fsum(v * mp.beta(mp.mpf(j + 1) / 2, self.m + 1) for j, v in enumerate(prod) if v and j % 2 == 0)

    def prefactor(self, x, v, dv):
        s = abs(1 - x * x) ** (mp.mpf(self.m) / 2)
        return s * v, s * (dv - self.m * x * v / (1 - x * x))

    def ps(self, x):
        x = mp.mpf(x)
        v = mp.fsum(c * x**k for k, c in enumerate(self.c))
        dv = mp.fsum(k * c * x ** (k - 1) for k, c in enumerate(self.c) if k)
        return self.prefactor(x, v, dv)

    def qs(self, x):
        x = mp.mpf(x)
        c = self.series(self.lam, start=1 - self.par, size=1500)
        w = mp.factorial(self.n + self.m) / mp.factorial(self.n - self.m) * self.A * self.Am
        # Wronskian at 0: PS QS' - PS' QS = w
        f = w / self.c[0] if self.par == 0 else -w / self.c[1]
        v = f * mp.fsum(a * x**k for k, a in enumerate(c) if a)
        dv = f * mp.fsum(k * a * x ** (k - 1) for k, a in enumerate(c) if k and a)
        return self.prefactor(x, v, dv)

    def radial(self, kind, z):
        g, z = mp.sqrt(self.g2), mp.mpf(z)
        f = mp.besselj if kind == 1 else mp.bessely
        psi = lambda l, x: mp.sqrt(mp.pi / (2 * x)) * f(l + mp.mpf(1) / 2, x)
        x = g * z
        s = mp.fsum(v * psi(l, x) for l, v in self.am.items()) / self.Am
        d = mp.fsum(v * g * (l / x * psi(l, x) - psi(l + 1, x)) for l, v in self.am.items()) / self.Am
        t = 1 - 1 / z**2
        p = t ** (mp.mpf(self.m) / 2)
        return p * s, p * (d + self.m * s / (z**3 * t))


def spheroidal():
    mp.mp.dps = 200
    out = {"angular": [], "radial": [], "joining": [], "scipy": []}
    for n, m, g2 in ((0, 0, 1), (1, 0, 4), (2, 1, 2.25), (3, 3, 9), (4, 2, 0.01), (5, 0, 30), (6, 3, 100), (0, 0, 36), (0, 0, -4), (3, 1, -25), (4, 0, -9)):
        gamma = math.sqrt(g2) if g2 >= 0 else complex(0, math.sqrt(-g2))
        s = Spheroidal(n, m, g2)
        values = []
        for x in (-0.8, 0.0, 0.35, 0.9):
            ps, qs = s.ps(x), s.qs(x)
            values.append({"x": x, "ps": enc(list(ps)), "qs": enc(list(qs))})
            if g2 > 0:  # SciPy has another normalisation: compare the logarithmic derivative.
                f, d = sc.pro_ang1(m, n, gamma, x)
                assert abs(d * float(ps[0]) - f * float(ps[1])) < 1e-6 * (abs(float(ps[0] * d)) + abs(f * float(ps[1])) + 1e-6)
        out["angular"].append(
            {"n": n, "m": m, "gamma": enc(gamma), "factor": enc(s.A), "factorNegative": enc(s.Am), "values": values}
        )
        if g2 > 0:
            vals = []
            for z in (2.5, 4.0, 12.0):
                a, b = s.radial(1, z), s.radial(2, z)
                w = (a[0] * b[1] - a[1] * b[0]) * gamma * (mp.mpf(z) ** 2 - 1)
                assert abs(w - 1) < mp.mpf(10) ** -13, (n, m, g2, z, w)
                r1 = sc.pro_rad1(m, n, gamma, z)
                assert abs(float(a[0]) - r1[0]) < 1e-7 * (abs(r1[0]) + abs(r1[1])), (n, m, g2, z, a, r1)
                vals.append({"z": z, "s1": enc(list(a)), "s2": enc(list(b))})
            # K = S1(z) / ((z^2 - 1)^(m/2) v(z)) without the Condon-Shortley sign.
            v = s.ps(2.5)[0] * (-1) ** m
            out["radial"].append({"n": n, "m": m, "gamma": gamma, "joining": enc(s.radial(1, 2.5)[0] / v), "values": vals})
    # Near z = 1, from SciPy only.
    for m, n, c in ((0, 0, 1.0), (0, 2, 3.0), (1, 2, 2.0), (2, 3, 5.0)):
        for z in (1.02, 1.2, 1.6):
            a, b = sc.pro_rad1(m, n, c, z), sc.pro_rad2(m, n, c, z)
            w = (a[0] * b[1] - a[1] * b[0]) * c * (z * z - 1)
            out["scipy"].append({"n": n, "m": m, "gamma": c, "z": z, "s1": enc(a), "s2": enc(b), "wronskian": enc(w)})
    mp.mp.dps = 40
    write("spheroidal", out)


if __name__ == "__main__":
    import sys

    topics = [polynomials, scalars, bessel, spherical, weierstrass, spheroidal]
    for topic in topics:
        if len(sys.argv) == 1 or topic.__name__ in sys.argv[1:]:
            topic()
            print("wrote", topic.__name__)

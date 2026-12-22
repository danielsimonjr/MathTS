#!/usr/bin/env python3
"""
Differential oracle fixture generator for GitHub Issue #1676 (STAT-1).

Generates pinned high-precision reference values using SciPy 1.18.1, NumPy 2.5.5,
SymPy 1.14.0, and mpmath 1.3.0. Tests read the checked-in JSON fixture directly
without invoking Python at test time.

Usage:
    python3 statistics/tests/stat-1676/oracle-data/stat-1676-oracle-ref.py
"""
from __future__ import annotations

import json
import math
import pathlib
import sys
import numpy as np
import scipy
import scipy.stats as stats
import scipy.special as special
import scipy.optimize as optimize
import sympy
import mpmath

mpmath.mp.dps = 50


def safe_float(v) -> float | str | None:
    x = float(v)
    if math.isnan(x):
        return "NaN"
    if math.isinf(x):
        return "Infinity" if x > 0 else "-Infinity"
    return x


_GL_X, _GL_W = np.polynomial.legendre.leggauss(256)
_GL_U = 0.5 * (_GL_X + 1.0)
_GL_WU = 0.5 * _GL_W


def quad_lmoment_continuous(ppf_fn, r: int) -> float:
    """Compute r-th L-moment integral_0^1 Q(u) P*_{r-1}(u) du via 256-pt Gauss-Legendre."""
    k = r - 1
    # Composite split: [0, 1e-3], [1e-3, 1-1e-3], [1-1e-3, 1] for tail accuracy on heavy tails
    total = 0.0
    for a, b in ((0.0, 1e-4), (1e-4, 1e-2), (1e-2, 1.0 - 1e-2), (1.0 - 1e-2, 1.0 - 1e-4), (1.0 - 1e-4, 1.0)):
        u = a + (b - a) * _GL_U
        w = (b - a) * _GL_WU
        if k == 0:
            pk = np.ones_like(u)
        elif k == 1:
            pk = 2.0 * u - 1.0
        else:
            p0 = np.ones_like(u)
            p1 = 2.0 * u - 1.0
            for n in range(1, k):
                p2 = ((2 * n + 1) * (2.0 * u - 1.0) * p1 - n * p0) / (n + 1)
                p0, p1 = p1, p2
            pk = p1
        total += float(np.sum(w * ppf_fn(u) * pk))
    return total


def quad_lmoment_discrete(dist, r: int) -> float:
    """Compute r-th L-moment for a discrete distribution via integral_0^1 Q(u) P*_{r-1}(u) du."""
    # Q(u) is piecewise constant on (F(k-1), F(k)], so exact sum over support integers k
    # of k * int_{F(k-1)}^{F(k)} P*_{r-1}(u) du!
    a, b = dist.support()
    lo = int(a) if math.isfinite(a) else int(dist.ppf(1e-14)) - 5
    hi = int(b) if math.isfinite(b) else int(dist.isf(1e-14)) + 5

    # Antiderivative of P*_k(u) = sum_{j=0}^k (-1)^(k-j) C(k,j) C(k+j,j) u^(j+1) / (j+1)
    k = r - 1
    coeffs = [((-1) ** (k - j)) * math.comb(k, j) * math.comb(k + j, j) / (j + 1) for j in range(k + 1)]

    def antideriv(u: float) -> float:
        s = 0.0
        p = u
        for c in coeffs:
            s += c * p
            p *= u
        return s

    total = 0.0
    prev_f = 0.0
    for x in range(lo, hi + 1):
        curr_f = float(dist.cdf(x))
        if curr_f > prev_f:
            total += x * (antideriv(curr_f) - antideriv(prev_f))
            prev_f = curr_f
        if 1.0 - prev_f < 1e-15:
            break
    return float(total)


def build_family_entry(name: str, dist, kind: str, xs: list[float], sample: list[float],
                       mgf_t: float | None = 0.1, cf_t: float = 0.5,
                       has_finite_moments: int = 4, loc_scale_x: float = 5.0) -> dict:
    mean, var, skew, kurt = dist.stats(moments="mvsk")
    H = float(dist.entropy())
    logH_re = math.log(abs(H)) if H != 0 else float("-inf")
    logH_im = math.pi if H < 0 else 0.0
    lo_sup, hi_sup = dist.support()

    ps = [0.01, 0.25, 0.5, 0.75, 0.99]
    log_ps = [-0.5, -5.0, -30.0]

    if kind == "continuous":
        dens = [safe_float(dist.pdf(x)) for x in xs]
        log_dens = [safe_float(dist.logpdf(x)) for x in xs]
        sample_ll = float(np.sum(dist.logpdf(sample)))
        lmoms = [safe_float(quad_lmoment_continuous(dist.ppf, r)) for r in range(1, 5)] if has_finite_moments >= 1 else []
    else:
        dens = [safe_float(dist.pmf(x)) for x in xs]
        log_dens = [safe_float(dist.logpmf(x)) for x in xs]
        sample_ll = float(np.sum(dist.logpmf(sample)))
        lmoms = [safe_float(quad_lmoment_discrete(dist, r)) for r in range(1, 5)]

    cdfs = [safe_float(dist.cdf(x)) for x in xs]
    logcdfs = [safe_float(dist.logcdf(x)) for x in xs]
    sfs = [safe_float(dist.sf(x)) for x in xs]
    logsfs = [safe_float(dist.logsf(x)) for x in xs]
    hazards = [
        safe_float(float(dist.pdf(x) if kind == "continuous" else dist.pmf(x)) / float(dist.sf(x)))
        if float(dist.sf(x)) > 0 else "Infinity"
        for x in xs
    ]

    quants = [safe_float(dist.ppf(p)) for p in ps]
    isfs = [safe_float(dist.isf(p)) for p in ps]
    # ilogcdf / ilogccdf via ppf(exp(lp)) / isf(exp(lq)); for F use exact betaincinv to avoid 1-q cancellation
    ilogcdfs = [safe_float(dist.ppf(math.exp(lp))) for lp in log_ps]
    if name == "f":
        d1, d2 = 6.0, 12.0
        ilogccdfs = []
        for lp in log_ps:
            y = float(special.betaincinv(d2 / 2.0, d1 / 2.0, math.exp(lp)))
            ilogccdfs.append(safe_float(d2 * (1.0 - y) / (d1 * y)))
    else:
        ilogccdfs = [safe_float(dist.isf(math.exp(lp))) for lp in log_ps]

    raw_moments = [safe_float(dist.moment(n)) for n in range(1, has_finite_moments + 1)]
    # Central moments from raw moments
    mu_val = float(mean)
    central_moments = []
    if math.isfinite(mu_val):
        raw_vals = [1.0] + [float(dist.moment(n)) for n in range(1, has_finite_moments + 1)]
        for n in range(1, has_finite_moments + 1):
            cm = sum(math.comb(n, k) * ((-mu_val) ** (n - k)) * raw_vals[k] for k in range(n + 1))
            central_moments.append(safe_float(cm))

    # Characteristic function E[exp(i * t * X)]
    if kind == "continuous":
        from scipy.integrate import quad
        q_lo = float(dist.ppf(1e-14))
        q_hi = float(dist.isf(1e-14))
        cf_re, _ = quad(lambda x: math.cos(cf_t * x) * float(dist.pdf(x)), q_lo, q_hi, limit=200, epsabs=1e-12, epsrel=1e-11)
        cf_im, _ = quad(lambda x: math.sin(cf_t * x) * float(dist.pdf(x)), q_lo, q_hi, limit=200, epsabs=1e-12, epsrel=1e-11)
    else:
        lo_k = int(lo_sup) if math.isfinite(lo_sup) else int(dist.ppf(1e-15)) - 5
        hi_k = int(hi_sup) if math.isfinite(hi_sup) else int(dist.isf(1e-15)) + 5
        ks = np.arange(lo_k, hi_k + 1)
        pmfs = dist.pmf(ks)
        cf_re = float(np.sum(np.cos(cf_t * ks) * pmfs))
        cf_im = float(np.sum(np.sin(cf_t * ks) * pmfs))

    mgf_val = None
    cmgf_val = None
    if mgf_t is not None:
        if kind == "continuous":
            from scipy.integrate import quad
            q_lo = float(dist.ppf(1e-14))
            q_hi = float(dist.isf(1e-14))
            def mgf_integrand(x: float) -> float:
                lp = float(dist.logpdf(x))
                if not math.isfinite(lp):
                    return 0.0
                v = mgf_t * x + lp
                return math.exp(v) if -740 < v < 700 else 0.0
            mgf_num, _ = quad(mgf_integrand, q_lo, q_hi, limit=200, epsabs=1e-12, epsrel=1e-11)
            mgf_val = safe_float(mgf_num)
            if math.isfinite(mu_val):
                cmgf_val = safe_float(mgf_num * math.exp(-mgf_t * mu_val))
        else:
            lo_k = int(lo_sup) if math.isfinite(lo_sup) else int(dist.ppf(1e-15)) - 5
            hi_k = int(hi_sup) if math.isfinite(hi_sup) else int(dist.isf(1e-15)) + 20
            ks = np.arange(lo_k, hi_k + 1)
            lpmfs = dist.logpmf(ks)
            mgf_num = float(np.sum(np.exp(mgf_t * ks + lpmfs)))
            mgf_val = safe_float(mgf_num)
            if math.isfinite(mu_val):
                cmgf_val = safe_float(mgf_num * math.exp(-mgf_t * mu_val))

    # withLocScale(loc=3.5, scale=2.0) checks
    loc_s, scale_s = 3.5, 2.0
    z_ls = (loc_scale_x - loc_s) / scale_s
    ls_pdf = (float(dist.pdf(z_ls)) / scale_s) if kind == "continuous" else float(dist.pmf(z_ls))
    ls_entropy = H + (math.log(scale_s) if kind == "continuous" else 0.0)

    return {
        "name": name,
        "kind": kind,
        "xs": xs,
        "sample": sample,
        "mean": safe_float(mean),
        "variance": safe_float(var),
        "std": safe_float(dist.std()),
        "skewness": safe_float(skew),
        "kurtosis": safe_float(kurt),
        "median": safe_float(dist.median()),
        "entropy": safe_float(H),
        "logentropy": {"re": safe_float(logH_re), "im": safe_float(logH_im)},
        "support": [safe_float(lo_sup), safe_float(hi_sup)],
        "interval90": [safe_float(v) for v in dist.interval(0.90)],
        "interval95": [safe_float(v) for v in dist.interval(0.95)],
        "dens": dens,
        "logDens": log_dens,
        "cdf": cdfs,
        "logcdf": logcdfs,
        "sf": sfs,
        "logsf": logsfs,
        "hazard": hazards,
        "ps": ps,
        "quantile": quants,
        "isf": isfs,
        "logPs": log_ps,
        "ilogcdf": ilogcdfs,
        "ilogccdf": ilogccdfs,
        "rawMoments": raw_moments,
        "centralMoments": central_moments,
        "lmoments": lmoms,
        "cfT": cf_t,
        "cf": {"re": safe_float(cf_re), "im": safe_float(cf_im)},
        "mgfT": mgf_t,
        "mgf": mgf_val,
        "cmgf": cmgf_val,
        "logLikelihood": safe_float(sample_ll),
        "nnlf": safe_float(-sample_ll),
        "locScale": {
            "loc": loc_s,
            "scale": scale_s,
            "x": loc_scale_x,
            "mean": safe_float(loc_s + scale_s * float(mean)),
            "variance": safe_float(scale_s * scale_s * float(var)),
            "std": safe_float(scale_s * float(dist.std())),
            "entropy": safe_float(ls_entropy),
            "pdf": safe_float(ls_pdf),
            "cdf": safe_float(dist.cdf(z_ls)),
            "sf": safe_float(dist.sf(z_ls)),
            "quantile075": safe_float(loc_s + scale_s * float(dist.ppf(0.75))),
            "isf025": safe_float(loc_s + scale_s * float(dist.isf(0.25))),
        },
    }


def generate() -> dict:
    families = {}
    specs = [
        ("normal", stats.norm(loc=2.5, scale=1.7), "continuous", [0.8, 2.5, 6.2], [1.2, 2.5, 3.8, 4.1], 0.1, 0.5, 4, 6.0),
        ("exponential", stats.expon(scale=1.0 / 1.4), "continuous", [0.2, 1.0, 3.5], [0.4, 0.9, 1.7, 2.1], 0.2, 0.5, 4, 5.5),
        ("uniform", stats.uniform(loc=-2.0, scale=7.0), "continuous", [-1.5, 1.5, 4.5], [-1.0, 0.5, 2.2, 4.0], 0.1, 0.5, 4, 6.0),
        ("logNormal", stats.lognorm(s=0.7, scale=math.exp(0.3)), "continuous", [0.5, 1.5, 4.0], [0.8, 1.4, 2.3, 3.1], None, 0.5, 4, 7.0),
        ("gamma", stats.gamma(a=2.5, scale=1.0 / 0.8), "continuous", [0.6, 2.5, 6.0], [1.1, 2.4, 3.5, 5.2], 0.1, 0.5, 4, 8.0),
        ("chiSquared", stats.chi2(df=5.0), "continuous", [1.0, 4.5, 11.0], [2.1, 4.3, 5.8, 8.7], 0.1, 0.5, 4, 10.0),
        ("beta", stats.beta(a=2.3, b=4.1), "continuous", [0.15, 0.35, 0.72], [0.2, 0.35, 0.48, 0.65], 0.5, 0.5, 4, 4.2),
        ("t", stats.t(df=7.0), "continuous", [-1.5, 0.0, 2.3], [-1.2, 0.1, 0.8, 1.9], None, 0.5, 4, 5.0),
        ("f", stats.f(dfn=6.0, dfd=12.0), "continuous", [0.4, 1.1, 3.2], [0.5, 1.0, 1.8, 2.7], None, 0.5, 4, 6.0),
        ("weibull", stats.weibull_min(c=2.2, scale=3.5), "continuous", [1.0, 3.0, 5.5], [1.4, 2.8, 3.6, 4.9], 0.1, 0.5, 4, 8.0),
        ("pareto", stats.pareto(b=4.5, scale=2.0), "continuous", [2.2, 3.0, 6.0], [2.3, 2.8, 3.7, 5.1], None, 0.5, 4, 9.0),
        ("rayleigh", stats.rayleigh(scale=2.5), "continuous", [1.0, 2.5, 5.0], [1.2, 2.4, 3.1, 4.5], 0.1, 0.5, 4, 8.0),
        ("triangular", stats.triang(c=(2.5 - 1.0) / 5.0, loc=1.0, scale=5.0), "continuous", [1.5, 2.5, 4.8], [1.6, 2.4, 3.2, 4.5], 0.1, 0.5, 4, 8.0),
        ("gumbel", stats.gumbel_r(loc=1.5, scale=2.2), "continuous", [-0.5, 1.5, 5.0], [0.2, 1.8, 2.9, 4.6], 0.1, 0.5, 4, 6.0),
        ("invGauss", stats.invgauss(mu=2.0 / 3.0, scale=3.0), "continuous", [0.6, 1.8, 4.5], [0.9, 1.6, 2.4, 3.8], 0.1, 0.5, 4, 7.0),
        ("binomial", stats.binom(n=12, p=0.35), "discrete", [1, 4, 8], [2, 4, 5, 6], 0.1, 0.5, 4, 11.5),
        ("poisson", stats.poisson(mu=4.2), "discrete", [1, 4, 8], [2, 4, 5, 7], 0.1, 0.5, 4, 11.5),
        ("hypergeometric", stats.hypergeom(M=30, n=12, N=8), "discrete", [1, 3, 6], [2, 3, 4, 5], 0.1, 0.5, 4, 9.5),
        ("negativeBinomial", stats.nbinom(n=5, p=0.4), "discrete", [2, 7, 15], [4, 7, 9, 12], 0.05, 0.5, 4, 17.5),
        ("discreteUniform", stats.randint(low=-3, high=8), "discrete", [-3, 2, 7], [-2, 0, 3, 6], 0.1, 0.5, 4, 7.5),
    ]

    for row in specs:
        name = row[0]
        families[name] = build_family_entry(*row)

    # Extreme tail oracle via mpmath (50 digits precision)
    def mp_normal_sf(z):
        return mpmath.erfc(mpmath.mpf(z) / mpmath.sqrt(2)) / 2

    def mp_normal_logsf(z):
        return mpmath.log(mp_normal_sf(z))

    def mp_gamma_sf(a, x):
        return mpmath.gammainc(mpmath.mpf(a), mpmath.mpf(x), regularized=True)

    tails = {
        "normal_sf_10": safe_float(mp_normal_sf(10)),
        "normal_logsf_10": safe_float(mp_normal_logsf(10)),
        "normal_logsf_50": safe_float(mp_normal_logsf(50)),
        "normal_logcdf_neg50": safe_float(mp_normal_logsf(50)),
        "expon_logsf_800": -800.0,
        "gamma_3_1_sf_40": safe_float(mp_gamma_sf(3, 40)),
        "gamma_3_1_logsf_100": safe_float(mpmath.log(mp_gamma_sf(3, 100))),
        "chi2_5_sf_80": safe_float(mp_gamma_sf(2.5, 40)),
        "chi2_5_logsf_200": safe_float(mpmath.log(mp_gamma_sf(2.5, 100))),
        "weibull_2_1_logsf_30": -900.0,
        "gumbel_0_1_sf_30": safe_float(-mpmath.expm1(-mpmath.exp(-30))),
        "gumbel_0_1_logsf_100": -100.0,
        "pareto_3_1_sf_1e6": safe_float(mpmath.power(mpmath.mpf("1e6"), -3)),
        "pareto_3_1_logsf_1e6": safe_float(-3 * mpmath.log(mpmath.mpf("1e6"))),
        "rayleigh_1_logsf_40": -800.0,
        "t_5_sf_1e4": safe_float(stats.t.sf(1e4, df=5)),
        "t_5_logsf_1e4": safe_float(stats.t.logsf(1e4, df=5)),
        "f_5_10_sf_1e4": safe_float(stats.f.sf(1e4, 5, 10)),
        "f_5_10_logsf_1e4": safe_float(stats.f.logsf(1e4, 5, 10)),
        "poisson_3_sf_25": safe_float(stats.poisson.sf(25, 3)),
        "poisson_3_logsf_30": safe_float(stats.poisson.logsf(30, 3)),
        "binom_50_02_sf_30": safe_float(stats.binom.sf(30, 50, 0.2)),
        "binom_50_02_logsf_35": safe_float(stats.binom.logsf(35, 50, 0.2)),
    }

    # Multivariate Normal oracle
    mvn_mean = [1.0, -2.0, 0.5]
    mvn_cov = [[2.0, 0.5, -0.3], [0.5, 1.5, 0.2], [-0.3, 0.2, 1.0]]
    mvn_x = [1.4, -1.2, 0.9]
    mvn_dist = stats.multivariate_normal(mean=mvn_mean, cov=mvn_cov)
    mvn = {
        "mean": mvn_mean,
        "cov": mvn_cov,
        "x": mvn_x,
        "pdf": safe_float(mvn_dist.pdf(mvn_x)),
        "logpdf": safe_float(mvn_dist.logpdf(mvn_x)),
        "entropy": safe_float(mvn_dist.entropy()),
    }

    # Derived distributions: rv_histogram, rv_discrete, truncnorm, mixture
    hist_counts = [2.0, 5.0, 3.0]
    hist_edges = [0.0, 1.0, 3.0, 4.0]
    rv_h = stats.rv_histogram((hist_counts, hist_edges), density=False)
    rv_hist_oracle = {
        "counts": hist_counts,
        "edges": hist_edges,
        "mean": safe_float(rv_h.mean()),
        "variance": safe_float(rv_h.var()),
        "entropy": safe_float(rv_h.entropy()),
        "xs": [0.5, 1.5, 3.5],
        "pdf": [safe_float(rv_h.pdf(x)) for x in [0.5, 1.5, 3.5]],
        "cdf": [safe_float(rv_h.cdf(x)) for x in [0.5, 1.5, 3.5]],
        "sf": [safe_float(rv_h.sf(x)) for x in [0.5, 1.5, 3.5]],
        "ps": [0.1, 0.5, 0.9],
        "quantile": [safe_float(rv_h.ppf(p)) for p in [0.1, 0.5, 0.9]],
    }

    disc_vals = [-2, 0, 3, 7]
    disc_probs = [0.1, 0.3, 0.4, 0.2]
    rv_d = stats.rv_discrete(name="custom", values=(disc_vals, disc_probs))
    rv_disc_oracle = {
        "values": disc_vals,
        "probs": disc_probs,
        "mean": safe_float(rv_d.mean()),
        "variance": safe_float(rv_d.var()),
        "skewness": safe_float(rv_d.stats(moments="s")),
        "kurtosis": safe_float(rv_d.stats(moments="k")),
        "entropy": safe_float(rv_d.entropy()),
        "cdf": [safe_float(rv_d.cdf(k)) for k in [-3, -2, 0, 2, 3, 7, 9]],
        "sf": [safe_float(rv_d.sf(k)) for k in [-3, -2, 0, 2, 3, 7, 9]],
        "quantile": [safe_float(rv_d.ppf(p)) for p in [0.05, 0.1, 0.4, 0.7, 0.95]],
    }

    tn = stats.truncnorm(-1.0, 2.0, loc=0.0, scale=1.0)
    trunc_oracle = {
        "mean": safe_float(tn.mean()),
        "variance": safe_float(tn.var()),
        "entropy": safe_float(tn.entropy()),
        "xs": [-0.5, 0.5, 1.5],
        "pdf": [safe_float(tn.pdf(x)) for x in [-0.5, 0.5, 1.5]],
        "cdf": [safe_float(tn.cdf(x)) for x in [-0.5, 0.5, 1.5]],
        "sf": [safe_float(tn.sf(x)) for x in [-0.5, 0.5, 1.5]],
        "quantile": [safe_float(tn.ppf(p)) for p in [0.1, 0.5, 0.9]],
    }

    # Fit distribution oracle (SciPy 1.18.1)
    fit_samples = {
        "weibull": [1.1, 1.8, 2.3, 2.7, 3.1, 3.6, 4.2, 5.0],
        "gumbel": [0.4, 1.2, 1.9, 2.1, 2.8, 3.5, 4.9, 6.2],
        "beta": [0.12, 0.25, 0.31, 0.38, 0.45, 0.52, 0.61, 0.74],
        "pareto": [2.0, 2.3, 2.7, 3.1, 3.9, 5.2, 7.5],
        "rayleigh": [0.9, 1.5, 2.1, 2.6, 3.0, 3.7, 4.4],
        "invgauss": [0.7, 1.2, 1.5, 2.1, 2.9, 3.8, 5.1],
        "laplace": [-2.3, -1.1, -0.4, 0.2, 0.8, 1.5, 3.1],
        "cauchy": [-3.5, -0.8, 0.1, 0.4, 0.9, 1.6, 4.8],
        "logistic": [-1.8, -0.6, 0.3, 0.9, 1.4, 2.2, 3.5],
        "chi2": [1.4, 2.9, 4.2, 5.1, 6.8, 8.5, 11.2],
        "t": [-3.2, -1.1, -0.3, 0.2, 0.5, 1.3, 2.9, 5.1],
    }
    w_k, _, w_lam = stats.weibull_min.fit(fit_samples["weibull"], floc=0)
    g_mu, g_beta = stats.gumbel_r.fit(fit_samples["gumbel"])
    b_a, b_b, _, _ = stats.beta.fit(fit_samples["beta"], floc=0, fscale=1)
    p_b, _, p_xm = stats.pareto.fit(fit_samples["pareto"], floc=0)
    r_loc, r_sig = stats.rayleigh.fit(fit_samples["rayleigh"], floc=0)
    ig_mu_ratio, _, ig_lam = stats.invgauss.fit(fit_samples["invgauss"], floc=0)
    lap_loc, lap_scale = stats.laplace.fit(fit_samples["laplace"])
    cau_loc, cau_scale = stats.cauchy.fit(fit_samples["cauchy"])
    log_loc, log_scale = stats.logistic.fit(fit_samples["logistic"])
    chi_df, _, _ = stats.chi2.fit(fit_samples["chi2"], floc=0, fscale=1)
    t_df, t_loc, t_scale = stats.t.fit(fit_samples["t"])

    # Censored MLE oracle via SciPy CensoredData
    cens_exp_unc = [1.2, 2.5, 3.1, 4.8]
    cens_exp_right = [5.0, 6.5]
    cd_exp = stats.CensoredData(uncensored=cens_exp_unc, right=cens_exp_right)
    _, cens_exp_scale = stats.expon.fit(cd_exp, floc=0)

    cens_norm_unc = [1.5, 2.2, 2.8, 3.5, 4.1]
    cens_norm_right = [4.5, 5.0]
    cd_norm = stats.CensoredData(uncensored=cens_norm_unc, right=cens_norm_right)
    cens_norm_mu, cens_norm_sd = stats.norm.fit(cd_norm)

    fits = {
        "samples": fit_samples,
        "weibull": {"k": float(w_k), "lambda": float(w_lam)},
        "gumbel": {"mu": float(g_mu), "beta": float(g_beta)},
        "beta": {"alpha": float(b_a), "beta": float(b_b)},
        "pareto": {"b": float(p_b), "xm": float(p_xm)},
        "rayleigh": {"sigma": float(r_sig)},
        "invgauss": {"mu": float(ig_mu_ratio * ig_lam), "lambda": float(ig_lam)},
        "laplace": {"loc": float(lap_loc), "scale": float(lap_scale)},
        "cauchy": {"loc": float(cau_loc), "scale": float(cau_scale)},
        "logistic": {"loc": float(log_loc), "scale": float(log_scale)},
        "chi2": {"df": float(chi_df)},
        "t": {"df": float(t_df), "loc": float(t_loc), "scale": float(t_scale)},
        "censoredExpon": {
            "uncensored": cens_exp_unc,
            "right": cens_exp_right,
            "lambda": float(1.0 / cens_exp_scale),
        },
        "censoredNorm": {
            "uncensored": cens_norm_unc,
            "right": cens_norm_right,
            "mean": float(cens_norm_mu),
            "std": float(cens_norm_sd),
        },
    }

    # SciPy Covariance oracle
    cov_mat = np.array([[4.0, 1.2, -0.6], [1.2, 2.5, 0.4], [-0.6, 0.4, 1.8]])
    cov_L = np.linalg.cholesky(cov_mat)
    cov_prec = np.linalg.inv(cov_mat)
    cov_obj = stats.Covariance.from_cholesky(cov_L)
    cov_v = np.array([1.5, -0.7, 2.2])
    cov_oracle = {
        "matrix": cov_mat.tolist(),
        "cholesky": cov_L.tolist(),
        "precision": cov_prec.tolist(),
        "vector": cov_v.tolist(),
        "whiten": cov_obj.whiten(cov_v).tolist(),
        "colorize": cov_obj.colorize(cov_v).tolist(),
        "logPdet": float(cov_obj.log_pdet),
        "rank": int(cov_obj.rank),
    }

    # SymPy Birnbaum importance exact oracle for 2-out-of-3 & series-parallel bridge
    p1, p2, p3 = sympy.symbols("p1 p2 p3")
    R_2of3 = p1 * p2 + p1 * p3 + p2 * p3 - 2 * p1 * p2 * p3
    sub_vals = {p1: sympy.Rational(9, 10), p2: sympy.Rational(8, 10), p3: sympy.Rational(7, 10)}
    birnbaum_2of3 = [float(sympy.diff(R_2of3, pv).subs(sub_vals)) for pv in (p1, p2, p3)]

    # Matern covariance kernel via mpmath besselk
    def mp_matern(d, sigma, l, nu):
        x = mpmath.sqrt(2 * mpmath.mpf(nu)) * mpmath.mpf(d) / mpmath.mpf(l)
        return float((mpmath.mpf(sigma) ** 2) * (mpmath.power(2, 1 - mpmath.mpf(nu)) / mpmath.gamma(nu)) * mpmath.power(x, nu) * mpmath.besselk(nu, x))

    matern_oracle = {
        "nu05": mp_matern(1.3, 2.0, 1.7, 0.5),
        "nu15": mp_matern(1.3, 2.0, 1.7, 1.5),
        "nu25": mp_matern(1.3, 2.0, 1.7, 2.5),
        "nu35": mp_matern(1.3, 2.0, 1.7, 3.5),
    }

    # Exact Cox PH partial likelihood & Efron MLE on a classic 10-subject dataset
    cox_times = np.array([2.0, 3.0, 3.0, 5.0, 7.0, 8.0, 10.0, 12.0, 14.0, 16.0])
    cox_events = np.array([1, 1, 1, 0, 1, 1, 0, 1, 1, 0])
    cox_X = np.array([[1.0, 0.2], [1.0, -0.5], [0.0, 1.1], [0.0, -0.3], [1.0, 0.8],
                      [0.0, 0.4], [1.0, -1.0], [0.0, -0.7], [0.0, 0.1], [0.0, -1.2]])

    def cox_efron_nll(beta):
        eta = cox_X @ beta
        ex = np.exp(eta)
        ll = 0.0
        for t in np.unique(cox_times[cox_events == 1]):
            at_risk = cox_times >= t
            died = (cox_times == t) & (cox_events == 1)
            d = int(np.sum(died))
            sum_risk = np.sum(ex[at_risk])
            sum_died = np.sum(ex[died])
            ll += np.sum(eta[died])
            for m in range(d):
                ll -= math.log(sum_risk - (m / d) * sum_died)
        return -ll

    res_cox = optimize.minimize(cox_efron_nll, np.zeros(2), method="BFGS", options={"gtol": 1e-12})
    cox_oracle = {
        "times": cox_times.tolist(),
        "events": cox_events.tolist(),
        "covariates": cox_X.tolist(),
        "coefficients": res_cox.x.tolist(),
        "logLikelihood": float(-res_cox.fun),
        "nullLogLikelihood": float(-cox_efron_nll(np.zeros(2))),
    }

    return {
        "versions": {
            "python": sys.version.split()[0],
            "scipy": scipy.__version__,
            "numpy": np.__version__,
            "sympy": sympy.__version__,
            "mpmath": mpmath.__version__,
        },
        "families": families,
        "tails": tails,
        "mvn": mvn,
        "rvHistogram": rv_hist_oracle,
        "rvDiscrete": rv_disc_oracle,
        "truncatedNormal": trunc_oracle,
        "fits": fits,
        "covariance": cov_oracle,
        "birnbaum2of3": birnbaum_2of3,
        "matern": matern_oracle,
        "coxEfron": cox_oracle,
    }


def main() -> None:
    out_path = pathlib.Path(__file__).with_suffix(".json")
    data = generate()
    out_path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote oracle fixture to {out_path} ({len(data['families'])} families)")


if __name__ == "__main__":
    main()

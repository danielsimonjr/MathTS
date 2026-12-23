"""Reference values for the tests, multiple comparisons and effect sizes of #1678: SciPy, and
statsmodels for the Lilliefors statistic. Writes inference-1678-ref.json.

Run: python inference-1678-ref.py
"""

import json
import math
import os

import numpy as np
import scipy
import scipy.stats as st
import statsmodels
from scipy.optimize import brentq
from statsmodels.stats.diagnostic import lilliefors


def clean(v):
    if isinstance(v, (list, tuple, np.ndarray)):
        return [clean(t) for t in v]
    if isinstance(v, dict):
        return {k: clean(t) for k, t in v.items()}
    if isinstance(v, str):
        return v
    v = float(v)
    return "NaN" if math.isnan(v) else ("Infinity" if v > 0 else "-Infinity") if math.isinf(v) else v


rng = np.random.default_rng(1678)
small = np.round(rng.normal(0.4, 1.1, 9), 3)
medium = np.round(rng.normal(0.1, 1, 40), 3)
large = np.round(rng.normal(0.05, 1, 300), 4)
skewed = np.round(rng.exponential(2, 25), 3)

ks = []
for x in (small, medium, large):
    for tail, alt in (("unequal", "two-sided"), ("larger", "greater"), ("smaller", "less")):
        r = st.ks_1samp(x, st.norm.cdf, alternative=alt, method="exact")
        ks.append(dict(x=x, tail=tail, statistic=r.statistic, p=r.pvalue))
n = len(small)
ks_critical = dict(unequal=st.kstwo(n).isf(0.05), larger=st.ksone(n).isf(0.05), smaller=st.ksone(n).isf(0.05))


def lillie(x, dist):
    """Statistic for the fitted family; p-value from 200000 simulated samples (a share of the
    levels has the standard error sqrt(p (1 - p) / 200000), 0.0005 at p = 0.05)."""
    n = len(x)

    def stat(rows):
        rows = np.sort(rows, axis=1)
        if dist == "exp":
            F = -np.expm1(-rows / rows.mean(axis=1, keepdims=True))
        elif dist == "norm":
            F = st.norm.cdf((rows - rows.mean(axis=1, keepdims=True)) / rows.std(axis=1, ddof=1, keepdims=True))
        i = np.arange(1, n + 1)
        return np.maximum((i / n - F).max(axis=1), (F - (i - 1) / n).max(axis=1))

    observed = lilliefors(x, dist=dist)[0]
    assert abs(observed - stat(x[None, :])[0]) < 1e-12
    count = 0
    for _ in range(20):
        draws = rng.normal(size=(10000, n)) if dist == "norm" else rng.exponential(size=(10000, n))
        count += (stat(draws) >= observed).sum()
    return dict(x=x, distribution="normal" if dist == "norm" else "exponential", statistic=observed, p=count / 200000)


lil = [lillie(medium, "norm"), lillie(skewed, "norm"), lillie(np.sort(skewed)[:8], "norm"), lillie(skewed, "exp"),
       lillie(np.abs(medium), "exp"), lillie(np.array([1, 2, 3, 4, 5, 6, 7, 8, 9, 30.0]), "norm")]
loc, scale = st.gumbel_l.fit(medium)
F = st.gumbel_l.cdf(np.sort(medium), loc, scale)
i = np.arange(1, 41)
ev = dict(x=medium, statistic=max((i / 40 - F).max(), (F - (i - 1) / 40).max()))

g = [np.array([5.1, 4.9, 6.2, 5.8, 6.0, 5.5, 5.3, 6.7, 5.0, 5.9]), np.array([6.3, 7.1, 5.6, 6.9, 7.4, 6.6, 5.2, 7.0]),
     np.array([6.1, 5.7, 6.4, 6.6, 5.9, 6.3])]
tukey = st.tukey_hsd(*g)
ci = tukey.confidence_interval(0.95)
sizes = [len(v) for v in g]
df = sum(sizes) - 3
s = math.sqrt(sum(((v - v.mean()) ** 2).sum() for v in g) / df)
tk = [dict(pair=[a, b], lower=ci.low[a, b], upper=ci.high[a, b], p=tukey.pvalue[a, b]) for a, b in ((0, 1), (0, 2), (1, 2))]
sidak = []
for a, b in ((0, 1), (0, 2), (1, 2)):
    se = s * math.sqrt(1 / sizes[a] + 1 / sizes[b])
    d = g[a].mean() - g[b].mean()
    half = st.t.isf((1 - 0.95 ** (1 / 3)) / 2, df) * se
    sidak.append(dict(lower=d - half, upper=d + half, p=1 - (1 - 2 * st.t.sf(abs(d) / se, df)) ** 3))


def dunnett_cdf(c, lam, nu):
    """P(max |T_i| < c), T_i with correlation lam_i lam_j, by nested Gauss quadrature."""
    from scipy.integrate import quad

    def at(sigma):
        return quad(lambda y: st.norm.pdf(y) * np.prod([
            st.norm.cdf((c * sigma + l * y) / math.sqrt(1 - l * l)) - st.norm.cdf((-c * sigma + l * y) / math.sqrt(1 - l * l))
            for l in lam]), -9, 9, epsabs=1e-13, epsrel=1e-12)[0]
    z, w = np.polynomial.legendre.leggauss(60)
    lo, hi = np.sqrt(st.chi2.ppf([1e-14, 1 - 1e-14], nu) / nu)
    u = (hi - lo) / 2 * z + (hi + lo) / 2
    return sum(wi * (hi - lo) / 2 * st.chi2.pdf(nu * v * v, nu) * 2 * nu * v * at(v) for v, wi in zip(u, w))


lam = [math.sqrt(k / (k + sizes[0])) for k in sizes[1:]]
dun = []
crit = brentq(lambda c: dunnett_cdf(c, lam, df) - 0.95, 1, 5, xtol=1e-10)
for j in (1, 2):
    se = s * math.sqrt(1 / sizes[0] + 1 / sizes[j])
    d = g[j].mean() - g[0].mean()
    dun.append(dict(lower=d - crit * se, upper=d + crit * se, p=1 - dunnett_cdf(abs(d) / se, lam, df)))
assert abs(st.dunnett(g[1], g[2], control=g[0]).pvalue - [t["p"] for t in dun]).max() < 1e-3

# Effect sizes.
x, y = g[0], g[1]
n1, n2 = len(x), len(y)
corr = lambda v: math.exp(math.lgamma(v / 2) - math.lgamma((v - 1) / 2)) / math.sqrt(v / 2)


def nct_limits(t, v):
    root = lambda q: brentq(lambda d: st.nct.cdf(t, v, d) - q, t - 10, t + 10, xtol=1e-13)
    return [root(0.975), root(0.025)]


pooled = math.sqrt((((x - x.mean()) ** 2).sum() + ((y - y.mean()) ** 2).sum()) / (n1 + n2 - 2))
h = math.sqrt(1 / n1 + 1 / n2)
d = x.mean() - y.mean()
eq, ne = st.ttest_ind(x, y), st.ttest_ind(x, y, equal_var=False)
pr = st.ttest_rel(x[:8], y)
diff = x[:8] - y
wins = [np.asarray(st.mstats.winsorize(v, limits=(0.2, 0.2))) for v in (x, y)]
spool = math.sqrt(sum(((v - v.mean()) ** 2).sum() for v in wins) / (n1 + n2 - 2))
z20 = st.norm.isf(0.2)
wsd = math.sqrt(0.6 - 2 * z20 * st.norm.pdf(z20) + 0.4 * z20**2)
effect = dict(
    x=x, y=y,
    meandiff=dict(value=d, ci=list(eq.confidence_interval())),
    meandiff_unequal=dict(value=d, ci=list(ne.confidence_interval())),
    meandiff_paired=dict(value=diff.mean(), ci=list(pr.confidence_interval())),
    cohen=dict(value=corr(n1 + n2 - 2) * d / pooled, ci=h * np.array(nct_limits(d / pooled / h, n1 + n2 - 2))),
    cohen_paired=dict(value=corr(7) * diff.mean() / diff.std(ddof=1),
                      ci=np.array(nct_limits(diff.mean() / diff.std(ddof=1) * math.sqrt(8), 7)) / math.sqrt(8)),
    glass=dict(value=corr(n2 - 1) * d / y.std(ddof=1), ci=h * np.array(nct_limits(d / y.std(ddof=1) / h, n2 - 1))),
    robustcohen=dict(value=wsd * (st.trim_mean(x, 0.2) - st.trim_mean(y, 0.2)) / spool),
    mediandiff=dict(value=np.median(x) - np.median(y)),
    cliff=dict(value=np.sign(x[:, None] - y[None, :]).mean()),
    kstest=dict(value=st.ks_2samp(x, y).statistic),
)

# Rank sum: SciPy has the exact law without ties, and the normal approximation with ties.
a, b = np.round(rng.normal(0, 1, 7), 3), np.round(rng.normal(0.8, 1, 9), 3)
rank = {t: st.mannwhitneyu(a, b, alternative=alt, method="exact").pvalue
        for t, alt in (("both", "two-sided"), ("right", "greater"), ("left", "less"))}

out = dict(
    generated_by="inference-1678-ref.py",
    engines=dict(numpy=np.__version__, scipy=scipy.__version__, statsmodels=statsmodels.__version__),
    ks=ks, ks_critical=ks_critical, lilliefors=lil, lilliefors_ev=ev,
    groups=g, tukey=tk, sidak=sidak, dunnett=dun, effect=effect, ranksum=dict(x=a, y=b, p=rank),
    var_power=dict(right=st.chi2(24).sf(st.chi2(24).isf(0.05) / 2), left=st.chi2(24).cdf(st.chi2(24).ppf(0.05) * 2),
                   both=st.chi2(24).sf(st.chi2(24).isf(0.025) / 2) + st.chi2(24).cdf(st.chi2(24).ppf(0.025) / 2)),
    t2_power=(lambda nc, v: st.nct(v, nc).sf(st.t(v).isf(0.025)) + st.nct(v, nc).cdf(-st.t(v).isf(0.025)))(3 / 5 / math.sqrt(1 / 20 + 1 / 40), 58),
)
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "inference-1678-ref.json"), "w") as fh:
    json.dump({k: ([clean(t) for t in v] if isinstance(v, list) else clean(v)) for k, v in out.items()}, fh, indent=1)
    fh.write("\n")

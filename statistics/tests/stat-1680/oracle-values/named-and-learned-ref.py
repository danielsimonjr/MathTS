"""Reference values for #1680 and #1681: the distribution names, `pearsinv`, the functions with
Mathcad names, `learnDistribution`, and rows that an existing law covers.

SciPy, NumPy and scikit-learn give the values. The density tree is written again here, from its
definition (split while the log-likelihood gain is above ln n), with NumPy.

Run: python named-and-learned-ref.py > named-and-learned-ref.json
"""
import json
import sys

import numpy as np
import scipy
import sklearn
from scipy import stats as st
from sklearn.mixture import GaussianMixture
from sklearn.neighbors import KernelDensity

rng = np.random.default_rng(1680)
OUT = {"engine": f"scipy {scipy.__version__}, numpy {np.__version__}, scikit-learn {sklearn.__version__}"}

# --- names: [name, parameters, x, SciPy law] --------------------------------------------------------
NAMED = [
    ("Levy", [1, 2], 3.5, st.levy(1, 2)),
    ("levy_l", [1, 2], -3.5, st.levy_l(1, 2)),
    ("lomax", [2.5, 3], 1.5, st.lomax(2.5, scale=3)),
    ("moyal", [1, 2], 3.5, st.moyal(1, 2)),
    ("maxwell", [2], 3.5, st.maxwell(scale=2)),
    ("kappa3", [1.5, 2], 1, st.kappa3(1.5, scale=2)),
    ("kappa4", [0.1, -0.2, 1, 2], 2, st.kappa4(0.1, -0.2, 1, 2)),
    ("johnsonsu", [0.5, 1.5, 1, 2], 2, st.johnsonsu(0.5, 1.5, 1, 2)),
    ("johnsonsb", [0.5, 1.5, 1, 2], 2, st.johnsonsb(0.5, 1.5, 1, 2)),
    ("jf_skew_t", [2, 3], -0.5, st.jf_skew_t(2, 3)),
    ("laplace_asymmetric", [2, 1, 3], 2, st.laplace_asymmetric(2, 1, 3)),
    ("mielke", [2, 3, 1.5], 1.2, st.mielke(2, 3, scale=1.5)),
    # Wolfram's location differs from that of SciPy by (2 / pi) scale ln(scale).
    ("landau", [1 - 4 / np.pi * np.log(2), 2], 2, st.landau(1, 2)),
    ("norminvgauss", [2, 0.5, 1, 2], 2, st.norminvgauss(2, 0.5, 1, 2)),
    ("pearson3", [0.7, 1, 2], 2, st.pearson3(0.7, 1, 2)),
    ("powerlaw", [2.5, 1, 2], 2, st.powerlaw(2.5, 1, 2)),
    ("powernorm", [2.5, 1, 2], 2, st.powernorm(2.5, 1, 2)),
    ("powerlognorm", [2.5, 0.5, 1, 2], 2, st.powerlognorm(2.5, 0.5, 1, 2)),
    ("rdist", [3.5], 0.4, st.rdist(3.5)),
    ("recipinvgauss", [1.5, 1, 2], 4, st.recipinvgauss(1.5, 1, 2)),
    ("rel_breitwigner", [20, 1, 2], 40, st.rel_breitwigner(20, 1, 2)),
    ("semicircular", [2, 1], 1.5, st.semicircular(1, 2)),
    ("skewcauchy", [0.3, 1, 2], 2, st.skewcauchy(0.3, 1, 2)),
    ("tukeylambda", [0.3, 1, 2], 2, st.tukeylambda(0.3, 1, 2)),
    ("weibull_max", [1.5, 1, 2], -1, st.weibull_max(1.5, 1, 2)),
    ("wrapcauchy", [0.4], 2, st.wrapcauchy(0.4)),
    ("ksone", [12], 0.2, st.ksone(12)),
    ("kstwobign", [], 0.9, st.kstwobign()),
    ("studentized_range", [3, 10], 3, st.studentized_range(3, 10)),
    ("irwinhall", [4], 1.7, st.irwinhall(4)),
    ("Weibull3", [2, 1.5, 1], 2, st.weibull_min(1.5, 1, 2)),
    ("Gamma3", [2, 1.5, 1], 3, st.gamma(2, 1, 1.5)),
    ("Exponential2", [2, 1], 3, st.expon(1, 2)),
    ("logser", [0.4], 2, st.logser(0.4)),
    ("planck", [0.6], 2, st.planck(0.6)),
    ("skellam", [3, 2], 1, st.skellam(3, 2)),
    ("yulesimon", [2.5], 2, st.yulesimon(2.5)),
    ("zipf", [2.5], 2, st.zipf(2.5)),
    ("zipfian", [1.5, 10], 2, st.zipfian(1.5, 10)),
]
OUT["named"] = [[name, params, x, float(law.pmf(x) if hasattr(law.dist, "pmf") and not hasattr(law.dist, "pdf")
                                        else law.pdf(x)), float(law.cdf(x))] for name, params, x, law in NAMED]


# --- pearsinv: Pearson laws whose four moments come from SciPy ----------------------------------------
OUT["pearsinv"] = []
for law in (st.norm(), st.gamma(3), st.beta(2, 5), st.beta(3, 3), st.t(9), st.invgamma(7), st.f(6, 20)):
    m, v, s, k = (float(u) for u in law.stats("mvsk"))
    for p in (0.003, 0.4, 0.98):
        OUT["pearsinv"].append([p, m, float(np.sqrt(v)), s, k + 3, float(law.ppf(p))])

# --- rows that an existing law covers: [factory, args, x, pdf, cdf] --------------------------------------
WALD = st.invgauss(1.5, scale=2)
OUT["covered"] = [[f, a, x, float(law.pdf(x)), float(law.cdf(x))] for f, a, x, law in [
    ("inverseGammaDist", [2.5, 1.5], 0.7, st.invgamma(2.5, scale=1.5)),
    ("invGaussDist", [3, 2], 2.5, WALD),  # invgauss(mu, scale=s) is IG(mu s, s)
    ("invGaussDist", [1, 1], 0.8, st.wald()),
    ("gevDist", [0.2, 1, 2], 3, st.genextreme(-0.2, 1, 2)),  # SciPy: c = -xi
    ("generalizedParetoDist", [0.3, 0, 2], 1.5, st.genpareto(0.3, scale=2)),
    ("burrDist", [3, 1.5, 2.5], 2, st.burr12(1.5, 2.5, scale=3)),
    ("triangularDist", [1, 2, 5], 3, st.triang(0.25, 1, 4)),
    ("logOfGammaDist", [1.7], 0.3, st.loggamma(1.7)),
]]

# --- learnDistribution ------------------------------------------------------------------------------------
data = np.round(rng.multivariate_normal([1, -2], [[2, 0.7], [0.7, 1]], size=60), 3)
points = [[1.0, -2.0], [3.0, 0.5], [-4.0, 1.0]]
fit = st.multivariate_normal(data.mean(0), np.cov(data.T, bias=True))
distance = lambda x: (np.array(x) - fit.mean) @ np.linalg.inv(fit.cov) @ (np.array(x) - fit.mean)
h = 0.6
kernel = KernelDensity(bandwidth=h, rtol=1e-14, atol=0).fit(data)
one = np.round(np.concatenate([rng.normal(0, 1, 40), rng.normal(6, 0.5, 25)]), 3)
silverman = st.gaussian_kde(one, bw_method="silverman")


def table(rows, bins, smoothing, x):
    pad = np.ptp(rows, axis=0) / (2 * len(rows))
    lo, hi = rows.min(0) - pad, rows.max(0) + pad
    counts, edges = np.histogramdd(rows, bins=bins, range=list(zip(lo, hi)))
    at = tuple(int(np.searchsorted(e, v, side="right")) - 1 for e, v in zip(edges, x))
    if any(i < 0 or i >= bins for i in at):
        return 0.0
    return float((counts[at] + smoothing) / (len(rows) + smoothing * bins ** len(lo)) / np.prod((hi - lo) / bins))


def tree(rows, least):
    """Leaves `(lo, hi, mass)` of the greedy density tree."""
    n = len(rows)
    pad = np.ptp(rows, axis=0) / (2 * n)

    def grow(part, lo, hi):
        k = len(part)
        best = (np.log(n), None, None)
        for axis in range(rows.shape[1]):
            for at in np.unique(part[:, axis])[1:]:
                left = part[:, axis] < at
                i = int(left.sum())
                if i < least or k - i < least:
                    continue
                cut = (part[left, axis].max() + at) / 2
                share = (cut - lo[axis]) / (hi[axis] - lo[axis])
                gain = i * np.log(i / k) + (k - i) * np.log(1 - i / k) - i * np.log(share) - (k - i) * np.log1p(-share)
                if gain > best[0]:
                    best = (gain, axis, cut)
        _, axis, cut = best
        if axis is None:
            return [(lo, hi, k / n)]
        up, down = hi.copy(), lo.copy()
        up[axis] = down[axis] = cut
        side = part[:, axis] < cut
        return grow(part[side], lo, up) + grow(part[~side], down, hi)

    return grow(rows, rows.min(0) - pad, rows.max(0) + pad)


def leaf_density(leaves, x):
    for lo, hi, mass in leaves:
        if np.all(lo <= x) and np.all(x < hi):
            return float(mass / np.prod(hi - lo))
    return 0.0


blobs = np.round(np.vstack([rng.normal([0, 0], [1, 0.5], (50, 2)), rng.normal([7, 3], [0.6, 1.2], (30, 2))]), 3)
cov = np.cov(blobs.T, bias=True)
gm = GaussianMixture(2, tol=1e-13, max_iter=2000, reg_covar=1e-6 * cov.diagonal().max(), random_state=0).fit(blobs)
leaves = tree(blobs, 5)
OUT["learned"] = {
    "data": data.tolist(), "points": points,
    "normal": [float(fit.pdf(x)) for x in points], "normalEntropy": float(fit.entropy()),
    "rarer": [float(st.chi2(2).sf(distance(x))) for x in points],
    "bandwidth": h, "kernel": np.exp(kernel.score_samples(np.array(points))).tolist(),
    "one": one.tolist(), "oneAt": [-1, 2.5, 6.2], "silverman": silverman([-1, 2.5, 6.2]).tolist(),
    "silvermanWidth": float(np.sqrt(silverman.covariance[0, 0])),
    "table": [table(data, 4, 0.5, x) for x in points],
    "blobs": blobs.tolist(), "blobPoints": [[0.2, 0.1], [7, 3], [3, 1.4]],
    "mixture": np.exp(gm.score_samples(np.array([[0.2, 0.1], [7, 3], [3, 1.4]]))).tolist(),
    "leaves": len(leaves), "tree": [leaf_density(leaves, np.array(x)) for x in ([0.2, 0.1], [7, 3], [3, 1.4])],
}
json.dump(OUT, sys.stdout, indent=1)

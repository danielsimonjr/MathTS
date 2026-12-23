"""Reference values for conventions-1712.test.ts (issue #1712).

Run: python3 functions/tests/reference-conventions/conventions-1712-ref.py
Needs NumPy, SciPy, SymPy, mpmath, NetworkX and GNU Octave (with the packages statistics and
signal). Writes conventions-1712-ref.json next to this file; `engines` has the versions.

There is no Mathcad or Wolfram kernel here. The values of their rows come from the SciPy / SymPy
function with the same definition, with the arguments in the order of that function.
"""

import json
import pathlib
import subprocess

import mpmath as mp
import networkx as nx
import numpy as np
import scipy
import sympy
from scipy import signal, special, stats

here = pathlib.Path(__file__)
run = subprocess.run(
    ["octave", "--quiet", "--no-gui", str(here.with_suffix(".m"))],
    capture_output=True, text=True, check=True,
)
matlab = json.loads(run.stdout.strip().splitlines()[-1])
versions = {k: matlab.pop(k) for k in ("octave", "statistics", "signal")}

out = {
    "engines": {
        "numpy": np.__version__, "scipy": scipy.__version__, "sympy": sympy.__version__,
        "mpmath": mp.__version__, "networkx": nx.__version__,
        "octave": versions["octave"],
        "octave-statistics": versions["statistics"], "octave-signal": versions["signal"],
    },
    "matlab": matlab,
}
x = np.array([1, 2, 3, 4, 10.0])

# 1. Mathcad atan2(x, y) is the angle of the point (x, y).
pts = [[1, 2], [-1, 2], [-3, -0.5], [2, -7], [0, 1], [-2, 0]]
out["atan2xy"] = {"points": pts, "angles": [float(np.angle(complex(*p))) for p in pts]}

# 3. Gamma scale and rate; 7. normal fit
data = [0.4, 1.3, 2.2, 0.9, 3.1, 1.7, 0.8, 2.6]
shape, _, scale = stats.gamma.fit(data, floc=0)
out["gamma"] = {
    "data": data, "shape": shape, "scale": scale,
    "logLik": float(stats.gamma.logpdf(data, shape, scale=scale).sum()),
    "pdfScale": float(stats.gamma.pdf(1.5, 2, scale=3)),
    "pdfRate": float(stats.gamma.pdf(1.5, 2, scale=1 / 3)),
}
out["normalUnbiasedLogLik"] = float(stats.norm.logpdf(x, x.mean(), x.std(ddof=1)).sum())
lg = np.log(data)
out["lognormal"] = [float(lg.mean()), float(lg.std(ddof=1))]

# 10. Hyndman-Fan types 1 to 9
methods = [
    "inverted_cdf", "averaged_inverted_cdf", "closest_observation",
    "interpolated_inverted_cdf", "hazen", "weibull", "linear", "median_unbiased",
    "normal_unbiased",
]
q = [0, 0.1, 0.25, 0.3, 0.5, 0.77, 1]
sample = [3.0, 1.0, 4.0, 1.5, 9.0, 2.6, 5.0, 3.5]
out["quantile"] = {
    "x": sample, "q": q, "types": [np.quantile(sample, q, method=m).tolist() for m in methods],
}

# 11. resample with the FIR filter of SciPy, filtfilt with the SciPy options
s = [1, 2, 4, 3, 5, 9, 1, 0, 2, 3, 4, 4, 1, 7, 8, 2, 5, 3]
b, a = [0.2, 0.3, 0.1], [1, -0.4]
out["resamplePoly"] = signal.resample_poly(s, 3, 2).tolist()
out["filtfilt"] = {
    "even": signal.filtfilt(b, a, s, padtype="even").tolist(),
    "constant": signal.filtfilt(b, a, s, padtype="constant", padlen=5).tolist(),
    "none": signal.filtfilt(b, a, s, padtype=None).tolist(),
    "gust": signal.filtfilt(b, a, s, method="gust").tolist(),
}

# 12. NumPy rounding
r = [0.5, 1.5, 2.5, -0.5, -2.5, 3.49]
out["rint"] = {"x": r, "rint": np.rint(r).tolist(), "around1": np.round([0.25, 0.35, 1.45], 1).tolist()}

# 13. sin(x)/x
sx = [0, 1e-9, 0.5, -1, 3.0, 25.0]
out["sinc"] = {"x": sx, "unnormalized": special.spherical_jn(0, np.abs(sx)).tolist(),
               "normalized": np.sinc(sx).tolist()}

# 14. Upper incomplete gamma, regularized and not
ga = [[2, 1], [0.5, 0.3], [3, 1], [10, 25], [7.5, 0]]
out["gammaUpper"] = {
    "args": ga,
    "regularized": [float(special.gammaincc(*p)) for p in ga],
    "integral": [float(mp.gammainc(mp.mpf(p[0]), mp.mpf(p[1]), mp.inf)) for p in ga],
}

# 16. Betweenness without the normalization
edges = [(0, 1), (0, 2), (1, 3), (2, 3), (3, 4), (4, 5), (1, 5)]
g = nx.Graph(edges)
bc = lambda norm: [v for _, v in sorted(nx.betweenness_centrality(g, normalized=norm).items())]
out["betweenness"] = {
    "adjacency": nx.to_numpy_array(g, nodelist=range(6), dtype=int).tolist(),
    "raw": bc(False), "normalized": bc(True),
}

# 18. NumPy shapes
out["numpy"] = {
    "diagflat": np.diagflat([1, 2], 1).tolist(),
    "resize": np.resize([1, 2, 3], (2, 4)).tolist(),
    "interp": np.interp([-1, 0.5, 9], [0, 1, 2], [0, 2, 3]).tolist(),
    "cov": np.cov([[1, 2, 3], [4, 5, 7]]).tolist(),
    "union1d": np.union1d([3, 1, 2, 3], [2, 5, 4]).tolist(),
}

# 19, 20. Wolfram DivisorSigma[k, n] and FactorInteger[n]
out["divisorSigma"] = [
    [k, n, int(sympy.divisor_sigma(n, k))]
    for k, n in [(0, 12), (1, 12), (2, 12), (3, 97), (1, 1), (0, 5040), (2, 360)]
]
out["factorInteger"] = [
    [n, sorted([p, e] for p, e in sympy.factorint(n).items())]
    for n in [2, 12, 360, 97, 65536, 1001, 2**53 - 1, 9007195909437503]
]

# 22. Mathcad hypergeometric (m, a, b, n) = SciPy hypergeom(M = a + b, n = a, N = n)
law = stats.hypergeom(20, 7, 12)
ms = list(range(-1, 9))
ps = [0, 0.001, 0.2, 0.5, 0.9, 1]
out["hypergeometric"] = {
    "m": ms, "pmf": law.pmf(ms).tolist(), "cdf": law.cdf(ms).tolist(),
    "p": ps, "quantile": [0, *(int(v) for v in law.ppf(ps[1:]))],
    "mean": float(law.mean()), "variance": float(law.var()),
}

# 26. Adjusted estimators; 27. Standardize with the sample standard deviation
y = [1, 2, 3, 10, 4, 4.5]
out["moments"] = {
    "x": y,
    "skewness": float(stats.skew(y, bias=False)),
    "kurtosis": float(stats.kurtosis(y, bias=False)),
    "standardize": stats.zscore(y, ddof=1).tolist(),
}

path = here.with_suffix(".json")
path.write_text(json.dumps(out, indent=1, allow_nan=False) + "\n")
print(path)

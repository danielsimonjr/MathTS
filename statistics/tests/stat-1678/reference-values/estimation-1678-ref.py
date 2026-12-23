"""Reference values for the estimators of #1678: maximum likelihood by a root of the score in
mpmath (30 digits), kernel estimates from the kernel sums in NumPy and statsmodels KDEMultivariate,
Pareto tails, and slices of stochastic processes from their closed forms in SciPy.
Writes estimation-1678-ref.json.

Run: python estimation-1678-ref.py
"""

import json
import math
import os

import mpmath as mp
import numpy as np
import scipy
import scipy.linalg as sl
import scipy.stats as st
import statsmodels
from scipy.optimize import minimize
from statsmodels.nonparametric.kernel_density import KDEMultivariate
from statsmodels.tsa.arima_process import arma_acovf

mp.mp.dps = 30


def clean(v):
    if isinstance(v, dict):
        return {k: clean(t) for k, t in v.items()}
    if isinstance(v, (list, tuple, np.ndarray)):
        return [clean(t) for t in v]
    if isinstance(v, (str, bool)) or v is None:
        return v
    v = float(v)
    return "NaN" if math.isnan(v) else ("Infinity" if v > 0 else "-Infinity") if math.isinf(v) else v


def fit(nll, start):
    """Minimum of an mpmath function: Nelder-Mead for the region, then a root of the gradient.
    Returns estimates, covariance (inverse Hessian) and the minimum."""
    f = lambda p: float(nll(*[mp.mpf(t) for t in p]))
    rough = minimize(f, start, method="Nelder-Mead", options=dict(xatol=1e-6, fatol=1e-9, maxiter=4000)).x
    k = len(rough)
    unit = lambda *on: tuple(sum(1 for o in on if o == i) for i in range(k))
    grad = [lambda *p, i=i: mp.diff(nll, p, unit(i)) for i in range(k)]
    root = mp.findroot(grad, [mp.mpf(t) for t in rough], tol=1e-16) if k > 1 else mp.matrix([mp.findroot(grad[0], mp.mpf(rough[0]), tol=1e-16)])
    p = list(root)
    H = mp.matrix(k, k)
    for i in range(k):
        for j in range(k):
            H[i, j] = mp.diff(nll, tuple(p), unit(i, j))
    C = H**-1
    return dict(phat=p, covariance=[[C[i, j] for j in range(k)] for i in range(k)], nll=nll(*p))


rng = np.random.default_rng(16781)
ln, pi = mp.log, mp.pi
mpf = mp.mpf
S = lambda f, x: mp.fsum(f(mpf(float(v))) for v in x)
npdf = lambda z: mp.exp(-z * z / 2) / mp.sqrt(2 * pi)

gam = np.round(rng.gamma(2.3, 1.7, 20), 3)
nor = np.round(rng.normal(2, 1.5, 25), 3)
cens = np.round(np.minimum(rng.weibull(1.6, 20) * 4, 5), 3)
flags = (cens == 5).astype(int)
trunc = np.round(np.array([v for v in rng.normal(1, 2, 200) if 0 < v < 4][:30]), 3)
ang = np.round(rng.vonmises(0.7, 2.5, 25), 3)
tls = np.round(1 + 2 * rng.standard_t(4, 40), 3)
nb = rng.negative_binomial(3, 0.4, 30)
rice = np.round(np.hypot(rng.normal(3, 1, 25), rng.normal(0, 1, 25)), 3)
skew = np.round(st.skewnorm.rvs(4, 1, 2, size=60, random_state=5), 3)


def weibull_censored(a, b):
    return -mp.fsum((-(mpf(float(v)) / a) ** b) + (0 if c else ln(b / a) + (b - 1) * ln(mpf(float(v)) / a)) for v, c in zip(cens, flags))


mles = [
    dict(name="custom-gamma", x=gam, start=[2, 2],
         **fit(lambda a, b: S(lambda v: a * ln(b) + mp.loggamma(a) - (a - 1) * ln(v) + v / b, gam), [2, 2])),
    dict(name="custom-weibull-censored", x=cens, censoring=flags, start=[4, 1.5], **fit(weibull_censored, [4, 1.5])),
    dict(name="truncated-normal", x=trunc, start=[1, 2],
         **fit(lambda m, s: S(lambda v: -ln(npdf((v - m) / s) / s), trunc) + len(trunc) * ln(mp.ncdf((4 - m) / s) - mp.ncdf(-m / s)), [1, 2])),
    dict(name="Logistic", x=nor, **fit(lambda m, s: S(lambda v: (v - m) / s + ln(s) + 2 * ln(1 + mp.exp(-(v - m) / s)), nor), [2, 1])),
    dict(name="Loglogistic", x=gam,
         **fit(lambda m, s: S(lambda v: (ln(v) - m) / s + ln(s) + ln(v) + 2 * ln(1 + mp.exp(-(ln(v) - m) / s)), gam), [1, 0.4])),
    dict(name="Nakagami", x=gam,
         **fit(lambda m, w: S(lambda v: -ln(2) - m * ln(m / w) + mp.loggamma(m) - (2 * m - 1) * ln(v) + m * v * v / w, gam), [1, 20])),
    dict(name="NegativeBinomial", x=nb,
         **fit(lambda r, p: S(lambda k: -mp.loggamma(k + r) + mp.loggamma(r) + mp.loggamma(k + 1) - r * ln(p) - k * ln(1 - p), nb), [3, 0.4])),
    dict(name="Rician", x=rice,
         **fit(lambda n, s: S(lambda v: -ln(v / s**2) + (v * v + n * n) / (2 * s * s) - ln(mp.besseli(0, v * n / s**2)), rice), [3, 1])),
    dict(name="tLocationScale", x=tls,
         **fit(lambda m, s, n: S(lambda v: -mp.loggamma((n + 1) / 2) + mp.loggamma(n / 2) + ln(n * pi) / 2 + ln(s) + (n + 1) / 2 * ln(1 + ((v - m) / s) ** 2 / n), tls), [1, 2, 4])),
    dict(name="VonMises", x=ang,
         **fit(lambda m, k: S(lambda v: -k * mp.cos(v - m) + ln(2 * pi * mp.besseli(0, k)), ang), [0.7, 2.5])),
    dict(name="SkewNormal", x=skew,
         **fit(lambda a, m, s: S(lambda v: -ln(2 / s * npdf((v - m) / s) * mp.ncdf(a * (v - m) / s)), skew), [4, 1, 2])),
]


def stable_fit(x, start):
    """Maximum likelihood of the S0 stable law. The density is the inversion integral of the
    characteristic function (t = u^3, Gauss-Legendre); Newton steps use Richardson differences."""
    node, weight = np.polynomial.legendre.leggauss(1200)

    def nll(p):
        a, b, g, d = p
        if not (0.8 < a <= 2 and abs(b) <= 1 and g > 0):
            return math.inf
        top = 45 ** (1 / a / 3)
        u, wu = (node + 1) / 2 * top, weight / 2 * top
        t = u ** 3
        z = ((x - d) / g)[:, None]
        phase = z * t + b * math.tan(math.pi * a / 2) * (t - t ** a)
        return -np.log((np.exp(-(t ** a)) * np.cos(phase)) @ (wu * 3 * u * u) / math.pi / g).sum()

    def derivative(f, h):
        c = [(f(h / 2 ** i) - f(-h / 2 ** i)) / (2 * h / 2 ** i) for i in range(3)]
        return (16 * (4 * c[2] - c[1]) / 3 - (4 * c[1] - c[0]) / 3) / 15

    p = minimize(nll, start, method="Nelder-Mead", options=dict(xatol=1e-7, fatol=1e-10, maxiter=6000)).x
    e = np.eye(4)
    grad = lambda q: np.array([derivative(lambda h: nll(q + h * e[i]), 0.02) for i in range(4)])
    for _ in range(8):
        H = np.array([derivative(lambda h: grad(p + h * e[i]), 0.02) for i in range(4)])
        p = p - np.linalg.solve(H, grad(p))
    assert np.abs(grad(p)).max() < 1e-8, grad(p)
    return dict(phat=p.tolist(), covariance=np.linalg.inv(H).tolist(), nll=float(nll(p)))


stable = np.round(st.levy_stable.rvs(1.5, 0, loc=1, scale=2, size=60, random_state=3), 3)
mles.append(dict(name="Stable", x=stable, **stable_fit(stable, [1.5, 0.1, 2, 1])))

# Kernel estimates. The bandwidth rule has the constant 0.6745 of MATLAB.
KERNELS = dict(
    normal=(st.norm.pdf, st.norm.cdf),
    box=(st.uniform(-math.sqrt(3), 2 * math.sqrt(3)).pdf, st.uniform(-math.sqrt(3), 2 * math.sqrt(3)).cdf),
    triangle=(st.triang(0.5, -math.sqrt(6), 2 * math.sqrt(6)).pdf, st.triang(0.5, -math.sqrt(6), 2 * math.sqrt(6)).cdf),
    epanechnikov=(st.beta(2, 2, -math.sqrt(5), 2 * math.sqrt(5)).pdf, st.beta(2, 2, -math.sqrt(5), 2 * math.sqrt(5)).cdf),
)
rule = lambda v, k=None: np.median(np.abs(v - np.median(v))) / 0.6745 * (4 / (3 * (k or len(v)))) ** 0.2
pts = np.array([0.4, 1.9, 4, 9.5])
w = np.arange(1, 21) / 210
kde = dict(x=gam, pts=pts, weights=w, bandwidth=rule(gam), kernels={}, bandwidth_log=rule(np.log(gam)))
for name, (pdf, cdf) in KERNELS.items():
    h = rule(gam)
    z = (pts[:, None] - gam) / h
    kde["kernels"][name] = dict(pdf=pdf(z).mean(1) / h, cdf=cdf(z).mean(1))
h = 0.8
z = (pts[:, None] - gam) / h
kde["weighted"] = dict(pdf=st.norm.pdf(z) @ w / h, cdf=st.norm.cdf(z) @ w)
hl = kde["bandwidth_log"]
z = (np.log(pts)[:, None] - np.log(gam)) / hl
kde["positive"] = dict(pdf=st.norm.pdf(z).mean(1) / hl / pts, cdf=st.norm.cdf(z).mean(1))
z, m = (pts[:, None] - gam) / h, (-pts[:, None] - gam) / h
kde["reflected"] = dict(pdf=(st.norm.pdf(z) + st.norm.pdf(m)).mean(1) / h, cdf=(st.norm.cdf(z) - st.norm.cdf(m)).mean(1))
u = lambda v: np.log(v / (12 - v))
z = (u(pts)[:, None] - u(gam[gam < 12])) / 0.5
kde["interval"] = dict(x=gam[gam < 12], pdf=st.norm.pdf(z).mean(1) / 0.5 * 12 / (pts * (12 - pts)), cdf=st.norm.cdf(z).mean(1))
mv = np.column_stack([gam, np.round(0.5 * gam + rng.normal(0, 1, 20), 3)])
mvp = np.array([[1.0, 0.5], [4, 2], [8, 5]])
K = KDEMultivariate(mv, "cc", bw=[0.9, 0.6])
kde["multi"] = dict(x=mv, pts=mvp, pdf=K.pdf(mvp), cdf=K.cdf(mvp), bandwidth=mv.std(axis=0, ddof=1) * 20 ** (-1 / 6))

# Pareto tails: the boundaries are quantiles of the interpolated empirical distribution function.
big = np.sort(np.round(rng.standard_t(8, 200), 7))
assert len(set(big)) == 200
F = (np.arange(1, 201) - 0.5) / 200
q_lo, q_hi = np.interp([0.1, 0.9], F, big)


def gpd(e):
    e = [mpf(float(v)) for v in e]
    return fit(lambda k, s: len(e) * ln(s) + (1 + 1 / k) * mp.fsum(ln(1 + k * v / s) for v in e), [0.15, 1])["phat"]


low, up = gpd(q_lo - big[big < q_lo]), gpd(big[big > q_hi] - q_hi)
tails = dict(x=big, q=[q_lo, q_hi], lower=low, upper=up,
             points=[-8, float(q_lo) - 0.5, 0.3, float(q_hi) + 1, 12])
tails["cdf"] = [0.1 * st.genpareto(float(low[0]), scale=float(low[1])).sf(q_lo - v) if v < q_lo else
                1 - 0.1 * st.genpareto(float(up[0]), scale=float(up[1])).sf(v - q_hi) if v > q_hi else np.interp(v, big, F) for v in tails["points"]]

inner = (big > q_lo) & (big < q_hi)
kx, kF = np.r_[q_lo, big[inner], q_hi], np.r_[0.1, F[inner], 0.9]
a, b, dF = kx[:-1], kx[1:], np.diff(kF)
# Moments of a generalized Pareto law and of uniform laws between the knots.
tail = lambda k, s: (float(s / (1 - k)), float(2 * s**2 / ((1 - k) * (1 - 2 * k))))
(l1, l2), (u1, u2) = tail(*low), tail(*up)
m1 = 0.1 * (q_lo - l1) + 0.1 * (q_hi + u1) + (dF * (a + b) / 2).sum()
m2 = 0.1 * (q_lo**2 - 2 * q_lo * l1 + l2) + 0.1 * (q_hi**2 + 2 * q_hi * u1 + u2) + (dF * (a * a + a * b + b * b) / 3).sum()
assert low[0] < 0.5 and up[0] < 0.5
tails.update(mean=m1, variance=m2 - m1 * m1)

# Processes. CIR: x_t = c * noncentral chi-square.
th, mu, sg, x0, t = 1.2, 0.8, 0.5, 2.0, 0.7
c = sg**2 * (1 - math.exp(-th * t)) / (4 * th)
cir = st.ncx2(4 * th * mu / sg**2, x0 * math.exp(-th * t) / c, scale=c)
P = np.array([[0.9, 0.1, 0], [0.2, 0.5, 0.3], [0.1, 0.4, 0.5]])
Q = np.array([[-1, 0.7, 0.3], [0.4, -0.9, 0.5], [0.2, 0.2, -0.4]])
p0 = np.array([0.2, 0.3, 0.5])
stationary = lambda A: (lambda v: v / v.sum())(np.abs(sl.null_space(A)[:, 0]))
walk = np.array([1.0])
for _ in range(12):
    walk = np.convolve(walk, [0.3, 0.2, 0.5])  # down, stay, up
H = 0.3
fbm = lambda s, t: 0.5 * 1.5**2 * (s ** (2 * H) + t ** (2 * H) - abs(s - t) ** (2 * H))
acov = arma_acovf([1, -0.6, 0.2], [1, 0.4], nobs=5, sigma2=2.0)
gc = st.lognorm(0.3 * math.sqrt(2), scale=1.5 * math.exp((0.1 - 0.045) * 2))
process = dict(
    cir=dict(x=[0.3, 1.1, 2], pdf=cir.pdf([0.3, 1.1, 2]), cdf=cir.cdf([0.3, 1.1, 2]), mean=cir.mean(), var=cir.var()),
    cir_stationary=dict(x=[0.3, 1.1], cdf=st.gamma(2 * th * mu / sg**2, scale=sg**2 / (2 * th)).cdf([0.3, 1.1])),
    gbm=dict(x=[1, 2.5], cdf=gc.cdf([1, 2.5]), mean=gc.mean()),
    ou=[mu + (x0 - mu) * math.exp(-th * t), sg**2 * (1 - math.exp(-2 * th * t)) / (2 * th)],
    bridge=[1 + (3 - 1) * 0.5 / 2, 0.7**2 * 0.5 * 1.5 / 2],
    markov=p0 @ np.linalg.matrix_power(P, 6), markov_stationary=stationary((P.T - np.eye(3))),
    ctmc=p0 @ sl.expm(Q * 1.3), ctmc_stationary=stationary(Q.T),
    walk=walk, fbm=[[fbm(a, b) for b in (0.5, 1, 2.5)] for a in (0.5, 1, 2.5)], arma=acov[[0, 1, 4]],
)

out = dict(generated_by="estimation-1678-ref.py",
           engines=dict(numpy=np.__version__, scipy=scipy.__version__, mpmath=mp.__version__, statsmodels=statsmodels.__version__),
           mle=mles, kde=kde, tails=tails, process=process)
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "estimation-1678-ref.json"), "w") as fh:
    json.dump(clean(out), fh, indent=1)
    fh.write("\n")

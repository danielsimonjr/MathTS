"""Reference values for the scalar distribution functions that existed before #1678: the noncentral
laws, von Mises, Rice, Nakagami, Skellam, skew normal, truncated normal, inverse gamma, GEV, Cauchy,
Laplace, logistic, beta, gamma, Student t, Poisson, binomial and exponential. Each value is the
definition, evaluated by mpmath with 80 digits at the exact double arguments. Writes scalar-laws-1678-ref.json.

Run: python scalar-laws-1678-ref.py
"""

import json
import os

import mpmath as mp

mp.mp.dps = 80
ln, exp, pi, sqrt = mp.log, mp.exp, mp.pi, mp.sqrt
inf = mp.inf


def poisson_mean(nc, term):
    """Sum over j of Pois(j; nc / 2) term(j), from the largest weight to both sides."""
    h = nc / 2
    weight = lambda j: exp(-h + (j * ln(h) if j else 0) - mp.loggamma(j + 1))
    top = int(h)
    total = mp.mpf(0)
    for step, j in ((1, top), (-1, top - 1)):
        while j >= 0:
            v = weight(j) * term(j)
            total += v
            if v < mp.mpf(10) ** -45 * total:
                break
            j += step
    return total


def ncx2_cdf(x, df, nc):
    return poisson_mean(nc, lambda j: mp.gammainc(df / 2 + j, 0, x / 2, regularized=True))


def ncx2_pdf(x, df, nc):
    nu = df / 2 - 1
    return exp(-(x + nc) / 2) * (x / nc) ** (nu / 2) * mp.besseli(nu, sqrt(nc * x)) / 2


def ncf_cdf(x, a, b, nc):
    y = a * x / (a * x + b)
    return poisson_mean(nc, lambda j: mp.betainc(a / 2 + j, b / 2, 0, y, regularized=True))


def nct_cdf(t, df, nc):
    """E Phi(t S - nc) with S = sqrt(chi2_df / df); the integrand is a narrow bell in ln S."""
    norm = ln(2) + df / 2 * ln(df / 2) - mp.loggamma(df / 2)
    log_f = lambda u: norm + df * (u - exp(2 * u) / 2) + ln(mp.erfc((nc - t * exp(u)) / sqrt(2)) / 2)
    grid = [mp.mpf(i) / 40 for i in range(-1600, 200)]
    with mp.workdps(20):
        peak = max(grid, key=log_f)
    width = 1 / sqrt(df + t * t)
    ends = [peak + width * k for k in (-60, -45, -30, -22, -16, -12, -8, -6, -4, -2, 0, 2, 4, 8, 16, 30, 60)]
    # The integrand falls as exp(df u) on the left, so the mass far from the peak needs more room.
    first = peak - 130 / df
    ends = [first + (ends[0] - first) * i / 12 for i in range(12)] + ends if first < ends[0] else ends
    # mp.quad stops on an absolute error, so the integrand is scaled to a peak of 1.
    top = log_f(peak)
    with mp.workdps(35):
        return exp(top) * mp.quad(lambda u: exp(log_f(u) - top), ends)


def t_quantile(p, df):
    cdf = lambda t: 1 - mp.betainc(df / 2, mp.mpf(1) / 2, 0, df / (df + t * t), regularized=True) / 2
    with mp.workdps(35):
        return mp.findroot(lambda t: cdf(t) - p, (sqrt(2) * mp.erfinv(2 * p - 1), 1.3 * sqrt(2) * mp.erfinv(2 * p - 1)))


def power(d, n, alpha, side):
    df, nc = 2 * (n - 1), d * sqrt(n / 2)
    if side == "two-sided":
        q = t_quantile(1 - alpha / 2, df)
        return nct_cdf(-q, df, -nc) + nct_cdf(-q, df, nc)
    q = t_quantile(1 - alpha, df)
    # P(T > q; nc) = P(T < -q; -nc).
    return nct_cdf(-q, df, -nc if side == "larger" else nc)


phi = lambda z: mp.npdf(z)
Phi = lambda z: mp.erfc(-z / sqrt(2)) / 2


def skew_cdf(z, a):
    # In the upper tail 1 - (the other tail) keeps every digit at this precision.
    if z > 0:
        return 1 - skew_cdf(-z, -a)
    w = 1 / (1 + abs(z) * (1 + (a * a if a * z < 0 else 0)))
    ends = [z - w * k for k in (80, 60, 45, 30, 20, 14, 10, 6, 4, 2, 1, 0.5, 0)]
    f = lambda t: 2 * phi(t) * Phi(a * t)
    # mp.quad stops on an absolute error, so the integrand is scaled to 1 at z.
    top = f(z)
    with mp.workdps(50):
        return top * mp.quad(lambda t: f(t) / top, ends)


def mass(a, b, m, s):
    a, b = (a - m) / s, (b - m) / s
    return Phi(-a) - Phi(-b) if a > 0 else Phi(b) - Phi(a)


def trunc_mean(a, b, m=0, s=1):
    return m + s * (phi((a - m) / s) - (phi((b - m) / s) if b < inf else 0)) / mass(a, b, m, s)


def gev_t(x, k, m=0, s=1):
    z = (x - m) / s
    return exp(-z) if k == 0 else (1 + k * z) ** (-1 / k)


FUNCTIONS = {
    "noncentralTCDF": (nct_cdf, [
        (1.5, 10, 2), (-1, 5, 1), (0, 4, 1.5), (3, 2.5, -1), (0.5, 0.7, 0.3), (-6, 20, 3), (30, 8, 5),
        (45, 300, 40), (2, 1e5, 1), (1, 1, 0), (-2, 3, 8), (2.5, 200000, 2.6)]),
    "noncentralChi2CDF": (ncx2_cdf, [
        (10, 3, 2), (0.01, 4, 6), (5, 0.5, 1), (900, 10, 1000), (5200, 4, 5000), (20000, 50, 20500),
        (1e-8, 3, 2), (60, 40, 300)]),
    "noncentralFCDF": (ncf_cdf, [
        (2, 3, 10, 4), (0.01, 5, 8, 12), (40, 2, 30, 80), (1500, 4, 60, 6000), (1e-6, 2, 9, 3)]),
    "noncentralChi2PDF": (ncx2_pdf, [
        (1, 2, 1), (3, 4, 2), (500, 5, 480), (1100, 3, 1000), (9000, 40, 8800), (1e-5, 6, 700),
        (0.2, 0.5, 3), (200, 4, 2)]),
    "vonMisesPDF": (lambda x, m, k: exp(k * mp.cos(x - m)) / (2 * pi * mp.besseli(0, k)), [
        (0, 0, 2), (1, 0.3, 0.1), (3, 0, 5), (0.1, 0, 800), (0.02, 0.01, 5e4), (1e-4, 0, 1e9), (2, 1, 0)]),
    "skewNormalPDF": (lambda x, a, m=0, s=1: 2 * phi((x - m) / s) * Phi(a * (x - m) / s) / s, [
        (0.5, 3), (-1, 4, 0.5, 2), (-6, 5), (2, -8)]),
    "skewNormalCDF": (lambda x, a, m=0, s=1: skew_cdf((x - m) / s, a), [
        (0.5, 3), (-1, 4, 0.5, 2), (-3, 5), (-1, 9), (2, -3), (-9, 0.5), (0, 1), (-5, -2)]),
    "truncatedNormalPDF": (lambda x, a, b, m=0, s=1: phi((x - m) / s) / s / mass(a, b, m, s), [
        (0.3, -1, 1), (41, 40, inf), (3.0000001, 3, 3.0000002), (-20.5, -21, -20), (2, 1, 5, 9, 0.5),
        (1e-9, -1e-9, 2e-9)]),
    "truncatedNormalCDF": (lambda x, a, b, m=0, s=1: mass(a, x, m, s) / mass(a, b, m, s), [
        (0.3, -1, 1), (40.01, 40, inf), (3.00000005, 3, 3.0000002), (-20.5, -21, -20), (1.2, 1, 5, 9, 0.5),
        (0.5e-9, -1e-9, 2e-9), (-29, -30, 4)]),
    "truncatedNormalMean": (trunc_mean, [
        (-1, 2), (40, inf), (3, 3.0000002), (-21, -20), (1, 5, 9, 0.5), (-1e-9, 2e-9), (0.5, 0.5001), (-30, -2)]),
    "inverseGammaPDF": (lambda x, a, b: exp(a * ln(b) - mp.loggamma(a) - (a + 1) * ln(x) - b / x), [
        (0.5, 3, 2), (0.01, 2, 1), (1, 1e6, 1e6), (300, 0.5, 2)]),
    "inverseGammaCDF": (lambda x, a, b: mp.gammainc(a, b / x, regularized=True), [
        (0.5, 3, 2), (0.01, 2, 1), (0.03, 4, 3), (1, 90, 90), (300, 0.5, 2)]),
    "betaPDF": (lambda x, a, b: x ** (a - 1) * (1 - x) ** (b - 1) / mp.beta(a, b), [
        (0.3, 2, 3), (0.5, 1e6, 1e6), (0.7001, 700, 300), (0.001, 0.5, 4000), (0.4, 60, 90)]),
    "gammaPDF": (lambda x, a, r: exp(a * ln(r) - mp.loggamma(a) + (a - 1) * ln(x) - r * x), [
        (2, 3, 1.5), (1e6, 1e6, 1), (505, 1e3, 2), (1e-3, 0.2, 5)]),
    "studentTPDF": (
        lambda x, n: exp(mp.loggamma((n + 1) / 2) - mp.loggamma(n / 2) - (n + 1) / 2 * mp.log1p(x * x / n))
        / sqrt(n * pi), [(1, 3), (1, 1e6), (2, 1e10), (1e5, 4), (40, 200)]),
    "poissonPMF": (lambda k, m: exp(-m + k * ln(m) - mp.loggamma(k + 1)), [
        (3, 2), (21, 25), (1000, 1000), (1000000, 1000100), (30, 1e-3)]),
    "binomialPMF": (lambda k, n, p: mp.binomial(n, k) * p**k * (1 - p) ** (n - k), [
        (3, 10, 0.3), (21, 43, 0.5), (500, 1000, 0.5), (500000, 1000000, 0.5), (0, 200, 0.01), (150, 150, 0.99)]),
    "exponentialCDF": (lambda x, r: -mp.expm1(-r * x), [(1, 2), (1e-12, 1)]),
    "gevCDF": (lambda x, k, m=0, s=1: exp(-gev_t(x, k, m, s)), [
        (1, 0.2), (-1, 0), (0.5, 1e-10), (2, -1e-12, 1, 3), (3, -0.3), (-2, 0.4, 0, 1.5)]),
    "gevPDF": (lambda x, k, m=0, s=1: gev_t(x, k, m, s) ** (k + 1) * exp(-gev_t(x, k, m, s)) / s, [
        (1, 0.2), (-1, 0), (0.5, 1e-10), (2, -1e-12, 1, 3), (3, -0.3), (30, 0)]),
    "skellamPMF": (lambda k, a, b: exp(-a - b) * (a / b) ** (k / 2) * mp.besseli(abs(k), 2 * sqrt(a * b)), [
        (0, 1, 2), (3, 2, 1.5), (-4, 2, 5), (10, 800, 780), (-500, 9000, 9500), (100, 5, 4), (0, 1e-3, 700),
        (40, 1e6, 1e6)]),
    "nakagamiPDF": (lambda x, m, w: 2 * exp(m * ln(m / w) - mp.loggamma(m) + (2 * m - 1) * ln(x) - m * x * x / w), [
        (1, 1, 1), (0.4, 0.6, 2), (1.001, 1e6, 1), (3, 250, 9.2)]),
    "ricePDF": (lambda x, n, s: x / s**2 * exp(-(x * x + n * n) / (2 * s * s)) * mp.besseli(0, x * n / s**2), [
        (1, 0, 1), (50, 49, 1), (0.2, 3, 0.7), (15.2, 1, 1), (4, 3.9, 1), (1e4, 1e4 + 1, 2)]),
    "cauchyPDF": (lambda x, m=0, s=1: s / (pi * (s * s + (x - m) ** 2)), [(1,), (3, 1, 2), (1e100, 0, 1)]),
    "cauchyCDF": (lambda x, m=0, s=1: mp.atan2(s, m - x) / pi, [(1,), (-3, 1, 2), (-1e10,), (-1e300,), (1e8,)]),
    "cauchyQuantile": (lambda p, m=0, s=1: m - s * mp.cot(pi * p), [
        (0.25,), (0.9, 1, 2), (1e-20,), (1e-5,), (0.5, 3, 1), (0.499999999,), (0.9999999,)]),
    "laplacePDF": (lambda x, m=0, b=1: exp(-abs(x - m) / b) / (2 * b), [(1,), (-800, 0, 2)]),
    "laplaceCDF": (lambda x, m=0, b=1: exp((x - m) / b) / 2 if x < m else 1 - exp((m - x) / b) / 2, [
        (1,), (-700,), (1, 1, 2)]),
    "laplaceQuantile": (lambda p, m=0, b=1: m + b * ln(2 * p) if p < 0.5 else m - b * ln(2 - 2 * p), [
        (0.25,), (0.9, 1, 2), (1e-300,), (0.5000000001,), (0.4999999999,)]),
    "logisticPDF": (lambda x, m=0, s=1: 1 / (4 * s * mp.cosh((x - m) / (2 * s)) ** 2), [
        (1,), (-600,), (-800, 0, 1.2), (900, 0, 1.5)]),
    "logisticCDF": (lambda x, m=0, s=1: 1 / (1 + exp(-(x - m) / s)), [(1,), (-700,), (2, 3, 0.5)]),
    "logisticQuantile": (lambda p, m=0, s=1: m + s * ln(p / (1 - p)), [
        (0.9,), (1e-300,), (0.5000000001,), (0.2, 1, 3)]),
}
POWER = [(0.5, 64, 0.05, "two-sided"), (0.2, 30, 0.05, "larger"), (0.3, 30, 0.01, "smaller"),
         (0.8, 6.5, 0.01, "two-sided"), (0.05, 5000, 0.05, "two-sided"), (1.5, 1.5, 0.05, "two-sided")]


def arguments(args):
    return ["Infinity" if a == inf else a for a in args]


def main():
    out = {"generated_by": "scalar-laws-1678-ref.py", "engines": {"mpmath": mp.__version__}, "functions": {}}
    for name, (f, cases) in FUNCTIONS.items():
        out["functions"][name] = [
            {"args": arguments(c), "want": float(f(*[mp.mpf(a) for a in c]))} for c in cases]
    out["power"] = [{"args": c[:3], "alternative": c[3], "want": float(power(*[mp.mpf(a) for a in c[:3]], c[3]))}
                    for c in POWER]
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "scalar-laws-1678-ref.json")
    with open(path, "w") as fh:
        json.dump(out, fh, indent=1)
        fh.write("\n")


if __name__ == "__main__":
    main()

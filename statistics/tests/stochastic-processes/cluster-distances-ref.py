"""Reference values for cluster-distances.test.ts (issue #1692, Ripley's K of the cluster processes).

Run: python3 statistics/tests/stochastic-processes/cluster-distances-ref.py
Writes cluster-distances-ref.json next to this file.

K(r) = v_d r^d + F(r) / mu, with F the law of the distance of two points of one cluster. F is
integrated here with mpmath from the density of the difference of two displacements:
- Thomas: normal, variance 2 sigma^2 for each coordinate
- Cauchy: isotropic d-dimensional Cauchy law with the scale 2 b
- Matern: autocorrelation of the uniform law of a ball (volume of the lens of two balls)
"""

import json
import pathlib

import mpmath as mp

mp.mp.dps = 25


def ball(d):
    return mp.pi ** (mp.mpf(d) / 2) / mp.gamma(mp.mpf(d) / 2 + 1)


def sphere(d, r):
    return d * ball(d) * r ** (d - 1)


def thomas(s, d):
    return lambda r: sphere(d, r) * (4 * mp.pi * s * s) ** (-mp.mpf(d) / 2) * mp.exp(-r * r / (4 * s * s))


def cauchy(b, d):
    s, h = 2 * mp.mpf(b), mp.mpf(d + 1) / 2
    c = mp.gamma(h) / (mp.pi ** h * s ** d)
    return lambda r: sphere(d, r) * c * (1 + (r / s) ** 2) ** (-h)


def matern(R, d):
    R = mp.mpf(R)

    def density(r):
        if r >= 2 * R:
            return mp.mpf(0)
        # two equal caps of the height R - r / 2
        cap = mp.quad(lambda x: ball(d - 1) * (R * R - x * x) ** (mp.mpf(d - 1) / 2), [r / 2, R])
        return sphere(d, r) * 2 * cap / (ball(d) * R ** d) ** 2

    return density


def law(f, r):
    r = mp.mpf(r)
    return mp.quad(f, mp.linspace(0, r, 9))


mu = 3
out = {"engine": "mpmath " + mp.__version__, "mu": mu, "K": {}}
for name, make, scale in [("thomas", thomas, 0.3), ("cauchy", cauchy, 0.3), ("matern", matern, 0.7)]:
    out["K"][name] = [
        {"scale": scale, "d": d, "r": r, "value": float(ball(d) * mp.mpf(r) ** d + law(make(scale, d), min(r, 1.4) if name == "matern" else r) / mu)}
        for d in (1, 2, 3, 4, 7)
        for r in (0.05, 0.4, 1.1, 1.4, 3)
    ]

# Ordered pairs of points of a planar Cauchy cluster process in the unit square:
# (mu lam)^2 + mu lam^2 int (1 - |x|)(1 - |y|) f(x, y) dx dy over [-1, 1]^2.
mu, lam, b = 5, 4, 0.2
s = 2 * mp.mpf(b)
f = lambda x, y: s / (2 * mp.pi * (s * s + x * x + y * y) ** mp.mpf(1.5))
mp.mp.dps = 15
inside = 4 * mp.quad(lambda x, y: (1 - x) * (1 - y) * f(x, y), [0, 0.3, 1], [0, 0.3, 1])
out["cauchySquare"] = {
    "mu": mu, "lambda": lam, "b": b,
    "mean": mu * lam, "pairs": float((mu * lam) ** 2 + mu * lam ** 2 * inside),
}

path = pathlib.Path(__file__).with_suffix(".json")
path.write_text(json.dumps(out, indent=1, allow_nan=False) + "\n")
print(path)

#!/usr/bin/env python3
"""Oracle values for the laws of issue #1679 that a Markov chain or a Poisson process defines.

- Coxian laws and first-passage times: mpmath matrix exponentials (30 digits) or exact powers of the
  transition matrix.
- Compound Poisson laws: the series over the number of jumps with the closed-form law of a sum of n
  jumps (gamma, normal and uniform jumps), direct convolution for integer jumps, and Levy's formula
  for the cdf of sums of Pareto jumps by quadrature.

Run: python3 statistics/tests/stat-1679/process-laws/process-1679-ref.py
"""
import json
import os
import sys

import mpmath as mp
import numpy as np
import scipy

mp.mp.dps = 30
M = mp.mpf


def phase_type(initial, rates, exit_rates, times):
    """cdf, sf, pdf and moments of the time to absorption; the sub-generator is T."""
    n = len(initial)
    T = mp.matrix(n, n)
    for i in range(n):
        for j in range(n):
            if i != j:
                T[i, j] = M(rates[i][j])
        T[i, i] = -(mp.fsum(M(rates[i][j]) for j in range(n) if j != i) + M(exit_rates[i]))
    alpha = mp.matrix([[M(v) for v in initial]])
    one = mp.matrix([1] * n)
    b = mp.matrix([M(v) for v in exit_rates])
    out = {"t": times, "pdf": [], "cdf": [], "sf": []}
    for t in times:
        E = mp.expm(T * M(t))
        s = (alpha * E * one)[0]
        out["pdf"].append(float((alpha * E * b)[0]))
        out["sf"].append(float(s))
        out["cdf"].append(float(1 - s))
    U = (-T) ** -1
    raw, v = [M(1)], one
    for k in range(1, 5):
        v = k * (U * v)
        raw.append((alpha * v)[0])
    out.update(shape(raw))
    return out


def shape(raw):
    m, v = raw[1], raw[2] - raw[1] ** 2
    return {
        "mean": float(m),
        "variance": float(v),
        "skewness": float((raw[3] - 3 * m * raw[2] + 2 * m**3) / v ** M(1.5)),
        "kurtosis": float((raw[4] - 4 * m * raw[3] + 6 * m**2 * raw[2] - 3 * m**4) / v**2 - 3),
    }


def coxian(alphas, rates, times):
    n = len(rates)
    go = [M(a) for a in alphas] + [M(0)]
    R = [[M(rates[i]) * go[i] if j == i + 1 else 0 for j in range(n)] for i in range(n)]
    exits = [M(rates[i]) * (1 - go[i]) for i in range(n)]
    return {"alphas": alphas, "rates": rates, **phase_type([1] + [0] * (n - 1), R, exits, times)}


def continuous_passage(start, Q, targets, times):
    """First entry into the targets; a start in a target is replaced by its first jump law."""
    n = len(Q)
    keep = [i for i in range(n) if i not in targets]
    copies = [i for i in range(n) if i in targets and start[i] > 0]
    source = keep + copies
    R = [[Q[s][source[j]] if j < len(keep) and source[j] != s else 0 for j in range(len(source))] for s in source]
    exits = [mp.fsum(M(Q[s][t]) for t in targets if t != s) for s in source]
    initial = [start[i] for i in source]
    return {"start": start, "Q": Q, "targets": targets, **phase_type(initial, R, exits, times)}


def discrete_passage(start, P, targets, steps):
    n = len(P)
    out = {"start": start, "P": P, "targets": targets, "n": steps, "pmf": [], "cdf": [], "sf": []}
    alive = {i: M(start[i]) for i in range(n)}
    masses = [M(0)]
    survive = [M(1)]
    for k in range(1, 6001):
        after = {j: mp.fsum(alive[i] * M(P[i][j]) for i in alive) for j in range(n)}
        masses.append(mp.fsum(after[t] for t in targets))
        alive = {j: v for j, v in after.items() if j not in targets}
        survive.append(mp.fsum(alive.values()))
    assert survive[-1] < M(10) ** -28, survive[-1]
    acc, below = M(0), []
    for m in masses:
        acc += m
        below.append(acc)
    for k in steps:
        out["pmf"].append(float(masses[k]))
        out["cdf"].append(float(below[k]))
        out["sf"].append(float(survive[k]))
    raw = [mp.fsum(m * M(k) ** r for k, m in enumerate(masses)) for r in range(5)]
    out.update(shape(raw))
    out["mode"] = max(range(len(masses)), key=lambda k: masses[k])
    out["entropy"] = float(mp.fsum(-m * mp.log(m) for m in masses if m > 0))
    return out


def poisson_weights(lam, limit):
    w = [mp.exp(-lam)]
    for n in range(1, limit):
        w.append(w[-1] * lam / n)
    return w


def compound(jump, args, lam, xs, law, limit, cumulants):
    """`law(n, x)` gives (pdf, cdf, sf) of the sum of n jumps."""
    lam = M(lam)
    w = poisson_weights(lam, limit)
    assert w[-1] < M(10) ** -28
    out = {"jump": jump, "args": args, "lambda": float(lam), "x": [float(x) for x in xs], "pdf": [], "cdf": [], "sf": []}
    for x in xs:
        x = M(x)
        parts = [law(n, x) for n in range(1, limit)]
        out["pdf"].append(float(mp.fsum(p * q[0] for p, q in zip(w[1:], parts))))
        out["cdf"].append(float(mp.fsum(p * q[1] for p, q in zip(w[1:], parts)) + (w[0] if x >= 0 else 0)))
        out["sf"].append(float(mp.fsum(p * q[2] for p, q in zip(w[1:], parts)) + (w[0] if x < 0 else 0)))
    k = [None] + [lam * M(c) for c in cumulants]
    out["mean"], out["variance"] = float(k[1]), float(k[2])
    out["skewness"], out["kurtosis"] = float(k[3] / k[2] ** M(1.5)), float(k[4] / k[2] ** 2)
    return out


def gamma_sum(shape_, rate):
    a, r = M(shape_), M(rate)

    def law(n, x):
        k = n * a
        return (
            r**k * x ** (k - 1) * mp.exp(-r * x) / mp.gamma(k),
            mp.gammainc(k, 0, r * x, regularized=True),
            mp.gammainc(k, r * x, mp.inf, regularized=True),
        )

    return law


def normal_sum(mu, sigma):
    mu, sigma = M(mu), M(sigma)

    def law(n, x):
        z = (x - n * mu) / (sigma * mp.sqrt(n))
        return mp.npdf(z) / (sigma * mp.sqrt(n)), mp.ncdf(z), mp.ncdf(-z)

    return law


def uniform_sum(a, b):
    a, b = M(a), M(b)

    def law(n, x):
        s = (x - n * a) / (b - a)
        if s <= 0:
            return M(0), M(0), M(1)
        if s >= n:
            return M(0), M(1), M(0)
        with mp.workdps(80):
            pdf = mp.fsum((-1) ** k * mp.binomial(n, k) * (s - k) ** (n - 1) for k in range(n + 1) if s > k)
            cdf = mp.fsum((-1) ** k * mp.binomial(n, k) * (s - k) ** n for k in range(n + 1) if s > k)
            pdf, cdf = pdf / mp.factorial(n - 1) / (b - a), cdf / mp.factorial(n)
            return +pdf, +cdf, 1 - cdf

    return law


def levy_sum():
    """Inverse gamma jumps with the shape 1/2 (Levy law): the sum of n of them is n^2 times one."""

    def law(n, x):
        c = M(n) ** 2
        z = mp.sqrt(c / (2 * x))
        return mp.sqrt(c / (2 * mp.pi)) * mp.exp(-c / (2 * x)) / x ** M(1.5), mp.erfc(z), mp.erf(z)

    return law


def lattice(name, args, lam, masses, points, size):
    """Direct convolution on the integers: powers of the jump law with 30 digits."""
    lam = M(lam)
    span = range(-size, size + 1)
    total = {0: mp.exp(-lam)}
    power = {0: M(1)}
    weight = mp.exp(-lam)
    for n in range(1, 200):
        weight *= lam / n
        after = {}
        for i, p in power.items():
            for j, q in masses.items():
                after[i + j] = after.get(i + j, M(0)) + p * q
        power = {k: v for k, v in after.items() if v * weight > M(10) ** -45 and abs(k) <= size}
        for k, v in power.items():
            total[k] = total.get(k, M(0)) + weight * v
        if weight < M(10) ** -40:
            break
    out = {"jump": name, "args": args, "lambda": float(lam), "x": points}
    out["pdf"] = [float(total.get(k, M(0))) for k in points]
    out["cdf"] = [float(mp.fsum(v for i, v in total.items() if i <= k)) for k in points]
    out["sf"] = [float(mp.fsum(v for i, v in total.items() if i > k)) for k in points]
    raw = [mp.fsum(M(k) ** r * p for k, p in masses.items()) for r in range(5)]
    out["mean"], out["variance"] = float(lam * raw[1]), float(lam * raw[2])
    out["skewness"] = float(lam * raw[3] / (lam * raw[2]) ** M(1.5))
    out["kurtosis"] = float(lam * raw[4] / (lam * raw[2]) ** 2)
    return out


def main():
    rng = [0.05, 0.4, 1.3, 4.0, 12.0]
    Q = [[-3, 1, 2, 0], [0.5, -1.5, 0, 1], [1, 2, -4, 1], [0.25, 0.25, 0, -0.5]]
    P = [[0.5, 0.25, 0.25, 0], [0.1, 0.2, 0.3, 0.4], [0, 0.6, 0.2, 0.2], [0.3, 0, 0.3, 0.4]]
    ring = [[0, 1, 0], [0, 0, 1], [1, 0, 0]]
    gamma_raw = lambda a, r: [a / r, a * (a + 1) / r**2, a * (a + 1) * (a + 2) / r**3, a * (a + 1) * (a + 2) * (a + 3) / r**4]
    uni = lambda a, b: [M(b ** (k + 1) - a ** (k + 1)) / ((k + 1) * (b - a)) for k in range(1, 5)]
    m, s = M("0.3"), M("0.7")
    geometric = {k: M("0.4") * M("0.6") ** (k - 1) for k in range(1, 160)}
    data = {
        "meta": {
            "generator": os.path.basename(__file__),
            "mpmath": mp.__version__,
            "numpy": np.__version__,
            "scipy": scipy.__version__,
        },
        "coxian": [
            coxian([0.5], [1, 2], rng),
            coxian([0.9, 0.3, 1], [3, 1, 1, 7], rng),
            coxian([], [2], rng),
        ],
        "continuousPassage": [
            continuous_passage([1, 0, 0, 0], Q, [3], rng),
            continuous_passage([0.25, 0.25, 0, 0.5], Q, [3], rng),
            continuous_passage([0, 0, 0, 1], Q, [1, 3], rng),
        ],
        "discretePassage": [
            discrete_passage([1, 0, 0, 0], P, [3], [1, 2, 3, 10, 57]),
            discrete_passage([0.25, 0.25, 0, 0.5], P, [3], [1, 2, 3, 10, 57]),
            discrete_passage([0, 1, 0, 0], P, [1, 2], [1, 2, 3, 10, 40]),
        ],
        "compound": [
            compound("gamma", [1, 1], 2, ["0.01", "0.5", "2", "7", "40"], gamma_sum(1, 1), 60, gamma_raw(M(1), M(1))),
            compound("gamma", [0.5, 2], 0.3, ["0.001", "0.1", "1", "9"], gamma_sum("0.5", 2), 40, gamma_raw(M("0.5"), M(2))),
            compound("gamma", [3, 1], 60, ["60", "150", "180", "260"], gamma_sum(3, 1), 260, gamma_raw(M(3), M(1))),
            compound("uniform", [1, 3], 1.5, ["1.2", "2.5", "3.5", "8", "20"], uniform_sum(1, 3), 50, uni(1, 3)),
            compound("uniform", [0, 1], 4, ["0.2", "1.1", "2.7", "8"], uniform_sum(0, 1), 60, uni(0, 1)),
            compound(
                "normal",
                [0.3, 0.7],
                1.2,
                ["-3", "-0.4", "0.2", "1.5", "6"],
                normal_sum(m, s),
                50,
                [m, m**2 + s**2, m**3 + 3 * m * s**2, m**4 + 6 * m**2 * s**2 + 3 * s**4],
            ),
            compound("levy", [], 0.8, ["0.05", "1", "30", "1e6"], levy_sum(), 40, [mp.inf, mp.inf, mp.nan, mp.nan]),
            lattice("geometric", [0.4], 3, geometric, [0, 1, 5, 9, 40], 400),
            lattice("table", [[-2, -1, 3], [0.2, 0.3, 0.5]], 2.5, {-2: M("0.2"), -1: M("0.3"), 3: M("0.5")}, [-6, -1, 0, 1, 2, 9], 400),
            lattice("table", [[0, 4], [0.5, 0.5]], 3, {0: M("0.5"), 4: M("0.5")}, [0, 1, 4, 20], 400),
        ],
    }
    here = os.path.dirname(os.path.abspath(__file__))
    text = json.dumps(data, indent=1)
    text = text.replace("-Infinity", '"-Infinity"').replace(": Infinity", ': "Infinity"').replace(": NaN", ': "NaN"')
    with open(os.path.join(here, "process-1679-ref.json"), "w") as f:
        f.write(text + "\n")


if __name__ == "__main__":
    main()

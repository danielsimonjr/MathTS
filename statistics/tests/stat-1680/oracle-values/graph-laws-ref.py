"""Exact probabilities of small random graphs for #1680 and #1681.

The construction rules of the Watts-Strogatz and Price models (Wolfram Language and NetworkX
documentation) are walked as a decision tree with rational probabilities, so every graph has its
exact probability. The edge probabilities of the spatial graph are integrals in mpmath.

Run: python graph-laws-ref.py > graph-laws-ref.json
"""
import json
import sys
from collections import defaultdict
from fractions import Fraction

import mpmath as mp
import networkx
from mpmath import mpf


def watts_strogatz(n, k, p):
    """`{sorted edge tuple: probability}`: round j rewires the edge (u, u + j) of every u in turn."""
    ring = frozenset(frozenset((u, (u + j) % n)) for j in range(1, k + 1) for u in range(n))
    states = {ring: Fraction(1)}
    for j in range(1, k + 1):
        for u in range(n):
            new = defaultdict(Fraction)
            for edges, w in states.items():
                old = frozenset((u, (u + j) % n))
                free = [v for v in range(n) if v != u and frozenset((u, v)) not in edges]
                # NetworkX: "if G.degree(u) >= n - 1: break  # skip this rewiring".
                if not free:
                    new[edges] += w
                    continue
                new[edges] += w * (1 - p)
                for v in free:
                    new[edges - {old} | {frozenset((u, v))}] += w * p / len(free)
            states = new
    return {tuple(sorted(tuple(sorted(e)) for e in g)): w for g, w in states.items()}


def price(n, k, a):
    """In-degree sequences: each new vertex draws k different older ones, one after the other."""
    states = {(0,) * n: Fraction(1)}
    for v in range(1, n):
        new = defaultdict(Fraction)
        for degree, w in states.items():
            partial = {frozenset(): w}
            for _ in range(min(v, k)):
                step = defaultdict(Fraction)
                for chosen, q in partial.items():
                    rest = [u for u in range(v) if u not in chosen]
                    total = sum(degree[u] + a for u in rest)
                    for u in rest:
                        step[chosen | {u}] += q * (degree[u] + a) / total
                partial = step
            for chosen, q in partial.items():
                new[tuple(d + (u in chosen) for u, d in enumerate(degree))] += q
        states = new
    return states


def plane(r):
    """P(distance <= r) of two uniform points of the unit square."""
    r = mpf(r)
    if r <= 0:
        return mpf(0)
    if r <= 1:
        return mp.pi * r**2 - mpf(8) / 3 * r**3 + r**4 / 2
    if r * r >= 2:
        return mpf(1)
    return mp.quad(lambda t: 2 * (1 - t) * (lambda c: c * (2 - c))(min(mpf(1), mp.sqrt(r * r - t * t))),
                   [0, mp.sqrt(r * r - 1), 1])


def close(r, d):
    r = mpf(r)
    if d == 1:
        return r * (2 - r) if r < 1 else mpf(1)
    if d == 2:
        return plane(r)
    cut = [mpf(0)] + sorted({mp.sqrt(r * r - c) for c in (1, 2) if 0 < r * r - c < 1}) + [min(r, mpf(1))]
    cube = lambda s: mp.quad(lambda t: 2 * (1 - t) * plane(mp.sqrt(max(s * s - t * t, mpf(0)))),
                             [mpf(0)] + sorted({mp.sqrt(s * s - c) for c in (1, 2) if 0 < s * s - c < 1})
                             + [min(s, mpf(1))])
    if d == 3:
        return cube(r)
    return mp.quad(lambda t: 2 * (1 - t) * cube(mp.sqrt(max(r * r - t * t, mpf(0)))), cut)


ws = watts_strogatz(6, 1, Fraction(3, 10))
assert sum(ws.values()) == 1
ws2 = watts_strogatz(5, 1, Fraction(1))
degrees = price(5, 2, Fraction(1, 2))
assert sum(degrees.values()) == 1
out = {
    "engine": f"mpmath {mp.__version__}, networkx {networkx.__version__}, exact rational arithmetic",
    "wattsStrogatz": [{"args": [6, 0.3, 1], "graphs": sorted(([list(map(list, g)), float(w)] for g, w in ws.items()),
                                                            key=lambda x: -x[1])[:12]},
                      {"args": [5, 1, 1], "graphs": [[list(map(list, g)), float(w)] for g, w in sorted(ws2.items())][:12]}],
    "price": {"args": [5, 2, 0.5], "degrees": [[list(d), float(w)] for d, w in sorted(degrees.items())]},
    "spatial": [[r, d, float(close(r, d))] for r, d in
                [(0.1, 2), (0.9, 2), (1.2, 2), (0.3, 1), (0.4, 3), (1.1, 3), (1.6, 3), (0.5, 4), (1.3, 4)]],
}
json.dump(out, sys.stdout, indent=1)

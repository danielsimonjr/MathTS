#!/usr/bin/env python3
"""Reference values for issue #1657, statistics part (rows 23, 34, 35, 79, 82).

Engines: networkx (alignment score as a longest path in the edit graph), SciPy
(dissimilarities, kernel density, k-d tree) and NumPy (histogram, pair counts). Nothing here
comes from MathTS. Usage: python parity-1657-statistics-ref.py  (writes the JSON next to it).
"""

import json
import math
import platform
from pathlib import Path

import networkx as nx
import numpy as np
import scipy
from scipy.spatial import cKDTree, distance
from scipy.stats import gaussian_kde

rng = np.random.default_rng(1657)
ref = {}


def num(x):
    if isinstance(x, np.ndarray):
        return x.tolist()
    if isinstance(x, (list, tuple)):
        return [num(v) for v in x]
    if isinstance(x, (bool, np.bool_)):
        return bool(x)
    return float(x)


# ---- dissimilarities (rows 79, 82) ----
u = rng.integers(0, 2, 20).astype(bool)
w = rng.integers(0, 2, 20).astype(bool)
ref["dissimilarity"] = {
    "u": num(list(u)),
    "v": num(list(w)),
    "rogersTanimoto": num(distance.rogerstanimoto(u, w)),
    "russellRao": num(distance.russellrao(u, w)),
}


# ---- alignment (row 23) ----
def align(s, t, match, mismatch, gap):
    """Score as a longest path in the edit graph."""
    g = nx.DiGraph()
    for i in range(len(s) + 1):
        for j in range(len(t) + 1):
            if i:
                g.add_edge((i - 1, j), (i, j), weight=gap)
            if j:
                g.add_edge((i, j - 1), (i, j), weight=gap)
            if i and j:
                g.add_edge((i - 1, j - 1), (i, j), weight=match if s[i - 1] == t[j - 1] else mismatch)
    dist = {(0, 0): 0}
    for node in nx.topological_sort(g):
        for _, m, d in g.out_edges(node, data=True):
            dist[m] = max(dist.get(m, -math.inf), dist[node] + d["weight"])
    return dist[(len(s), len(t))]


letters = "ACGT"
cases = [("GCATGCU", "GATTACA"), ("kitten", "sitting"), ("", "abc")]
cases += [
    ("".join(rng.choice(list(letters), rng.integers(5, 30))), "".join(rng.choice(list(letters), rng.integers(5, 30))))
    for _ in range(4)
]
ref["alignment"] = [
    {"a": s, "b": t, "scores": sc, "score": num(align(s, t, *sc))}
    for s, t in cases
    for sc in ([1, -1, -1], [2, -0.5, -1.25])
]

# ---- point patterns (rows 34, 35) ----
line1 = np.sort(rng.uniform(0, 10, 15))
kde = gaussian_kde(line1, bw_method=0.8 / np.std(line1, ddof=1))
pat = rng.uniform(size=(20, 2)) * [2, 1]
hist, ex, ey = np.histogram2d(pat[:, 0], pat[:, 1], bins=[4, 3])
radii = [0, 0.1, 0.25, 0.4]
gap = np.linalg.norm(pat[:, None] - pat[None], axis=2)
np.fill_diagonal(gap, np.inf)
shift = np.abs(pat[:, None] - pat[None])
overlap = (2 - shift[..., 0]) * (1 - shift[..., 1])
kt = [2 * (2 / overlap[gap <= r]).sum() / (20 * 19) for r in radii]
border = np.minimum(np.minimum(pat[:, 0], 2 - pat[:, 0]), np.minimum(pat[:, 1], 1 - pat[:, 1]))
kb = [2 * (gap[border >= r] <= r).sum() / ((border >= r).sum() * 19) for r in radii]
lx, ly = (np.arange(10) + 0.5) * 0.2, (np.arange(10) + 0.5) * 0.1
grid = np.array([[i, j] for i in lx for j in ly])
near = cKDTree(pat).query(grid)[0]
pair = gap[np.triu_indices(20, 1)]
ref["pattern"] = {
    "line": num(line1),
    "lineAt": [0.5, 3, 7.7],
    "lineDensity": num(kde([0.5, 3, 7.7]) * 15),
    "points": num(pat),
    "histAt": num([(ex[1] + ex[2]) / 2, (ey[0] + ey[1]) / 2]),
    "histDensity": num(hist[1, 0] / ((ex[1] - ex[0]) * (ey[1] - ey[0]))),
    "radii": radii,
    "ripleyTranslation": num(kt),
    "ripleyBorder": num(kb),
    "besag": num([math.sqrt(2 * (gap <= r).sum() / (20 * 19) / math.pi) for r in radii]),
    "nearest": num([(gap.min(axis=1) <= r).mean() for r in radii]),
    "empty": num([(near <= r).mean() for r in radii]),
    "pairAt": [0.2, 0.5],
    "pair": num(
        [
            2 * 2 * np.exp(-0.5 * ((r - pair) / 0.05) ** 2).sum() / (math.sqrt(2 * math.pi) * 0.05) / (20 * 19 * 2 * math.pi * r)
            for r in (0.2, 0.5)
        ]
    ),
}

out = {
    "_meta": {
        "issue": 1657,
        "python": platform.python_version(),
        "numpy": np.__version__,
        "scipy": scipy.__version__,
        "networkx": nx.__version__,
    },
    **ref,
}
path = Path(__file__).with_name("parity-1657-statistics-ref.json")
path.write_text(json.dumps(out, indent=1) + "\n")
print(path, path.stat().st_size)

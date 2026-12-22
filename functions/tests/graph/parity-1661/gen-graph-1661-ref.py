#!/usr/bin/env python3
"""
Differential oracle generator for Issue #1661 (Graphs & networks parity part 3).

Generates pinned reference values from:
- SciPy 1.18.1 (`scipy.sparse.csgraph`, `scipy.optimize.linear_sum_assignment`)
- NumPy 2.5.5
- SymPy 1.14.0

Run once to refresh `graph-1661-ref.json`; Vitest tests read the pinned JSON
directly with zero runtime Python dependency.
"""

from __future__ import annotations

import json
import math
from pathlib import Path
import numpy as np
import scipy
import scipy.optimize
import scipy.sparse
import scipy.sparse.csgraph as csgraph
import sympy


def matrix_bandwidth(mat: np.ndarray, perm: list[int]) -> int:
    n = mat.shape[0]
    bw = 0
    for i in range(n):
        for j in range(n):
            if mat[perm[i], perm[j]] != 0 or mat[perm[j], perm[i]] != 0:
                bw = max(bw, abs(i - j))
    return int(bw)


def spanning_trees_kirchhoff(adj: np.ndarray) -> int:
    n = adj.shape[0]
    if n <= 1:
        return 1
    deg = np.diag(adj.sum(axis=1))
    lap = deg - adj
    sub = sympy.Matrix(lap[:-1, :-1].astype(int).tolist())
    return int(sub.det())


def compute_status_centrality(adj: np.ndarray, alpha: float | None = None) -> list[float]:
    n = adj.shape[0]
    in_deg = adj.sum(axis=0)
    out_deg = adj.sum(axis=1)
    max_deg = int(max(in_deg.max(initial=0), out_deg.max(initial=0)))
    if max_deg == 0:
        return [0.0] * n
    a = (1.0 / (max_deg + 1.0)) if alpha is None else float(alpha)
    M = np.eye(n) - a * adj.T
    rhs = a * in_deg
    x = np.linalg.solve(M, rhs)
    for i in range(n):
        if in_deg[i] == 0 and out_deg[i] == 0:
            x[i] = 0.0
    return [float(v) for v in x]


def compute_radiality(adj: np.ndarray, directed: bool = False, mode: str = "all") -> list[float]:
    n = adj.shape[0]
    if n <= 1:
        return [0.0] * n
    dist = csgraph.shortest_path(
        scipy.sparse.csr_matrix(adj),
        directed=(directed and mode != "all"),
        unweighted=False,
    )
    out = []
    for v in range(n):
        comp = [
            u for u in range(n) if math.isfinite(dist[u, v] if mode == "in" else dist[v, u])
        ]
        if len(comp) <= 1:
            out.append(0.0)
            continue
        diam = 0.0
        for a in comp:
            for b in comp:
                if a != b and math.isfinite(dist[a, b]):
                    diam = max(diam, float(dist[a, b]))
        if diam <= 0.0:
            out.append(0.0)
            continue
        s = sum(
            diam + 1.0 - float(dist[u, v] if mode == "in" else dist[v, u])
            for u in comp
            if u != v
        )
        out.append(float(s / (diam * (n - 1))))
    return out


def compute_similarities(adj: np.ndarray) -> dict[str, list[list[float]]]:
    n = adj.shape[0]
    B = (adj != 0).astype(float)
    dice = np.zeros((n, n))
    jacc = np.zeros((n, n))
    cos = np.zeros((n, n))
    corr = np.zeros((n, n))
    for i in range(n):
        for j in range(n):
            a, b = B[i], B[j]
            inter = float(np.dot(a, b))
            da, db = float(a.sum()), float(b.sum())
            dice[i, j] = (1.0 if i == j else 0.0) if (da + db == 0) else (2.0 * inter / (da + db))
            union = da + db - inter
            jacc[i, j] = (1.0 if i == j else 0.0) if (union == 0) else (inter / union)
            cos[i, j] = (1.0 if i == j and da == db else 0.0) if (da == 0 or db == 0) else (inter / math.sqrt(da * db))
            va = a - a.mean()
            vb = b - b.mean()
            denom = math.sqrt(float(np.dot(va, va) * np.dot(vb, vb)))
            corr[i, j] = (1.0 if i == j else 0.0) if denom == 0 else float(np.dot(va, vb) / denom)
    return {
        "dice": dice.tolist(),
        "jaccard": jacc.tolist(),
        "cosine": cos.tolist(),
        "correlation": corr.tolist(),
    }


def main() -> None:
    # 1. min_weight_full_bipartite_matching
    b1 = np.array([[0, 1, 2], [3, 0, 4]], dtype=float)
    r1_min, c1_min = csgraph.min_weight_full_bipartite_matching(scipy.sparse.csr_matrix(b1))
    r1_max, c1_max = csgraph.min_weight_full_bipartite_matching(
        scipy.sparse.csr_matrix(b1), maximize=True
    )

    b2 = np.array([[5, 0], [2, 8], [0, 3]], dtype=float)  # 3x2 (more rows than cols)
    r2_min, c2_min = csgraph.min_weight_full_bipartite_matching(scipy.sparse.csr_matrix(b2))
    r2_max, c2_max = csgraph.min_weight_full_bipartite_matching(
        scipy.sparse.csr_matrix(b2), maximize=True
    )

    b3 = np.array(
        [
            [0, -4, 2, 0],
            [3, 0, -1, 5],
            [0, 6, 0, -2],
            [-3, 0, 4, 0],
        ],
        dtype=float,
    )
    r3_min, c3_min = csgraph.min_weight_full_bipartite_matching(scipy.sparse.csr_matrix(b3))

    # 2. rectangular linear_sum_assignment (hungarian)
    h1 = np.array([[4, 1, 3, 7], [2, 0, 5, 1]], dtype=float)
    hr1, hc1 = scipy.optimize.linear_sum_assignment(h1)
    h2 = np.array([[10, 2], [3, 9], [8, 1], [4, 5]], dtype=float)
    hr2, hc2 = scipy.optimize.linear_sum_assignment(h2)

    # 3. reconstruct_path
    g_dir = np.array(
        [
            [0, 2, 5, 0, 0],
            [0, 0, 1, 4, 0],
            [0, 0, 0, 1, 6],
            [0, 0, 0, 0, 2],
            [0, 0, 0, 0, 0],
        ],
        dtype=float,
    )
    _, pred_dir = csgraph.dijkstra(
        scipy.sparse.csr_matrix(g_dir), directed=True, indices=0, return_predecessors=True
    )
    rec_dir = csgraph.reconstruct_path(
        scipy.sparse.csr_matrix(g_dir), pred_dir, directed=True
    ).toarray()

    g_undir = np.array(
        [
            [0, 3, 0, 0],
            [0, 0, 2, 5],
            [0, 0, 0, 1],
            [0, 0, 0, 0],
        ],
        dtype=float,
    )
    _, pred_undir = csgraph.dijkstra(
        scipy.sparse.csr_matrix(g_undir), directed=False, indices=3, return_predecessors=True
    )
    rec_undir = csgraph.reconstruct_path(
        scipy.sparse.csr_matrix(g_undir), pred_undir, directed=False
    ).toarray()

    # 4. reverse_cuthill_mckee
    # High-bandwidth permuted path 0-5-1-6-2-7-3-4
    rcm_mat = np.zeros((8, 8), dtype=float)
    path_order = [0, 5, 1, 6, 2, 7, 3, 4]
    for a, b in zip(path_order[:-1], path_order[1:]):
        rcm_mat[a, b] = 1.0
        rcm_mat[b, a] = 1.0
    rcm_perm = csgraph.reverse_cuthill_mckee(scipy.sparse.csr_matrix(rcm_mat), symmetric_mode=True)

    # 5. structural_rank
    sr_mats = {
        "rect_rank2": [[1, 0, 0], [0, 0, 1], [1, 0, 1], [0, 0, 0]],
        "rect_3x5": [[1, 0, 2, 0, 0], [0, 3, 0, 0, 1], [0, 0, 0, 4, 0]],
        "perm_4x4": [[0, 1, 0, 0], [0, 0, 0, 1], [1, 0, 0, 0], [0, 0, 1, 0]],
        "block_5x5": [
            [1, 1, 0, 0, 0],
            [1, 1, 0, 0, 0],
            [0, 0, 0, 1, 0],
            [0, 0, 0, 1, 0],
            [0, 0, 0, 0, 1],
        ],
    }
    sr_expected = {
        k: int(csgraph.structural_rank(scipy.sparse.csr_matrix(v))) for k, v in sr_mats.items()
    }

    # 6. yen
    yen_dag = np.array(
        [
            [0, 3, 2, 0, 0, 0],
            [0, 0, 0, 4, 0, 0],
            [0, 1, 0, 2, 3, 0],
            [0, 0, 0, 0, 2, 1],
            [0, 0, 0, 0, 0, 2],
            [0, 0, 0, 0, 0, 0],
        ],
        dtype=float,
    )
    yen_d, yen_p = csgraph.yen(
        scipy.sparse.csr_matrix(yen_dag), source=0, sink=5, K=4, directed=True, return_predecessors=True
    )
    yen_u_d, yen_u_p = csgraph.yen(
        scipy.sparse.csr_matrix(yen_dag),
        source=0,
        sink=5,
        K=3,
        directed=True,
        unweighted=True,
        return_predecessors=True,
    )

    yen_undir = np.array(
        [
            [0, 1, 4, 0, 0],
            [1, 0, 2, 5, 0],
            [4, 2, 0, 1, 3],
            [0, 5, 1, 0, 2],
            [0, 0, 3, 2, 0],
        ],
        dtype=float,
    )
    yen_und_d, yen_und_p = csgraph.yen(
        scipy.sparse.csr_matrix(yen_undir),
        source=0,
        sink=4,
        K=3,
        directed=False,
        return_predecessors=True,
    )

    # 7. Spanning trees via Kirchhoff (verifies TuttePolynomial(1, 1))
    def wheel_adj(n: int) -> np.ndarray:
        a = np.zeros((n, n), dtype=float)
        rim = n - 1
        for i in range(rim):
            v = 1 + i
            nxt = 1 + (i + 1) % rim
            a[0, v] = a[v, 0] = 1.0
            a[v, nxt] = a[nxt, v] = 1.0
        return a

    def petersen_adj() -> np.ndarray:
        a = np.zeros((10, 10), dtype=float)
        for i in range(5):
            for u, v in [(i, (i + 1) % 5), (i, 5 + i), (5 + i, 5 + (i + 2) % 5)]:
                a[u, v] = a[v, u] = 1.0
        return a

    def turan_adj(n: int, r: int) -> np.ndarray:
        a = np.zeros((n, n), dtype=float)
        for i in range(n):
            for j in range(i + 1, n):
                if i % r != j % r:
                    a[i, j] = a[j, i] = 1.0
        return a

    def path_adj(n: int) -> np.ndarray:
        a = np.zeros((n, n), dtype=float)
        for i in range(n - 1):
            a[i, i + 1] = a[i + 1, i] = 1.0
        return a

    def star_adj(n: int) -> np.ndarray:
        a = np.zeros((n, n), dtype=float)
        for i in range(1, n):
            a[0, i] = a[i, 0] = 1.0
        return a

    spanning_trees = {
        "K3": spanning_trees_kirchhoff(turan_adj(3, 3)),
        "K4": spanning_trees_kirchhoff(turan_adj(4, 4)),
        "W5": spanning_trees_kirchhoff(wheel_adj(5)),
        "W6": spanning_trees_kirchhoff(wheel_adj(6)),
        "Turan_6_3": spanning_trees_kirchhoff(turan_adj(6, 3)),
        "Petersen": spanning_trees_kirchhoff(petersen_adj()),
    }

    # 8 & 9. StatusCentrality & RadialityCentrality
    dir_chain = np.array(
        [
            [0, 1, 0, 0],
            [0, 0, 1, 0],
            [0, 0, 0, 1],
            [0, 0, 0, 0],
        ],
        dtype=float,
    )
    house_plus_iso = np.array(
        [
            [0, 1, 1, 0, 0, 0],
            [1, 0, 1, 1, 0, 0],
            [1, 1, 0, 0, 1, 0],
            [0, 1, 0, 0, 1, 0],
            [0, 0, 1, 1, 0, 0],
            [0, 0, 0, 0, 0, 0],
        ],
        dtype=float,
    )

    ref = {
        "versions": {
            "scipy": scipy.__version__,
            "numpy": np.__version__,
            "sympy": sympy.__version__,
        },
        "bipartiteMatching": {
            "b1": {
                "matrix": b1.tolist(),
                "min": {
                    "rowInd": r1_min.tolist(),
                    "colInd": c1_min.tolist(),
                    "totalWeight": float(b1[r1_min, c1_min].sum()),
                },
                "max": {
                    "rowInd": r1_max.tolist(),
                    "colInd": c1_max.tolist(),
                    "totalWeight": float(b1[r1_max, c1_max].sum()),
                },
            },
            "b2": {
                "matrix": b2.tolist(),
                "min": {
                    "rowInd": r2_min.tolist(),
                    "colInd": c2_min.tolist(),
                    "totalWeight": float(b2[r2_min, c2_min].sum()),
                },
                "max": {
                    "rowInd": r2_max.tolist(),
                    "colInd": c2_max.tolist(),
                    "totalWeight": float(b2[r2_max, c2_max].sum()),
                },
            },
            "b3": {
                "matrix": b3.tolist(),
                "min": {
                    "rowInd": r3_min.tolist(),
                    "colInd": c3_min.tolist(),
                    "totalWeight": float(b3[r3_min, c3_min].sum()),
                },
            },
        },
        "hungarianRect": {
            "h1": {
                "matrix": h1.tolist(),
                "rowInd": hr1.tolist(),
                "colInd": hc1.tolist(),
                "cost": float(h1[hr1, hc1].sum()),
            },
            "h2": {
                "matrix": h2.tolist(),
                "rowInd": hr2.tolist(),
                "colInd": hc2.tolist(),
                "cost": float(h2[hr2, hc2].sum()),
            },
        },
        "reconstructPath": {
            "directed": {
                "graph": g_dir.tolist(),
                "predecessors": pred_dir.tolist(),
                "expected": rec_dir.tolist(),
            },
            "undirected": {
                "graph": g_undir.tolist(),
                "predecessors": pred_undir.tolist(),
                "expected": rec_undir.tolist(),
            },
        },
        "rcm": {
            "matrix": rcm_mat.tolist(),
            "originalBandwidth": matrix_bandwidth(rcm_mat, list(range(8))),
            "scipyBandwidth": matrix_bandwidth(rcm_mat, rcm_perm.tolist()),
            "scipyPerm": rcm_perm.tolist(),
        },
        "structuralRank": {
            "matrices": sr_mats,
            "expected": sr_expected,
        },
        "yen": {
            "dagWeighted": {
                "graph": yen_dag.tolist(),
                "distances": yen_d.tolist(),
                "predecessors": yen_p.tolist(),
            },
            "dagUnweighted": {
                "distances": yen_u_d.tolist(),
                "predecessors": yen_u_p.tolist(),
            },
            "undirected": {
                "graph": yen_undir.tolist(),
                "distances": yen_und_d.tolist(),
                "predecessors": yen_und_p.tolist(),
            },
        },
        "spanningTrees": spanning_trees,
        "statusCentrality": {
            "path5": compute_status_centrality(path_adj(5)),
            "star6": compute_status_centrality(star_adj(6)),
            "K4": compute_status_centrality(turan_adj(4, 4)),
            "dirChain4": compute_status_centrality(dir_chain),
            "housePlusIso": compute_status_centrality(house_plus_iso),
        },
        "radialityCentrality": {
            "path5": compute_radiality(path_adj(5)),
            "star6": compute_radiality(star_adj(6)),
            "wheel5": compute_radiality(wheel_adj(5)),
            "dirChain4Out": compute_radiality(dir_chain, directed=True, mode="out"),
            "dirChain4In": compute_radiality(dir_chain, directed=True, mode="in"),
            "housePlusIso": compute_radiality(house_plus_iso),
        },
        "similarities": {
            "graph": house_plus_iso.tolist(),
            **compute_similarities(house_plus_iso),
        },
    }

    out_path = Path(__file__).parent / "graph-1661-ref.json"
    out_path.write_text(json.dumps(ref, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()

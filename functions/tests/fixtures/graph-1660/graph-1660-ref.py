#!/usr/bin/env python3
"""
Generate pinned differential reference fixtures for issue #1660 (FN-GRAPH-1-p2).

Reference engines used:
- SciPy (`scipy.sparse.csgraph.johnson`, `maximum_bipartite_matching`, `shortest_path`,
  `scipy.optimize.linprog`)
- NumPy (`numpy.linalg` for exact HITS principal eigenvectors, PageRank/LinkRank linear
  solve, clustering, degree correlations, distance metrics)
- SymPy (exact Tutte flow polynomials via symbolic deletion-contraction and exact
  combinatorial brute-force verifiers on small benchmark graphs)

Run from repo root:
    python3 functions/tests/fixtures/graph-1660/graph-1660-ref.py
"""
from __future__ import annotations

import itertools
import json
import math
from pathlib import Path
from typing import Any

import mpmath
import numpy as np
import scipy
import scipy.optimize
import scipy.sparse
import scipy.sparse.csgraph as csgraph
import sympy as sp


def sanitize_float_matrix(mat: np.ndarray) -> list[Any]:
    """Convert numpy array to JSON-safe list (`inf` -> `None`, `nan` -> `'NaN'`)."""
    if mat.ndim == 1:
        out = []
        for x in mat:
            xf = float(x)
            if math.isinf(xf):
                out.append(None)
            elif math.isnan(xf):
                out.append("NaN")
            else:
                out.append(xf)
        return out
    return [sanitize_float_matrix(row) for row in mat]


def build_petersen_adj() -> np.ndarray:
    """Standard 10-vertex Petersen graph adjacency matrix."""
    edges = [
        (0, 1), (1, 2), (2, 3), (3, 4), (4, 0),
        (5, 7), (7, 9), (9, 6), (6, 8), (8, 5),
        (0, 5), (1, 6), (2, 7), (3, 8), (4, 9),
    ]
    a = np.zeros((10, 10), dtype=float)
    for u, v in edges:
        a[u, v] = 1.0
        a[v, u] = 1.0
    return a


def build_q3_adj() -> np.ndarray:
    """3-cube Q_3 (8 vertices, 12 edges)."""
    a = np.zeros((8, 8), dtype=float)
    for u in range(8):
        for bit in (1, 2, 4):
            v = u ^ bit
            a[u, v] = 1.0
    return a


def build_k_mn_adj(m: int, n: int) -> np.ndarray:
    """Complete bipartite graph K_{m,n}."""
    a = np.zeros((m + n, m + n), dtype=float)
    for i in range(m):
        for j in range(n):
            a[i, m + j] = 1.0
            a[m + j, i] = 1.0
    return a


def build_kn_adj(n: int) -> np.ndarray:
    a = np.ones((n, n), dtype=float) - np.eye(n, dtype=float)
    return a


def build_cn_adj(n: int) -> np.ndarray:
    a = np.zeros((n, n), dtype=float)
    for i in range(n):
        j = (i + 1) % n
        a[i, j] = 1.0
        a[j, i] = 1.0
    return a


def build_wheel_adj(n: int) -> np.ndarray:
    """Wheel W_n with hub 0 and rim 1..n-1."""
    a = np.zeros((n, n), dtype=float)
    for i in range(1, n):
        a[0, i] = a[i, 0] = 1.0
        nxt = 1 if i == n - 1 else i + 1
        a[i, nxt] = a[nxt, i] = 1.0
    return a


def hits_oracle(a: np.ndarray) -> dict[str, Any]:
    """Exact HITS principal eigenvectors via symmetric eigendecomposition."""
    ata = a.T @ a
    aat = a @ a.T
    evals_a, evecs_a = np.linalg.eigh(ata)
    evals_h, evecs_h = np.linalg.eigh(aat)
    auth = evecs_a[:, -1].copy()
    hubs = evecs_h[:, -1].copy()
    if np.sum(auth) < 0:
        auth = -auth
    if np.sum(hubs) < 0:
        hubs = -hubs
    # Clamp numerical -0 / tiny negatives from orthogonal zero modes
    auth = np.where(np.abs(auth) < 1e-14, 0.0, auth)
    hubs = np.where(np.abs(hubs) < 1e-14, 0.0, hubs)
    auth_l2 = auth / np.linalg.norm(auth, 2)
    hubs_l2 = hubs / np.linalg.norm(hubs, 2)
    auth_l1 = auth / np.linalg.norm(auth, 1)
    hubs_l1 = hubs / np.linalg.norm(hubs, 1)
    return {
        "l1": {"authorities": auth_l1.tolist(), "hubs": hubs_l1.tolist()},
        "l2": {"authorities": auth_l2.tolist(), "hubs": hubs_l2.tolist()},
    }


def linkrank_oracle(
    a: np.ndarray, directed: bool, alpha: float
) -> dict[str, Any]:
    """Exact PageRank linear solve + LinkRank edge scores."""
    n = a.shape[0]
    w = a.copy() if directed else np.maximum(a, a.T)
    out_sum = w.sum(axis=1)
    p = np.zeros((n, n), dtype=float)
    for u in range(n):
        if out_sum[u] > 0:
            p[u, :] = w[u, :] / out_sum[u]
        else:
            p[u, :] = 1.0 / n
    g = alpha * p + (1.0 - alpha) / n
    # Solve (G^T - I) pi = 0 with sum(pi) = 1
    m = g.T - np.eye(n)
    m[-1, :] = 1.0
    rhs = np.zeros(n)
    rhs[-1] = 1.0
    pi = np.linalg.solve(m, rhs)

    # Enumerate edges in row-major order (upper triangle for undirected)
    edges = []
    scores = []
    for u in range(n):
        start_v = 0 if directed else u
        for v in range(start_v, n):
            ew = w[u, v]
            if ew <= 0:
                continue
            edges.append([u, v])
            guv = alpha * (ew / out_sum[u]) + (1.0 - alpha) / n
            if directed or u == v:
                scores.append(float(pi[u] * guv))
            else:
                gvu = alpha * (ew / out_sum[v]) + (1.0 - alpha) / n
                scores.append(float(pi[u] * guv + pi[v] * gvu))
    return {"edges": edges, "pagerank": pi.tolist(), "scores": scores}


def clustering_undirected_oracle(a: np.ndarray) -> dict[str, Any]:
    """Exact undirected local & mean clustering via A^3 diagonal."""
    n = a.shape[0]
    b = ((a + a.T) > 0).astype(int)
    np.fill_diagonal(b, 0)
    deg = b.sum(axis=1)
    tri2 = np.diag(b @ b @ b)  # 2 * T(v)
    local = [
        float(tri2[v] / (deg[v] * (deg[v] - 1))) if deg[v] >= 2 else 0.0
        for v in range(n)
    ]
    return {"local": local, "mean": float(np.mean(local))}


def clustering_directed_oracle(a: np.ndarray) -> dict[str, Any]:
    """Exact Fagiolo (2007) directed local & mean clustering."""
    n = a.shape[0]
    b = (a > 0).astype(int)
    np.fill_diagonal(b, 0)
    s = b + b.T
    s3_diag = np.diag(s @ s @ s)
    local = []
    for v in range(n):
        k_tot = int(b[v, :].sum() + b[:, v].sum())
        k_bi = int(np.sum((b[v, :] > 0) & (b[:, v] > 0)))
        denom = k_tot * (k_tot - 1) - 2 * k_bi
        local.append(float(s3_diag[v] / (2.0 * denom)) if denom > 0 else 0.0)
    return {"local": local, "mean": float(np.mean(local))}


def degree_corr_oracle(a: np.ndarray) -> dict[str, Any]:
    """Exact meanNeighborDegree and meanDegreeConnectivity."""
    n = a.shape[0]
    b = ((a + a.T) > 0).astype(int)
    np.fill_diagonal(b, 0)
    deg = b.sum(axis=1)
    mnd = []
    for v in range(n):
        nbrs = np.where(b[v] > 0)[0]
        mnd.append(float(np.mean(deg[nbrs])) if len(nbrs) > 0 else 0.0)
    by_deg: dict[str, list[float]] = {}
    for v in range(n):
        by_deg.setdefault(str(int(deg[v])), []).append(mnd[v])
    mdc = {k: float(np.mean(vals)) for k, vals in sorted(by_deg.items(), key=lambda kv: int(kv[0]))}
    return {"meanNeighborDegree": mnd, "meanDegreeConnectivity": mdc}


def distance_metrics_oracle(a: np.ndarray, directed: bool, weighted: bool) -> dict[str, Any]:
    """Exact radius, center, periphery, meanGraphDistance, linkEfficiency, density, reciprocity."""
    n = a.shape[0]
    dist = csgraph.shortest_path(a, directed=directed, unweighted=not weighted)
    ecc = [float(np.max(dist[i])) for i in range(n)]
    radius = min(ecc)
    diameter = max(ecc)
    center = [i for i, e in enumerate(ecc) if abs(e - radius) <= 1e-12]
    periphery = [i for i, e in enumerate(ecc) if abs(e - diameter) <= 1e-12]
    off_diag = [float(dist[i, j]) for i in range(n) for j in range(n) if i != j]
    mean_dist = float(np.mean(off_diag)) if all(math.isfinite(d) for d in off_diag) else None
    link_eff = float(sum(1.0 / d for d in off_diag if math.isfinite(d) and d > 0) / (n * (n - 1)))
    if directed:
        b = (a != 0).astype(int)
        np.fill_diagonal(b, 0)
        m = int(b.sum())
        density = float(m / (n * (n - 1)))
        mutual = int(np.sum((b > 0) & (b.T > 0)))
        reciprocity = float(mutual / m) if m > 0 else 0.0
    else:
        b = ((a != 0) | (a.T != 0)).astype(int)
        np.fill_diagonal(b, 0)
        m = int(b.sum() // 2)
        density = float(2 * m / (n * (n - 1)))
        reciprocity = 1.0 if m > 0 else 0.0
    return {
        "radius": radius if math.isfinite(radius) else None,
        "center": center,
        "periphery": periphery,
        "meanGraphDistance": mean_dist,
        "graphLinkEfficiency": link_eff,
        "graphDensity": density,
        "graphReciprocity": reciprocity,
    }


def sympy_flow_polynomial(n: int, edges: list[tuple[int, int]]) -> dict[str, Any]:
    """Exact Tutte flow polynomial F(G, k) computed symbolically in SymPy."""
    k = sp.Symbol("k")

    def is_bridge(nv: int, elist: list[tuple[int, int]], idx: int) -> bool:
        u, v = elist[idx]
        if u == v:
            return False
        adj: list[list[int]] = [[] for _ in range(nv)]
        for i, (a, b) in enumerate(elist):
            if i != idx and a != b:
                adj[a].append(b)
                adj[b].append(a)
        seen = {u}
        q = [u]
        while q:
            cur = q.pop()
            if cur == v:
                return False
            for nxt in adj[cur]:
                if nxt not in seen:
                    seen.add(nxt)
                    q.append(nxt)
        return True

    def solve(nv: int, elist: list[tuple[int, int]]) -> sp.Expr:
        if not elist:
            return sp.Integer(1)
        for i in range(len(elist)):
            if is_bridge(nv, elist, i):
                return sp.Integer(0)
        loops = sum(1 for a, b in elist if a == b)
        non_loops = [(min(a, b), max(a, b)) for a, b in elist if a != b]
        if loops:
            return sp.expand((k - 1) ** loops * solve(nv, non_loops))
        u, v = non_loops[0]
        deleted = non_loops[1:]
        contracted = []
        for a, b in non_loops[1:]:
            if a == v:
                a = u
            if b == v:
                b = u
            if a > v:
                a -= 1
            if b > v:
                b -= 1
            contracted.append((min(a, b), max(a, b)))
        return sp.expand(solve(nv - 1, contracted) - solve(nv, deleted))

    expr = sp.expand(solve(n, edges))
    poly = sp.Poly(expr, k)
    if expr == 0:
        asc = [0]
    else:
        deg = poly.degree()
        asc = [int(poly.nth(d)) for d in range(deg + 1)]
    evals = {str(x): int(expr.subs(k, x)) for x in (2, 3, 4, 5)}
    return {"ascendingCoeffs": asc, "evals": evals}


def brute_automorphisms(a: np.ndarray, directed: bool) -> dict[str, Any]:
    """Exact automorphism group order, orbits, and edge transitivity by brute force (n <= 8)."""
    n = a.shape[0]
    b = (a != 0).astype(int)
    if not directed:
        b = ((b + b.T) > 0).astype(int)
    autos = []
    for perm in itertools.permutations(range(n)):
        ok = True
        for i in range(n):
            pi = perm[i]
            for j in range(n):
                if b[i, j] != b[pi, perm[j]]:
                    ok = False
                    break
            if not ok:
                break
        if ok:
            autos.append(perm)

    # Vertex orbits
    seen = set()
    orbits = []
    for v in range(n):
        if v in seen:
            continue
        orb = sorted({p[v] for p in autos})
        seen.update(orb)
        orbits.append(orb)

    # Edge transitivity
    edges = []
    for i in range(n):
        start_j = 0 if directed else i
        for j in range(start_j, n):
            if b[i, j]:
                edges.append((i, j))
    if len(edges) <= 1:
        edge_trans = True
    else:
        e0 = edges[0]
        reached = set()
        for p in autos:
            u, v = p[e0[0]], p[e0[1]]
            reached.add((u, v) if directed else (min(u, v), max(u, v)))
        edge_trans = len(reached) == len(edges)

    return {
        "order": len(autos),
        "orbits": orbits,
        "edgeTransitive": edge_trans,
    }


def brute_max_cut(w: np.ndarray) -> float:
    """Exact maximum cut weight via exhaustive 2^{n-1} subsets."""
    n = w.shape[0]
    best = -1.0
    for mask in range(1 << (n - 1)):
        cut = 0.0
        for i in range(n):
            si = (mask >> i) & 1
            for j in range(i + 1, n):
                if w[i, j] != 0 and si != ((mask >> j) & 1):
                    cut += float(w[i, j])
        if cut > best:
            best = cut
    return best


def linprog_min_cost_flow(
    n: int,
    arcs: list[tuple[int, int, float, float]],
    supplies: list[float],
) -> float:
    """Exact minimum-cost flow via SciPy HiGHS LP solver."""
    m = len(arcs)
    c = np.array([cost for _, _, _, cost in arcs], dtype=float)
    a_eq = np.zeros((n, m), dtype=float)
    for idx, (u, v, _, _) in enumerate(arcs):
        a_eq[u, idx] += 1.0
        a_eq[v, idx] -= 1.0
    b_eq = np.array(supplies, dtype=float)
    bounds = [(0.0, cap) for _, _, cap, _ in arcs]
    res = scipy.optimize.linprog(c, A_eq=a_eq, b_eq=b_eq, bounds=bounds, method="highs")
    assert res.success, f"LP failed: {res.message}"
    return float(res.fun)


def undirected_postman_oracle(w: np.ndarray) -> float:
    """Exact Chinese Postman tour weight on undirected connected weighted graph (<= 8 odd vertices)."""
    n = w.shape[0]
    base_weight = float(np.sum(np.triu(w)))
    deg = np.sum(w > 0, axis=1)
    odd = [int(i) for i in range(n) if deg[i] % 2 == 1]
    if not odd:
        return base_weight
    dist = csgraph.shortest_path(w, directed=False, unweighted=False)

    def min_pairing(nodes: list[int]) -> float:
        if not nodes:
            return 0.0
        first = nodes[0]
        best = float("inf")
        for idx in range(1, len(nodes)):
            partner = nodes[idx]
            rest = nodes[1:idx] + nodes[idx + 1:]
            cand = float(dist[first, partner]) + min_pairing(rest)
            if cand < best:
                best = cand
        return best

    return base_weight + min_pairing(odd)


def directed_postman_oracle(w: np.ndarray) -> float:
    """Exact directed Chinese Postman tour weight via SciPy HiGHS LP."""
    n = w.shape[0]
    edges = [(i, j, float(w[i, j])) for i in range(n) for j in range(n) if w[i, j] > 0]
    base_weight = sum(wt for _, _, wt in edges)
    # Balance delta[v] = indeg - outdeg; excess indeg must send extra flow out.
    in_deg = [0] * n
    out_deg = [0] * n
    for u, v, _ in edges:
        out_deg[u] += 1
        in_deg[v] += 1
    supplies = [float(in_deg[v] - out_deg[v]) for v in range(n)]
    m = len(edges)
    c = np.array([wt for _, _, wt in edges], dtype=float)
    a_eq = np.zeros((n, m), dtype=float)
    for idx, (u, v, _) in enumerate(edges):
        a_eq[u, idx] += 1.0
        a_eq[v, idx] -= 1.0
    res = scipy.optimize.linprog(
        c, A_eq=a_eq, b_eq=np.array(supplies), bounds=[(0.0, None)] * m, method="highs"
    )
    assert res.success, f"Directed postman LP failed: {res.message}"
    return base_weight + float(res.fun)


def main() -> None:
    # 1. SciPy csgraph.johnson cases
    j_neg = np.array([
        [0, -1, 4, 0, 0],
        [0, 0, 3, 2, 2],
        [0, 0, 0, 0, 0],
        [0, 1, 5, 0, 0],
        [0, 0, 0, -3, 0],
    ], dtype=float)
    d_all, p_all = csgraph.johnson(j_neg, directed=True, return_predecessors=True)
    d_single, p_single = csgraph.johnson(j_neg, directed=True, indices=0, return_predecessors=True)
    d_multi, p_multi = csgraph.johnson(j_neg, directed=True, indices=[1, 3], return_predecessors=True)
    d_unw = csgraph.johnson(j_neg, directed=True, unweighted=True)

    j_undir = np.array([
        [0, 5, 2, 0],
        [1, 0, 0, 3],
        [0, 4, 0, 7],
        [0, 0, 2, 0],
    ], dtype=float)
    d_undir, p_undir = csgraph.johnson(j_undir, directed=False, return_predecessors=True)

    j_disc = np.array([
        [0, 2, 0, 0, 0],
        [0, 0, 3, 0, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, -2],
        [0, 0, 0, 0, 0],
    ], dtype=float)
    d_disc, p_disc = csgraph.johnson(j_disc, directed=True, return_predecessors=True)

    # 2. SciPy csgraph.maximum_bipartite_matching cases
    mbm_cases = {
        "square_perfect": np.array([
            [1, 1, 0, 0],
            [0, 1, 1, 0],
            [0, 0, 1, 1],
            [1, 0, 0, 1],
        ], dtype=float),
        "tall_5x3": np.array([
            [1, 0, 0],
            [1, 1, 0],
            [0, 1, 0],
            [0, 1, 1],
            [0, 0, 1],
        ], dtype=float),
        "wide_3x5": np.array([
            [0, 1, 0, 1, 0],
            [1, 0, 1, 0, 0],
            [0, 0, 1, 0, 1],
        ], dtype=float),
        "deficient_4x4": np.array([
            [1, 1, 0, 0],
            [1, 1, 0, 0],
            [1, 1, 0, 0],
            [0, 1, 0, 0],
        ], dtype=float),
        "weighted_nonzero": np.array([
            [-2.5, 0.0, 0.5],
            [0.0, 3.25, 0.0],
            [1.0, 0.0, 0.0],
        ], dtype=float),
        "all_zeros_3x4": np.zeros((3, 4), dtype=float),
    }
    mbm_out = {}
    for name, mat in mbm_cases.items():
        sp_mat = scipy.sparse.csr_matrix(mat)
        col_perm = csgraph.maximum_bipartite_matching(sp_mat, perm_type="column")
        row_perm = csgraph.maximum_bipartite_matching(sp_mat, perm_type="row")
        mbm_out[name] = {
            "matrix": mat.tolist(),
            "maxSize": int(np.sum(col_perm >= 0)),
            "scipyColumn": col_perm.tolist(),
            "scipyRow": row_perm.tolist(),
        }

    # 3. HITS, LinkRank, Clustering, Degree correlations, Distances
    hits_dir = np.array([
        [0, 0, 1, 1, 1],
        [0, 0, 1, 1, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 1],
        [0, 0, 0, 0, 0],
    ], dtype=float)
    kite = np.array([
        [0, 1, 1, 1, 0, 0],
        [1, 0, 1, 1, 0, 0],
        [1, 1, 0, 1, 1, 0],
        [1, 1, 1, 0, 1, 0],
        [0, 0, 1, 1, 0, 1],
        [0, 0, 0, 0, 1, 0],
    ], dtype=float)
    lr_dir = np.array([
        [0, 1, 1, 0, 0],
        [0, 0, 1, 1, 0],
        [1, 0, 0, 1, 1],
        [0, 0, 0, 0, 1],
        [0, 0, 0, 0, 0],
    ], dtype=float)
    lr_undir_w = np.array([
        [0, 2, 1, 0, 0],
        [2, 0, 3, 1, 0],
        [1, 3, 0, 2, 4],
        [0, 1, 2, 0, 1],
        [0, 0, 4, 1, 0],
    ], dtype=float)
    clust_dir = np.array([
        [0, 1, 1, 0, 0],
        [1, 0, 1, 1, 0],
        [0, 1, 0, 1, 1],
        [1, 0, 0, 0, 1],
        [0, 0, 1, 0, 0],
    ], dtype=float)
    house = np.array([
        [0, 1, 0, 1, 0],
        [1, 0, 1, 0, 1],
        [0, 1, 0, 1, 1],
        [1, 0, 1, 0, 0],
        [0, 1, 1, 0, 0],
    ], dtype=float)
    house_w = np.array([
        [0, 2, 0, 5, 0],
        [2, 0, 3, 0, 1],
        [0, 3, 0, 4, 2],
        [5, 0, 4, 0, 0],
        [0, 1, 2, 0, 0],
    ], dtype=float)
    petersen = build_petersen_adj()
    q3 = build_q3_adj()

    # 4. SymPy flow polynomials
    flow_cases = {
        "C3": (3, [(0, 1), (1, 2), (2, 0)]),
        "C4": (4, [(0, 1), (1, 2), (2, 3), (3, 0)]),
        "K4": (4, [(i, j) for i in range(4) for j in range(i + 1, 4)]),
        "K23": (5, [(i, 2 + j) for i in range(2) for j in range(3)]),
        "K33": (6, [(i, 3 + j) for i in range(3) for j in range(3)]),
        "W4": (4, [(0, 1), (0, 2), (0, 3), (1, 2), (2, 3), (3, 1)]),
        "W5": (5, [(0, 1), (0, 2), (0, 3), (0, 4), (1, 2), (2, 3), (3, 4), (4, 1)]),
        "P4_bridge": (4, [(0, 1), (1, 2), (2, 3)]),
        "C3_disjoint_C3": (6, [(0, 1), (1, 2), (2, 0), (3, 4), (4, 5), (5, 3)]),
        "self_loop": (1, [(0, 0)]),
        "theta_222": (5, [(0, 2), (2, 1), (0, 3), (3, 1), (0, 4), (4, 1)]),
    }
    flow_out = {
        name: {"n": nv, "edges": [list(e) for e in elist], **sympy_flow_polynomial(nv, elist)}
        for name, (nv, elist) in flow_cases.items()
    }

    # 5. Automorphism groups & edge transitivity
    p4_adj = np.array([
        [0, 1, 0, 0],
        [1, 0, 1, 0],
        [0, 1, 0, 1],
        [0, 0, 1, 0],
    ], dtype=float)
    dir_c4 = np.array([
        [0, 1, 0, 0],
        [0, 0, 1, 0],
        [0, 0, 0, 1],
        [1, 0, 0, 0],
    ], dtype=float)
    auto_out = {
        "K4": brute_automorphisms(build_kn_adj(4), False),
        "C5": brute_automorphisms(build_cn_adj(5), False),
        "K23": brute_automorphisms(build_k_mn_adj(2, 3), False),
        "P4": brute_automorphisms(p4_adj, False),
        "W5": brute_automorphisms(build_wheel_adj(5), False),
        "house": brute_automorphisms(house, False),
        "dir_C4": brute_automorphisms(dir_c4, True),
    }

    # 6. Exact Max-Cut, Min-Cost Flow, and Chinese Postman
    w6_cut = np.array([
        [0, 3, 1, 0, 0, 2],
        [3, 0, 4, 2, 0, 0],
        [1, 4, 0, 5, 1, 0],
        [0, 2, 5, 0, 3, 4],
        [0, 0, 1, 3, 0, 6],
        [2, 0, 0, 4, 6, 0],
    ], dtype=float)
    maxcut_out = {
        "C5": {"adj": build_cn_adj(5).tolist(), "cutWeight": brute_max_cut(build_cn_adj(5))},
        "K4": {"adj": build_kn_adj(4).tolist(), "cutWeight": brute_max_cut(build_kn_adj(4))},
        "weighted_6": {"adj": w6_cut.tolist(), "cutWeight": brute_max_cut(w6_cut)},
        "petersen": {"adj": petersen.tolist(), "cutWeight": brute_max_cut(petersen)},
    }

    # Min-cost flow (s-t and supplies/demands)
    mcf_st_arcs = [
        (0, 1, 4.0, 2.0),
        (0, 2, 2.0, 5.0),
        (1, 2, 2.0, 1.0),
        (1, 3, 3.0, 4.0),
        (2, 3, 4.0, 1.0),
    ]
    mcf_st_val_5 = linprog_min_cost_flow(4, mcf_st_arcs, [5.0, 0.0, 0.0, -5.0])
    mcf_st_val_6 = linprog_min_cost_flow(4, mcf_st_arcs, [6.0, 0.0, 0.0, -6.0])

    mcf_sup_arcs = [
        (0, 2, 5.0, 3.0),
        (0, 3, 4.0, 6.0),
        (1, 2, 3.0, 2.0),
        (1, 3, 6.0, 1.0),
        (2, 3, 2.0, 1.0),
    ]
    mcf_sup_supplies = [4.0, 5.0, -3.0, -6.0]
    mcf_sup_cost = linprog_min_cost_flow(4, mcf_sup_arcs, mcf_sup_supplies)

    # Undirected & directed Chinese Postman
    cpp_u1 = np.array([
        [0, 1, 0, 2],
        [1, 0, 3, 4],
        [0, 3, 0, 5],
        [2, 4, 5, 0],
    ], dtype=float)
    cpp_u2 = np.array([
        [0, 2, 3, 1],
        [2, 0, 4, 5],
        [3, 4, 0, 6],
        [1, 5, 6, 0],
    ], dtype=float)
    cpp_d1 = np.array([
        [0, 2, 4, 0],
        [0, 0, 1, 3],
        [3, 0, 0, 2],
        [5, 0, 0, 0],
    ], dtype=float)

    payload = {
        "versions": {
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "sympy": sp.__version__,
            "mpmath": mpmath.__version__,
        },
        "johnson": {
            "directed_neg_weights": {
                "matrix": j_neg.tolist(),
                "dist": sanitize_float_matrix(d_all),
                "pred": p_all.tolist(),
            },
            "directed_single_index": {
                "index": 0,
                "dist": sanitize_float_matrix(d_single),
                "pred": p_single.tolist(),
            },
            "directed_multi_indices": {
                "indices": [1, 3],
                "dist": sanitize_float_matrix(d_multi),
                "pred": p_multi.tolist(),
            },
            "directed_unweighted": {
                "dist": sanitize_float_matrix(d_unw),
            },
            "undirected_weighted": {
                "matrix": j_undir.tolist(),
                "dist": sanitize_float_matrix(d_undir),
                "pred": p_undir.tolist(),
            },
            "disconnected": {
                "matrix": j_disc.tolist(),
                "dist": sanitize_float_matrix(d_disc),
                "pred": p_disc.tolist(),
            },
        },
        "maximum_bipartite_matching": mbm_out,
        "hits": {
            "directed": {"matrix": hits_dir.tolist(), **hits_oracle(hits_dir)},
            "kite": {"matrix": kite.tolist(), **hits_oracle(kite)},
        },
        "linkRank": {
            "directed_085": {"matrix": lr_dir.tolist(), "alpha": 0.85, **linkrank_oracle(lr_dir, True, 0.85)},
            "directed_050": {"matrix": lr_dir.tolist(), "alpha": 0.5, **linkrank_oracle(lr_dir, True, 0.5)},
            "undirected_weighted_085": {
                "matrix": lr_undir_w.tolist(),
                "alpha": 0.85,
                **linkrank_oracle(lr_undir_w, False, 0.85),
            },
        },
        "clustering": {
            "kite_undirected": {"matrix": kite.tolist(), **clustering_undirected_oracle(kite)},
            "directed_5": {"matrix": clust_dir.tolist(), **clustering_directed_oracle(clust_dir)},
        },
        "degreeCorr": {
            "kite": {"matrix": kite.tolist(), **degree_corr_oracle(kite)},
            "house": {"matrix": house.tolist(), **degree_corr_oracle(house)},
        },
        "distances": {
            "house_unweighted": {"matrix": house.tolist(), **distance_metrics_oracle(house, False, False)},
            "house_weighted": {"matrix": house_w.tolist(), **distance_metrics_oracle(house_w, False, True)},
            "petersen": {"matrix": petersen.tolist(), **distance_metrics_oracle(petersen, False, False)},
            "q3": {"matrix": q3.tolist(), **distance_metrics_oracle(q3, False, False)},
            "directed_5": {"matrix": clust_dir.tolist(), **distance_metrics_oracle(clust_dir, True, False)},
        },
        "flowPolynomial": flow_out,
        "automorphisms": auto_out,
        "maxCut": maxcut_out,
        "minCostFlow": {
            "st_network": {
                "n": 4,
                "arcs": [list(a) for a in mcf_st_arcs],
                "flow5Cost": mcf_st_val_5,
                "flow6Cost": mcf_st_val_6,
            },
            "supplies_network": {
                "n": 4,
                "arcs": [list(a) for a in mcf_sup_arcs],
                "supplies": mcf_sup_supplies,
                "minCost": mcf_sup_cost,
            },
        },
        "postmanTour": {
            "undirected_1": {"matrix": cpp_u1.tolist(), "totalWeight": undirected_postman_oracle(cpp_u1)},
            "undirected_k4": {"matrix": cpp_u2.tolist(), "totalWeight": undirected_postman_oracle(cpp_u2)},
            "directed_1": {"matrix": cpp_d1.tolist(), "totalWeight": directed_postman_oracle(cpp_d1)},
        },
    }

    out_path = Path(__file__).with_suffix(".json")
    out_path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()

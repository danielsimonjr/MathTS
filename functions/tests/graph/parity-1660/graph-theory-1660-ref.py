"""Reference values for #1660 (graphs and networks, part 2) from NetworkX, NumPy, SymPy and
brute force over all subsets, permutations or colorings of small graphs.

Run: python3 functions/tests/graph/parity-1660/graph-theory-1660-ref.py
Writes graph-theory-1660-ref.json next to this script. Infinity is written as null.
"""
import itertools
import json
import math
import os
import platform
import random

import networkx as nx
import numpy as np
import scipy
import scipy.optimize
import sympy
from networkx.algorithms.isomorphism import DiGraphMatcher, GraphMatcher

rng = random.Random(1660)


def connected(G):
    return nx.is_strongly_connected(G) if G.is_directed() else nx.is_connected(G)


def weighted(G):
    for _, _, d in G.edges(data=True):
        d["weight"] = rng.randint(1, 9)
    return G


def clean(x):
    if isinstance(x, (list, tuple)):
        return [clean(v) for v in x]
    if isinstance(x, dict):
        return {k: clean(v) for k, v in x.items()}
    if isinstance(x, np.ndarray):
        return clean(x.tolist())
    if isinstance(x, (np.integer, sympy.Integer)):
        return int(x)
    if isinstance(x, (float, np.floating)):
        return None if math.isinf(x) else float(x)
    return x


def ordered(groups):
    """Groups of ascending vertices, largest first, then by content."""
    return sorted((sorted(g) for g in groups), key=lambda g: (-len(g), g))


def subsets(n, least=1):
    for size in range(least, n + 1):
        yield from itertools.combinations(range(n), size)


def undirected_corpus():
    tri = nx.Graph([(0, 1), (1, 2), (0, 2), (2, 3), (3, 4), (4, 5), (3, 5)])
    parts = nx.Graph([(0, 1), (1, 2), (0, 2), (3, 4)])
    parts.add_node(5)
    out = {
        "path5": nx.path_graph(5),
        "cycle6": nx.cycle_graph(6),
        "complete5": nx.complete_graph(5),
        "k33": nx.complete_bipartite_graph(3, 3),
        "triangles_bridge": tri,
        "parts": parts,
        "cube": nx.convert_node_labels_to_integers(nx.hypercube_graph(3), ordering="sorted"),
    }
    for seed, (n, p) in enumerate([(7, 0.4), (7, 0.6), (8, 0.35), (8, 0.5)]):
        G = nx.gnp_random_graph(n, p, seed=40 + seed)
        out[f"random{n}_{seed}"] = G
    return {k: weighted(rebuilt(G)) for k, G in out.items()}


def rebuilt(G):
    """Same graph with nodes 0..n-1 and edges in sorted order."""
    H = nx.DiGraph() if G.is_directed() else nx.Graph()
    H.add_nodes_from(range(G.number_of_nodes()))
    H.add_edges_from(sorted(tuple(e) if G.is_directed() else tuple(sorted(e)) for e in G.edges()))
    return H


def directed_corpus():
    out = {
        "dicycle5": nx.cycle_graph(5, create_using=nx.DiGraph),
        "dag": nx.DiGraph([(0, 1), (0, 2), (1, 3), (2, 3), (3, 4), (0, 4)]),
        "two_scc": nx.DiGraph([(0, 1), (1, 2), (2, 0), (2, 3), (3, 4), (4, 3)]),
    }
    for seed, (n, p) in enumerate([(6, 0.4), (7, 0.35), (7, 0.5)]):
        out[f"direct{n}_{seed}"] = nx.gnp_random_graph(n, p, seed=70 + seed, directed=True)
    return {k: weighted(rebuilt(G)) for k, G in out.items()}


# --------------------------------------------------------------------------- brute force


def chromatic_index(G):
    """Fewest edge colors from integer programs (HiGHS): x[e, c] = 1 when edge e has color c."""
    edges = list(G.edges())
    m = len(edges)
    k = max(d for _, d in G.degree())
    while True:
        rows = [[(e, c) for c in range(k)] for e in range(m)]
        at = [[(e, c) for e in range(m) if v in edges[e]] for v in G for c in range(k)]
        A = np.zeros((m + len(at), m * k))
        for i, cells in enumerate(rows + at):
            for e, c in cells:
                A[i, e * k + c] = 1
        low = np.r_[np.ones(m), np.zeros(len(at))]
        found = scipy.optimize.milp(
            np.zeros(m * k),
            constraints=scipy.optimize.LinearConstraint(A, low, np.ones(m + len(at))),
            integrality=np.ones(m * k),
            bounds=scipy.optimize.Bounds(0, 1),
        )
        if found.success:
            return k
        k += 1


def simple(G):
    return nx.Graph(G.to_undirected()) if G.is_directed() else G


def k_plex(G, k):
    A = simple(G)
    best = 0
    for S in subsets(len(G)):
        s = set(S)
        if all(len(s & set(A[v])) >= len(S) - k for v in S):
            best = max(best, len(S))
    return best


def diameter(H):
    return nx.diameter(H) if nx.is_connected(H) else math.inf


def k_club(G, k):
    A = simple(G)
    return max(len(S) for S in subsets(len(G)) if diameter(A.subgraph(S)) <= k)


def k_clan(G, k):
    A = simple(G)
    dist = dict(nx.all_pairs_shortest_path_length(A))
    near = nx.Graph()
    near.add_nodes_from(A)
    near.add_edges_from((u, v) for u in A for v in A if u < v and dist[u].get(v, math.inf) <= k)
    sizes = [len(S) for S in nx.find_cliques(near) if diameter(A.subgraph(S)) <= k]
    return max(sizes, default=0)


def ls_sets(G):
    """Every proper non-empty subset has more edges into the rest of S than to the outside."""
    # Direction does not matter, and u -> v and v -> u are two edges.
    ends = list(G.edges())
    cut = lambda a, b: sum((u in a and v in b) or (u in b and v in a) for u, v in ends)
    out = []
    everything = set(G)
    for S in subsets(len(G), 2):
        s = set(S)
        if all(
            cut(T, s - set(T)) > cut(T, everything - s)
            for size in range(1, len(S))
            for T in itertools.combinations(S, size)
        ):
            out.append(S)
    return ordered(out)


def pair_connectivity(G):
    n = len(G)
    lam = [[0] * n for _ in range(n)]
    for u in range(n):
        for v in range(n):
            if u != v:
                lam[u][v] = nx.edge_connectivity(G, u, v)
    return [[min(lam[u][v], lam[v][u]) for v in range(n)] for u in range(n)]


def lambda_sets(lam):
    n = len(lam)
    out = []
    for S in subsets(n, 2):
        inside = min(lam[u][v] for u, v in itertools.combinations(S, 2))
        outside = max((lam[u][w] for u in S for w in range(n) if w not in S), default=0)
        if inside > outside:
            out.append(S)
    return ordered(out)


def edge_components(lam, k):
    n = len(lam)
    H = nx.Graph()
    H.add_nodes_from(range(n))
    H.add_edges_from((u, v) for u in range(n) for v in range(u) if lam[u][v] >= k)
    return ordered(nx.connected_components(H))


def vertex_components(G, k):
    good = [
        set(S) for S in subsets(len(G), k + 1) if nx.node_connectivity(G.subgraph(S)) >= k
    ]
    return ordered(S for S in good if not any(S < T for T in good))


def global_cut(G, weight):
    """Smallest weight of the edges that leave a proper vertex subset."""
    n = len(G)
    best = math.inf
    for S in subsets(n):
        if len(S) == n:
            continue
        s = set(S)
        value = sum(
            d[weight] if weight else 1
            for u, v, d in G.edges(data=True)
            if (u in s and v not in s) or (not G.is_directed() and v in s and u not in s)
        )
        best = min(best, value)
    return best


def max_cut(G, weight):
    n = len(G)
    return max(
        sum(
            (d["weight"] if weight else 1)
            for u, v, d in G.edges(data=True)
            if (mask >> u & 1) != (mask >> v & 1)
        )
        for mask in range(1 << (n - 1))
    )


def best_partition(G, sizes):
    """Smallest cut weight over all partitions into parts of the given sizes."""
    n = len(G)
    best = math.inf
    label = [0] * n

    def go(v, left):
        nonlocal best
        if v == n:
            best = min(
                best, sum(d["weight"] for a, b, d in G.edges(data=True) if label[a] != label[b])
            )
            return
        for part, room in enumerate(left):
            if room > 0:
                label[v] = part
                go(v + 1, left[:part] + [room - 1] + left[part + 1:])

    go(0, sizes)
    return best


def hamiltonian(G):
    return any(
        all(G.has_edge(a, b) for a, b in zip(p, p[1:]))
        for p in itertools.permutations(range(len(G)))
    )


def flows(G, k):
    """Nowhere-zero flows modulo k, by enumeration."""
    edges = list(G.edges())
    count = 0
    for values in itertools.product(range(1, k), repeat=len(edges)):
        net = [0] * len(G)
        for (u, v), x in zip(edges, values):
            net[u] -= x
            net[v] += x
        count += all(x % k == 0 for x in net)
    return count


def tutte(G):
    """Coefficients t[i][j] of x^i y^j from the rank sum over all edge subsets."""
    x, y = sympy.symbols("x y")
    edges = list(G.edges())
    n = len(G)

    def rank(A):
        H = nx.Graph()
        H.add_nodes_from(G)
        H.add_edges_from(A)
        return n - nx.number_connected_components(H)

    total = rank(edges)
    counts = {}
    for size in range(len(edges) + 1):
        for A in itertools.combinations(edges, size):
            r = rank(A)
            counts[total - r, size - r] = counts.get((total - r, size - r), 0) + 1
    poly = sympy.Poly(sum(c * (x - 1) ** a * (y - 1) ** b for (a, b), c in counts.items()), x, y)
    rows = [[0] * (poly.degree(y) + 1) for _ in range(poly.degree(x) + 1)]
    for (i, j), c in poly.terms():
        rows[i][j] = int(c)
    return rows


def postman_length(G):
    total = sum(d["weight"] for _, _, d in G.edges(data=True))
    if G.is_directed():
        H = nx.DiGraph()
        for v in G:
            H.add_node(v, demand=G.out_degree(v) - G.in_degree(v))
        H.add_edges_from((u, v, {"weight": d["weight"]}) for u, v, d in G.edges(data=True))
        return total + nx.min_cost_flow_cost(H)
    odd = [v for v in G if G.degree(v) % 2 == 1]
    dist = dict(nx.all_pairs_dijkstra_path_length(G))
    K = nx.Graph()
    K.add_weighted_edges_from((u, v, dist[u][v]) for u, v in itertools.combinations(odd, 2))
    return total + sum(dist[u][v] for u, v in nx.min_weight_matching(K))


# --------------------------------------------------------------------------- one graph


def describe(G):
    n = len(G)
    A = nx.to_numpy_array(G, nodelist=range(n), weight="weight")
    lam = pair_connectivity(G)
    # Vertices without an edge do not prevent a closed walk over all edges.
    ok = connected(G.edge_subgraph(G.edges()))
    unweighted = lambda H, u: nx.single_source_shortest_path_length(H, u)
    ecc = [max(unweighted(G, u).get(v, math.inf) for v in G) for u in G]
    wecc = [
        max(nx.single_source_dijkstra_path_length(G, u).get(v, math.inf) for v in G) for u in G
    ]
    pairs = [(u, v) for u in G for v in G if u != v]
    mean = lambda f: sum(f(u).get(v, math.inf) for u, v in pairs) / len(pairs)
    out = {
        "directed": G.is_directed(),
        "n": n,
        "edges": [[u, v, d["weight"]] for u, v, d in G.edges(data=True)],
        "complement": sorted(map(list, nx.complement(G).edges())),
        "line": [
            [i, j]
            for i, e in enumerate(G.edges())
            for j, f in enumerate(G.edges())
            if (e[1] == f[0] if G.is_directed() else i < j and set(e) & set(f))
        ],
        "power2": sorted(
            [u, v]
            for u, v in pairs
            if unweighted(G, u).get(v, math.inf) <= 2 and (G.is_directed() or u < v)
        ),
        "density": nx.density(G),
        "eccentricity": ecc,
        "weighted_eccentricity": wecc,
        "radius": min(ecc),
        "center": [v for v in G if ecc[v] == min(ecc)],
        "periphery": [v for v in G if ecc[v] == max(ecc)],
        "mean_distance": mean(lambda u: unweighted(G, u)),
        "mean_weighted_distance": mean(lambda u: nx.single_source_dijkstra_path_length(G, u)),
        "eulerian": nx.is_eulerian(G),
        "core2": ordered(nx.connected_components(nx.k_core(simple(G), 2))),
        "core3": ordered(nx.connected_components(nx.k_core(simple(G), 3))),
        "edge_components": {str(k): edge_components(lam, k) for k in (1, 2, 3)},
        "vertex_components": {str(k): vertex_components(G, k) for k in (1, 2, 3)},
        "lambda": lambda_sets(lam),
        "ls": ls_sets(G),
        "edge_connectivity": nx.edge_connectivity(G),
        "weighted_cut": global_cut(G, "weight"),
        "vertex_connectivity": nx.node_connectivity(G),
        "chromatic_index": chromatic_index(G),
        "matching": len(nx.max_weight_matching(simple(G), maxcardinality=True)),
        "matching_weight": sum(
            simple(G)[u][v]["weight"] for u, v in nx.max_weight_matching(simple(G))
        )
        if not G.is_directed()
        else None,
        "covered": all(d > 0 for _, d in G.degree()),
        "plex": [k_plex(G, k) for k in (1, 2, 3)],
        "club": [k_club(G, k) for k in (1, 2, 3)],
        "clan": [k_clan(G, k) for k in (1, 2, 3)],
        "max_cut": [max_cut(G, True), max_cut(G, False)],
        "bisection": best_partition(G, [(n + 1) // 2, n // 2]),
        "thirds": best_partition(G, [(n + 2) // 3, (n + 1) // 3, n // 3]),
        "hamiltonian_path": hamiltonian(G),
        "postman": postman_length(G) if ok else None,
        "cycle_rank": G.number_of_edges() - n + nx.number_connected_components(simple(G)),
        "average_neighbor_degree": [nx.average_neighbor_degree(G)[v] for v in G],
        "average_neighbor_degree_weighted": [
            nx.average_neighbor_degree(G, weight="weight")[v] for v in G
        ],
        "local_clustering": [
            (lambda nb: sum(G.has_edge(a, b) for a in nb for b in nb if a != b) / (len(nb) * (len(nb) - 1)) if len(nb) > 1 else 0.0)(list(G[v]))
            for v in G
        ],
    }
    if not G.is_directed():
        assert np.allclose(out["local_clustering"], list(nx.clustering(G).values()))
        connectivity = nx.average_degree_connectivity(G)
        out["degree_connectivity"] = [
            connectivity.get(k, 0.0) for k in range(max(d for _, d in G.degree()) + 1)
        ]
    else:
        out["reciprocity"] = nx.overall_reciprocity(G)
    # HITS: projection of the ones vector on the leading eigenspace (limit of the power iteration).
    for key, M in (("authority", A.T @ A), ("hub", A @ A.T)):
        w, V = np.linalg.eigh(M)
        lead = V[:, w > w[-1] * (1 - 1e-9)]
        vec = lead @ (lead.T @ np.ones(n))
        out[key] = (vec / vec.sum()).tolist()
    rank = nx.pagerank(G, alpha=0.85, tol=1e-15, max_iter=10000)
    share = lambda u, v: A[u, v] / A[u].sum()
    out["link_rank"] = [
        rank[u] * share(u, v) + (0 if G.is_directed() else rank[v] * share(v, u))
        for u, v in G.edges()
    ]
    # s = 0, t = n - 1
    s, t = 0, n - 1
    out["st"] = {
        "edge": nx.edge_connectivity(G, s, t),
        "weighted": nx.maximum_flow_value(G, s, t, capacity="weight"),
        "vertex": len(list(nx.node_disjoint_paths(G, s, t))) if nx.has_path(G, s, t) else 0,
        "shortest": nx.shortest_path_length(G, s, t) if nx.has_path(G, s, t) else None,
        "paths_2_to_4": sum(2 <= len(p) - 1 <= 4 for p in nx.all_simple_paths(G, s, t)),
    }
    # Minimum-cost flow: capacity is the weight, the cost of edge i is (3 i) mod 5 + 1.
    F = nx.DiGraph()
    F.add_nodes_from(G)
    for i, (u, v, d) in enumerate(G.edges(data=True)):
        F.add_edge(u, v, capacity=d["weight"], weight=3 * i % 5 + 1)
        if not G.is_directed():
            F.add_edge(v, u, capacity=d["weight"], weight=3 * i % 5 + 1)
    out["st"]["max_flow_cost"] = nx.cost_of_flow(F, nx.max_flow_min_cost(F, s, t))
    matcher = (DiGraphMatcher if G.is_directed() else GraphMatcher)(G, G)
    auto = [tuple(m[v] for v in range(n)) for m in matcher.isomorphisms_iter()]
    out["automorphisms"] = len(auto)
    out["vertex_transitive"] = len({a[0] for a in auto}) == n
    first = next(iter(G.edges()))
    key = (lambda e: tuple(e)) if G.is_directed() else (lambda e: tuple(sorted(e)))
    out["edge_transitive"] = (
        len({key((a[first[0]], a[first[1]])) for a in auto}) == G.number_of_edges()
    )
    if not G.is_directed() and G.number_of_edges() <= 10:
        out["tutte"] = tutte(G)
        out["flows"] = [flows(G, k) for k in (1, 2, 3, 4) if (k - 1) ** G.number_of_edges() < 70000]
    u, v = first
    H = nx.contracted_nodes(G, u, v, self_loops=False, copy=True)
    place = {x: i for i, x in enumerate(sorted(H))}
    out["contract_first"] = sorted(
        sorted([place[a], place[b]]) if not G.is_directed() else [place[a], place[b]]
        for a, b in H.edges()
    )
    return out


def embeddings(host, pattern):
    matcher = (DiGraphMatcher if host.is_directed() else GraphMatcher)(host, pattern)
    invert = lambda m: {p: h for h, p in m.items()}
    mono = [invert(m) for m in matcher.subgraph_monomorphisms_iter()]
    ind = [invert(m) for m in matcher.subgraph_isomorphisms_iter()]
    key = (lambda a, b: (a, b)) if host.is_directed() else (lambda a, b: tuple(sorted((a, b))))
    image = lambda m: (
        frozenset(m.values()),
        frozenset(key(m[a], m[b]) for a, b in pattern.edges()),
    )
    return {
        "maps": len(mono),
        "induced_maps": len(ind),
        "copies": len(set(map(image, mono))),
        "induced_copies": len(set(map(image, ind))),
    }


def product_edges(G, H):
    n, m = len(G), len(H)
    A = nx.to_numpy_array(G, nodelist=range(n), weight=None)
    B = nx.to_numpy_array(H, nodelist=range(m), weight=None)
    edges = lambda P: sorted(
        sorted((a * m + b, c * m + d)) if not P.is_directed() else [a * m + b, c * m + d]
        for (a, b), (c, d) in P.edges()
    )
    J = lambda k: np.ones((k, k))
    conormal = (np.kron(A, J(m)) + np.kron(J(n), B)) > 0
    out = {
        "cartesian": edges(nx.cartesian_product(G, H)),
        "tensor": edges(nx.tensor_product(G, H)),
        "strong": edges(nx.strong_product(G, H)),
        "lexicographic": edges(nx.lexicographic_product(G, H)),
        "conormal": [
            [i, j]
            for i in range(n * m)
            for j in range(n * m)
            if conormal[i, j] and (G.is_directed() or i < j)
        ],
    }
    if not G.is_directed():
        out["modular"] = edges(nx.modular_product(G, H))
    return out


def layouts():
    G = nx.gnp_random_graph(9, 0.35, seed=5)
    start = [[rng.uniform(-1, 1), rng.uniform(-1, 1)] for _ in G]
    pos = {v: np.array(p) for v, p in enumerate(start)}
    listed = lambda d: [np.asarray(d[v]).tolist() for v in sorted(d)]
    P = nx.path_graph(7)
    K = nx.complete_bipartite_graph(3, 4)
    return {
        "edges": sorted(map(list, G.edges())),
        "initial": start,
        "spring": listed(nx.spring_layout(G, pos=pos, iterations=50, weight=None)),
        "circular": listed(nx.circular_layout(nx.path_graph(9))),
        "spectral_path7": listed(nx.spectral_layout(P)),
        "bipartite_k34": listed(nx.bipartite_layout(K, range(3))),
    }


def families():
    def grid(dims, periodic):
        G = nx.grid_graph(dims[::-1], periodic=periodic)
        strides = [math.prod(dims[i + 1:]) for i in range(len(dims))]
        index = lambda v: sum(
            c * s for c, s in zip(v if isinstance(v, tuple) else (v,), strides)
        )
        return sorted(sorted((index(a), index(b))) for a, b in G.edges())

    knight = lambda r, c: sorted(
        [a, b]
        for a in range(r * c)
        for b in range(a + 1, r * c)
        if {abs(a // c - b // c), abs(a % c - b % c)} == {1, 2}
    )
    listed = lambda G: sorted(sorted(e) for e in G.edges())
    return {
        "grid_3_4": grid([3, 4], False),
        "grid_2_3_2": grid([2, 3, 2], False),
        "torus_3_4": grid([3, 4], True),
        "torus_3_3_3": grid([3, 3, 3], True),
        "hypercube": {
            str(d): sorted(
                sorted(int("".join(map(str, v)), 2) for v in e) for e in nx.hypercube_graph(d).edges()
            )
            for d in (2, 3, 4)
        },
        "harary": {
            f"{k},{n}": listed(nx.hkn_harary_graph(k, n))
            for k, n in ((2, 5), (3, 6), (3, 7), (4, 7), (5, 8), (5, 9))
        },
        "harary_connectivity": {
            f"{k},{n}": nx.node_connectivity(nx.hkn_harary_graph(k, n))
            for k, n in ((2, 5), (3, 6), (3, 7), (4, 7), (5, 8), (5, 9))
        },
        "knight_3_4": knight(3, 4),
        "knight_5_5": knight(5, 5),
    }


def bipartite():
    from scipy.sparse import csr_array
    from scipy.sparse.csgraph import maximum_bipartite_matching

    out = []
    for rows, columns, p in ((4, 4, 0.4), (3, 6, 0.4), (6, 4, 0.35), (7, 7, 0.25), (5, 5, 0.0)):
        M = [[int(rng.random() < p) * rng.randint(1, 5) for _ in range(columns)] for _ in range(rows)]
        match = maximum_bipartite_matching(csr_array(M), perm_type="column")
        out.append({"matrix": M, "size": int((match >= 0).sum())})
    return out


undirected = undirected_corpus()
directed = directed_corpus()
patterns = {
    "triangle": nx.complete_graph(3),
    "path4": nx.path_graph(4),
    "star4": nx.star_graph(3),
    "square": nx.cycle_graph(4),
}
dipatterns = {
    "dipath3": nx.path_graph(3, create_using=nx.DiGraph),
    "dicycle3": nx.cycle_graph(3, create_using=nx.DiGraph),
}
P3, C4 = nx.path_graph(3), nx.cycle_graph(4)
D3, D2 = nx.DiGraph([(0, 1), (1, 2), (0, 2)]), nx.DiGraph([(0, 1)])

data = {
    "engines": {
        "python": platform.python_version(),
        "networkx": nx.__version__,
        "numpy": np.__version__,
        "scipy": scipy.__version__,
        "sympy": sympy.__version__,
    },
    "graphs": {k: describe(G) for k, G in {**undirected, **directed}.items()},
    "subgraphs": {
        **{h: {p: embeddings(G, Q) for p, Q in patterns.items()} for h, G in undirected.items()},
        **{h: {p: embeddings(G, Q) for p, Q in dipatterns.items()} for h, G in directed.items()},
    },
    "products": {
        "path3_cycle4": product_edges(P3, C4),
        "tournament3_arc": product_edges(D3, D2),
    },
    "join_path3_cycle4": sorted(
        sorted(e) for e in nx.convert_node_labels_to_integers(nx.full_join(P3, C4, rename=("a", "b"))).edges()
    ),
    "bipartite": bipartite(),
    "layouts": layouts(),
    "families": families(),
}
path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "graph-theory-1660-ref.json")
with open(path, "w") as f:
    json.dump(clean(data), f, separators=(",", ":"))
    f.write("\n")
print(os.path.getsize(path), data["engines"])

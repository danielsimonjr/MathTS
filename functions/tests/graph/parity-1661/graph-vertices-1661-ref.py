"""Reference values for #1661 (graphs and networks, part 3) from NetworkX, python-igraph, SciPy,
NumPy, scikit-image, sknw and RDKit, and from brute force on small graphs.

Run: python3 functions/tests/graph/parity-1661/graph-vertices-1661-ref.py
Writes graph-vertices-1661-ref.json next to this script. Infinity is written as null.
"""
import itertools
import json
import math
import os
import platform
import random

import igraph
import networkx as nx
import numpy as np
import rdkit
import scipy
import skimage
import sknw
from rdkit import Chem
from scipy.sparse import csr_array
from scipy.sparse.csgraph import (
    min_weight_full_bipartite_matching,
    reverse_cuthill_mckee,
    structural_rank,
    yen,
)
from scipy.spatial import Delaunay, cKDTree
from skimage.morphology import thin

rng = random.Random(1661)


def clean(x):
    if isinstance(x, (list, tuple)):
        return [clean(v) for v in x]
    if isinstance(x, dict):
        return {k: clean(v) for k, v in x.items()}
    if isinstance(x, np.ndarray):
        return clean(x.tolist())
    if isinstance(x, (bool, np.bool_)):
        return bool(x)
    if isinstance(x, np.integer):
        return int(x)
    if isinstance(x, (float, np.floating)):
        return None if math.isinf(x) else float(x)
    return x


def ordered(groups):
    return sorted((sorted(g) for g in groups), key=lambda g: (-len(g), g))


def corpus():
    raw = {
        "path5": nx.path_graph(5),
        "star5": nx.star_graph(4),
        "cycle6": nx.cycle_graph(6),
        "wheel6": nx.wheel_graph(6),
        "parts": nx.Graph([(0, 1), (1, 2), (0, 2), (3, 4)]),
        "random8": nx.gnp_random_graph(8, 0.4, seed=3),
        "petersen": nx.petersen_graph(),
        "dag": nx.DiGraph([(0, 1), (0, 2), (1, 3), (2, 3), (3, 4), (0, 4), (0, 3)]),
        "dipath4": nx.path_graph(4, create_using=nx.DiGraph),
        "two_scc": nx.DiGraph([(0, 1), (1, 2), (2, 0), (2, 3), (3, 4), (4, 3), (5, 0)]),
        "direct7": nx.gnp_random_graph(7, 0.3, seed=11, directed=True),
        "direct8": nx.gnp_random_graph(8, 0.25, seed=12, directed=True),
    }
    out = {}
    for name, G in raw.items():
        H = nx.DiGraph() if G.is_directed() else nx.Graph()
        H.add_nodes_from(range(len(G)))
        for e in sorted(tuple(e) if G.is_directed() else tuple(sorted(e)) for e in G.edges()):
            H.add_edge(*e, weight=rng.randint(1, 9))
        out[name] = H
    return out


def colors_needed(G):
    n = len(G)
    return next(
        k
        for k in range(1, n + 1)
        if any(all(c[u] != c[v] for u, v in G.edges()) for c in itertools.product(range(k), repeat=n))
    )


def describe(G):
    n = len(G)
    directed = G.is_directed()
    U = G.to_undirected()
    A = nx.to_numpy_array(G, nodelist=range(n), weight=None)
    row = lambda e: list(e) if directed else sorted(e)
    length = lambda H, v: nx.single_source_shortest_path_length(H, v)
    R = G.reverse() if directed else G
    I = igraph.Graph(n=n, edges=list(G.edges()), directed=directed)

    def relabeled(H):
        place = {v: i for i, v in enumerate(sorted(H))}
        return sorted(row((place[a], place[b])) for a, b in H.edges())

    def cosine(X):
        s = np.sqrt((X * X).sum(axis=1))
        with np.errstate(all="ignore"):
            return np.nan_to_num(X @ X.T / np.outer(s, s))

    centered = A - A.mean(axis=1, keepdims=True)
    correlation = cosine(centered)
    for i in range(n):
        for j in range(n):
            if (A[i] == A[j]).all():
                correlation[i, j] = 1
    alpha = 0.1
    B = A.T
    status = np.linalg.solve(np.eye(n) - alpha * B, alpha * B @ np.ones(n))
    hops = {v: length(G, v) for v in G}
    diameter = max(d for v in G for d in hops[v].values())
    merged = nx.contracted_nodes(nx.contracted_nodes(G, 0, 2, self_loops=False), 0, 3, self_loops=False)
    pairs = [(s, t) for s in G for t in G]
    distance = dict(nx.all_pairs_dijkstra_path_length(G))
    out = {
        "directed": directed,
        "n": n,
        "edges": [[u, v, d["weight"]] for u, v, d in G.edges(data=True)],
        "weights": nx.to_numpy_array(G, nodelist=range(n)),
        "deleted_1": relabeled(G.subgraph([v for v in G if v != 1])),
        "contracted_0_2_3": relabeled(merged),
        "component": [sorted(length(U, v)) for v in G],
        "in_component": [sorted(length(R, v)) for v in G],
        "out_component": [sorted(hops[v]) for v in G],
        "out_within_2": [sorted(u for u, d in hops[v].items() if d <= 2) for v in G],
        "out_exactly_2": [sorted(u for u, d in hops[v].items() if d == 2) for v in G],
        "in_component_graph_0": relabeled(G.subgraph(length(R, 0))),
        "out_component_graph_0": relabeled(G.subgraph(hops[0])),
        "neighborhood": [relabeled(nx.ego_graph(G, v, undirected=directed)) for v in G],
        "weak_components": ordered(nx.connected_components(U)),
        "connected": nx.is_connected(U),
        "tree": nx.is_tree(G),
        "path": nx.is_connected(U)
        and G.number_of_edges() == n - 1
        and max(d for _, d in (G.out_degree() if directed else G.degree())) <= (1 if directed else 2)
        and (not directed or max(d for _, d in G.in_degree()) <= 1),
        "jaccard": I.similarity_jaccard(mode="all", loops=False),
        "dice": I.similarity_dice(mode="all", loops=False),
        "cosine": cosine(A),
        "correlation": correlation,
        "radiality": [
            sum(diameter + 1 - d for u, d in hops[v].items() if u != v) / ((n - 1) * diameter)
            for v in G
        ],
        "status": status,
        "chromatic_number": colors_needed(U),
        "connectivity": nx.node_connectivity(G),
        "distances": [[distance[s].get(t, math.inf) for t in range(n)] for s in range(n)],
        "faces": None,
        "planar": nx.check_planarity(U)[0],
    }
    if out["planar"]:
        parts = nx.number_connected_components(U)
        out["faces"] = G.number_of_edges() - n + 1 + parts if not directed else None
    closure = nx.transitive_closure(G, reflexive=None)
    closure.remove_edges_from(list(nx.selfloop_edges(closure)))
    out["closure"] = sorted(row(e) for e in closure.edges())
    if directed:
        C = nx.condensation(G)
        # Fewest edges: a cycle through each component and the reduction of the condensation.
        out["reduction_size"] = nx.transitive_reduction(C).number_of_edges() + sum(
            len(d["members"]) if len(d["members"]) > 1 else 0 for _, d in C.nodes(data=True)
        )
        if nx.is_directed_acyclic_graph(G):
            out["reduction"] = sorted(map(list, nx.transitive_reduction(G).edges()))
        out["mutual"] = sorted(sorted(e) for e in G.to_undirected(reciprocal=True).edges())
    else:
        out["reduction_size"] = n - nx.number_connected_components(G)
    out["undirected"] = sorted(sorted(e) for e in U.edges())
    return out


# --------------------------------------------------------------------------- scipy.sparse.csgraph


def csgraph():
    def sparse(rows, columns, p, low=1, high=9):
        return [
            [int(rng.random() < p) * rng.randint(low, high) for _ in range(columns)]
            for _ in range(rows)
        ]

    yens = []
    negative = [[0, 6, 0, 7, 0], [0, 0, 5, 8, -4], [0, -2, 0, 0, 0], [0, 0, -3, 0, 9], [2, 0, 7, 0, 0]]
    cases = [(sparse(6, 6, 0.5), {}), (sparse(7, 7, 0.4), {}), (sparse(6, 6, 0.3), {"directed": False}),
             (sparse(6, 6, 0.5), {"unweighted": True}), (negative, {})]
    for M, options in cases:
        for source, sink, K in ((0, len(M) - 1, 1), (0, len(M) - 1, 6), (1, 2, 50), (3, 3, 4)):
            distances, _ = yen(csr_array(np.array(M, float)), source, sink, K,
                               return_predecessors=True, **options)
            yens.append({"matrix": M, "options": options, "args": [source, sink, K],
                         "distances": distances})
    # Lengths that are all different, so that the predecessor rows are unique.
    M = [[0, 1, 2, 0], [0, 0, 0, 1], [2, 0, 0, 3], [0, 0, 0, 0]]
    distances, predecessors = yen(csr_array(np.array(M, float)), 0, 3, 5, return_predecessors=True)
    tied = {"matrix": M, "distances": distances, "predecessors": predecessors}

    orders = []
    band = np.diag([1.0] * 11, 1) + np.diag([1.0] * 11, -1) + np.diag([1.0] * 10, 2) + np.diag([1.0] * 10, -2)
    shuffle = list(range(12))
    rng.shuffle(shuffle)
    for M in (band[np.ix_(shuffle, shuffle)], nx.to_numpy_array(nx.grid_2d_graph(4, 5)),
              np.array(sparse(9, 9, 0.15), float)):
        S = (M + M.T) != 0
        p = reverse_cuthill_mckee(csr_array(M), symmetric_mode=False)
        i, j = np.nonzero(S[np.ix_(p, p)])
        orders.append({"matrix": M.astype(int), "bandwidth": int(np.abs(i - j).max())})

    ranks = []
    matchings = []
    for rows, columns, p in ((4, 4, 0.5), (5, 5, 0.3), (4, 7, 0.4), (7, 4, 0.4), (6, 6, 0.25), (6, 6, 0.6)):
        M = sparse(rows, columns, p, -4, 9)
        S = csr_array(np.array(M, float))
        S.eliminate_zeros()
        ranks.append({"matrix": M, "rank": structural_rank(S)})
        entry = {"matrix": M}
        for key, maximize in (("min", False), ("max", True)):
            try:
                r, c = min_weight_full_bipartite_matching(S, maximize=maximize)
                entry[key] = S.toarray()[r, c].sum()
            except ValueError:
                entry[key] = "none"
        matchings.append(entry)
    return {"yen": yens, "yen_predecessors": tied, "rcm": orders, "ranks": ranks, "matchings": matchings}


# --------------------------------------------------------------------------- other sources


def families():
    listed = lambda G: sorted(sorted(e) for e in nx.convert_node_labels_to_integers(G).edges())
    return {
        "petersen": listed(nx.petersen_graph()),
        "star6": listed(nx.star_graph(5)),
        "wheel7": listed(nx.wheel_graph(7)),
        "turan": {f"{n},{r}": listed(nx.turan_graph(n, r)) for n, r in ((7, 3), (8, 4), (6, 1), (5, 5))},
    }


def molecules():
    smiles = [
        "CCO", "C1CCCCC1", "c1ccccc1", "CC(=O)Oc1ccccc1C(=O)O", "Cn1cnc2c1c(=O)n(C)c(=O)n2C", "C#N",
        "[NH4+].[Cl-]", "CS(=O)(=O)C", "c1ccsc1", "c1cc[nH]c1", "[13CH4]", "OP(=O)(O)O", "C%10CC%10",
        "N[C@@H](C)C(=O)O", "F/C=C/F", "BrC(Cl)(F)I", "[Fe+2]", "c1ccncc1", "CC(C)(C)C", "c1ccc2ccccc2c1",
        "O=C=O", "[O-][N+](=O)c1ccccc1", "S", "C=1CC=1",
    ]
    out = []
    for s in smiles:
        # Without sanitization RDKit keeps the bond orders of the text.
        mol = Chem.MolFromSmiles(s, sanitize=False)
        mol.UpdatePropertyCache(strict=False)
        out.append({
            "smiles": s,
            "elements": [a.GetSymbol() for a in mol.GetAtoms()],
            "charges": [a.GetFormalCharge() for a in mol.GetAtoms()],
            "isotopes": [a.GetIsotope() for a in mol.GetAtoms()],
            "aromatic": [a.GetIsAromatic() for a in mol.GetAtoms()],
            "hydrogens": [a.GetTotalNumHs() for a in mol.GetAtoms()],
            "bonds": sorted(
                [*sorted((b.GetBeginAtomIdx(), b.GetEndAtomIdx())), b.GetBondTypeAsDouble()]
                for b in mol.GetBonds()
            ),
        })
    return out


def images():
    def disk(size, r0, c0, r):
        y, x = np.mgrid[:size, :size]
        return (y - r0) ** 2 + (x - c0) ** 2 <= r * r

    cross = np.zeros((15, 15), int)
    cross[6:9, 1:14] = 1
    cross[1:14, 6:9] = 1
    letter = np.zeros((20, 16), int)
    letter[2:18, 3:6] = 1
    letter[2:5, 3:13] = 1
    letter[9:12, 3:11] = 1
    ring_tail = (disk(24, 11, 9, 7) & ~disk(24, 11, 9, 4)).astype(int)
    ring_tail[10:13, 15:23] = 1
    ring = (disk(17, 8, 8, 7) & ~disk(17, 8, 8, 4)).astype(int)
    blob = np.zeros((9, 9), int)
    blob[3:6, 3:6] = 1
    out = []
    noise = np.random.default_rng(5)
    smooth = noise.random((26, 26))
    for _ in range(2):
        smooth = sum(np.roll(smooth, s, a) for s in (-1, 0, 1) for a in (0, 1)) / 6
    for image in (cross, letter, ring_tail, ring, blob, (smooth > 0.5).astype(int)):
        skeleton = thin(image > 0).astype(np.uint16)
        G = sknw.build_sknw(skeleton, multi=True)
        padded = np.pad(skeleton, 1)
        around = lambda r, c: padded[r:r + 3, c:c + 3].sum() - padded[r + 1, c + 1]
        out.append({
            "image": image,
            "skeleton": skeleton,
            "nodes": sorted(
                [sorted(np.asarray(d["pts"]).tolist()) for _, d in G.nodes(data=True)]
            ),
            "edges": sorted(
                [*sorted((sorted(np.asarray(G.nodes[a]["pts"]).tolist())[0],
                          sorted(np.asarray(G.nodes[b]["pts"]).tolist())[0])), len(d["pts"])]
                for a, b, d in G.edges(data=True)
            ),
            "junction_pixels": int(sum(
                around(r, c) != 2 for r, c in zip(*np.nonzero(skeleton))
            )),
        })
    return out


def meshes():
    points = np.array([[rng.random(), rng.random()] for _ in range(14)])
    T = Delaunay(points)
    triangles = T.simplices.tolist()
    lines = sorted({tuple(sorted(p)) for t in triangles for p in itertools.combinations(t, 2)})
    solid = Delaunay(np.array([[rng.random() for _ in range(3)] for _ in range(9)]))
    surface = np.array([[rng.uniform(-1, 1) for _ in range(3)] for _ in range(6)])
    faces = [[0, 1, 2], [0, 2, 3], [0, 3, 4], [1, 5, 2]]

    def normals(weight):
        out = np.zeros_like(surface)
        for f in faces:
            a, b, c = surface[f]
            normal = np.cross(b - a, c - a)
            for i, v in enumerate(f):
                p, q = surface[f[(i + 1) % 3]] - surface[v], surface[f[(i + 2) % 3]] - surface[v]
                angle = math.acos(p @ q / np.linalg.norm(p) / np.linalg.norm(q))
                unit = normal / np.linalg.norm(normal)
                out[v] += {"area": normal, "angle": angle * unit, "uniform": unit}[weight]
        return out / np.linalg.norm(out, axis=1, keepdims=True)

    return {
        "vertices": points,
        "triangles": triangles,
        "lines": lines,
        "line_pairs": sum(bool(set(a) & set(b)) for a, b in itertools.combinations(lines, 2)),
        "triangle_pairs": sorted(
            [i, int(j)] for i, near in enumerate(T.neighbors) for j in near if i < j
        ),
        "solid_vertices": solid.points,
        "tetrahedra": solid.simplices,
        "tetrahedron_pairs": sorted(
            [i, int(j)] for i, near in enumerate(solid.neighbors) for j in near if i < j
        ),
        "surface": surface,
        "faces": faces,
        "normals": {w: normals(w) for w in ("area", "angle", "uniform")},
    }


def neighbors():
    points = np.array([[rng.random(), rng.random()] for _ in range(20)])
    tree = cKDTree(points)
    out = {"points": points}
    for p, name in ((2, "euclidean"), (1, "manhattan"), (math.inf, "chebyshev")):
        for k in (1, 3):
            d, i = tree.query(points, k + 1, p=p)
            out[f"{name}{k}"] = sorted([a, int(b)] for a in range(20) for b in i[a][1:])
    out["radius"] = sorted(sorted(map(int, e)) for e in tree.query_pairs(0.2))
    return out


graphs = corpus()
data = {
    "engines": {
        "python": platform.python_version(),
        "networkx": nx.__version__,
        "igraph": igraph.__version__,
        "numpy": np.__version__,
        "scipy": scipy.__version__,
        "skimage": skimage.__version__,
        "rdkit": rdkit.__version__,
        "sknw": __import__("importlib.metadata").metadata.version("sknw"),
    },
    "graphs": {k: describe(G) for k, G in graphs.items()},
    "csgraph": csgraph(),
    "families": families(),
    "molecules": molecules(),
    "images": images(),
    "meshes": meshes(),
    "neighbors": neighbors(),
}
path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "graph-vertices-1661-ref.json")
with open(path, "w") as f:
    json.dump(clean(data), f, separators=(",", ":"))
    f.write("\n")
print(os.path.getsize(path), data["engines"])

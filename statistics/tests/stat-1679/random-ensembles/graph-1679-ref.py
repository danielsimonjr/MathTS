#!/usr/bin/env python3
"""Oracle values for the random graphs of issue #1679, by complete enumeration.

- Degree sequences: the number of labelled graphs with the given degrees, over all graphs on the
  vertices (networkx builds them).
- Barabasi-Albert: the probability of every graph from all ordered draws without replacement, in
  exact fractions.

Run: python3 statistics/tests/stat-1679/random-ensembles/graph-1679-ref.py
"""
import itertools
import json
import os
from collections import Counter, defaultdict
from fractions import Fraction

import networkx as nx


def degree_counts(n):
    pairs = list(itertools.combinations(range(n), 2))
    count = Counter()
    for present in itertools.product([0, 1], repeat=len(pairs)):
        g = nx.Graph()
        g.add_nodes_from(range(n))
        g.add_edges_from(p for p, x in zip(pairs, present) if x)
        count[tuple(d for _, d in g.degree())] += 1
    return count


def attachment(n, k):
    law = {((0, 1), (0, 2), (1, 2)): Fraction(1)}
    for v in range(3, n):
        after = defaultdict(Fraction)
        for edges, p in law.items():
            degree = Counter(itertools.chain.from_iterable(edges))
            for order in itertools.permutations(range(v), min(k, v)):
                q, rest = p, 2 * len(edges)
                for u in order:
                    q *= Fraction(degree[u], rest)
                    rest -= degree[u]
                after[tuple(sorted(edges + tuple((u, v) for u in order)))] += q
        law = after
    assert sum(law.values()) == 1
    return law


def main():
    counts = degree_counts(5)
    data = {
        "meta": {"generator": os.path.basename(__file__), "networkx": nx.__version__},
        "degrees": [
            {"degrees": list(d), "count": c}
            for d, c in sorted(counts.items())
            if list(d) == sorted(d, reverse=True)
        ],
        "graphical4": [list(d) for d in sorted(degree_counts(4))],
        "attachment": [
            {
                "n": n,
                "k": k,
                "graphs": [
                    {"edges": [list(e) for e in edges], "p": float(p)}
                    for edges, p in sorted(attachment(n, k).items())
                ],
            }
            for n, k in [(5, 1), (5, 2), (5, 3), (4, 7)]
        ],
    }
    here = os.path.dirname(os.path.abspath(__file__))
    with open(os.path.join(here, "graph-1679-ref.json"), "w") as f:
        json.dump(data, f, separators=(",", ":"))
        f.write("\n")


if __name__ == "__main__":
    main()

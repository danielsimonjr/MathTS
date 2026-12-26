"""Optional additional checks, invoked with SageMath 10.6's Python interpreter."""

from itertools import product
import json
from pathlib import Path

from sage.env import SAGE_VERSION
from sage.all import FusionRing, LaurentPolynomialRing, QQ
from sage.algebras.quantum_groups.q_numbers import q_binomial, q_factorial, q_int

if SAGE_VERSION != '10.6':
    raise RuntimeError('This comparison is pinned to SageMath 10.6')


def records(package):
    """Yield the decoded GAP records for one workspace in file order."""
    root = Path(__file__).resolve().parents[2]
    for line in (root / package / 'tests/fixtures/gap.jsonl').read_text().splitlines():
        yield json.loads(line)


def rational(pair):
    """Convert a numerator and denominator pair to an exact Sage rational."""
    return QQ(pair[0]) / pair[1]


# Evaluate only after division in the Laurent ring. Scalar floor division in
# a rational field has different semantics from exact polynomial division.
ring = LaurentPolynomialRing(QQ, 'q')
q = ring.gen()
for kind, parameter, samples in records('algebra'):
    if kind != 2:
        continue
    x = rational(parameter)
    for n, (integer, factorial, row) in enumerate(samples):
        assert ring(q_int(n, q))(x) == rational(integer)
        assert ring(q_factorial(n, q))(x) == rational(factorial)
        for j, expected in enumerate(row):
            assert ring(q_binomial(n, j, q))(x) == rational(expected)

for _, level, tensor, *_ in records('fusion'):
    category = FusionRing('A1', level)
    basis = [category(x) for x in category.get_order()]
    for i, j, k in product(range(level + 1), repeat=3):
        assert category.Nk_ij(basis[i], basis[j], basis[k]) == tensor[i][j][k]
    if level == 2:
        solver = category.get_fmatrix(new=True)
        solver.find_cyclotomic_solution(verbose=False)
        f = solver.fmatrix(*([basis[1]] * 4))
        z = solver.field().gen()
        assert f[0, 0] == (z**12 - z**4) / 2
        assert f[0, 1]*f[1, 0] != 0
        assert f[0, 0]*f[1, 1] == -f[0, 1]*f[1, 0]

print('SageMath 10.6 comparisons passed')

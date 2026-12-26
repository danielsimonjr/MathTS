"""Rebuild numeric fixtures with the pinned Debian LiE package, offline and unprivileged."""

import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile

SHA256 = 'fe70448288dfa1170d057a279ee10c38c233a5bcf200fc60c20d76de6676f1fa'

# Each row selects a highest weight for dimension, dominant multiplicities
# and tensor square. Optional nodes specify a regular subalgebra restriction.
CASES = [
    ('A1', [5], None),
    ('A2', [2, 1], ('A1', [1])),
    ('A3', [2, 1, 0], ('A2', [1, 2])),
    ('B3', [1, 0, 1], ('B2', [2, 3])),
    ('C3', [0, 1, 0], ('A2', [1, 2])),
    ('D4', [0, 0, 1, 0], ('A3', [1, 2, 4])),
    ('E6', [1, 0, 0, 0, 0, 0], None),
    ('E7', [0, 0, 0, 0, 0, 0, 1], None),
    ('E8', [0, 0, 0, 0, 0, 0, 0, 1], None),
    ('F4', [0, 0, 0, 1], ('B3', [1, 2, 3])),
    ('G2', [1, 0], ('A1', [1])),
]


def compact(value):
    """Serialize a fixture or LiE input vector without whitespace."""
    return json.dumps(value, separators=(',', ':'))


def decomposition(text):
    """Parse a LiE character into sorted pairs of weights and multiplicities."""
    # LiE writes a formal character as a sum of multiplicity X[weight].
    terms = []
    for term in text.split('+'):
        match = re.fullmatch(r'(\d+)X(\[[0-9,]+\])', term)
        if not match:
            raise ValueError(text)
        terms.append([json.loads(match[2]), int(match[1])])
    return sorted(terms)


def generate(folder, family, highest, restriction):
    """Collect root data and representation invariants for one highest weight."""
    home = folder / 'usr/lib/lie'

    def query(expression):
        """Evaluate an expression in the selected LiE family and strip whitespace."""
        result = subprocess.run(
            [home / 'lie', 'initfile', home], cwd=folder, timeout=20,
            input=f'setdefault {family}\n{expression}\nquit\n',
            text=True, capture_output=True, check=True, env={'LC_ALL': 'C'},
        )
        if result.stderr:
            raise ValueError(result.stderr)
        return ''.join(result.stdout.split())

    def data(expression):
        """Decode the numeric scalar, vector or matrix returned by LiE."""
        return json.loads(query(expression))

    v = compact(highest)
    case = {
        'type': family, 'highest': highest, 'dimension': data(f'dim({v})'),
        'order': data('W_order'), 'exponents': data('exponents'),
        'cartan': data('Cartan'), 'highestRoot': data('high_root'),
        'positiveRoots': sorted(data('pos_roots')), 'longest': data('long_word'),
        'dominant': decomposition(query(f'dom_char({v})')),
        'square': decomposition(query(f'tensor({v},{v})')),
    }
    if len(highest) <= 4:
        case['orbit'] = sorted(data(f'W_orbit({v})'))
    if restriction:
        target, nodes = restriction
        matrix = [[int(i == j) for j in nodes] for i in range(1, len(highest)+1)]
        case['branch'] = {
            'target': target, 'nodes': nodes,
            'terms': decomposition(query(f'branch({v},{target},{compact(matrix)})')),
        }
    return case


def main(package):
    """Verify the Debian package and print one JSON record per LiE case."""
    if hashlib.sha256(package.read_bytes()).hexdigest() != SHA256:
        raise ValueError('Unexpected LiE package digest')
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp).resolve()
        subprocess.run(['dpkg-deb', '-x', package.resolve(), root], check=True)
        for row in CASES:
            print(compact(generate(root, *row)))


if __name__ == '__main__':
    main(Path(sys.argv[1]))

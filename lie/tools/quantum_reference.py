"""Evaluate small exact examples of the pinned q-number and flipped R conventions."""

from fractions import Fraction
import hashlib
import json
from pathlib import Path
import sys


FILES = {
    'QNumber.lean': 'cc8d2c84d4a4861a2c716a1f09b92aa3d8e423c3372a7c32e15710f08a316e71',
    'JimboRMatrix.lean': '92c4ba2e7cb6e28240471edb06437b0129290147a922a5af0e162ad80fba1b1e',
}


def cases(q):
    """Compute quantum integers, exterior dimensions and flipped R columns at q."""
    # Index n corresponds to highest label n-1 for type A1.
    integers = [str(sum(q ** k for k in range(1-n, n, 2))) for n in range(1, 9)]
    # Balanced Pascal recursion gives the quantum dimensions of exterior powers.
    row = [Fraction(1)]
    exterior = []
    for n in range(1, 7):
        row = [Fraction(1)] + [
            q ** (-j) * row[j] + q ** (n-j) * row[j-1] for j in range(1, n)
        ] + [Fraction(1)]
        if n >= 3:
            exterior.append([str(x) for x in row[1:-1]])
    # Columns of the *flipped* gl operator in lexicographic order on pairs.
    flipped = []
    for a in range(3):
        for b in range(3):
            column = [Fraction(0)] * 9
            column[3*b+a] = q if a == b else Fraction(1)
            if a > b:
                column[3*a+b] = q - 1/q
            flipped.append([str(x) for x in column])
    return {'q': str(q), 'integers': integers, 'exterior': exterior, 'flipped': flipped}


if __name__ == '__main__':
    folder = Path(sys.argv[1])
    for file, digest in FILES.items():
        if hashlib.sha256((folder / file).read_bytes()).hexdigest() != digest:
            raise ValueError('Review the upstream conventions before changing the pin')
    for value in (Fraction(2), Fraction(3, 2), Fraction(-2, 3)):
        print(json.dumps(cases(value), separators=(',', ':')))

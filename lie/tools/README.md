# Rebuilding the Lie reference fixtures

The tests read small numerical examples from [tests/fixtures](../tests/fixtures). The commands below are manual. Normal tests need neither network access nor external algebra software. Run from the `lie` workspace on Debian x86-64 with Python 3.10 or later.

## LiE

The independent calculator is [LiE 2.2.2+dfsg-6](https://deb.debian.org/debian/pool/main/l/lie/). It requires the system libraries for libc, readline 8 and libtinfo 6. The generator verifies the package SHA-256 before extracting it under a temporary directory. It runs the LiE interpreter without installing the package or invoking a package maintainer script. LiE is by Marc van Leeuwen, Arjeh M. Cohen and Bert Lisser, licensed under LGPL-2.1-or-later. Only numerical results are included here.

```sh
set -eu
work=$(mktemp -d)
curl -fsSL 'https://deb.debian.org/debian/pool/main/l/lie/lie_2.2.2+dfsg-6_amd64.deb' -o "$work/lie.deb"
python3 tools/lie_reference.py "$work/lie.deb" > "$work/lie.jsonl"
diff -u tests/fixtures/lie.jsonl "$work/lie.jsonl"
```

Each line contains one type, its test weight and the LiE answers. The [generator](lie_reference.py) records the exact queries. LiE puts the simple roots in the rows of its Cartan matrix and MathTS puts them in columns. Both use the same numbering for these examples. Compare longest words by their action and length, since reduced expressions can differ. Compare `dom_char` with just the dominant weights of the full MathTS character. A restriction matrix selects columns for the listed target nodes, with no central torus. Tensor squares and restrictions include every multiplicity.

## Quantum topology

The convention check uses [quantum-topology at 4934c65](https://github.com/formal-math-library/quantum-topology/tree/4934c65b02a1a91fbdcd7ddc4a69bfd1e335ccbf/library/Canon/QuantumGroup), © 2026 Anthropic PBC and contributors ([NOTICE](https://github.com/formal-math-library/quantum-topology/blob/4934c65b02a1a91fbdcd7ddc4a69bfd1e335ccbf/NOTICE)). Upstream Lean code is Apache-2.0 and accompanying text is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The fixtures contain locally calculated numbers. No upstream code or text is bundled. We checked result 868 against the pinned audit tables for #3048 and found no flags. Review those tables and definitions again before changing the pin.

```sh
set -eu
work=$(mktemp -d)
pin=4934c65b02a1a91fbdcd7ddc4a69bfd1e335ccbf
for file in QNumber JimboRMatrix; do
  curl -fsSL "https://raw.githubusercontent.com/formal-math-library/quantum-topology/$pin/library/Canon/QuantumGroup/$file.lean" -o "$work/$file.lean"
done
python3 tools/quantum_reference.py "$work" > "$work/quantum.jsonl"
diff -u tests/fixtures/quantum.jsonl "$work/quantum.jsonl"
```

The [generator](quantum_reference.py) verifies both files by digest. It uses Python fractions for independent evaluations at q = 2, 3/2 and −2/3, all nonzero and outside the roots of unity. This is a manual correspondence with the definitions. It does not run Lean or replay a proof.

- In `QNumber.lean`, `QuantumGroup.qInt` uses the symmetric parameter v. Set v = q. For A₁ label m compare with the integer at m + 1.
- The balanced Pascal recursion for `QuantumGroup.qBinomial` computes the dimensions of exterior powers. The jth fundamental representation of Aₙ₋₁ corresponds to the binomial with indices n and j. The fixture rows use n = 3 through 6 and j = 1 through n−1.
- In `JimboRMatrix.lean`, `QuantumGroup.jimboRMatrix` corresponds to PR in gl normalization. The fixture gives the nine columns on the two tensor factors of dimension three in lexicographic order. The test flips the output indices of the MathTS operator R and checks every entry. The separate symbolic tests verify braid and Hecke identities as in result 868, `QuantumGroup.jimboRMatrix_hecke`. The sl convention has an additional scalar and would change this comparison.

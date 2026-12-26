// Reproduce the projections by enumeration. No catalogue diagrams are inputs.
import {
  diagramFromDowker,
  jonesPolynomial,
  linkDeterminant,
  linkSignature,
} from '../dist/index.js';

function* projections(n, prefix = []) {
  if (prefix.length === n) {
    const partner = [];
    prefix.forEach((x, i) => {
      partner[2 * i] = 2 * x - 1;
      partner[2 * x - 1] = 2 * i;
    });
    // Every projection is a cyclic word. Discard proper consecutive subwords
    // closed under partners, and keep the least dihedral representative.
    const size = 2 * n;
    const key = prefix.join('');
    for (let a = 0; a < size; a++) {
      let unmatched = 0;
      for (let k = 0; k < n; k++) {
        const other = (partner[(a + k) % size] - a + size) % size;
        unmatched += other > k ? 1 : -1;
        if (unmatched === 0) return;
      }
      for (const direction of [-1, 1]) {
        const shifted = prefix.map((_, i) => {
          const b = (a + direction * 2 * i + size) % size;
          return (1 + (((partner[b] - a) * direction + size) % size)) / 2;
        });
        if (shifted.join('') < key) return;
      }
    }
    yield prefix;
    return;
  }
  for (let i = 1; i <= n; i++) {
    if (prefix.includes(i) || i === prefix.length + 1 || i === (prefix.length || n)) continue;
    yield* projections(n, [...prefix, i]);
  }
}

function decode(key, sign, over) {
  const p = [...key].map(Number);
  return {
    even: p.map((x, i) => ((over >> i) & 1 ? 2 : -2) * x),
    signs: p.map((_, i) => (((sign ^ over) >> i) & 1 ? -1 : 1)),
  };
}

const records = [];
for (let n = 3; n <= 8; n++) {
  let planar = 0;
  for (const projection of projections(n)) {
    const key = projection.join('');
    for (let sign = 0; sign < 1 << n; sign++) {
      try {
        diagramFromDowker(decode(key, sign, 0));
      } catch {
        continue;
      }
      planar++;
      for (let over = 0; over < (n === 8 ? 1 << n : 1); over++) {
        const diagram = diagramFromDowker(decode(key, sign, over));
        const terms = jonesPolynomial(diagram)
          .terms.map(([[x], v]) => [x / 2, Number(v.numerator)])
          .reverse();
        records.push({
          key,
          sign,
          over,
          terms,
          signature: linkSignature(diagram),
          determinant: Number(linkDeterminant(diagram)),
        });
      }
    }
  }
  console.error(n, planar);
}
console.log(JSON.stringify(records));

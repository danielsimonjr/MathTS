import { inspect, type PlanarDiagram } from './diagram.js';
import { diagramFromGauss, gaussCode } from './codes.js';

/**
 * Remove a kink or cancellable bigon, or slide a strand across a triangle.
 * Supply the distinct one-based crossing numbers bounding the face.
 * @example reidemeisterMove(braidClosure(2,[1,-1]),[1,2]).circles // 2
 */
export function reidemeisterMove(
  diagram: PlanarDiagram,
  crossings: readonly number[]
): PlanarDiagram {
  const { peer, analysis } = inspect(diagram);
  if (
    !Array.isArray(crossings) ||
    crossings.length < 1 ||
    crossings.length > 3 ||
    new Set(crossings).size !== crossings.length ||
    Array.from(crossings).some((i) => !Number.isInteger(i) || i < 1 || i > diagram.crossings.length)
  )
    throw new RangeError('Expected one to three distinct crossing numbers');
  const visited = new Uint8Array(peer.length);
  for (let start = 0; start < peer.length; start++) {
    if (visited[start]) continue;
    const face: number[] = [];
    let i = start;
    do {
      visited[i] = 1;
      face.push(i);
      const k = peer[i];
      i = (k & ~3) | ((k + 1) & 3);
    } while (i !== start);
    if (
      face.length !== crossings.length ||
      !crossings.every((c) => face.some((j) => (j >> 2) + 1 === c))
    )
      continue;
    // A strand must pass entirely over the other strand (II), or over both (III).
    // Alternating triangles admit no slide.
    if (face.length > 1 && !face.some((j) => j % 2 === 0 && peer[j] % 2 === 0)) continue;
    const code = gaussCode(diagram);
    if (face.length <= 2) {
      if (face.length === 2 && crossings.reduce((s, c) => s + analysis.signs[c - 1], 0) !== 0)
        continue;
      const renumber = new Map<number, number>();
      const signs = code.signs.filter((_, j) => {
        if (crossings.includes(j + 1)) return false;
        renumber.set(j + 1, renumber.size + 1);
        return true;
      });
      return diagramFromGauss({
        signs,
        components: code.components.map((path) =>
          path
            .filter((v) => renumber.has(Math.abs(v)))
            .map((v) => Math.sign(v) * renumber.get(Math.abs(v))!)
        ),
      });
    }
    // Each side of the triangular face joins consecutive visits on one strand.
    // Reverse the order of those visits without changing the signed crossings.
    const edges = new Set(face.map((j) => Math.abs(diagram.crossings[j >> 2][j & 3])));
    const components = code.components.map((path, k) => {
      const result = path.slice();
      analysis.components[k].forEach((edge, j) => {
        if (!edges.has(edge)) return;
        const prev = (j + path.length - 1) % path.length;
        result[prev] = path[j];
        result[j] = path[prev];
      });
      return result;
    });
    return diagramFromGauss({ components, signs: code.signs });
  }
  throw new RangeError('No admissible Reidemeister face at the selected crossings');
}

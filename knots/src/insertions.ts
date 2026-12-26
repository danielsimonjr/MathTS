import type { PlanarDiagram } from './diagram.js';
import { gaussCode, diagramFromGauss } from './codes.js';
import { reidemeisterMove } from './moves.js';

/** Component and incoming arc index in traversal order. Use index zero on a free circle. */
export type ArcPosition = readonly [component: number, index: number];

function validatePosition(
  paths: readonly (readonly number[])[],
  [component, index]: ArcPosition
): void {
  if (
    !Number.isInteger(component) ||
    !paths[component] ||
    !Number.isInteger(index) ||
    index < 0 ||
    index >= Math.max(1, paths[component].length)
  )
    throw new RangeError('Invalid component or arc index');
}

/**
 * Insert a signed kink before the indicated visit in the oriented Gauss code.
 * The first pass goes over by default. The new crossing is numbered last.
 */
export function insertReidemeisterI(
  diagram: PlanarDiagram,
  position: ArcPosition,
  sign: 1 | -1 = 1,
  overFirst = true
): PlanarDiagram {
  const code = gaussCode(diagram);
  validatePosition(code.components, position);
  if (sign !== 1 && sign !== -1) throw new RangeError('Expected crossing sign 1 or -1');
  const paths = code.components.map((row) => row.slice());
  const [component, index] = position;
  const visit = (overFirst ? 1 : -1) * (code.signs.length + 1);
  paths[component].splice(index, 0, visit, -visit);
  return diagramFromGauss({ components: paths, signs: [...code.signs, sign] });
}

/**
 * Insert a cancelling pair with the first arc passing over the second.
 * Select a sign for the first overpass or omit it to allow either.
 * The new crossings are the last two, in order along the overpassing arc.
 */
export function insertReidemeisterII(
  diagram: PlanarDiagram,
  over: ArcPosition,
  under: ArcPosition,
  sign?: 1 | -1
): PlanarDiagram {
  const code = gaussCode(diagram);
  validatePosition(code.components, over);
  validatePosition(code.components, under);
  if (sign !== undefined && sign !== 1 && sign !== -1)
    throw new RangeError('Expected crossing sign 1 or -1');
  const a = code.signs.length + 1,
    b = a + 1;
  if (b > 4096) throw new RangeError('Crossing limit exceeded');
  // For two arcs sharing a region, one of the local orders and signs
  // produces a planar embedding with a genuine two-sided face.
  for (const first of (sign === undefined ? [1, -1] : [sign]) as (1 | -1)[])
    for (const visits of [
      [-a, -b],
      [-b, -a],
    ]) {
      const paths = code.components.map((row) => row.slice());
      paths[under[0]].splice(under[1], 0, ...visits);
      const offset = over[0] === under[0] && under[1] < over[1] ? 2 : 0;
      paths[over[0]].splice(over[1] + offset, 0, a, b);
      try {
        const result = diagramFromGauss({
          components: paths,
          signs: [...code.signs, first, first === 1 ? -1 : 1],
        });
        reidemeisterMove(result, [a, b]);
        return result;
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
      }
    }
  throw new RangeError('No admissible bigon on these arcs with the given sign');
}

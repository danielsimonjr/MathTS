/**
 * Graph of a molecule (#1661).
 *
 * @packageDocumentation
 */

import type { Graph } from '../parity-1659/graph-object.js';
import { assertGraphNonNegativeInt, type GraphEdge, type GraphNode } from '../parity-1659/types.js';
import { makeGraph } from '../parity-1660/graph-internals.js';

/** Atom of a {@link MoleculeSpec}. */
export interface MoleculeAtom {
  /** Element symbol, such as `'C'` or `'Cl'`. */
  readonly element: string;
  /** Formal charge (default 0). */
  readonly charge?: number;
  /** Mass number of a specific isotope. */
  readonly isotope?: number;
  /** Number of hydrogen atoms that are not listed as atoms. The default follows from the valence. */
  readonly hydrogens?: number;
  /** `true` for an atom of an aromatic ring. */
  readonly aromatic?: boolean;
}

/** Bond order; 1.5 is an aromatic bond. */
export type BondOrder = 1 | 1.5 | 2 | 3 | 4;

/** Molecule as a list of atoms and a list of bonds `[i, j]` or `[i, j, order]`. */
export interface MoleculeSpec {
  /** Atoms, as element symbols or records. */
  readonly atoms: readonly (string | MoleculeAtom)[];
  /** Bonds between atom indices; the order is 1 by default. */
  readonly bonds: readonly (readonly [number, number, BondOrder?])[];
}

/** Options for {@link moleculeGraph}. */
export interface MoleculeGraphOptions {
  /** `true` adds a vertex for every hydrogen atom that the input leaves out. Default `false`. */
  readonly includeHydrogens?: boolean;
}

interface Atom {
  readonly element: string;
  readonly charge: number;
  readonly isotope: number | undefined;
  readonly aromatic: boolean;
  /** Stated number of hydrogens; `undefined` when it follows from the valence. */
  readonly hydrogens: number | undefined;
}

interface Bond {
  readonly from: number;
  readonly to: number;
  readonly order: BondOrder;
}

const FN = 'moleculeGraph';

const ELEMENTS = new Set(
  (
    'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br ' +
    'Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho ' +
    'Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es ' +
    'Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'
  ).split(' ')
);

/** Normal valences of the elements that need no brackets in SMILES. */
const VALENCES: Readonly<Record<string, readonly number[] | undefined>> = {
  B: [3],
  C: [4],
  N: [3, 5],
  O: [2],
  P: [3, 5],
  S: [2, 4, 6],
  F: [1],
  Cl: [1],
  Br: [1],
  I: [1],
};

const BONDS: Readonly<Record<string, BondOrder | undefined>> = {
  '-': 1,
  '/': 1,
  '\\': 1,
  '=': 2,
  '#': 3,
  $: 4,
  ':': 1.5,
};

/**
 * Hydrogens that fill up the lowest normal valence. An aromatic atom gives one valence to the ring
 * system, and its ring bonds count as single bonds.
 */
function impliedHydrogens(atom: Atom, orders: readonly BondOrder[]): number {
  const valences = VALENCES[atom.element];
  if (valences === undefined || atom.charge !== 0) return 0;
  const used = orders.reduce<number>((acc, order) => acc + (order === 1.5 ? 1 : order), 0);
  if (atom.aromatic) return Math.max(0, valences[0] - used - 1);
  return (valences.find((v) => v >= used) ?? used) - used;
}

const BRACKET_ATOM =
  /^(\d+)?(\*|[A-Z][a-z]?|[a-z][a-z]?)(@(?:@|(?:TH|AL|SP|TB|OH)\d+)?)?(H\d*)?(\+\+|--|[+-]\d*)?(?::\d+)?$/;

function parseBracketAtom(text: string, position: number): Atom {
  const match = BRACKET_ATOM.exec(text);
  const symbol = match?.[2] ?? '';
  const aromatic = /^[a-z]/.test(symbol);
  const element = aromatic ? symbol[0].toUpperCase() + symbol.slice(1) : symbol;
  if (match === null || (element !== '*' && !ELEMENTS.has(element))) {
    throw new SyntaxError(`${FN}: invalid atom "[${text}]" at position ${position}`);
  }
  const [, isotope, , , hydrogens, charge] = match;
  let q = 0;
  if (charge === '++') q = 2;
  else if (charge === '--') q = -2;
  else if (charge !== undefined) q = charge.length === 1 ? Number(`${charge}1`) : Number(charge);
  return {
    element,
    aromatic,
    charge: q,
    isotope: isotope === undefined ? undefined : Number(isotope),
    hydrogens: hydrogens === undefined ? 0 : hydrogens === 'H' ? 1 : Number(hydrogens.slice(1)),
  };
}

const PLAIN_ATOM = /^(?:Cl|Br|[BCNOPSFI*]|[bcnops])/;

/** Read a SMILES line: atoms, bonds, branches, ring closures and separate parts. */
function parseSmiles(text: string): { atoms: Atom[]; bonds: Bond[] } {
  const atoms: Atom[] = [];
  const bonds: Bond[] = [];
  const branches: number[] = [];
  const rings = new Map<number, { atom: number; order: BondOrder | undefined }>();
  let previous = -1;
  let pending: BondOrder | undefined;
  const fail = (what: string, position: number): never => {
    throw new SyntaxError(`${FN}: ${what} at position ${position} of "${text}"`);
  };
  const defaultOrder = (a: number, b: number): BondOrder =>
    atoms[a].aromatic && atoms[b].aromatic ? 1.5 : 1;
  const connect = (a: number, b: number, order: BondOrder | undefined): void => {
    bonds.push({ from: a, to: b, order: order ?? defaultOrder(a, b) });
  };
  for (let i = 0; i < text.length;) {
    const ch = text[i];
    let atom: Atom | null = null;
    let next = i + 1;
    if (ch === '[') {
      const end = text.indexOf(']', i);
      if (end === -1) fail('unclosed bracket', i);
      atom = parseBracketAtom(text.slice(i + 1, end), i);
      next = end + 1;
    } else {
      const symbol = PLAIN_ATOM.exec(text.slice(i, i + 2))?.[0];
      if (symbol !== undefined) {
        const aromatic = /^[a-z]/.test(symbol);
        const element = aromatic ? symbol.toUpperCase() : symbol;
        atom = { element, aromatic, charge: 0, isotope: undefined, hydrogens: undefined };
        next = i + symbol.length;
      }
    }
    if (atom !== null) {
      atoms.push(atom);
      if (previous !== -1) connect(previous, atoms.length - 1, pending);
      else if (pending !== undefined) fail('bond without a first atom', i);
      previous = atoms.length - 1;
      pending = undefined;
    } else if (BONDS[ch] !== undefined) {
      if (pending !== undefined) fail('two bonds in a row', i);
      pending = BONDS[ch];
    } else if (ch === '(') {
      if (previous === -1) fail('branch without an atom', i);
      branches.push(previous);
    } else if (ch === ')') {
      const back = branches.pop();
      if (back === undefined || pending !== undefined) fail('unexpected ")"', i);
      else previous = back;
    } else if (ch === '.') {
      if (pending !== undefined) fail('unexpected "."', i);
      previous = -1;
    } else if (ch === '%' || (ch >= '0' && ch <= '9')) {
      const digits = ch === '%' ? text.slice(i + 1, i + 3) : ch;
      if (!/^\d+$/.test(digits) || (ch === '%' && digits.length !== 2)) {
        fail('invalid ring number', i);
      }
      if (previous === -1) fail('ring number without an atom', i);
      next = i + (ch === '%' ? 3 : 1);
      const open = rings.get(Number(digits));
      if (open === undefined) {
        rings.set(Number(digits), { atom: previous, order: pending });
      } else {
        rings.delete(Number(digits));
        if (open.atom === previous) fail('ring bond from an atom to itself', i);
        if (open.order !== undefined && pending !== undefined && open.order !== pending) {
          fail('conflicting ring bond orders', i);
        }
        connect(open.atom, previous, open.order ?? pending);
      }
      pending = undefined;
    } else {
      fail(`unexpected character "${ch}"`, i);
    }
    i = next;
  }
  if (branches.length > 0) fail('unclosed branch', text.length);
  if (rings.size > 0) fail('unclosed ring', text.length);
  if (pending !== undefined) fail('bond without a second atom', text.length);
  return { atoms, bonds };
}

function readSpec(spec: MoleculeSpec): { atoms: Atom[]; bonds: Bond[] } {
  if (
    typeof spec !== 'object' ||
    spec === null ||
    !Array.isArray(spec.atoms) ||
    !Array.isArray(spec.bonds)
  ) {
    throw new TypeError(`${FN}: expected a SMILES string or { atoms, bonds }`);
  }
  const atoms = spec.atoms.map((item: string | MoleculeAtom): Atom => {
    const record: MoleculeAtom = typeof item === 'string' ? { element: item } : item;
    if (typeof record !== 'object' || record === null || !ELEMENTS.has(record.element)) {
      throw new TypeError(`${FN}: unknown element in atom ${JSON.stringify(item)}`);
    }
    const { charge = 0, hydrogens, isotope } = record;
    if (!Number.isSafeInteger(charge)) throw new TypeError(`${FN}: a charge must be an integer`);
    if (hydrogens !== undefined) assertGraphNonNegativeInt(FN, 'hydrogens', hydrogens);
    if (isotope !== undefined) assertGraphNonNegativeInt(FN, 'isotope', isotope);
    return {
      element: record.element,
      charge,
      hydrogens,
      isotope,
      aromatic: record.aromatic ?? false,
    };
  });
  const bonds = spec.bonds.map((bond: readonly [number, number, BondOrder?]): Bond => {
    if (!Array.isArray(bond)) throw new TypeError(`${FN}: a bond must be [i, j] or [i, j, order]`);
    const [from, to, order = 1] = bond as readonly [number, number, BondOrder?];
    for (const end of [from, to]) {
      if (!Number.isSafeInteger(end) || end < 0 || end >= atoms.length) {
        throw new RangeError(`${FN}: bond end ${String(end)} is not an atom`);
      }
    }
    if (from === to) throw new RangeError(`${FN}: an atom cannot bond to itself`);
    if (![1, 1.5, 2, 3, 4].includes(order)) {
      throw new RangeError(`${FN}: a bond order must be 1, 1.5, 2, 3 or 4`);
    }
    return { from, to, order };
  });
  return { atoms, bonds };
}

/**
 * Graph of a molecule (Wolfram `MoleculeGraph`): the atoms are the vertices and the bonds the
 * edges.
 *
 * The molecule is a SMILES string or a list of atoms and bonds. SMILES atoms, charges, isotopes,
 * hydrogen counts, bond orders, branches, ring closures and separate parts are read. Marks of
 * stereochemistry are accepted and do not appear in the graph. Compound names are not supported.
 *
 * @param molecule - SMILES string, or `{ atoms, bonds }`
 * @param options - Treatment of hydrogen atoms
 * @returns An undirected graph with the atoms in input order. The vertex attributes are `element`
 *   (also as `label`), `charge`, `aromatic`, `hydrogens` (hydrogens without a vertex) and, when
 *   given, `isotope`. The edge attribute `order` is 1, 2, 3 or 4, or 1.5 for an aromatic bond.
 * @throws SyntaxError if the SMILES string is not valid
 *
 * @example
 * moleculeGraph('CCO').numEdges(); // 2
 * moleculeGraph('CCO', { includeHydrogens: true }).numNodes(); // 9
 */
export function moleculeGraph(
  molecule: string | MoleculeSpec,
  options: MoleculeGraphOptions = {}
): Graph {
  const { atoms, bonds } =
    typeof molecule === 'string' ? parseSmiles(molecule) : readSpec(molecule);
  const orders: BondOrder[][] = atoms.map(() => []);
  const edges: GraphEdge[] = bonds.map(({ from, to, order }) => {
    orders[from].push(order);
    orders[to].push(order);
    return { from, to, weight: 1, attributes: { order } };
  });
  const missing = atoms.map((atom, i) => atom.hydrogens ?? impliedHydrogens(atom, orders[i]));
  const separate = options.includeHydrogens === true;
  const nodes: GraphNode[] = atoms.map(({ element, charge, isotope, aromatic }, id) => ({
    id,
    attributes: {
      label: element,
      element,
      charge,
      aromatic,
      hydrogens: separate ? 0 : missing[id],
      ...(isotope === undefined ? {} : { isotope }),
    },
  }));
  if (separate) {
    missing.forEach((count, from) => {
      for (let c = 0; c < count; c++) {
        const id = nodes.length;
        nodes.push({
          id,
          attributes: { label: 'H', element: 'H', charge: 0, aromatic: false, hydrogens: 0 },
        });
        edges.push({ from, to: id, weight: 1, attributes: { order: 1 } });
      }
    });
  }
  return makeGraph(false, nodes, edges);
}

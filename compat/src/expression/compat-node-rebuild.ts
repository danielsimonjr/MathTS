/**
 * Rebuild an expression tree with the node classes of one compat instance (#1786, #1790).
 *
 * The symbolic functions of an instance (`simplify`, `resolve`, `derivative`, ...) are built
 * from the mathjs factories on the shared node classes of the functions package, and they
 * parse their rule strings with the native parser. In mathjs every node that a function of an
 * instance returns is of the classes of that instance: it compiles against that instance,
 * prints its unit names and operators by the mathjs rules, and follows the member-access rules
 * of mathjs inside an expression. The node classes of a compat instance carry all of this on
 * their prototypes, so a returned tree is rebuilt with them, node by node, through the
 * `toJSON` / `fromJSON` pair of each class (the pair that the mathjs reviver uses).
 */

interface NodeLike {
  isNode: true;
  type: string;
  toJSON(): Record<string, unknown>;
}

interface NodeClass {
  prototype: object;
  fromJSON(json: Record<string, unknown>): unknown;
}

function isNodeLike(value: unknown): value is NodeLike {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { isNode?: unknown }).isNode === true &&
    typeof (value as { type?: unknown }).type === 'string' &&
    typeof (value as { toJSON?: unknown }).toJSON === 'function'
  );
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function nodeClassOf(classes: Record<string, unknown>, type: string): NodeClass | undefined {
  const candidate: unknown = classes[type];
  if (typeof candidate !== 'function') return undefined;
  return typeof (candidate as Partial<NodeClass>).fromJSON === 'function'
    ? (candidate as unknown as NodeClass)
    : undefined;
}

/**
 * Return `node` with every node of the tree an instance of the matching class of `classes`.
 * A subtree whose nodes already are of those classes is kept as it is (the same objects), and a
 * node that two parents share is rebuilt once.
 *
 * @param node - The tree a symbolic function returned.
 * @param classes - The compat instance (it holds `SymbolNode`, `OperatorNode`, ...).
 * @returns The tree on the node classes of the instance.
 */
export function rebuildWithNodeClasses<T>(node: T, classes: Record<string, unknown>): T {
  const done = new Map<object, unknown>();

  const mapValue = (value: unknown): unknown => {
    if (isNodeLike(value)) return rebuild(value);
    if (Array.isArray(value)) {
      let changed = false;
      const mapped = value.map((entry: unknown) => {
        const next = mapValue(entry);
        if (next !== entry) changed = true;
        return next;
      });
      return changed ? mapped : value;
    }
    if (isPlainObject(value)) {
      let changed = false;
      const mapped: Record<string, unknown> = {};
      for (const key of Object.keys(value)) {
        const entry = value[key];
        const next = mapValue(entry);
        if (next !== entry) changed = true;
        Object.defineProperty(mapped, key, {
          value: next,
          writable: true,
          enumerable: true,
          configurable: true,
        });
      }
      return changed ? mapped : value;
    }
    return value;
  };

  const rebuild = (current: NodeLike): unknown => {
    if (done.has(current)) return done.get(current);
    const NodeCtor = nodeClassOf(classes, current.type);
    if (NodeCtor === undefined) {
      done.set(current, current);
      return current;
    }
    const json = current.toJSON();
    let changed = !(current instanceof (NodeCtor as unknown as new () => object));
    const fields: Record<string, unknown> = {};
    for (const key of Object.keys(json)) {
      const entry = json[key];
      const next = mapValue(entry);
      if (next !== entry) changed = true;
      fields[key] = next;
    }
    const result = changed ? NodeCtor.fromJSON(fields) : current;
    done.set(current, result);
    return result;
  };

  return (isNodeLike(node) ? rebuild(node) : node) as T;
}

/** A binder ID is unique in its extraction. Its scope includes the body, never the domain. */
export interface LeanBinder {
  tag: 'forall' | 'lambda';
  id: number;
  name: string;
  implicit: boolean;
  hypothesis: boolean;
  domain: LeanExpression;
  body: LeanExpression;
}

/** Application arguments retain their types and implicit flags in the original order. */
export interface LeanApplication {
  tag: 'app';
  name: string;
  args: LeanExpression[];
  argumentTypes: string[];
  implicit: boolean[];
  resultType: string;
}

/** Version 1 retains unsupported terms as text. Numeric literals never pass through Number. */
export type LeanExpression =
  | { tag: 'const'; name: string }
  | { tag: 'var'; id: number }
  | { tag: 'nat'; value: string }
  | { tag: 'unsupported'; text: string }
  | LeanApplication
  | LeanBinder;

/** Extracted metadata is descriptive. No extraction status certifies a proof. */
export interface LeanDeclaration {
  name: string;
  kind: 'theorem' | 'def' | 'opaque' | 'structure' | 'inductive' | 'other';
  module: string | null;
  doc: string | null;
  position: { line: number; column: number } | null;
  isInstance: boolean;
  computability: 'computable' | 'noncomputable' | 'partial' | 'opaque' | 'unknown';
  type: LeanExpression;
  equations: LeanExpression[] | null;
  equationReason: string | null;
  fields: string[];
  constructors: string[];
  axioms: string[];
  dependencies: string[];
  status: 'unchecked' | 'unproved' | 'unverified';
}

/** Schema and producer versions vary independently. */
export interface LeanExtraction {
  schemaVersion: 1;
  leanVersion: string;
  declarations: LeanDeclaration[];
}

function requireValue(ok: unknown, reason: string): asserts ok {
  if (!ok) throw new TypeError('Invalid Lean extraction: ' + reason);
}

function record(value: unknown): asserts value is Record<string, unknown> {
  requireValue(
    value !== null && typeof value === 'object' && !Array.isArray(value),
    'expected object'
  );
  Object.setPrototypeOf(value, null);
}

function shape(value: Record<string, unknown>, keys: string): void {
  const expected = keys.split(' ');
  requireValue(
    Object.keys(value).length === expected.length && expected.every((k) => Object.hasOwn(value, k)),
    'expected fields ' + keys
  );
}

function id(value: unknown): asserts value is number {
  requireValue(
    typeof value === 'number' && Number.isSafeInteger(value) && value >= 0,
    'invalid natural index'
  );
}

function text(value: unknown, allowEmpty = false): asserts value is string {
  requireValue(
    typeof value === 'string' && (allowEmpty || value.length > 0) && value.length <= 65536,
    'expected bounded string'
  );
}

function list(value: unknown): asserts value is unknown[] {
  requireValue(Array.isArray(value), 'expected array');
}

function strings(value: unknown): asserts value is string[] {
  list(value);
  for (const item of value) text(item);
}

function member(value: unknown, allowed: string[]): void {
  requireValue(
    typeof value === 'string' && allowed.includes(value),
    'expected one of ' + allowed.join(', ')
  );
}

/**
 * Read an extractor JSON document without running Lean. Unknown axioms are rejected
 * unless inspection was requested. Even in inspection mode, sorryAx stays unproved.
 * Limits apply across the document, including implicit arguments and equations.
 */
export function parseLeanExtraction(
  json: string,
  options: { inspect?: boolean } = {}
): LeanExtraction {
  return validateExtraction(decodeLeanJSON(json), options);
}

/** Apply the common input limit before parsing either kind of saved Lean document. */
export function decodeLeanJSON(json: string): unknown {
  const limit = 2 * 1024 * 1024;
  if (
    typeof json !== 'string' ||
    json.length > limit ||
    new TextEncoder().encode(json).length > limit
  )
    throw new RangeError('Lean extraction exceeds 2 MiB');
  return JSON.parse(json);
}

/** Check a freshly decoded declaration document, including the axiom policy. */
export function validateExtraction(
  input: unknown,
  options: { inspect?: boolean } = {}
): LeanExtraction {
  record(input);
  shape(input, 'schemaVersion leanVersion declarations');
  requireValue(input.schemaVersion === 1, 'unsupported schemaVersion');
  text(input.leanVersion);
  requireValue(/^\d+\.\d+\.\d+$/.test(input.leanVersion), 'invalid leanVersion');
  list(input.declarations);
  const seen = new Set<number>();
  const scope = new Set<number>();
  const names = new Set<string>();
  let count = 0;
  function expression(node: unknown, depth = 0): asserts node is LeanExpression {
    if (depth > 64 || ++count > 100000)
      throw new RangeError('Lean expression depth or node limit exceeded');
    record(node);
    switch (node.tag) {
      case 'const':
        shape(node, 'tag name');
        text(node.name);
        return;
      case 'nat':
        shape(node, 'tag value');
        text(node.value);
        requireValue(/^(0|[1-9]\d*)$/.test(node.value), 'invalid natural literal');
        return;
      case 'unsupported':
        shape(node, 'tag text');
        text(node.text);
        return;
      case 'var':
        shape(node, 'tag id');
        id(node.id);
        requireValue(scope.has(node.id), 'out-of-scope variable');
        return;
      case 'app':
        shape(node, 'tag name args argumentTypes implicit resultType');
        text(node.name);
        text(node.resultType);
        list(node.args);
        strings(node.argumentTypes);
        list(node.implicit);
        requireValue(
          node.args.length === node.implicit.length &&
            node.args.length === node.argumentTypes.length &&
            node.implicit.every((flag) => typeof flag === 'boolean'),
          'inconsistent argument metadata'
        );
        for (const arg of node.args) expression(arg, depth + 1);
        return;
      case 'lambda':
      case 'forall':
        shape(node, 'tag id name implicit hypothesis domain body');
        id(node.id);
        requireValue(!seen.has(node.id), 'duplicate binder ID');
        seen.add(node.id);
        text(node.name, true);
        requireValue(
          typeof node.implicit === 'boolean' && typeof node.hypothesis === 'boolean',
          'invalid binder flags'
        );
        expression(node.domain, depth + 1);
        scope.add(node.id);
        expression(node.body, depth + 1);
        scope.delete(node.id);
        return;
      default:
        throw new TypeError('Invalid Lean expression tag');
    }
  }

  function declaration(value: unknown): asserts value is LeanDeclaration {
    record(value);
    shape(
      value,
      'name kind module doc position isInstance computability type equations equationReason fields constructors axioms dependencies status'
    );
    text(value.name);
    requireValue(!names.has(value.name), 'duplicate declaration name');
    names.add(value.name);
    member(value.kind, ['theorem', 'def', 'opaque', 'structure', 'inductive', 'other']);
    member(value.computability, ['computable', 'noncomputable', 'partial', 'opaque', 'unknown']);
    member(value.status, ['unchecked', 'unproved', 'unverified']);
    if (value.module !== null) text(value.module);
    if (value.doc !== null) text(value.doc, true);
    if (value.position !== null) {
      record(value.position);
      shape(value.position, 'line column');
      id(value.position.line);
      id(value.position.column);
    }
    requireValue(typeof value.isInstance === 'boolean', 'invalid instance flag');
    strings(value.fields);
    strings(value.constructors);
    strings(value.dependencies);
    strings(value.axioms);
    expression(value.type);
    if (value.equations === null) {
      text(value.equationReason);
    } else {
      list(value.equations);
      requireValue(
        value.equationReason === null &&
          value.kind !== 'opaque' &&
          value.computability !== 'opaque' &&
          value.computability !== 'partial',
        'unexpected equations'
      );
      for (const equation of value.equations) expression(equation);
    }
    const unknown = value.axioms.some(
      (a) => !['propext', 'Classical.choice', 'Quot.sound'].includes(a)
    );
    if (unknown) {
      requireValue(options.inspect === true, 'unapproved axiom');
      value.status = value.axioms.includes('sorryAx') ? 'unproved' : 'unverified';
    }
  }
  const declarations: LeanDeclaration[] = [];
  for (const item of input.declarations) {
    declaration(item);
    declarations.push(item);
  }
  return { schemaVersion: 1, leanVersion: input.leanVersion, declarations };
}

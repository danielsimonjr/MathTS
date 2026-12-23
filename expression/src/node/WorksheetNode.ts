/**
 * The node of the worksheet syntax: programs, loops, range variables, element definitions, global
 * definitions, symbolic evaluation and prime notation. `parse(text, { worksheet: true })` builds
 * it; the default grammar never does.
 *
 * One class carries every construct, told apart by `kind`, because they differ only in how their
 * children are written and run. `compiler/worksheet-nodes.ts` holds the evaluation rules.
 *
 * @packageDocumentation
 */

import { escapeMathML } from './serialization/mathml.js';
import { escapeLatex } from './serialization/latex.js';
import { compileWorksheetNode } from '../compiler/worksheet-nodes.js';
import { installObservedCompile } from '../sandbox/observe-promise.js';
import type { CompiledNode } from '../compiler/scope-types.js';
import {
  directiveArguments,
  type SymbolicDirective,
  type WorksheetNodeDetail,
  type WorksheetNodeKind,
  type WorksheetNodeShape,
} from './worksheet-node-shape.js';
import { jsonTagged } from '@danielsimonjr/mathts-core/internal';
import { mapChildArray, type MathNode, type StringOptions } from './Node.js';

/** How the text of a node is assembled: plain text, or LaTeX. */
interface Style {
  child(node: MathNode): string;
  word(text: string): string;
  name(text: string): string;
  range: string;
  define: string;
  arrow: string;
  member: string;
  prime: string;
  open: string;
  close: string;
  separator: string;
}

/** Write a node in one style. */
function render(node: WorksheetNodeShape, style: Style): string {
  const { args } = node;
  const at = (i: number): string => style.child(args[i] as MathNode);
  const name = style.name(node.name ?? '');
  const body = (): string =>
    args.length === 0
      ? `${style.open}${style.close}`
      : `${style.open} ${args.map(style.child).join(style.separator)} ${style.close}`;
  switch (node.kind) {
    case 'program':
      return `${style.word('program')} ${body()}`;
    case 'block':
      return body();
    case 'if':
      return (
        `${style.word('if')} ${at(0)} ${at(1)}` +
        (args.length > 2 ? ` ${style.word('else')} ${at(2)}` : '')
      );
    case 'for':
      return `${style.word('for')} ${name} ${style.member} ${at(0)} ${at(1)}`;
    case 'while':
      return `${style.word('while')} ${at(0)} ${at(1)}`;
    case 'break':
    case 'continue':
      return style.word(node.kind);
    case 'return':
      return args.length > 0 ? `${style.word('return')} ${at(0)}` : style.word('return');
    case 'try':
      return `${style.word('try')} ${at(0)} ${style.word('on error')} ${at(1)}`;
    case 'range':
      return args.length > 2
        ? `${at(0)}, ${at(1)}${style.range}${at(2)}`
        : `${at(0)}${style.range}${at(1)}`;
    case 'element':
      return `${name}${at(0)} ${style.define} ${at(1)}`;
    case 'global':
      return `${style.word('global')} ${at(0)}`;
    case 'symbolic':
      return (
        `${at(0)} ${style.arrow}` +
        directiveArguments(node)
          .map(
            ({ name: step, args: values }, i) =>
              (i > 0 ? ` ${style.arrow}` : '') +
              ` ${style.word(step)}` +
              (values.length > 0 ? `(${values.map(style.child).join(', ')})` : '')
          )
          .join('')
      );
    case 'prime':
      return `${name}${style.prime.repeat(node.order ?? 1)}(${args.map(style.child).join(', ')})`;
  }
}

const TEXT: Style = {
  child: (node) => node.toString(),
  word: (text) => text,
  name: (text) => text,
  range: '..',
  define: ':=',
  arrow: '→',
  member: '∈',
  prime: "'",
  open: '{',
  close: '}',
  separator: '; ',
};

const TEX: Style = {
  child: (node) => node.toTex(),
  word: (text) => `\\mathbf{${text.replace(' ', '\\ ')}}`,
  name: (text) => `\\mathrm{${escapeLatex(text)}}`,
  range: '\\ldots ',
  define: ':=',
  arrow: '\\rightarrow',
  member: '\\in',
  prime: "'",
  open: '\\left\\{',
  close: '\\right\\}',
  separator: ';\\ ',
};

/** The static side of the node class that {@link worksheetNodeFor} returns. */
export type WorksheetNodeClass = new (
  kind: WorksheetNodeKind,
  args: readonly MathNode[],
  detail?: WorksheetNodeDetail
) => MathNode & WorksheetNodeShape;

const classes = /* @__PURE__ */ new WeakMap<object, WorksheetNodeClass>();

/**
 * The worksheet node class over one `Node` base class. A host that builds its own node classes
 * gets a class with the same `Node` in its prototype chain, one per base.
 *
 * @param Node - The base class of the other nodes of the tree
 */
export function worksheetNodeFor(Node: new () => MathNode): WorksheetNodeClass {
  const known = classes.get(Node);
  if (known !== undefined) return known;

  class WorksheetNode extends Node implements WorksheetNodeShape {
    readonly kind: WorksheetNodeKind;
    readonly args: readonly MathNode[];
    readonly name?: string;
    readonly order?: number;
    readonly directives?: readonly SymbolicDirective[];

    constructor(
      kind: WorksheetNodeKind,
      args: readonly MathNode[],
      detail: WorksheetNodeDetail = {}
    ) {
      super();
      this.kind = kind;
      this.args = args;
      if (detail.name !== undefined) this.name = detail.name;
      if (detail.order !== undefined) this.order = detail.order;
      if (detail.directives !== undefined) this.directives = detail.directives;
    }

    override get type(): string {
      return 'WorksheetNode';
    }

    get isWorksheetNode(): true {
      return true;
    }

    override _compile(
      math: Record<string, unknown>,
      argNames: Record<string, boolean>
    ): CompiledNode {
      return compileWorksheetNode(
        this,
        math,
        argNames,
        (child, names) => child._compile(math, names) as CompiledNode
      );
    }

    override forEach(callback: (child: MathNode, path: string, parent: MathNode) => void): void {
      this.args.forEach((child, i) => callback(child, `args[${i}]`, this));
    }

    override map(
      callback: (child: MathNode, path: string, parent: MathNode) => MathNode
    ): MathNode {
      return new WorksheetNode(this.kind, mapChildArray(this, this.args, 'args', callback), this);
    }

    override clone(): MathNode {
      return new WorksheetNode(this.kind, this.args.slice(), this);
    }

    override _toString(options?: StringOptions): string {
      return render(this, { ...TEXT, child: (node) => node.toString(options) });
    }

    override _toHTML(): string {
      return `<span class="math-worksheet math-worksheet-${this.kind}">${escapeMathML(
        this._toString()
      )}</span>`;
    }

    override _toTex(options?: StringOptions): string {
      return render(this, { ...TEX, child: (node) => node.toTex(options) });
    }

    override toJSON(): Record<string, unknown> {
      return jsonTagged('WorksheetNode', {
        kind: this.kind,
        args: this.args,
        ...(this.name === undefined ? {} : { name: this.name }),
        ...(this.order === undefined ? {} : { order: this.order }),
        ...(this.directives === undefined ? {} : { directives: this.directives }),
      });
    }
  }
  installObservedCompile(WorksheetNode);
  classes.set(Node, WorksheetNode);
  return WorksheetNode;
}

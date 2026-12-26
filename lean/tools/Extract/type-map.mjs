import { lstatSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { parseLeanExtraction } from '../../src/read/schema.ts';

function requireShape(ok, message) {
  if (!ok) throw new TypeError('Unsupported Lean type map: ' + message);
}

function literal(e) {
  requireShape(
    e.tag === 'app' &&
      e.name === 'OfNat.ofNat' &&
      e.resultType === 'Nat' &&
      e.implicit.join() === 'true,false,true',
    'expected a Nat literal'
  );
  const [t, n, i] = e.args;
  requireShape(
    t.tag === 'const' &&
      t.name === 'Nat' &&
      n.tag === 'nat' &&
      n.value.length <= 80 &&
      i.tag === 'app' &&
      i.name === 'instOfNatNat' &&
      i.implicit.join() === 'false' &&
      i.args[0].tag === 'nat' &&
      i.args[0].value === n.value &&
      i.resultType === 'OfNat Nat ' + n.value &&
      e.argumentTypes.join() === 'Type,Nat,' + i.resultType &&
      i.argumentTypes[0] === 'Nat',
    'invalid Nat instance'
  );
  return BigInt(n.value);
}

function subtype([t, p]) {
  requireShape(
    t.tag === 'const' &&
      t.name === 'Nat' &&
      p.tag === 'lambda' &&
      !p.implicit &&
      !p.hypothesis &&
      p.domain.tag === 'const' &&
      p.domain.name === 'Nat',
    'expected a Nat subtype'
  );
  const b = p.body;
  requireShape(
    b.tag === 'app' &&
      b.name === 'LT.lt' &&
      b.resultType === 'Prop' &&
      b.implicit.join() === 'true,true,false,false' &&
      b.argumentTypes.join() === 'Type,LT Nat,Nat,Nat' &&
      b.args[0].tag === 'const' &&
      b.args[0].name === 'Nat' &&
      b.args[1].tag === 'const' &&
      b.args[1].name === 'instLTNat' &&
      b.args[2].tag === 'var' &&
      b.args[2].id === p.id,
    'expected a strict upper bound'
  );
  return literal(b.args[3]);
}

function label(s) {
  requireShape(
    /^[A-Za-z_][A-Za-z_0-9]{0,63}$/.test(s) &&
      !['__proto__', 'constructor', 'prototype'].includes(s),
    'unsafe field or constructor'
  );
  return s;
}

function comment(s) {
  requireShape(
    typeof s === 'string' && s.length > 0 && s.length <= 512,
    'missing or oversized provenance'
  );
  return s.replace(/[^a-zA-Z0-9/:._+ @-]/g, '?');
}

function tuple(parts) {
  return [
    'readonly [' + parts.map(([t]) => t).join(',') + ']',
    'tuple([' + parts.map(([, g]) => g).join(',') + '])',
  ];
}

const runtime = `
import {Fraction} from '@danielsimonjr/mathts-core'
type Guard=(value:unknown,budget:{left:number})=>boolean
function accept(g:Guard,x:unknown){return g(x,{left:4096})}
const missing=Symbol()
function field(x:object,k:string|number):unknown {
  const d=Object.getOwnPropertyDescriptor(x,k)
  return d && 'value' in d ? d.value : missing
}
function tuple(gs:Guard[]):Guard {
  return (x,b)=>Array.isArray(x)&&x.length===gs.length&&gs.every((g,i)=>--b.left>=0&&g(field(x,i),b))
}
function sequence(g:Guard):Guard {
  return (x,b)=>{
    if(!Array.isArray(x)||x.length>b.left)return false
    for(let i=0;i<x.length;i++)if(--b.left<0||!g(field(x,i),b))return false
    return true
  }
}
function record(fields:Record<string,Guard>):Guard {
  return (x,b)=>typeof x==='object'&&x!==null&&!Array.isArray(x)&&
    Object.keys(fields).every(k=>--b.left>=0&&fields[k](field(x,k),b))
}
function variant(tag:string,args:Guard[]):Guard {
  return record({tag:x=>x===tag,args:tuple(args)})
}
function either(gs:Guard[]):Guard { return (x,b)=>gs.some(g=>g(x,b)) }
function interval(lo:bigint,hi:bigint):Guard {return x=>typeof x==='bigint'&&lo<=x&&x<hi}
const nat:Guard=x=>typeof x==='bigint'&&x>=0n
const integer:Guard=x=>typeof x==='bigint'
const bool:Guard=x=>typeof x==='boolean'
const rat:Guard=x=>x instanceof Fraction&&typeof field(x,'numerator')==='bigint'&&typeof field(x,'denominator')==='bigint'&&x.denominator>0n
const text:Guard=x=>typeof x==='string'&&x.length<=65536&&!/[\\uD800-\\uDFFF]/u.test(x)
const char:Guard=(x,b)=>typeof x==='string'&&x.length<=2&&text(x,b)&&[...x].length===1
`;

/** Emit reviewable data types and validators only. A signature never supplies a Lean body. */
export function reviewTypes(json, selected, { repository, commit, license }) {
  const { declarations, leanVersion } = parseLeanExtraction(json);
  requireShape(
    leanVersion === '4.37.1' &&
      Array.isArray(selected) &&
      selected.length > 0 &&
      selected.length <= 64 &&
      new Set(selected).size === selected.length,
    'version or selection'
  );
  const byName = new Map(declarations.map((d) => [d.name, d]));
  const active = new Set(),
    complete = new Map(),
    lines = [];
  let work = 0;
  function declaration(name) {
    const d = byName.get(name);
    requireShape(
      d?.status === 'unchecked' && !d.isInstance,
      'missing or untrusted declaration ' + name
    );
    return d;
  }
  function signature(d) {
    const params = [];
    let e = d.type;
    while (e.tag === 'forall') {
      requireShape(
        !e.implicit && !e.hypothesis && params.length < 32,
        'implicit, guarded or long telescope'
      );
      params.push([e.name, map(e.domain)]);
      e = e.body;
    }
    return { params, result: e };
  }
  function emit(id, [type, guard], isInterface = false) {
    lines.push(
      isInterface ? 'export interface ' + id + type : 'export type ' + id + '=' + type,
      'const g' + id + ':Guard=' + guard,
      'export function is' + id + '(x:unknown):x is ' + id + ' {return accept(g' + id + ',x)}'
    );
  }
  function named(d) {
    if (complete.has(d.name)) return complete.get(d.name);
    requireShape(!active.has(d.name) && active.size < 12, 'recursive or deeply nested data');
    requireShape(
      ['structure', 'inductive'].includes(d.kind) &&
        d.type.tag === 'unsupported' &&
        d.type.text === 'Type' &&
        d.constructors.length > 0 &&
        d.constructors.length <= 32,
      'expected a closed data declaration ' + d.name
    );
    active.add(d.name);
    const structure = d.kind === 'structure';
    const tags = new Set();
    const ctors = d.constructors.map((name) => {
      const c = declaration(name);
      requireShape(c.kind === 'other' && name.startsWith(d.name + '.'), 'invalid constructor');
      const tag = label(name.slice(d.name.length + 1));
      requireShape(!tags.has(tag), 'duplicate constructor');
      tags.add(tag);
      const { params, result } = signature(c);
      requireShape(result.tag === 'const' && result.name === d.name, 'constructor result');
      if (structure) {
        requireShape(
          d.constructors.length === 1 &&
            params.length === d.fields.length &&
            new Set(d.fields).size === params.length &&
            params.every(([k], i) => label(k) === d.fields[i]),
          'structure fields'
        );
        return [
          '{' + params.map(([k, [t]]) => 'readonly ' + k + ':' + t).join(';') + '}',
          'record({' + params.map(([k, [, g]]) => k + ':' + g).join(',') + '})',
        ];
      }
      const parts = params.map(([, p]) => p);
      return [
        '{readonly tag:"' + tag + '";readonly args:' + tuple(parts)[0] + '}',
        'variant("' + tag + '",[' + parts.map(([, g]) => g).join(',') + '])',
      ];
    });
    active.delete(d.name);
    const id = 'Data' + complete.size;
    lines.push('// Lean name: ' + comment(d.name));
    emit(
      id,
      structure
        ? ctors[0]
        : [ctors.map(([t]) => t).join('|'), 'either([' + ctors.map(([, g]) => g).join(',') + '])'],
      structure
    );
    const pair = [id, 'g' + id];
    complete.set(d.name, pair);
    return pair;
  }
  function map(e) {
    requireShape(++work <= 512, 'type budget');
    if (e.tag === 'const') {
      const simple = new Map([
        ['Nat', ['bigint', 'nat']],
        ['Int', ['bigint', 'integer']],
        ['Bool', ['boolean', 'bool']],
        ['Rat', ['Fraction', 'rat']],
        ['String', ['string', 'text']],
        ['Char', ['string', 'char']],
      ]);
      if (simple.has(e.name)) return simple.get(e.name);
      const width = /^(U?)Int(8|16|32|64)$/.exec(e.name);
      if (width) {
        const bound = 1n << (BigInt(width[2]) - (width[1] ? 0n : 1n));
        return ['bigint', 'interval(' + (width[1] ? 0n : -bound) + 'n,' + bound + 'n)'];
      }
      return named(declaration(e.name));
    }
    requireShape(e.tag === 'app' && e.resultType === 'Type', 'expected a closed data type');
    if (e.name === 'Subtype') {
      requireShape(
        e.implicit.join() === 'true,false' && e.argumentTypes.join() === 'Type,Nat → Prop',
        'unsupported subtype'
      );
      return ['bigint', 'interval(0n,' + subtype(e.args) + 'n)'];
    }
    requireShape(!e.implicit.some(Boolean), 'implicit type argument');
    if (e.name === 'Fin' || e.name === 'BitVec') {
      requireShape(e.argumentTypes.join() === 'Nat', 'expected Nat bound');
      const n = literal(e.args[0]);
      requireShape(e.name === 'Fin' || n <= 256n, 'BitVec exceeds 256 bits');
      return ['bigint', 'interval(0n,' + (e.name === 'Fin' ? n : 1n << n) + 'n)'];
    }
    if (e.name === 'Prod' && e.args.length === 2 && e.argumentTypes.join() === 'Type,Type')
      return tuple(e.args.map(map));
    requireShape(
      ['Option', 'List', 'Array'].includes(e.name) && e.argumentTypes.join() === 'Type',
      'unknown type ' + e.name
    );
    const [t, g] = map(e.args[0]);
    return e.name === 'Option'
      ? ['readonly []|readonly [' + t + ']', 'either([tuple([]),tuple([' + g + '])])']
      : ['ReadonlyArray<' + t + '>', 'sequence(' + g + ')'];
  }
  selected.forEach((name, index) => {
    const d = declaration(name);
    if (['structure', 'inductive'].includes(d.kind)) {
      named(d);
      return;
    }
    requireShape(['def', 'opaque'].includes(d.kind), 'expected data or a signature');
    const { params, result } = signature(d);
    const value = map(result);
    lines.push('// Lean name: ' + comment(name) + ' (signature only)');
    if (params.length) emit('Args' + index, tuple(params.map(([, p]) => p)));
    emit('Result' + index, value);
  });
  return [
    '// Type review only. No Lean function bodies or proofs.',
    '// Repository: ' + comment(repository),
    '// Commit: ' + comment(commit),
    '// License: ' + comment(license),
    '// Extraction axioms: ' +
      ([...new Set(declarations.flatMap((d) => d.axioms))].join(', ') || 'none'),
    runtime,
    ...lines,
    '',
  ].join('\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({
    options: Object.fromEntries(
      ['input', 'decl', 'repository', 'commit', 'license'].map((k) => [k, { type: 'string' }])
    ),
  });
  const stat = lstatSync(values.input);
  requireShape(
    stat.isFile() && stat.size <= 2 * 1024 * 1024,
    'expected a regular extraction file up to 2 MiB'
  );
  process.stdout.write(
    reviewTypes(readFileSync(values.input, 'utf8'), values.decl.split(','), values)
  );
}

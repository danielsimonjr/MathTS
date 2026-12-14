/**
 * The 23 public type names mathjs 15.3.0 exports from `types/index.d.ts`
 * (`absentTs2614` in the 2026-12-08 baseline). `tsc -p compat/tsconfig.test.json`
 * is what locks them: each name is imported as a type from the compat entry.
 */
import { describe, expect, it } from 'vitest';
import type { MathJsInstance } from '../../../src/instance/instance-core.js';
import type {
  BaseUnit,
  CreateUnitOptions,
  Distribution,
  FactoryFunction,
  FactoryFunctionMap,
  FormatOptions,
  FractionDefinition,
  ImportObject,
  ImportOptions,
  MathExpression,
  MathJSON,
  MathJsChain,
  MathJsFunctionName,
  MathJsStatic,
  MatrixCtor,
  NoLiteralType,
  NodeCtor,
  ParseOptions,
  SimplifyOptions,
  UnitComponent,
  UnitCtor,
  UnitDefinition,
  UnitStatic,
  UnitSystemName,
} from '../../../src/index.js';

type PublicTypeName =
  | BaseUnit
  | CreateUnitOptions
  | Distribution
  | FactoryFunction
  | FactoryFunctionMap
  | FormatOptions
  | FractionDefinition
  | ImportObject
  | ImportOptions
  | MathExpression
  | MathJSON
  | MathJsChain
  | MathJsStatic
  | MatrixCtor
  | NoLiteralType<1>
  | NodeCtor
  | ParseOptions
  | SimplifyOptions
  | UnitComponent
  | UnitCtor
  | UnitDefinition
  | UnitStatic
  | UnitSystemName;

/** Augmenting the interface must stay legal. An alias of it would not be. */
interface AugmentedInstance extends MathJsInstance {
  extra?: boolean;
}

type StaticMatchesInstance = MathJsStatic extends MathJsInstance
  ? MathJsInstance extends MathJsStatic
    ? true
    : false
  : false;

describe('public type names (Refs #2484)', () => {
  it('imports the 23 absentTs2614 names as types', () => {
    const sample: PublicTypeName | null = null;
    const widened: NoLiteralType<1> = 1;
    const literalText: NoLiteralType<'cm'> = 'cm';
    const systems: UnitSystemName[] = ['si', 'cgs', 'us', 'auto'];
    const same: StaticMatchesInstance = true;
    const augmented: AugmentedInstance['extra'] = true;
    const functionName: MathJsFunctionName = 'add';
    expect(sample).toBeNull();
    expect(widened).toBe(1);
    expect(literalText).toBe('cm');
    expect(systems).toHaveLength(4);
    expect(same).toBe(true);
    expect(augmented).toBe(true);
    expect(functionName).toBe('add');
  });
});

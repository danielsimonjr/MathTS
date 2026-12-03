import { DenseMatrix as NativeDenseMatrix } from '@danielsimonjr/mathts-matrix';
import { NEW_OPERATOR_MESSAGE } from './constructors-without-new.js';
import { instanceSymbols } from './instance-symbols.js';

type CompatDenseResult = InstanceType<typeof instanceSymbols.DenseMatrix>;

type DenseStorage = { data: unknown[]; size: number[]; datatype?: string };
type NativeDenseArgs = ConstructorParameters<typeof NativeDenseMatrix>;

/** The MathJS constructor input and MathTS dimension overload. */
export type NamedDenseMatrix = Pick<typeof NativeDenseMatrix, keyof typeof NativeDenseMatrix> & {
  fromJSON(json: DenseStorage & { mathjs?: 'DenseMatrix' }): CompatDenseResult;
  new (
    data?: unknown[] | CompatDenseResult | NativeDenseMatrix | DenseStorage | null,
    datatype?: string
  ): CompatDenseResult;
  new (
    rows: number,
    cols: number,
    data?: NativeDenseArgs[2],
    view?: NativeDenseArgs[3]
  ): NativeDenseMatrix;
};

/** Use the instance matrix model for the MathJS constructor signature. */
export function createNamedDenseMatrix(): NamedDenseMatrix {
  const CompatDense = instanceSymbols.DenseMatrix;
  const fromJSON = (json: DenseStorage | Parameters<typeof NativeDenseMatrix.fromJSON>[0]) =>
    'mathts' in json && json.mathts === 'DenseMatrix'
      ? NativeDenseMatrix.fromJSON(json)
      : Reflect.construct(CompatDense, [json]);
  const named: typeof NativeDenseMatrix = new Proxy(NativeDenseMatrix, {
    construct(target, args: unknown[], newTarget) {
      if (newTarget !== named || typeof args[1] === 'number') {
        return Reflect.construct(target, args, newTarget);
      }
      const [data, datatype] = args;
      return Reflect.construct(CompatDense, [data || undefined, datatype]);
    },
    apply() {
      throw new SyntaxError(NEW_OPERATOR_MESSAGE);
    },
    getOwnPropertyDescriptor(target, key) {
      const descriptor = Reflect.getOwnPropertyDescriptor(target, key);
      return key === 'length' && descriptor?.configurable
        ? { ...descriptor, value: 2 }
        : descriptor;
    },
    get(target, key, receiver) {
      if (key === 'length' && Reflect.getOwnPropertyDescriptor(target, key)?.configurable) return 2;
      if (key === 'fromJSON') return fromJSON;
      if (key === Symbol.hasInstance) {
        return function (this: unknown, value: unknown): boolean {
          return (
            Reflect.apply(Function.prototype[Symbol.hasInstance], this, [value]) ||
            (this === named && value instanceof CompatDense)
          );
        };
      }
      return Reflect.get(target, key, receiver);
    },
  });
  return named as NamedDenseMatrix;
}

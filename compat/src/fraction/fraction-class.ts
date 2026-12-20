/**
 * mathjs 15.3.0 `Fraction` type: the fraction.js class with mathjs metadata (#1779).
 *
 * mathjs does not use a custom rational type at runtime; it re-exports fraction.js
 * and patches the prototype with `type`, `isFraction`, `toJSON`, and `fromJSON`. The
 * compat instance exposes the same surface so public unit tests that compare `s`,
 * `n`, and `d` and decimal `toString()` output pass unchanged.
 */
import FractionJS from 'fraction.js';

/** fraction.js instance with mathjs 15.3.0 prototype fields (`type`, `toJSON`, bigint accessors). */
export type CompatFractionValue = InstanceType<typeof FractionJS> & {
  readonly type: 'Fraction';
  readonly isFraction: true;
  readonly numerator: bigint;
  readonly denominator: bigint;
  toJSON(): { mathjs: 'Fraction'; n: string; d: string };
};

/** Constructor for mathjs-shaped fraction.js values (`fromJSON`, installed prototype). */
export type CompatFractionConstructor = {
  new (...args: ConstructorParameters<typeof FractionJS>): CompatFractionValue;
  new (json: { n: string | number | bigint; d: string | number | bigint }): CompatFractionValue;
  fromJSON(json: { n: string | number | bigint; d: string | number | bigint }): CompatFractionValue;
} & typeof FractionJS;

const proto = FractionJS.prototype as CompatFractionValue;

let installed = false;

/** Install mathjs 15.3.0 prototype tags on the bundled fraction.js class (idempotent). */
export function installCompatFractionClass(): CompatFractionConstructor {
  if (installed) {
    return FractionJS as CompatFractionConstructor;
  }
  installed = true;

  Object.defineProperty(FractionJS, 'name', { value: 'Fraction' });
  proto.constructor = FractionJS;
  Object.defineProperty(proto, 'type', {
    value: 'Fraction',
    enumerable: true,
    writable: true,
    configurable: true,
  });
  Object.defineProperty(proto, 'isFraction', {
    value: true,
    enumerable: true,
    writable: true,
    configurable: true,
  });
  // The brand is a symbol, so it is not a string own name. `numerator` stays
  // absent: fraction.js instances expose `s`, `n`, and `d`.
  Object.defineProperty(proto, Symbol.for('mathts.core.Fraction'), {
    value: true,
    configurable: true,
  });
  proto.toJSON = function (this: CompatFractionValue): {
    mathjs: 'Fraction';
    n: string;
    d: string;
  } {
    return {
      mathjs: 'Fraction',
      n: String(this.s * this.n),
      d: String(this.d),
    };
  };
  // MathTS typed matrix kernels call `.multiply` on Fraction; fraction.js exposes `.mul`.
  Object.defineProperty(proto, 'equals', {
    configurable: true,
    value: function (this: CompatFractionValue, y: unknown): boolean {
      try {
        return this.compare(y as ConstructorParameters<typeof FractionJS>[0]) === 0;
      } catch {
        const core = y as { numerator?: bigint; denominator?: bigint };
        if (core.numerator !== undefined && core.denominator !== undefined) {
          return this.compare(new compatFractionClass(core.numerator, core.denominator)) === 0;
        }
        return false;
      }
    },
  });
  const FractionClass = FractionJS as CompatFractionConstructor;
  FractionClass.fromJSON = function (json: {
    n: string | number | bigint;
    d: string | number | bigint;
  }) {
    return new FractionClass(json);
  };

  return FractionClass;
}

/** The fraction.js constructor after mathjs metadata is installed. */
export type compatFractionClass = InstanceType<typeof FractionJS>;
export const compatFractionClass = installCompatFractionClass();

/** True for mathjs-tagged fraction.js instances from this bundle. */
export function isCompatFractionValue(value: unknown): value is CompatFractionValue {
  if (value instanceof compatFractionClass) {
    return true;
  }
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as { isFraction?: boolean; s?: unknown; n?: unknown; d?: unknown };
  return (
    candidate.isFraction === true &&
    typeof candidate.s === 'bigint' &&
    typeof candidate.n === 'bigint' &&
    typeof candidate.d === 'bigint'
  );
}

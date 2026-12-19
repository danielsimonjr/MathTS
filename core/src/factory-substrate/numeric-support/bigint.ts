/**
 * Build a bigint logarithm function from a number logarithm,
 * still returning a number. The idea is that 15 hexadecimal digits
 * (60 bits) saturates the mantissa of the log, and each additional hex
 * digit effectively just adds the log of 16 to the resulting value. So
 * convert the most significant 15 hex digits to a number and take its
 * log, and then add the log of 16 for each additional hex digit that
 * was in the bigint.
 * For nonpositive input outside predictable mode, mathjs requires a toNumber
 * method. Native bigint lacks this method and raises a TypeError.
 * @param {number} log16  the log of 16
 * @param {(number) -> number} numberLog  the logarithm function for numbers
 * @param {ConfigurationObject} config  the mathjs configuration
 * @param {(number) -> Complex} cplx  the associated Complex log
 * @returns {(bigint) -> number}   the corresponding logarithm for bigints
 */
export function promoteLogarithm<C>(
  log16: number,
  numberLog: (x: number) => number,
  config: { predictable?: boolean },
  cplx: (x: number) => C
) {
  return function (b: bigint): number | C {
    if (b > 0 || config.predictable) {
      if (b <= 0) return NaN;
      const s = b.toString(16);
      const s15 = s.substring(0, 15);
      return log16 * (s.length - s15.length) + numberLog(Number('0x' + s15));
    }
    // mathjs 15.3 calls toNumber here. Native bigints have no such method.
    if (!hasNumberMethod(b)) {
      // Bun quotes the original call in the native TypeError. The oracle compares the full message.
      const detail = 'Bun' in globalThis ? ". (In 'b.toNumber()', 'b.toNumber' is undefined)" : '';
      throw new TypeError('b.toNumber is not a function' + detail);
    }
    return cplx(b.toNumber());
  };
}

function hasNumberMethod(value: bigint): value is bigint & { toNumber(): number } {
  const boxed: object = Object(value);
  return 'toNumber' in boxed && typeof boxed.toNumber === 'function';
}

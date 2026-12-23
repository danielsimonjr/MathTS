/**
 * Natural sort (Jim Palmer, MIT), inlined so a neutral esbuild bundle can
 * resolve it. The npm package only publishes a `main` field, which esbuild
 * ignores on `platform: 'neutral'`.
 *
 * `insensitive` matches the original `naturalSort.insensitive` flag.
 */

export interface NaturalSort {
  (a: unknown, b: unknown): number;
  insensitive?: boolean;
}

/** Strip only ASCII spaces (U+0020) from both ends, matching `/(^[ ]*|[ ]*$)/g`. */
function trimAsciiSpaces(value: string): string {
  const length = value.length;
  let start = 0;
  let end = length;
  while (start < end && value.charCodeAt(start) === 32) {
    start += 1;
  }
  while (end > start && value.charCodeAt(end - 1) === 32) {
    end -= 1;
  }
  return start === 0 && end === length ? value : value.slice(start, end);
}

export const naturalSort: NaturalSort = function naturalSort(a: unknown, b: unknown): number {
  const re = /(^([+-]?(?:0|[1-9]\d*)(?:\.\d*)?(?:[eE][+-]?\d+)?)?$|^0x[0-9a-f]+$|\d+)/gi;
  // Date-like prefix: same language as the original nested pattern, with each
  // alternative split so separators stay unambiguous.
  const dre =
    /(^(?:[\w ]{2,}|[\w ]+,[\w ]+|[\w ]+,[\w ]{2,},[\w ]+)\d:\d|^\d{1,4}[/\\-]\d{1,4}[/\\-]\d{1,4}|^\w+, \w+ \d+, \d{4})/;
  const hre = /^0x[0-9a-f]+$/i;
  const ore = /^0/;
  const i = (s: unknown): string =>
    (naturalSort as NaturalSort).insensitive ? String(s).toLowerCase() : String(s);
  const x = trimAsciiSpaces(i(a)) || '';
  const y = trimAsciiSpaces(i(b)) || '';
  const xN = x.replace(re, '\0$1\0').replace(/\0$/, '').replace(/^\0/, '').split('\0');
  const yN = y.replace(re, '\0$1\0').replace(/\0$/, '').replace(/^\0/, '').split('\0');
  const xMatch = x.match(hre);
  const yMatch = y.match(hre);
  const xD =
    (xMatch ? parseInt(xMatch[0], 16) : 0) || (xN.length !== 1 && x.match(dre) && Date.parse(x));
  const yD =
    (yMatch ? parseInt(yMatch[0], 16) : 0) || (xD && y.match(dre) && Date.parse(y)) || null;
  if (yD) {
    if ((xD || 0) < yD) return -1;
    if ((xD || 0) > yD) return 1;
  }
  for (let cLoc = 0, numS = Math.max(xN.length, yN.length); cLoc < numS; cLoc++) {
    let oFxNcL: number | string =
      (!(xN[cLoc] || '').match(ore) && parseFloat(xN[cLoc] || '')) || xN[cLoc] || 0;
    let oFyNcL: number | string =
      (!(yN[cLoc] || '').match(ore) && parseFloat(yN[cLoc] || '')) || yN[cLoc] || 0;
    if (isNaN(oFxNcL as number) !== isNaN(oFyNcL as number)) {
      return isNaN(oFxNcL as number) ? 1 : -1;
    }
    if (typeof oFxNcL !== typeof oFyNcL) {
      oFxNcL = String(oFxNcL);
      oFyNcL = String(oFyNcL);
    }
    if (oFxNcL < oFyNcL) return -1;
    if (oFxNcL > oFyNcL) return 1;
  }
  return 0;
};

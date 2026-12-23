/**
 * Child process for expression-promise.test.ts.
 * Imports the built functions package. Prints "alive" when a rejected
 * promise from evaluate does not end the process.
 */
import { evaluate } from '../../dist/index.js';

const mode = process.argv[2];

async function boom() {
  throw new Error('async rejection');
}

function ignore(result) {
  void result;
}

switch (mode) {
  case 'scope-promise': {
    try {
      evaluate('p', { p: Promise.reject(new Error('scope rejection')) });
    } catch {
      // safe policy refuses the promise
    }
    break;
  }
  case 'nested-promise': {
    try {
      evaluate('[p]', { p: Promise.reject(new Error('scope rejection')) });
    } catch {
      // safe policy refuses the promise
    }
    break;
  }
  case 'scope-call': {
    try {
      evaluate('f()', { f: boom });
    } catch {
      // safe policy refuses the promise
    }
    break;
  }
  case 'unsafe-call': {
    ignore(evaluate('f()', { f: boom }, { unsafe: true }));
    break;
  }
  case 'chi-square': {
    try {
      ignore(evaluate('chiSquareTest(1)'));
    } catch {
      // the call may throw; the process must stay up
    }
    break;
  }
  default:
    console.error('unknown mode', mode);
    process.exit(2);
}

await new Promise((resolve) => setTimeout(resolve, 80));
console.log('alive');

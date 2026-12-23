/**
 * Child process for promise-observe.test.ts.
 * Imports the built compat package. Prints "alive" when a rejected promise
 * from evaluate does not end the process.
 */
import { all, create } from '../../../dist/index.js';

const mode = process.argv[2];
const math = create(all);
if (typeof math.evaluateWithOptions !== 'function') {
  console.error('evaluateWithOptions missing');
  process.exit(2);
}

async function boom() {
  throw new Error('async rejection');
}

function ignore(result) {
  void result;
}

switch (mode) {
  case 'default-chi-square': {
    try {
      ignore(math.evaluate('chiSquareTest(1)'));
    } catch {
      // the call may throw; the process must stay up
    }
    break;
  }
  case 'default-nested': {
    try {
      ignore(math.evaluate('[chiSquareTest(1)]'));
    } catch {
      // nested result
    }
    break;
  }
  case 'default-scope-call': {
    try {
      ignore(math.evaluate('f()', { f: boom }));
    } catch {
      // scope function
    }
    break;
  }
  case 'safe-scope-call': {
    try {
      math.evaluateWithOptions('f()', { f: boom }, { safe: true });
    } catch {
      // safe policy refuses the promise
    }
    break;
  }
  default:
    console.error('unknown mode', mode);
    process.exit(2);
}

await new Promise((resolve) => setTimeout(resolve, 120));
console.log('alive');

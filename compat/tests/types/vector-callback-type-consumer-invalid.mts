// Negative type fixture (Refs #2691): each INVALID line is a chain call the public
// compat declarations reject. `vector-callback-type-consumer-2691.test.ts` compiles this file
// and checks that every INVALID line is reported.
import { all, chain, create } from '@danielsimonjr/mathts-compat';

const vectorSamples = [6, -2, 3];
const chainMath = create(all);
const vectorChain = chainMath.chain(vectorSamples).filter(/3/);
const matrixChain = chainMath.chain(chainMath.matrix([[1, 2]]));
void chain;

vectorChain.cbrt(); // INVALID: Cube roots require a scalar receiver.
matrixChain.cube(); // INVALID: Cubes require a scalar receiver.
matrixChain.exp(); // INVALID: Exponentials require a scalar receiver.
vectorChain.expm1(); // INVALID: Subtracting one from an exponential requires a scalar receiver.
chainMath.chain(3).ones(2, 'dense'); // INVALID: The scalar chain already supplies the dimension.
chainMath.chain(3).zeros(2, 'sparse'); // INVALID: The scalar chain already supplies the dimension.
chain(2).add(); // INVALID: A chain supplies only the first operand.
chainMath.chain(2).add(3).add(); // INVALID: A numeric sum still needs an operand for the next addition.

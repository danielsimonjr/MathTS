/** Standalone examples for the public symbolic regression classes. */
export const scalarExamples = {};
function example(name, caption, input, output) {
  scalarExamples['functions/' + name] = { caption, input, output };
}

example(
  'scalar',
  'Build the expression x + 2 as a tree and evaluate it at x = 3.',
  `import { evaluateScalar } from '@danielsimonjr/mathts-functions';

const tree = scalar.op('+', [scalar.symbol('x'), scalar.number(2)]);
console.log(evaluateScalar(tree, { x: 3 }));`,
  '5'
);

example(
  'AbstractExpressionSpec',
  'Use the common base class to collect the concrete expression formats supported by a search.',
  `import { StandardExpressionSpec, GraphExpressionSpec } from '@danielsimonjr/mathts-functions';

const specs = [new StandardExpressionSpec(), new GraphExpressionSpec()];
const supported = specs.filter(spec => spec instanceof AbstractExpressionSpec);
console.log(supported.map(spec => spec.kind).join(', '));`,
  'standard, graph'
);

example(
  'StandardExpressionSpec',
  'Render the single tree represented by a standard expression.',
  `import { scalar } from '@danielsimonjr/mathts-functions';

const tree = scalar.op('+', [scalar.symbol('x'), scalar.number(2)]);
console.log(StandardExpressionSpec.view(tree).toString());`,
  '(x + 2)'
);

example(
  'GraphExpressionSpec',
  'Give the search a larger relative weight for forming shared connections.',
  `import { createFormConnectionMutation } from '@danielsimonjr/mathts-functions';

const spec = new GraphExpressionSpec({ formConnection: createFormConnectionMutation(2) });
console.log(spec.formConnection.weight > spec.breakConnection.weight);`,
  'true'
);

example(
  'ComposableExpression',
  'Differentiate with respect to the first argument and evaluate at x = 4.',
  `const f = new ComposableExpression('x^2 + y', ['x', 'y']);
console.log(f.derivative(1).evaluate(4, 2));`,
  '8'
);

example(
  'TemplateExpressionSpec',
  'Infer the number of inputs to each component from the combination rule.',
  `const spec = new TemplateExpressionSpec({
  expressions: ['f', 'g'],
  variables: ['x', 'y'],
  combine: 'f(x, y) + g(y)',
});
console.log(spec.arity.f, spec.arity.g);`,
  '2 1'
);

example(
  'TemplateExpression',
  'Substitute a square into the template f(x) + 1 and evaluate two rows.',
  `import { TemplateExpressionSpec, ComposableExpression } from '@danielsimonjr/mathts-functions';

const spec = new TemplateExpressionSpec({
  expressions: ['f'],
  variables: ['x'],
  combine: 'f(x) + 1',
});
const f = new ComposableExpression('x^2', ['x']);
const model = new TemplateExpression(spec, { f });
console.log(model.evaluate({ x: [2, 3] }).join(', '));`,
  '5, 10'
);

example(
  'ScalarTypeSpec',
  'Define addition modulo seven and apply the registered operator.',
  `const mod7 = new ScalarTypeSpec({
  name: 'mod7',
  fromNumber: x => ((x % 7) + 7) % 7,
  operators: { '+': (a, b) => (a + b) % 7 },
  loss: (a, b) => (a === b ? 0 : 1),
  sample: rng => rng.nextInt(7),
  mutate: (x, rng) => (x + 1 + rng.nextInt(6)) % 7,
});
console.log(mod7.operator('+')(5, 4));`,
  '2'
);

const options = `{
  variables: ['x'],
  binaryOperators: ['+'],
  unaryOperators: [],
  seed: 7,
  maxEvaluations: 40,
  maxSize: 5,
}`;
example(
  'SymbolicRegressor',
  'Search for a rule that doubles the input, then predict a new row.',
  `const model = new SymbolicRegressor(${options});
await model.fit({ x: [1, 2, 3, 4] }, [2, 4, 6, 8]);
console.log(model.predict({ x: [5] })[0]);`,
  '10'
);

example(
  'MultitargetSymbolicRegressor',
  'Fit two outputs per row, the input and its double, with a fixed search seed.',
  `const model = new MultitargetSymbolicRegressor(${options});
await model.fit({ x: [1, 2, 3, 4] }, [[1, 2], [2, 4], [3, 6], [4, 8]]);
console.log(model.predict({ x: [5] })[0].join(', '));`,
  '5, 10'
);

example(
  'AbstractMutation',
  'Implement a mutation that replaces its input with a constant tree.',
  `import { scalar, evaluateScalar } from '@danielsimonjr/mathts-functions';

class ResetToZero extends AbstractMutation {
  name = 'reset';
  apply() { return scalar.number(0); }
}
console.log(evaluateScalar(new ResetToZero().apply()));`,
  '0'
);

example(
  'OperatorMutation',
  'Wrap a custom tree rewrite and set its relative sampling weight.',
  `import { scalar } from '@danielsimonjr/mathts-functions';

const twice = new OperatorMutation('double', tree =>
  scalar.op('*', [scalar.number(2), tree]), 0.5);
console.log(twice.name, twice.weight);`,
  'double 0.5'
);

example(
  'SimplifyMutation',
  'Fold the constants in a sum before the next search step.',
  `import { scalar, StandardExpressionSpec } from '@danielsimonjr/mathts-functions';

const sum = scalar.op('+', [scalar.number(2), scalar.number(3)]);
const simplified = new SimplifyMutation({ mode: 'constants' }).apply(sum);
console.log(StandardExpressionSpec.view(simplified).toString());`,
  '5'
);

example(
  'ConstantMutation',
  'Turn off sign changes and give constant perturbations twice the default sampling weight.',
  `import { DEFAULT_MUTATION_WEIGHTS } from '@danielsimonjr/mathts-functions';

const mutation = new ConstantMutation({
  negateProbability: 0,
  weight: DEFAULT_MUTATION_WEIGHTS.mutateConstant * 2,
});
console.log(mutation.weight);`,
  '0.0692'
);

example(
  'OptimizeMutation',
  'Check whether the search passes the entire candidate expression to the refitting step.',
  'console.log(new OptimizeMutation().wholeGenotype);',
  'true'
);

example(
  'BacksolveMutation',
  'Limit a backsolve to four terms and give it half the relative weight of a unit-weight mutation.',
  `const step = new BacksolveMutation({ maxTerms: 4, weight: 0.5 });
console.log(step.name, step.weight);`,
  'backsolve 0.5'
);

example(
  'DEFAULT_MUTATION_WEIGHTS',
  'Disable tree rotation in a local copy while retaining the default add-node weight.',
  `const weights = { ...DEFAULT_MUTATION_WEIGHTS, rotateTree: 0 };
console.log(weights.addNode);`,
  '2.47'
);

example(
  'MUTATE_CONSTANT_NEGATE_PROBABILITY',
  'Convert the probability of flipping the sign of a constant to a percentage.',
  "console.log((100 * MUTATE_CONSTANT_NEGATE_PROBABILITY).toFixed(3) + '%');",
  '0.743%'
);

example(
  'AbstractPlugin',
  'Implement a plugin that counts calls to the end-of-generation hook.',
  `class GenerationCounter extends AbstractPlugin {
  name = 'counter';
  count = 0;
  onGenerationEnd() { this.count++; }
}
const observer = new GenerationCounter();
observer.onGenerationEnd();
console.log(observer.count);`,
  '1'
);

example(
  'AdaptiveMutationWeightsPlugin',
  'Use loss as the success criterion and give the newest success rate a ten percent weight.',
  `const plugin = new AdaptiveMutationWeightsPlugin({ reward: 'loss', smoothing: 0.1 });
console.log(plugin.reward, plugin.smoothing);`,
  'loss 0.1'
);
example(
  'AdaptiveParsimonyPlugin',
  'Apply complexity pressure during selection while leaving mutation acceptance unchanged.',
  `const plugin = new AdaptiveParsimonyPlugin({ tournament: true, mutationAcceptance: false });
console.log(plugin.tournament, plugin.mutationAcceptance);`,
  'true false'
);
example(
  'MutationBurstPlugin',
  'Allow three attempts on a parent but stop after the first accepted mutation.',
  `const plugin = new MutationBurstPlugin({ retryAttempts: 3, compoundProbability: 0 });
console.log(plugin.retryAttempts, plugin.compoundProbability);`,
  '3 0'
);
example(
  'SimulatedAnnealingPlugin',
  'Inspect the perturbation scale halfway through five annealing cycles.',
  `const hooks = new SimulatedAnnealingPlugin().createHooks();
hooks.onCycleStart?.(2, 5);
console.log(hooks.constantScale?.());`,
  '0.5'
);

const event = `{
  step: 0, generation: 0, evaluations: 20, loss: 0.25, bestComplexity: 3,
  paretoFrontSize: 2, temperature: 1, timestampMs: 1000,
}`;
example(
  'StructuredLoggerSpec',
  'Record a generation and read its best loss from the event log.',
  `const logger = new StructuredLoggerSpec();
logger.logScalar(${event});
console.log(logger.getEvents()[0].loss);`,
  '0.25'
);
example(
  'TensorBoardLoggerSpec',
  'Read the series of best losses from the in-memory TensorBoard log.',
  `const logger = new TensorBoardLoggerSpec();
logger.logScalar(${event});
console.log(logger.getScalars('loss/best')[0].value);`,
  '0.25'
);

const errors = [
  [
    'ScalarEvalError',
    'Evaluate a variable with no binding.',
    'evaluateScalar, scalar',
    "evaluateScalar(scalar.symbol('x'));",
    'Missing variable binding',
  ],
  [
    'ParetoFrontError',
    'Handle model selection when a search returned no candidates.',
    'selectFrontModel',
    'selectFrontModel([]);',
    'No candidates',
  ],
  [
    'NumericEquivalenceError',
    'Detect an omitted sampling interval for x.',
    'numericallyEquivalent, scalar',
    "const x = scalar.symbol('x');\n  numericallyEquivalent(x, x, { domain: {}, rng: createSeededRng(7) });",
    'Missing sampling interval',
  ],
];
for (const [name, caption, imports, call, output] of errors) {
  const rng =
    name === 'NumericEquivalenceError'
      ? "\nimport { createSeededRng } from '@danielsimonjr/mathts-core';"
      : '';
  example(
    name,
    caption,
    `import { ${imports} } from '@danielsimonjr/mathts-functions';${rng}

try {
  ${call}
} catch (error) {
  if (!(error instanceof ${name})) throw error;
  console.log('${output}');
}`,
    output
  );
}

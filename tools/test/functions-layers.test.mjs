import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  analyzeFunctionsLayers,
  compareAgainstBaseline,
  resolveInternalTarget,
} from './functions-layers.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SCRIPT_PATH = join(__dirname, 'functions-layers.mjs');

describe('functions-layers', () => {
  it('resolves relative internal targets to normalized .ts paths', () => {
    assert.equal(
      resolveInternalTarget('functions/src/typed/cas.ts', '../factories/evaluate.js'),
      'functions/src/factories/evaluate.ts'
    );
    assert.equal(
      resolveInternalTarget('functions/src/factories/scope.ts', '../typed/typed-bridge.js'),
      'functions/src/typed/typed-bridge.ts'
    );
  });

  it('detects direct non-barrel re-exports in functions/src/index.ts while allowing declared barrels', () => {
    const graph = {
      modules: {
        functions: {
          'functions/src/index.ts': {
            internalDependencies: [
              { file: './typed/index.js', imports: ['*'], reExport: true },
              { file: './typed/public-type-exports.js', imports: ['*'], reExport: true },
              { file: './factories/index.js', imports: ['*'], reExport: true },
              { file: './geometry/index.js', imports: ['*'], reExport: true },
              { file: './graph/index.js', imports: ['*'], reExport: true },
              { file: './ml/index.js', imports: ['*'], reExport: true },
              { file: './numbertheory/index.js', imports: ['*'], reExport: true },
              { file: './numeric/index.js', imports: ['*'], reExport: true },
              { file: './scalar/index.js', imports: ['*'], reExport: true },
              { file: './pde/index.js', imports: ['*'], reExport: true },
              { file: './special/index.js', imports: ['*'], reExport: true },
              { file: './statistics/index.js', imports: ['*'], reExport: true },
              { file: './support/index.js', imports: ['*'], reExport: true },
              { file: './typed/unit.js', imports: ['to', 'toBest'], reExport: true },
              { file: './numeric/fsolve.js', imports: ['fsolve'], reExport: true },
            ],
            workspaceDependencies: [
              { package: '@danielsimonjr/mathts-matrix', imports: ['svd'] },
              {
                package: '@danielsimonjr/mathts-core',
                subpath: 'internal',
                imports: ['isObjectWrappingMap'],
              },
            ],
          },
        },
      },
    };

    const result = analyzeFunctionsLayers(graph);
    assert.deepEqual(result.directIndexExports, [
      './numeric/fsolve.js',
      '@danielsimonjr/mathts-core/internal',
      '@danielsimonjr/mathts-matrix',
    ]);
  });

  it('permits the image package root, rejecting a local barrel and deep workspace imports', () => {
    const pkg = '@danielsimonjr/mathts-image';
    const index = {
      internalDependencies: [{ file: './image/index.js', imports: ['*'], reExport: true }],
      workspaceDependencies: [
        { package: pkg, imports: ['*'] },
        { package: pkg, subpath: 'internal', imports: ['*'] },
      ],
    };
    const graph = { modules: { functions: { 'functions/src/index.ts': index } } };
    assert.deepEqual(analyzeFunctionsLayers(graph).directIndexExports, [
      './image/index.js',
      `${pkg}/internal`,
    ]);
  });

  it('permits the signal domain entry only, rejecting the old local barrel and sibling entry points', () => {
    const pkg = '@danielsimonjr/mathts-signal';
    const index = {
      internalDependencies: [{ file: './signal/index.js', imports: ['*'], reExport: true }],
      workspaceDependencies: [
        { package: pkg, subpath: 'internal/domain', imports: ['butter'] },
        { package: pkg, subpath: 'internal/domain', imports: ['*'] },
        { package: pkg, subpath: 'internal', imports: ['interp1d'] },
        { package: pkg, imports: ['*'] },
      ],
    };
    const graph = { modules: { functions: { 'functions/src/index.ts': index } } };
    assert.deepEqual(analyzeFunctionsLayers(graph).directIndexExports, [
      './signal/index.js',
      pkg,
      `${pkg}/internal`,
    ]);
  });

  it('reports typed -> factories, factories -> typed (excluding registration hooks), shared -> layer, and domain -> factories', () => {
    const graph = {
      modules: {
        functions: {
          'functions/src/index.ts': {
            internalDependencies: [],
            workspaceDependencies: [],
          },
        },
        'functions/typed': {
          'functions/src/typed/cas.ts': {
            internalDependencies: [
              { file: '../factories/evaluate.js', imports: ['evaluate'] },
              { file: '../shared/scope.js', imports: ['factoryScope'] },
            ],
          },
        },
        'functions/factories': {
          'functions/src/factories/index.ts': {
            internalDependencies: [
              { file: '../typed/divide-inverse.js', imports: ['registerDivideInverse'] },
              { file: '../typed/collection-binary.js', imports: ['registerCollectionBinary'] },
              { file: '../typed/exact-reductions.js', imports: ['registerExactReductions'] },
              { file: '../typed/arithmetic.js', imports: ['add'] },
              { file: '../shared/scope.js', imports: ['factoryScope'] },
            ],
          },
        },
        'functions/shared': {
          'functions/src/shared/scope.ts': {
            internalDependencies: [
              { file: '../typed/typed-bridge.js', imports: ['init'] },
              { file: '../geometry/hull.js', imports: ['convexHull'] },
              { file: '../graph/optimization.js', imports: ['maxFlow'] },
              { file: '../ml/ols.js', imports: ['ols'] },
              { file: '../numbertheory/modular.js', imports: ['modPow'] },
              { file: '../numeric/fsolve.js', imports: ['fsolve'] },
              { file: '../scalar/scalar-eval.js', imports: ['scalar'] },
              { file: '../pde/pde-core/quadrature.js', imports: ['quadrature'] },
              { file: '../special/mathieu.js', imports: ['mathieuA'] },
            ],
          },
        },
        'functions/geometry': {
          'functions/src/geometry/curves.ts': {
            internalDependencies: [{ file: '../factories/index.js', imports: ['fft'] }],
          },
        },
        'functions/scalar': {
          'functions/src/scalar/scalar-eval.ts': {
            internalDependencies: [{ file: '../factories/index.js', imports: ['sin'] }],
          },
        },
        'functions/pde': {
          'functions/src/pde/pde-core/quadrature.ts': {
            internalDependencies: [{ file: '../../factories/index.js', imports: ['fft'] }],
          },
        },
        'functions/special': {
          'functions/src/special/mathieu.ts': {
            internalDependencies: [{ file: '../factories/index.js', imports: ['fft'] }],
          },
        },
        'functions/ml': {
          'functions/src/ml/ols.ts': {
            internalDependencies: [{ file: '../factories/index.js', imports: ['sin'] }],
          },
        },
        'functions/graph': {
          'functions/src/graph/optimization.ts': {
            internalDependencies: [{ file: '../factories/index.js', imports: ['sin'] }],
          },
        },
        'functions/numbertheory': {
          'functions/src/numbertheory/modular.ts': {
            internalDependencies: [{ file: '../factories/index.js', imports: ['sin'] }],
          },
        },
        'functions/numeric': {
          'functions/src/numeric/fsolve.ts': {
            internalDependencies: [{ file: '../factories/index.js', imports: ['sin'] }],
          },
        },
      },
    };

    const result = analyzeFunctionsLayers(graph);
    assert.deepEqual(result.typedImportsFactories, [
      'functions/src/typed/cas.ts -> functions/src/factories/evaluate.ts',
    ]);
    assert.deepEqual(result.factoriesImportsTyped, [
      'functions/src/factories/index.ts -> functions/src/typed/arithmetic.ts',
    ]);
    assert.deepEqual(result.sharedImportsLayer, [
      'functions/src/shared/scope.ts -> functions/src/geometry/hull.ts',
      'functions/src/shared/scope.ts -> functions/src/graph/optimization.ts',
      'functions/src/shared/scope.ts -> functions/src/ml/ols.ts',
      'functions/src/shared/scope.ts -> functions/src/numbertheory/modular.ts',
      'functions/src/shared/scope.ts -> functions/src/numeric/fsolve.ts',
      'functions/src/shared/scope.ts -> functions/src/pde/pde-core/quadrature.ts',
      'functions/src/shared/scope.ts -> functions/src/scalar/scalar-eval.ts',
      'functions/src/shared/scope.ts -> functions/src/special/mathieu.ts',
      'functions/src/shared/scope.ts -> functions/src/typed/typed-bridge.ts',
    ]);
    assert.deepEqual(result.nativeImportsFactories, [
      'functions/src/geometry/curves.ts -> functions/src/factories/index.ts',
      'functions/src/graph/optimization.ts -> functions/src/factories/index.ts',
      'functions/src/ml/ols.ts -> functions/src/factories/index.ts',
      'functions/src/numbertheory/modular.ts -> functions/src/factories/index.ts',
      'functions/src/numeric/fsolve.ts -> functions/src/factories/index.ts',
      'functions/src/pde/pde-core/quadrature.ts -> functions/src/factories/index.ts',
      'functions/src/scalar/scalar-eval.ts -> functions/src/factories/index.ts',
      'functions/src/special/mathieu.ts -> functions/src/factories/index.ts',
    ]);
  });

  it('compares current violations against a baseline and identifies added and resolved items', () => {
    const baseline = {
      directIndexExports: ['./a.js', './b.js'],
      typedImportsFactories: ['functions/src/typed/a.ts -> functions/src/factories/b.ts'],
      factoriesImportsTyped: [],
      sharedImportsLayer: [],
      nativeImportsFactories: [],
    };
    const current = {
      directIndexExports: ['./a.js', './c.js'],
      typedImportsFactories: [],
      factoriesImportsTyped: [],
      sharedImportsLayer: [],
      nativeImportsFactories: [],
    };

    const diff = compareAgainstBaseline(current, baseline);
    assert.equal(diff.totalAdded, 1);
    assert.equal(diff.totalResolved, 2);
    assert.deepEqual(diff.added.directIndexExports, ['./c.js']);
    assert.deepEqual(diff.resolved.directIndexExports, ['./b.js']);
    assert.deepEqual(diff.resolved.typedImportsFactories, [
      'functions/src/typed/a.ts -> functions/src/factories/b.ts',
    ]);
  });

  it('CLI passes in baseline mode with no new violations and fails in --enforce mode', () => {
    const dir = mkdtempSync(join(tmpdir(), 'functions-layers-test-'));
    try {
      const graphPath = join(dir, 'graph.json');
      const baselinePath = join(dir, 'baseline.json');

      writeFileSync(
        graphPath,
        JSON.stringify({
          modules: {
            functions: {
              'functions/src/index.ts': {
                internalDependencies: [],
                workspaceDependencies: [],
              },
            },
            'functions/typed': {
              'functions/src/typed/cas.ts': {
                internalDependencies: [{ file: '../factories/evaluate.js', imports: ['evaluate'] }],
              },
            },
          },
        })
      );

      execFileSync(
        process.execPath,
        [SCRIPT_PATH, '--graph', graphPath, '--baseline', baselinePath, '--write-baseline'],
        { encoding: 'utf8' }
      );

      const okOut = execFileSync(
        process.execPath,
        [SCRIPT_PATH, '--graph', graphPath, '--baseline', baselinePath],
        { encoding: 'utf8' }
      );
      assert.match(okOut, /baseline mode.*1 total violation/);

      assert.throws(() => {
        execFileSync(
          process.execPath,
          [SCRIPT_PATH, '--graph', graphPath, '--baseline', baselinePath, '--enforce'],
          { encoding: 'utf8', stdio: 'pipe' }
        );
      });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('flags non-tie-break re-exports from ./typed/unit.js (F2)', () => {
    const graph = {
      modules: {
        functions: {
          'functions/src/index.ts': {
            internalDependencies: [
              { file: './typed/unit.js', imports: ['to', 'toBest', 'createUnit'], reExport: true },
            ],
            workspaceDependencies: [],
          },
        },
      },
    };

    const result = analyzeFunctionsLayers(graph);
    assert.ok(
      result.directIndexExports.length > 0,
      'expected non-tie-break re-export from ./typed/unit.js to be reported as a directIndexExports violation'
    );
  });

  it('throws when functions/src/index.ts is missing from the dependency graph (F3)', () => {
    assert.throws(
      () => analyzeFunctionsLayers({ modules: {} }),
      /functions\/src\/index\.ts/,
      'expected analyzeFunctionsLayers to fail loudly when functions/src/index.ts is absent'
    );
  });
  it('reports layerImportsCas for non-cas modules importing cas/, but not the root barrel or cas itself', () => {
    const graph = {
      modules: {
        functions: {
          'functions/src/index.ts': {
            internalDependencies: [
              { file: '../../cas/src/domain/index.js', imports: ['*'], reExport: true },
            ],
          },
          'cas/src/domain/symbolic.ts': {
            internalDependencies: [{ file: './real-roots.js', imports: ['realRoots'] }],
          },
          'functions/src/typed/algebra.ts': {
            internalDependencies: [
              {
                file: '../../../cas/src/domain/render-polynomial.js',
                imports: ['renderPolynomial'],
              },
            ],
          },
          'functions/src/algebra/simplify.ts': {
            internalDependencies: [
              {
                file: '../../../cas/src/domain/polynomial-canonical.js',
                imports: ['tryPolynomialCanonicalForm'],
              },
            ],
          },
          'functions/src/numeric/numeric-jacobian.ts': {
            internalDependencies: [{ file: '../typed/index.js', imports: ['derivative'] }],
          },
        },
      },
    };

    const result = analyzeFunctionsLayers(graph);
    assert.deepEqual(result.layerImportsCas, [
      'functions/src/algebra/simplify.ts -> cas/src/domain/polynomial-canonical.ts',
      'functions/src/typed/algebra.ts -> cas/src/domain/render-polynomial.ts',
    ]);
    assert.deepEqual(result.directIndexExports, []);
  });

  it('reports layerImportsComposite and barrel re-exports that leave the layer directory', () => {
    const graph = {
      modules: {
        functions: {
          'functions/src/index.ts': {
            internalDependencies: [
              { file: './geometry/index.js', imports: ['*'], reExport: true },
              { file: './graph/index.js', imports: ['*'], reExport: true },
              { file: './ml/index.js', imports: ['*'], reExport: true },
              { file: './numbertheory/index.js', imports: ['*'], reExport: true },
              { file: './numeric/index.js', imports: ['*'], reExport: true },
              { file: './scalar/index.js', imports: ['*'], reExport: true },
              { file: './pde/index.js', imports: ['*'], reExport: true },
              { file: './special/index.js', imports: ['*'], reExport: true },
              { file: './statistics/index.js', imports: ['*'], reExport: true },
              { file: './composite/index.js', imports: ['*'], reExport: true },
            ],
          },
          'functions/src/geometry/index.ts': {
            internalDependencies: [
              { file: './hull.js', imports: ['convexHull'], reExport: true },
              { file: '../typed/geometry.js', imports: ['distance2D'], reExport: true },
            ],
          },
          'functions/src/graph/index.ts': {
            internalDependencies: [
              { file: './optimization.js', imports: ['maxFlow'], reExport: true },
              { file: '../typed/numeric.js', imports: ['linsolve'], reExport: true },
            ],
          },
          'functions/src/numbertheory/index.ts': {
            internalDependencies: [
              { file: './modular.js', imports: ['modPow'], reExport: true },
              { file: '../typed/numeric.js', imports: ['linsolve'], reExport: true },
            ],
          },
          'functions/src/numeric/index.ts': {
            internalDependencies: [
              { file: './fsolve.js', imports: ['fsolve'], reExport: true },
              { file: '../typed/numeric.js', imports: ['linsolve'], reExport: true },
            ],
          },
          'functions/src/scalar/index.ts': {
            internalDependencies: [
              { file: './scalar-eval.js', imports: ['scalar'], reExport: true },
              { file: '../typed/numeric.js', imports: ['linsolve'], reExport: true },
            ],
          },
          'functions/src/pde/index.ts': {
            internalDependencies: [
              { file: './pde-core/quadrature.js', imports: ['quadrature'], reExport: true },
              { file: '../typed/numeric.js', imports: ['linsolve'], reExport: true },
            ],
          },
          'functions/src/special/index.ts': {
            internalDependencies: [
              { file: './mathieu.js', imports: ['mathieuA'], reExport: true },
              { file: '../typed/special.js', imports: ['digamma'], reExport: true },
            ],
          },
          'functions/src/statistics/index.ts': {
            internalDependencies: [
              { file: './moments.js', imports: ['moment'], reExport: true },
              { file: '../typed/special.js', imports: ['lgamma'], reExport: true },
            ],
          },
          'functions/src/ml/index.ts': {
            internalDependencies: [
              { file: './ols.js', imports: ['ols'], reExport: true },
              { file: '../descriptive-stats.js', imports: ['gmean'], reExport: true },
            ],
          },
          'functions/src/composite/index.ts': {
            internalDependencies: [
              { file: './linalg-extra.js', imports: ['tril'], reExport: true },
              { file: '../numeric/fsolve.js', imports: ['fsolve'], reExport: true },
            ],
          },
          'functions/src/composite/clustering-extra.ts': {
            internalDependencies: [{ file: './linalg-extra.js', imports: ['laplacianMatrix'] }],
          },
          'functions/src/pde/pde-core/linear-solver.ts': {
            internalDependencies: [{ file: '../../composite/linalg-extra2.js', imports: ['tril'] }],
          },
        },
      },
    };

    const result = analyzeFunctionsLayers(graph);
    assert.deepEqual(result.layerImportsComposite, [
      'functions/src/pde/pde-core/linear-solver.ts -> functions/src/composite/linalg-extra2.ts',
    ]);
    assert.deepEqual(result.barrelReexportsOutsideLayer, [
      'functions/src/composite/index.ts -> functions/src/numeric/fsolve.ts',
      'functions/src/geometry/index.ts -> functions/src/typed/geometry.ts',
      'functions/src/graph/index.ts -> functions/src/typed/numeric.ts',
      'functions/src/ml/index.ts -> functions/src/descriptive-stats.ts',
      'functions/src/numbertheory/index.ts -> functions/src/typed/numeric.ts',
      'functions/src/numeric/index.ts -> functions/src/typed/numeric.ts',
      'functions/src/pde/index.ts -> functions/src/typed/numeric.ts',
      'functions/src/scalar/index.ts -> functions/src/typed/numeric.ts',
      'functions/src/special/index.ts -> functions/src/typed/special.ts',
      'functions/src/statistics/index.ts -> functions/src/typed/special.ts',
    ]);
    assert.deepEqual(result.directIndexExports, []);
  });
});

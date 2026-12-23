# Contributing to MathTS

Thank you for your interest in contributing to MathTS! This document provides guidelines for contributing to the project.

## Getting Started

### Prerequisites

- Bun >= 1.4.2 (package manager and script runtime; the repo uses Bun workspaces + Turborepo)
- Git
- Node.js >= 22.12 is optional: you need it only to run the CI Node test matrix locally

### Setup

```bash
# Clone the repository
git clone https://github.com/danielsimonjr/mathts.git
cd mathts

# Install dependencies
bun install

# Build all packages (compiles the AssemblyScript wasm first)
bun run build

# Run tests
bun run test
```

## Development Workflow

### Branch Naming

- `feature/description` - New features
- `fix/description` - Bug fixes
- `docs/description` - Documentation changes
- `refactor/description` - Code refactoring
- `perf/description` - Performance improvements
- `test/description` - Test additions/changes

### Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`

Examples:

```
feat(matrix): add sparse matrix CSR format support
fix(workbook): resolve circular dependency detection
perf(wasm): optimize matmul with SIMD instructions
docs(readme): add WebGPU backend examples
```

### Pull Request Process

1. Fork the repository
2. Create a feature branch from `main`
3. Make your changes
4. Run the pre-push gate: `bun run prepush` (see below)
5. Ensure all tests pass: `bun run test`
6. Ensure linting passes: `bun run lint`
7. Ensure type checking passes: `bun run typecheck`
8. Submit a pull request

### Pre-push gate

Run **`bun run prepush` before every push**. It runs the cheap CI checks locally so a push
does not discover them in CI minutes later:

1. `bun run lint` (oxlint, repo-wide zero warnings)
2. `bun run format:check` (prettier)
3. the code-docs check (`tools/test/check-code-docs.mjs`)
4. the bundle size report (`tools/test/check-bundle-budget.mjs`) — reads the built `dist/`
   and prints each measured size; size growth does not fail. Run `bun run build` first
   after a fresh checkout or a dependency change

The heavy gates (typecheck, tests, coverage) still run only in CI.

### PR Checklist

- [ ] Tests added/updated for changes
- [ ] Documentation updated if needed
- [ ] TypeScript types are correct
- [ ] No console.log statements (except in CLI)
- [ ] Follows existing code style

### Changelog: add a fragment, do not edit `CHANGELOG.md`

Every PR that changes release-relevant code records its changelog entry as one
file in `changelog-fragments/` instead of editing `CHANGELOG.md` by hand. The
top of the `[Unreleased]` section is a single line that every parallel PR used
to insert into, so those hand-edits conflicted and forced re-merges and full CI
reruns.

1. Create `changelog-fragments/YYYY-MM-DD-<short-slug>.md` (the PR date).
2. Write one `### Added|Changed|Fixed|…` heading and your bullets:

   ```markdown
   ### Fixed

   - **What changed and why (#1234):** the observable behavior before and after.
   ```

3. Commit it with the PR. Do not edit `CHANGELOG.md`.

The release version PR (`chore: release packages`) assembles the pending
fragments into `CHANGELOG.md`, newest first, and deletes them. The CI gate
(`tools/test/check-changelog-fragment.mjs`) fails a PR with no fragment unless
every changed file is docs-only (markdown, `docs/`, `.changeset/`,
`changelog-fragments/`, `.github/`, repo metadata dotfiles). A direct
`CHANGELOG.md` edit is still accepted while in-flight PRs transition. Package
`CHANGELOG.md` files stay changeset-owned: record the version bump with a
`.changeset/*.md` file as before.

## Code Style

### TypeScript

- Use TypeScript strict mode
- Prefer explicit types over `any`
- Use interfaces for object shapes
- Use `readonly` where appropriate

```typescript
// Good
interface MatrixConfig {
  readonly rows: number;
  readonly cols: number;
  backend?: 'js' | 'wasm' | 'gpu';
}

// Avoid
const config: any = { rows: 3, cols: 3 };
```

### Naming Conventions

- **Files**: `kebab-case.ts` (e.g., `dense-matrix.ts`)
- **Classes**: `PascalCase` (e.g., `DenseMatrix`)
- **Functions/Variables**: `camelCase` (e.g., `computeEigenvalues`)
- **Constants**: `UPPER_SNAKE_CASE` (e.g., `DEFAULT_EPSILON`)
- **Types/Interfaces**: `PascalCase` (e.g., `MatrixBackend`)

### File Structure

```typescript
/**
 * Module description
 * @module @danielsimonjr/mathts-package/file
 */

// 1. External imports
import { something } from 'external-package';

// 2. Internal imports
import { internal } from './internal';
import type { SomeType } from '../types';

// 3. Types/Interfaces
export interface MyInterface {
  // ...
}

// 4. Constants
const DEFAULT_VALUE = 42;

// 5. Main implementation
export class MyClass {
  // ...
}

// 6. Helper functions (private)
function helperFunction() {
  // ...
}
```

## Testing

### Running Tests

```bash
# All tests
bun run test

# Specific package
npx turbo test --filter=@danielsimonjr/mathts-matrix

# Watch mode (from a package directory)
cd matrix && npx vitest

# Coverage
bun run test:coverage
```

### Writing Tests

Use Vitest with descriptive test names:

```typescript
import { describe, it, expect } from 'vitest';
import { Matrix } from '../src/matrix';

describe('Matrix', () => {
  describe('determinant', () => {
    it('should return 0 for singular matrix', () => {
      const m = Matrix.from([
        [1, 2],
        [2, 4],
      ]);
      expect(m.determinant()).toBe(0);
    });

    it('should compute determinant for 3x3 matrix', () => {
      const m = Matrix.from([
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 10],
      ]);
      expect(m.determinant()).toBeCloseTo(-3, 10);
    });
  });
});
```

### Numerical Accuracy Tests

For numerical computations, use appropriate tolerances:

```typescript
expect(result).toBeCloseTo(expected, 10); // 10 decimal places

// Or with explicit epsilon
const EPSILON = 1e-10;
expect(Math.abs(result - expected)).toBeLessThan(EPSILON);
```

## Package Structure

When adding new functionality, place it in the appropriate package:

| Package                            | Purpose                                          |
| ---------------------------------- | ------------------------------------------------ |
| `@danielsimonjr/mathts-core`       | Base types, config, typed-function integration   |
| `@danielsimonjr/mathts-matrix`     | Matrix types and operations                      |
| `@danielsimonjr/mathts-tensor`     | Rank-N dense tensors                             |
| `@danielsimonjr/mathts-autograd`   | Forward + reverse-mode automatic differentiation |
| `@danielsimonjr/mathts-functions`  | Mathematical functions                           |
| `@danielsimonjr/mathts-parallel`   | Worker pool and parallelization                  |
| `@danielsimonjr/mathts-expression` | Expression parser / compiler / evaluator         |
| `@danielsimonjr/mathts-workbook`   | Scientific workbook runtime                      |
| `@danielsimonjr/mathts-compat`     | mathjs compatibility layer                       |

## Performance Considerations

- Profile before optimizing
- Add benchmarks for performance-critical code
- Consider memory allocation patterns
- Document complexity (Big O) for algorithms

```typescript
/**
 * Compute matrix multiplication
 * @complexity O(n³) for n×n matrices
 */
function matmul(a: Matrix, b: Matrix): Matrix {
  // ...
}
```

## Releasing

Version bumps go through Changesets. Add a changeset with the change, and the Release workflow opens a "chore: release packages" pull request. Tagging, GitHub Releases, and npm publish run only when the repository variable `RELEASES_ENABLED` is exactly `true` (unset is off). Leave that version PR unmerged; do not set `RELEASES_ENABLED` as part of this work; do not tag or publish by hand. When releases are enabled, merging the PR bumps the package versions, tags each bumped package (`@scope/name@version`), and opens a GitHub Release.

npm publish runs in the Publish workflow. The pack job builds with `bun run build`, then `changeset pack` writes the versions that npm does not have. The publish job holds the repository secret `NPM` (`NODE_AUTH_TOKEN`) and runs `npm publish` on those tarballs, with public access. It does not use OIDC or provenance. The pack job builds only a commit that is on the default branch. Merging a version PR publishes those new versions in the same workflow run when releases are enabled. `publish.yml` checks the same variable on `workflow_call`, `workflow_dispatch`, and `release: published`. Versions that are already on `main` without having been published are shipped by running the Publish workflow from the Actions tab (`workflow_dispatch`) after setting `RELEASES_ENABLED=true`.

The Site workflow (`.github/workflows/site.yml`) deploys the public site to <https://danielsimonjr.com/MathTS/>. The site has the function reference and the API index at `/api/`. The Publish workflow calls the Site workflow after a successful publish, so the site shows only a version that npm has. A push to `main` does not deploy the site.

To deploy without a release, run the Site workflow from the Actions tab (`workflow_dispatch`) on the default branch. Do this when `RELEASES_ENABLED` is off, or after a docs fix. A run on another branch does nothing.

Before the workflow pushes `gh-pages`, it compares the site version with the `latest` version on npm. The run fails when they differ, for example when a version is on `main` but not yet published. After the push, the workflow polls the live site until it shows that version and the API index. `bun run docs:site` writes the same pages into the git-ignored `site/` folder.

## Questions?

- Open an issue for bugs or feature requests
- Start a discussion for questions or ideas
- Check existing issues before creating new ones

Thank you for contributing!

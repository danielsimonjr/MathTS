/** Maintainer navigation for functions.md and its self-contained HTML edition. */
import { guideNotes } from './guide-notes.mjs';
import { posix } from 'node:path';
import { parseReferenceIndex, UNCATEGORIZED } from '../reference-index.mjs';

// These introductions are hand-written. The name lists below follow the export index.
const introductions = {
  'Numerical accuracy — what we guarantee':
    'When large positive and negative terms nearly cancel, compare `sum` with `fsum`. For 10¹⁶, 1 and −10¹⁶ the pairwise sum gives 0 and the compensated sum gives 1. Both use floating-point arithmetic. Use `spacing` to inspect the gap between representable numbers near a value.',
  Arithmetic:
    'For a matrix product, use `multiply`. To multiply matching entries of two matrices of the same shape, use `dotMultiply`. For division with a remainder, `divmod` rounds the quotient down, so −7 divided by 2 gives a quotient of −4 and a remainder of 1.',
  'Relational & Comparison':
    'Use `equal` for tolerance-aware comparisons. With the default tolerances, 0.1 + 0.2 compares equal to 0.3. If you need an ordering, `smaller` also takes the tolerance into account. Check absolute tolerance when both values are near zero.',
  Trigonometry:
    'Use `sin` for radians or `sind` for degrees. A right angle is π/2 in the first convention and 90 in the second. To recover a direction from coordinates, pass y before x to `atan2` and expect a result in radians.',
  'Logical & Bitwise':
    'Use `and` to combine truth values. Both 1 and 2 are truthy. Their binary representations share no set bits, so `bitAnd` returns 0 for the same inputs. Check the integer width before shifting bits.',
  'Special Functions':
    'For a positive integer n, `gamma` at n equals the factorial of n − 1. When the next operation is a logarithm, use `loggamma` directly to avoid forming a large intermediate value. Complex inputs require attention to the branch of the logarithm.',
  'Combinatorics & Number Theory':
    'Use `combinations` to count unordered samples without replacement. Choosing two items from five gives ten pairs. To count all orderings of distinct items, use `factorial`. For large exact counts, start with bigint arguments.',
  Statistics:
    'Compare `mean` and `median` when a sample contains an outlier. In the sample 1, 2, 30 the mean is 11 and the median is 2. If missing values should be excluded, use `nanmean` and check how many observations remain.',
  'Probability Distributions':
    'Use `normalCDF` to find the probability below a threshold and `normalQuantile` to recover a threshold from a probability. In the standard normal distribution the 0.975 quantile is about 1.96. Check the location and scale when changing distributions.',
  'Linear Algebra':
    'To solve Ax = b, pass A and b to `lusolve`. A vector right-hand side yields a column of solutions. Check the result by multiplying A by that column. Use `inv` when the inverse matrix itself is the quantity of interest.',
  'Matrix Construction & Manipulation':
    'A list of six entries can become a two-by-three array with `reshape`. Use `transpose` to exchange its rows and columns. Reshaping the original list directly to three rows of two generally puts the entries in different positions.',
  Algebra:
    'In the power basis, `polyval` reads coefficients from the constant term upward. The list [1, 2, 3] represents 1 + 2x + 3x². Its derivative from `polyder` is [2, 6]. For a Chebyshev series use `chebval`, which takes the evaluation point first.',
  'Computer Algebra System (CAS)':
    'Use `expand` to distribute products and `factor` to reveal factors such as the two linear factors of x² − 1. For a general expression tree start with `simplify`. Its result is a node whose text can be read with toString().',
  'Numerical Integration':
    'For sampled values, pass the ordinates to `trapz` followed by their coordinates or the sample spacing. For a callable integrand, supply the function and interval to `integrate`. Splitting the interval at known discontinuities can improve accuracy.',
  'Interpolation & Curve Fitting':
    'Use `interp1` to evaluate between known samples. Choose a method and check its behavior beyond the sample range. For noisy observations, `polyfit` fits a polynomial by least squares. Pass its coefficients to `polyval` to evaluate the fit.',
  'Numerical Methods':
    'Use `fzero` for one scalar equation. For a coupled system, give `fsolve` a function returning the residual vector and an initial guess. Evaluate the residual again at the reported solution to check convergence.',
  'Signal Processing':
    'Use `fft` to inspect a spectrum and `ifft` to recover the samples. For the sequence 1, 2, 3, 4 the first Fourier coefficient is the sum, 10. Record the sampling rate before interpreting the other bins as frequencies.',
  Geometry:
    'Use `distance` for the separation of two points and `centroid` for the center of a polygon. List polygon vertices in boundary order. If you need the enclosed area, `area` accepts a shape descriptor.',
  'Graph Theory':
    'Use `bfs` to visit vertices in order of their distance in edges from the start. When edges have nonnegative costs, use `dijkstra` to minimize the total cost. A path with fewer edges can cost more.',
  'Hypothesis Tests':
    'Use `ttest` to compare one sample to a reference mean or to compare paired observations. Preserve the pairing when measuring the same subjects twice. Use `ttest2` for two independent samples and check the variance assumption.',
  'Set Operations':
    'Multiset operations account for repeated elements. If an item occurs twice in one input and three times in the other, `setIntersect` keeps two copies and `setUnion` keeps three. Use `setDistinct` when each value should appear only once.',
  Units:
    'Create a quantity with `unit` and convert it with `to`. A length of 2 m equals 200 cm. For temperature readings, `convert_temperature` applies the offset between scales. For a temperature difference only the scale factor applies.',
  'Complex Number Utilities':
    'Use `re` and `im` for Cartesian components, and `arg` for the phase in radians. For 1 + i, both components equal 1 and the phase is π/4. The sign of the imaginary part matters on the negative real axis.',
  'Type Conversion':
    'For a rational value such as one third, pass the numerator and denominator to `fraction`. For high-precision decimal arithmetic, pass the original digits as text to `bignumber`. Converting a rounded number cannot recover lost digits.',
  'Type Checking & Utilities':
    'Use `typeOf` to inspect an unfamiliar value. For a branch that requires a specific representation, a predicate such as `isBigNumber` narrows the type. Check the shape separately when the input is a collection.',
  'Expression Evaluation':
    'Use `evaluate` for a single calculation, `parse` to inspect the expression tree and `compileExpr` to reuse an expression with different variable bindings. Pass changing values in the evaluation scope.',
  'Parallel Execution Model':
    'Await `initializePool` before a batch. Use `shouldParallelize` to check eligibility at the global threshold. Await outstanding tasks before calling `terminatePool`. After shutdown, initialize the pool again before starting another batch.',
  'Finance & Actuarial':
    'Use `pv` for the present value of a payment stream or `fv` for its value at the end of the term. Enter payments and receipts with opposite signs. The period used by `rate` must match the payment interval.',
  'Control Systems':
    'Use `tf` for a transfer function or `ss` for a state-space model. To simulate a sampled controller, convert the continuous model with `c2d` and specify the time between samples. Keep the same time units throughout.',
  'Image Processing':
    'Use `imresize` to change image dimensions. For a binary mask, `binaryDilation` expands foreground regions and `binaryErosion` shrinks them. The chosen neighborhood determines how diagonal pixels interact.',
  [UNCATEGORIZED]:
    'Look for a function in the domain guides or search the full export index by name.',
};

/** Encode parentheses so Markdown parses the entire link destination. */
function linkPath(path) {
  return path.replaceAll('(', '%28').replaceAll(')', '%29');
}

/**
 * Build one guide per export-index group and a directory of category indexes.
 * Only a functions-export page can claim a name on this surface.
 */
export function referenceNavigation(reference, pages, inventory = null) {
  const aliases = new Map(
    (inventory?.records ?? [])
      .filter((r) => r.surfaces?.functionsExport && r.aliasOf)
      .map((r) => [r.name, r.aliasOf])
  );
  const byName = new Map();
  const categories = [];
  for (const [path, md] of pages) {
    if (path.endsWith('/index.md')) {
      categories.push(path);
      continue;
    }
    if (!/^\*\*Surfaces:\*\* .*\bfunctions export\b/m.test(md)) continue;
    const name = md.match(/^# (.+)$/m)?.[1].trim();
    if (!name || byName.has(name))
      throw new Error('Missing or duplicate functions export title at ' + path);
    byName.set(name, path);
  }
  const guides = new Map();
  const directory = ['### Domain guides', ''];
  for (const [domain, names] of parseReferenceIndex(reference).domains) {
    const slug = domain
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/-$/, '');
    const path = 'guides/' + (slug[0] < 'n' ? 'a-m' : 'n-z') + '/' + slug + '.md';
    if (!introductions[domain] || guides.has(path)) throw new Error('Review guide for ' + domain);
    const link = (name) => {
      const target = byName.get(name);
      const label = '`' + name + '`';
      if (!target) {
        if (inventory) throw new Error('Missing guide link for ' + name);
        return label;
      }
      return '[' + label + '](' + linkPath(posix.relative(posix.dirname(path), target)) + ')';
    };
    const linkNames = (text) => text.replace(/`([A-Za-z_]\w*)`/g, (_, name) => link(name));
    const lines = [
      '# ' + domain,
      '',
      linkNames(introductions[domain]),
      '',
      '[All guides](../../functions.md#domain-guides) · [Export signatures](../../functions.md#complete-export-index)',
      '',
      '## Functions',
      '',
    ];
    for (const name of names) {
      if (byName.has(name)) {
        lines.push('- ' + link(name));
        continue;
      }
      const target = aliases.get(name);
      const note = byName.has(target)
        ? 'Alias of `' + target + '`.'
        : Object.hasOwn(guideNotes, name)
          ? guideNotes[name]
          : null;
      if (inventory && !note) throw new Error('Missing short guide entry for ' + name);
      lines.push('- `' + name + '`' + (note ? ' — ' + linkNames(note) : ''));
    }
    guides.set(path, lines.join('\n') + '\n');
    directory.push('- [' + domain + '](' + path + ')');
  }
  // Keep old bookmarks usable after the last uncategorized export moves.
  const oldGuide = 'guides/n-z/other-exports-uncategorized.md';
  if (!guides.has(oldGuide)) {
    guides.set(
      oldGuide,
      [
        '# Find an export',
        '',
        'All functions have moved into the [domain guides](../../functions.md#domain-guides). To search by name, use the [complete export index](../../functions.md#complete-export-index).',
        '',
      ].join('\n')
    );
  }
  directory.push('', '### Package indexes', '');
  for (const path of categories.sort()) {
    const label = path
      .slice('functions/'.length, -'/index.md'.length)
      .replaceAll('/', ' · ')
      .replace('(root)', 'package root');
    directory.push('- [' + label + '](' + linkPath(path) + ')');
  }
  const anchor = '### Functions by category\n';
  const markdown = reference.replace(anchor, directory.join('\n') + '\n\n' + anchor);
  return { guides, markdown };
}

/** Escape literal markup in JSON so page examples cannot close the script element. */
export function embedReferencePages(html, pages) {
  const marker = '<script id="pages" type="application/json">';
  const start = html.indexOf(marker);
  const end = html.indexOf('</script>', start);
  if (start < 0 || end < 0) throw new Error('Missing reference pages data block');
  const entries = [...pages].map((entry) => JSON.stringify(entry).replaceAll('<', '\\u003c'));
  return (
    html.slice(0, start + marker.length) + '\n[' + entries.join(',\n') + ']\n    ' + html.slice(end)
  );
}

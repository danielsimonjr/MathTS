/** Maintainer navigation for functions.md and its self-contained HTML edition. */
import { posix } from 'node:path';
import { parseReferenceIndex, UNCATEGORIZED } from '../reference-index.mjs';

// These introductions are hand-written. The name lists below follow the export index.
const introductions = {
  'Numerical accuracy — what we guarantee':
    'Compare the rounding error from summing values of very different magnitudes. A compensated sum keeps a separate correction for lost low-order bits.',
  Arithmetic:
    'Choose operations for scalars, collections or exact quantities. Check how each operation handles mixed numeric types before combining values.',
  'Relational & Comparison':
    'Choose between comparing two values, testing every element and testing whether any element satisfies a condition. Pay attention to tolerances near zero.',
  Trigonometry:
    'Use radians for circular functions unless the name specifies degrees. Check the principal branch when inverting a function on complex inputs.',
  'Logical & Bitwise':
    'Combine truth values or manipulate individual bits. Check the operand width and signedness before applying a shift.',
  'Special Functions':
    'Look up special functions by family and check the parameter order. Scaled variants can avoid overflow for large arguments.',
  'Combinatorics & Number Theory':
    'Count arrangements or study divisibility. For large counts, check whether the result is an exact integer or a floating-point approximation.',
  Statistics:
    'Start with the shape of your observations. Select a summary, a dependence measure or an estimator and check the sample-axis and missing-value rules.',
  'Probability Distributions':
    'Choose a probability law, then identify the density, cumulative probability, quantile or sampler you need. Parameter conventions vary across laws.',
  'Linear Algebra':
    'To solve a linear system, check the matrix shape and conditioning first. A factorization can often serve several right-hand sides.',
  'Matrix Construction & Manipulation':
    'Build arrays, select rows or columns and change shape. Check the index base and storage order before moving between flat and nested data.',
  Algebra:
    'Work with polynomial coefficients and algebraic expressions. Confirm the coefficient order before evaluating or changing a polynomial basis.',
  'Computer Algebra System (CAS)':
    'Choose a symbolic transformation and specify the variables. Assumptions on signs and domains can change valid simplifications.',
  'Numerical Integration':
    'Choose a rule for sampled data or a callable integrand. Split the integration interval at known discontinuities and inspect any error estimate.',
  'Interpolation & Curve Fitting':
    'Interpolation passes through supplied samples. A fitted curve can instead model noisy observations. Check behavior outside the sampled interval.',
  'Numerical Methods':
    'Select a method for solving an equation, optimizing an objective or evolving a state. Check the stopping condition and inspect the final residual.',
  'Signal Processing':
    'Specify the sampling rate and the axis along which samples vary. Check whether frequencies are expressed in hertz or normalized units.',
  Geometry:
    'Describe points, regions and transformations in a common coordinate system. Degenerate inputs such as coincident points can affect geometric predicates.',
  'Graph Theory':
    'Decide whether edges are directed and weighted before choosing a traversal, shortest-path algorithm or connectivity measure.',
  'Hypothesis Tests':
    'Choose a test for paired or independent samples and check its distributional assumptions. Interpret the p-value relative to the stated null hypothesis.',
  'Set Operations':
    'Combine collections by membership. Check how duplicates and element order affect the result.',
  Units:
    'Create quantities and convert between compatible units. A temperature difference and an absolute temperature require different treatment of offsets.',
  'Complex Number Utilities':
    'Convert between Cartesian and polar descriptions of a complex value. Check the branch used for its argument.',
  'Type Conversion':
    'Choose a target numeric representation according to the precision you need. Conversion cannot recover digits already lost to rounding.',
  'Type Checking & Utilities':
    'Inspect a value before passing it to a type-specific operation. A collection may also require checks on its shape and element types.',
  'Expression Evaluation':
    'Parse an expression, provide bindings and evaluate it. Reuse a compiled expression when only the bindings change.',
  'Parallel Execution Model':
    'Review worker-pool setup, dispatch thresholds and cleanup. Read each signature to distinguish immediate results from promises.',
  'Finance & Actuarial':
    'Express cash flows with a consistent sign convention. Match the rate period to the spacing of payments.',
  'Control Systems':
    'Choose a state-space or transfer-function description and distinguish continuous time from sampled time. Check the input and output dimensions.',
  'Image Processing':
    'Check the image dimensions, channel order and pixel range. For binary regions, choose the neighborhood used to decide connectivity.',
  [UNCATEGORIZED]:
    'Browse callable exports without a curated domain assignment. The source and package information on each page identify where it is implemented.',
};

/** Encode parentheses so Markdown parses the entire link destination. */
function linkPath(path) {
  return path.replaceAll('(', '%28').replaceAll(')', '%29');
}

/**
 * Build one guide per export-index group and a directory of category indexes.
 * Only a functions-export page can claim a name on this surface.
 */
export function referenceNavigation(reference, pages) {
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
    const lines = [
      '# ' + domain,
      '',
      introductions[domain],
      '',
      '[All guides](../../functions.md#domain-guides) · [Export signatures](../../functions.md#complete-export-index)',
      '',
      '## Functions',
      '',
    ];
    for (const name of names) {
      const target = byName.get(name);
      const label = '`' + name + '`';
      lines.push(
        '- ' +
          (target
            ? '[' + label + '](' + linkPath(posix.relative(posix.dirname(path), target)) + ')'
            : label)
      );
    }
    guides.set(path, lines.join('\n') + '\n');
    directory.push('- [' + domain + '](' + path + ')');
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

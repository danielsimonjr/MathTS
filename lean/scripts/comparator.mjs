import { isDeepStrictEqual } from 'node:util';

/** Keep the comparator configuration independent of certificate content. */
export function challengeConfig(names) {
  if (
    !names.length ||
    new Set(names).size !== names.length ||
    names.some((n) => !/^cert[0-9]+$/.test(n))
  )
    throw new Error('Invalid theorem list');
  return {
    theorem_names: names,
    challenge_module: 'Challenge',
    solution_module: 'Solution',
    permitted_axioms: ['propext', 'Quot.sound', 'Classical.choice'],
    definition_names: null,
  };
}

/** Validate only the trusted Lake process report, never output from a build step. */
export function accepted(text, names) {
  try {
    const { sandboxed, judgement, report, version } = JSON.parse(text);
    if (sandboxed !== true || judgement !== 'accepted' || version !== '0.1.0') return false;
    if (!isDeepStrictEqual(report.config, challengeConfig(names))) return false;
    const checks = [
      'resolve_dependencies',
      'build_challenge',
      'build_solution',
      'export_challenge',
      'export_solution',
      'compare_statements',
      'check_axioms',
    ];
    return (
      checks.every((key) => report[key]?.judgement === 'success') &&
      report.kernel_reports['Lean default']?.judgement === 'success' &&
      Object.values(report.kernel_reports).every((x) => x.judgement === 'success')
    );
  } catch {
    return false;
  }
}

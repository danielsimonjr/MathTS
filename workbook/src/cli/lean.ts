import { parse } from '@danielsimonjr/mathts-functions';
import { parseWorkbook } from '../document/parser.js';
import { writeFileAtomic } from '../execution/fs-atomic.js';
import type { Cell } from '../types.js';
import { errMessage, firstPositional, flagValue, jsonEnvelope, readFile } from './helpers.js';
import type { CommandResult } from './types.js';

interface Identity {
  left: unknown;
  right: unknown;
  witness?: Record<string, string>;
}
interface Proposal {
  name: string;
  statement: string;
  source: string;
  hypotheses: string[];
  variables: ReadonlyArray<{ name: string; lean: string }>;
}

const peer = '@danielsimonjr/mathts-lean';
// Resolve the optional peer only after an explicit Lean command. Keep its
// types out of the workbook declarations and its runtime out of the bundle.
async function loadPeer(node: boolean) {
  try {
    const entry = import.meta.resolve(node ? peer + '/node' : peer);
    const api = await import(entry);
    if (typeof api[node ? 'checkLeanIdentities' : 'toLeanIdentity'] === 'function')
      return api as {
        toLeanIdentity: (input: Identity, index: number) => Proposal;
        checkLeanIdentities: (inputs: Identity[]) => Promise<'proved' | 'not proved' | 'timed out'>;
      };
  } catch {
    // A missing or incompatible local preview is an actionable CLI error.
  }
  throw new Error('Install a compatible local ' + peer + ' preview (0.1.x) to use Lean commands.');
}

function identity(cell: Cell): Identity {
  if (cell.dependsOn?.length) throw new Error('dependent cells are not standalone identities');
  const s = cell.content.trim();
  if (!s || s.length > 2048 || !/^[a-zA-Z_0-9 +*/()^=\t-]+$/.test(s) || /\b\d+[a-zA-Z_]/.test(s))
    throw new Error('expected a single integer-literal arithmetic equality');
  const sides = s.split(cell.type === 'equation' ? /==?/ : /==/);
  if (sides.length !== 2 || sides.some((side) => !side.trim() || side.includes('=')))
    throw new Error('expected exactly one equality');
  const [left, right] = sides.map((side) => parse(side.trim()));
  return { left, right, witness: cell.metadata?.leanWitness as Record<string, string> | undefined };
}

/** Preview. Neither branch instantiates an executor or reads stored results. */
export async function leanCommand(
  args: string[],
  command: 'export' | 'prove'
): Promise<CommandResult> {
  const json = args.includes('--json');
  function failure(problems: string[]): CommandResult {
    return {
      exitCode: 1,
      stdout: json ? jsonEnvelope(command, false, null, problems) : '',
      stderr: json ? '' : problems.join('\n'),
    };
  }
  const file = firstPositional(args);
  if (!file)
    return failure([
      command === 'export'
        ? 'Usage: mtsw export --format lean <file> [-o out.lean] [--no-run]'
        : 'Usage: mtsw prove <file> [--trust] [--json]',
    ]);
  if (command === 'prove' && args.some((x) => x !== file && x !== '--json' && x !== '--trust'))
    return failure(['Usage: mtsw prove <file> [--trust] [--json]']);
  const outPath = flagValue(args, '-o') ?? flagValue(args, '--output');
  if ((args.includes('-o') || args.includes('--output')) && !outPath)
    return failure(['Missing output path']);
  const input = readFile(file);
  if ('error' in input) return failure([input.error]);
  if (command === 'prove' && input.format === 'mdz' && !args.includes('--trust')) {
    return failure(['Inspect the MDZ workbook first. Use --trust to launch the Lean checker.']);
  }
  const parsed = parseWorkbook(input.content);
  if (!parsed.success) return failure(parsed.errors ?? ['Parse error']);
  try {
    const { toLeanIdentity } = await loadPeer(false);
    const claims: Identity[] = [];
    const proposals: Proposal[] = [];
    const cells: {
      id: string;
      name: string;
      statement: string;
      hypotheses: string[];
      variables: Proposal['variables'];
    }[] = [];
    const skipped: string[] = [];
    const unsupported: string[] = [];
    for (const cell of parsed.workbook!.cells) {
      if (cell.type !== 'test' && cell.type !== 'equation') {
        skipped.push(cell.id);
        continue;
      }
      if (claims.length >= 64) return failure(['At most 64 Lean identities per workbook']);
      try {
        const claim = identity(cell);
        const proposal = toLeanIdentity(claim, claims.length);
        const { name, statement, hypotheses, variables } = proposal;
        claims.push(claim);
        proposals.push(proposal);
        cells.push({ id: cell.id, name, statement, hypotheses, variables });
      } catch (error) {
        unsupported.push(cell.id + ': ' + errMessage(error));
      }
    }
    if (!claims.length) return failure(['No supported standalone Lean identities', ...unsupported]);
    const summary = { cells, skipped, unsupported };
    if (command === 'prove') {
      if (unsupported.length) return failure(unsupported);
      const { checkLeanIdentities } = await loadPeer(true);
      const status = await checkLeanIdentities(claims);
      const ok = status === 'proved';
      const problems = ok ? [] : ['Lean identity batch ' + status];
      if (json)
        return {
          exitCode: ok ? 0 : 1,
          stdout: jsonEnvelope(command, ok, { ...summary, status }, problems),
          stderr: '',
        };
      if (!ok) return failure(problems);
      return {
        exitCode: 0,
        stdout: cells.map((c) => 'Proved ' + c.id + ' (' + c.name + ') ' + c.statement).join('\n'),
        stderr: skipped.length ? 'Skipped non-identity cells: ' + skipped.join(', ') : '',
      };
    }
    const source = proposals.map((p) => p.source).join('\n');
    const bytes = Buffer.byteLength(source);
    if (bytes > 1024 * 1024) return failure(['Lean export exceeds 1 MiB']);
    if (outPath) writeFileAtomic(outPath, source);
    const data = {
      ...summary,
      status: 'generated',
      bytes,
      ...(outPath ? { path: outPath } : { source }),
    };
    if (json) return { exitCode: 0, stdout: jsonEnvelope(command, true, data), stderr: '' };
    const notes = [
      'Generated unchecked Lean source for ' + cells.map((c) => c.id + '=' + c.name).join(', '),
    ];
    if (skipped.length) notes.push('Skipped non-identity cells: ' + skipped.join(', '));
    if (unsupported.length) notes.push('Unsupported identities: ' + unsupported.join(', '));
    return { exitCode: 0, stdout: outPath ? '' : source, stderr: notes.join('\n') };
  } catch (error) {
    return failure([errMessage(error)]);
  }
}

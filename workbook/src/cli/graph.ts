import { parseWorkbook } from '../document/parser.js';
import { buildDependencyGraph, toMermaid, toDOT } from '../document/graph.js';
import { type CommandResult } from './types.js';
import { jsonEnvelope, firstPositional, flagValue, readFile, bullets } from './helpers.js';

/**
 * Print the dependency graph of a workbook file (`mtsw graph`). The default output is
 * one line for each cell. `-f mermaid` and `-f dot` select the other formats.
 *
 * `graph` has no JSON output. With `--json`, the command returns a JSON error envelope
 * that tells the user to use `describe --json`.
 *
 * @param args - Command arguments after `graph`.
 * @returns Exit code 0 on success. Exit code 1 for `--json`, or for a usage, read or
 * parse error.
 */
export function graphCommand(args: string[]): CommandResult {
  // graph is human-only; structured graph data lives in `describe --json`.
  // Answer a mistaken `--json` with a parseable envelope, not surprise text.
  if (args.includes('--json')) {
    return {
      stdout: jsonEnvelope('graph', false, null, [
        'graph has no --json output; use `describe --json` for structured graph data',
      ]),
      stderr: '',
      exitCode: 1,
    };
  }

  const file = firstPositional(args);
  if (!file) {
    return { stdout: '', stderr: 'Usage: mtsw graph <file> [-f mermaid|dot]', exitCode: 1 };
  }

  const read = readFile(file);
  if ('error' in read) return { stdout: '', stderr: read.error, exitCode: 1 };

  const parsed = parseWorkbook(read.content);
  if (!parsed.success) {
    return { stdout: '', stderr: `Parse errors:\n${bullets(parsed.errors ?? [])}`, exitCode: 1 };
  }

  const graph = buildDependencyGraph(parsed.workbook!.cells);

  if (flagValue(args, '-f') === 'mermaid' || flagValue(args, '--format') === 'mermaid') {
    return { stdout: toMermaid(graph), stderr: '', exitCode: 0 };
  }

  if (flagValue(args, '-f') === 'dot' || flagValue(args, '--format') === 'dot') {
    return { stdout: toDOT(graph), stderr: '', exitCode: 0 };
  }

  const lines = [...graph.nodes].map(([id, node]) => `${id}: [${node.dependencies.join(', ')}]`);
  return { stdout: lines.join('\n'), stderr: '', exitCode: 0 };
}

import { leanCommand } from './lean.js';
import { VERSION } from '../document/contract.js';
import { type CommandResult } from './types.js';
import { jsonEnvelope } from './helpers.js';
import { runCommand } from './run.js';
import { validateCommand } from './validate.js';
import { describeCommand } from './describe.js';
import { capabilitiesCommand, templatesCommand, functionsCommand } from './info.js';
import { metaCommand } from './meta.js';
import { exportCommand } from './export.js';
import { serveCommand } from './server.js';
import { graphCommand } from './graph.js';
import { stripCommand } from './strip.js';
import { newCommand } from './new.js';
import { importCommand } from './import.js';
import { cellCommand } from './cell.js';
import { transferCommand } from './transfer.js';

const HELP = `
mtsw - MathTS Workbook CLI

Usage:
  mtsw run <file> [-c <id>] [-v] [--json] [--write] [--timeout <ms>]
                 [--expect-hash <sha256>] [--trust]
                                            Execute a workbook (or one cell + its
                                            deps with -c/--cell). -v: events,
                                            --json: machine output, --write: persist
                                            outputs back to the file. --timeout runs
                                            the whole workbook in a worker thread and
                                            kills it (WorkbookTimeoutError) if it
                                            exceeds the budget — a runaway cell can't
                                            hang the process. Incompatible with -c/-v.
                                            --expect-hash refuses to run unless the
                                            file's raw SHA-256 matches (optimistic lock).
                                            Review MDZ source before using --trust.
  mtsw describe <file> [--json]             Structured document model (cells, graph)
  mtsw describe <file.mdz> --preview [--json]
                                            Show the verified static Markdown preview
  mtsw validate <file> [--json]             Validate structure (ids, deps, cycles)
  mtsw graph <file> [-f mermaid|dot]        Print the dependency graph
  mtsw strip <file> [-w|--write]            Strip outputs (stdout, or -w to rewrite)
  mtsw new <name> [-t basic|empty|chart] [--empty] [-o <path>] [--force] [--json]
                  [--format mtsw|mdz]        Create a v1 workbook (default .mdz).
                                            Use .mtsw or --format mtsw for YAML.
  mtsw import [<file>] [-o <path> [--format mtsw|mdz]] [--json]
                                            Create a workbook from an MDZ file or a
                                            structured JSON/YAML document (file or
                                            stdin). Print YAML if -o is absent.
  mtsw capabilities [--json]                Engine version + feature flags
  mtsw templates [--json]                   List scaffold templates
  mtsw cell <verb> <file> ...               Edit cells (atomic, in-place):
      cell add <file> --type <t> --id <id> [--content <s> | --content-file <p|->]
                                  [--depends-on a,b] [--before|--after <id> | --at <n>]
      cell edit <file> <id> [--content <s> | --content-file <p|->] [--type <t>] [--depends-on a,b]
      cell rm <file> <id> [--force]         (--force detaches dependents)
      cell move <file> <id> (--before|--after <id> | --at <n>)
      cell rename <file> <oldId> <newId>
      (any cell verb accepts --json and --dry-run)
  mtsw functions [--json]                    List functions/constants cells can call
  mtsw meta get <file> [--json]             Show workbook metadata
  mtsw meta set <file> [--title s] [--author s] [--description s] [--tags a,b]
  mtsw pack <file.mtsw> -o out.mdz [--json] [--redact]
                                            Archive original YAML, including cached
                                            outputs. Check for secrets before sharing.
                                            --redact omits comments, metadata and
                                            caches. Cell content remains visible.
  mtsw extract <file.mdz> -o out.mtsw [--json]
                                            Verify and recover exact workbook bytes.
                                            Neither command runs cells or overwrites.
  mtsw export <file> --format mdz -o out.mdz
                                            Equivalent to pack (always static).
  mtsw export <file> [--format html|tex|json|pdf|ipynb|lean] [--fragment] [-o out]
                     [--no-run | --run --trust]
                                            Render to a self-contained HTML or LaTeX
                                            document (MathML/TikZ equations + charts,
                                            no external deps), a Jupyter notebook
                                            (nbformat v4, default extension .ipynb), a
                                            PDF (requires -o), or emit the executed
                                            run report as JSON. --fragment (tex only)
                                            omits the preamble for \\input; --no-run is
                                            incompatible with --format json.
                                            MDZ exports are static by default. To
                                            execute reviewed MDZ source, including
                                            for JSON, supply --run --trust.
                                            Lean (preview) always skips execution,
                                            including without --no-run.
  mtsw prove <file> [--json] [--trust]       Preview: check standalone identities
                                            with the isolated Lean comparator.
  mtsw serve                                JSON-RPC over stdio (persistent session
                                            w/ streaming events + incremental run)

Options:
  -h, --help     Show this help
  -V, --version  Show version

Notes:
  Bare v1 names default to MDZ. Set MATHTS_WORKBOOK_DEFAULT_FORMAT=mtsw to
  restore YAML creation. Version 2 requires YAML. Existing files keep their
  format. See capabilities for the active default.
  --json output is a single envelope on stdout: { schemaVersion, command, ok,
  data, problems }. The envelope is emitted even on failure; exit code mirrors
  'ok' (GUI clients should read 'ok', not the exit code).
  Inspect .mtsw and .mdz files using describe --json. Its sha256 covers all
  file bytes. Opening an MDZ workbook never runs cells. For execution, --trust
  applies only to that invocation. Saves preserve the source format. YAML
  serialization can normalize formatting. Dependency scope is direct-only
  (non-transitive). Cell ids must be
  valid identifiers ([A-Za-z_][A-Za-z0-9_]*).
`.trimStart();

/**
 * Route argv to a command handler. Pure — returns a CommandResult.
 */
export async function dispatch(argv: string[]): Promise<CommandResult> {
  if (argv.length === 0 || argv.includes('-h') || argv.includes('--help')) {
    return { stdout: HELP, stderr: '', exitCode: 0 };
  }
  if (argv.includes('-V') || argv.includes('--version')) {
    return { stdout: `mtsw version ${VERSION}`, stderr: '', exitCode: 0 };
  }

  const [command, ...rest] = argv;
  try {
    switch (command) {
      case 'run':
        return await runCommand(rest);
      case 'validate':
        return validateCommand(rest);
      case 'graph':
        return graphCommand(rest);
      case 'describe':
        return describeCommand(rest);
      case 'strip':
        return stripCommand(rest);
      case 'new':
        return newCommand(rest);
      case 'capabilities':
        return capabilitiesCommand(rest);
      case 'templates':
        return templatesCommand(rest);
      case 'cell':
        return cellCommand(rest);
      case 'functions':
        return functionsCommand(rest);
      case 'meta':
        return metaCommand(rest);
      case 'import':
        return importCommand(rest);
      case 'pack':
      case 'extract':
        return transferCommand(command, rest);
      case 'export':
        return exportCommand(rest);
      case 'prove':
        return await leanCommand(rest, 'prove');
      case 'serve':
        return serveCommand();
      default:
        return { stdout: '', stderr: `Unknown command: ${command}\n${HELP}`, exitCode: 1 };
    }
  } catch (error) {
    // Defense-in-depth: handlers shouldn't throw, but if one does, still honor
    // the envelope contract when --json was requested.
    const message = error instanceof Error ? error.message : String(error);
    if (rest.includes('--json')) {
      return {
        stdout: jsonEnvelope(command, false, null, [`Internal error: ${message}`]),
        stderr: '',
        exitCode: 1,
      };
    }
    return { stdout: '', stderr: `Internal error: ${message}`, exitCode: 1 };
  }
}

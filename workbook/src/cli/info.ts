import { SCHEMA_VERSION } from '../document/contract.js';
import { capabilitiesInfo, listFunctions } from '../document/introspect.js';
import { type CommandResult } from './types.js';
import { jsonEnvelope } from './helpers.js';
import { TEMPLATES } from './templates.js';

/**
 * Shared `--json` vs human-text dispatch for introspection CLI commands
 * (`capabilities`, `functions`, `templates`). Uses substring `--json` detection.
 */
function renderInfoCommand(
  args: string[],
  command: string,
  data: unknown,
  lines: readonly string[]
): CommandResult {
  if (args.includes('--json')) {
    return { stdout: jsonEnvelope(command, true, data, []), stderr: '', exitCode: 0 };
  }
  return { stdout: lines.join('\n'), stderr: '', exitCode: 0 };
}

/**
 * Print the CLI version, the schema version, the supported and deferred cell types,
 * and the command list (`mtsw capabilities`).
 *
 * @param args - Command arguments. Only `--json` has an effect.
 * @returns Exit code 0 for a valid configuration, or 1 for an invalid format setting.
 */
export function capabilitiesCommand(args: string[]): CommandResult {
  let data: ReturnType<typeof capabilitiesInfo>;
  try {
    data = capabilitiesInfo();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return args.includes('--json')
      ? { stdout: jsonEnvelope('capabilities', false, null, [message]), stderr: '', exitCode: 1 }
      : { stdout: '', stderr: message, exitCode: 1 };
  }
  const lines = [
    `mtsw ${data.version} (schema ${SCHEMA_VERSION.major}.${SCHEMA_VERSION.minor})`,
    `supported cells: ${data.cellTypes.supported.join(', ')}`,
    `deferred cells: ${data.cellTypes.deferred.join(', ')}`,
    `commands: ${data.commands.join(', ')}`,
    `workbooks: ${data.formats.supported.join(', ')} (default ${data.formats.default}, execution requires --trust for ${data.formats.requiresTrust.join(', ')})`,
  ];
  return renderInfoCommand(args, 'capabilities', data, lines);
}

/**
 * List the names and descriptions of the templates that `mtsw new` accepts.
 *
 * @param args - Command arguments. Only `--json` has an effect.
 * @returns Always exit code 0.
 */
export function templatesCommand(args: string[]): CommandResult {
  const templates = Object.entries(TEMPLATES).map(([name, t]) => ({
    name,
    description: t.description,
  }));
  const lines = templates.map((t) => `${t.name} - ${t.description}`);
  return renderInfoCommand(args, 'templates', { templates }, lines);
}

/**
 * List the function names and constant names that expression cells can use
 * (`mtsw functions`).
 *
 * @param args - Command arguments. Only `--json` has an effect.
 * @returns Always exit code 0.
 */
export function functionsCommand(args: string[]): CommandResult {
  const data = listFunctions();
  const lines = [
    `functions (${data.functions.length}): ${data.functions.join(', ')}`,
    `constants (${data.constants.length}): ${data.constants.join(', ')}`,
  ];
  return renderInfoCommand(args, 'functions', data, lines);
}

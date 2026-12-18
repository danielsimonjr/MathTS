/**
 * Result of one CLI command handler. `main()` writes `stdout` and `stderr` to the
 * process streams and exits with `exitCode`. A handler returns this value and does
 * not write to the console itself.
 */
export interface CommandResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

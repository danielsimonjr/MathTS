import { createInterface } from 'node:readline';
import { Session } from '../execution/session.js';
import { handleRequest, type JsonRpcRequest } from '../execution/rpc.js';
import { type CommandResult } from './types.js';

/**
 * Run the JSON-RPC-over-stdio server loop until `shutdown`, stdin EOF, or a
 * termination signal. NDJSON via readline (chunked-input / CRLF safe). Events
 * for a run are flushed before that run's response (not mid-run in v1).
 */
export function runServer(
  input: NodeJS.ReadableStream = process.stdin,
  output: NodeJS.WritableStream = process.stdout
): Promise<void> {
  const session = new Session();
  const rl = createInterface({ input, crlfDelay: Infinity });
  const write = (obj: unknown): void => {
    output.write(`${JSON.stringify(obj)}\n`);
  };

  return new Promise<void>((resolve) => {
    let done = false;
    const finish = (): void => {
      if (done) return;
      done = true;
      process.removeListener('SIGINT', finish);
      process.removeListener('SIGTERM', finish);
      rl.close();
      resolve();
    };

    const processLine = async (line: string): Promise<void> => {
      if (done) return;
      const text = line.trim();
      if (!text) return;
      let request: unknown;
      try {
        request = JSON.parse(text);
      } catch {
        write({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
        return;
      }
      if (Array.isArray(request)) {
        write({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32600, message: 'Batch requests are not supported' },
        });
        return;
      }
      try {
        const { response, events, shutdown } = await handleRequest(
          session,
          request as JsonRpcRequest
        );
        for (const event of events) write(event);
        write(response);
        if (shutdown) finish();
      } catch (error) {
        // Defense-in-depth: a handler should never throw, but never crash the loop.
        write({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32603, message: error instanceof Error ? error.message : String(error) },
        });
      }
    };

    // Serialize: requests are processed strictly in arrival order (readline can
    // emit lines faster than an async handler completes, so a chain prevents
    // a later request from racing ahead of an earlier one).
    let queue: Promise<void> = Promise.resolve();
    rl.on('line', (line) => {
      queue = queue.then(() => processLine(line));
    });

    // On stdin EOF, wait for queued requests to finish processing (and writing)
    // before resolving — otherwise the last responses are lost.
    rl.on('close', () => {
      void queue.then(finish);
    });
    process.once('SIGINT', finish);
    process.once('SIGTERM', finish);
  });
}

/**
 * Start the JSON-RPC server on stdin and stdout (`mtsw serve`). The returned promise
 * resolves after `runServer()` stops.
 *
 * @returns Always exit code 0, with empty `stdout` and `stderr`.
 */
export async function serveCommand(): Promise<CommandResult> {
  await runServer();
  return { stdout: '', stderr: '', exitCode: 0 };
}

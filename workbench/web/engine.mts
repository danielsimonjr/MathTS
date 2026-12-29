import type { BackendDiagnostics, WorkbookBackendPreference } from '@danielsimonjr/mathts-workbook';
import { configureBackend } from '../../workbook/src/execution/backend.js';
import { executeRequest, releaseSession } from '../calculation.mjs';
import type { Run, RunReply } from '../contract.mjs';
import { checkedBrowserSnapshot } from './validation.mjs';
import { serve } from './worker-channel.mjs';

export type EngineRequest =
  | { kind: 'run'; request: Run }
  | { kind: 'configure'; backend: WorkbookBackendPreference }
  | { kind: 'release'; key: string };

export type EngineResult = RunReply | BackendDiagnostics | undefined;

serve<EngineRequest, EngineResult>(async (input) => {
  if (input.kind === 'configure') return { value: await configureBackend(input.backend) };
  if (input.kind === 'release') {
    releaseSession(input.key);
    return { value: undefined };
  }
  const { request } = input;
  const workbook = checkedBrowserSnapshot(request.workbook);
  if (request.only !== undefined && !workbook.cells.some((c) => c.id === request.only)) {
    throw new Error('No such cell in this workbook.');
  }
  const { response, transferList } = await executeRequest({ ...request, workbook });
  if (!response.ok) {
    // A run can exceed the response limit after populating the incremental cache.
    if (request.sessionKey) releaseSession(request.sessionKey);
    throw new Error(response.error);
  }
  return { value: response.report, transfer: transferList };
});

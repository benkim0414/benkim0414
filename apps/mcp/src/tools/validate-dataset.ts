import type { McpServer } from '@modelcontextprotocol/server';

import { validateDataset, type DatasetViolation } from '@benkim0414/schema';
import { readDataset, readSnapshot } from '@benkim0414/schema/d1';

import type { McpServerDeps } from '../server.ts';
import { datasetJsonEquals } from '../write.ts';
import { jsonResult } from './shared.ts';

export function registerValidateDataset(
  server: McpServer,
  deps: McpServerDeps,
): void {
  server.registerTool(
    'validate_dataset',
    {
      description:
        'Rebuild the data set from the tables, run every rule, and compare it with the snapshot. Reports a difference without repairing it.',
    },
    async () => {
      const rebuilt = await readDataset(deps.db);
      const violations = validateDataset(rebuilt);
      const snapshot = await readSnapshot(deps.db);
      let snapshotViolations: DatasetViolation[] = [];
      let snapshotValid = false;
      let matchesSnapshot = false;
      let snapshotVersion: number | null = null;

      if (snapshot) {
        snapshotVersion = snapshot.version;

        try {
          const snapshotDataset: unknown = JSON.parse(snapshot.data);
          snapshotViolations = validateDataset(snapshotDataset);
          snapshotValid = snapshotViolations.length === 0;
          matchesSnapshot = datasetJsonEquals(rebuilt, snapshotDataset);
        } catch {
          snapshotViolations = [
            {
              rule: 'snapshot.json',
              collection: 'dataset',
              recordId: '$',
              field: '$',
              message: 'The snapshot row is not valid JSON.',
            },
          ];
        }
      }

      return jsonResult({
        valid: violations.length === 0,
        matchesSnapshot,
        snapshotPresent: snapshot !== undefined,
        snapshotVersion,
        snapshotValid,
        snapshotViolations,
        violations,
      });
    },
  );
}

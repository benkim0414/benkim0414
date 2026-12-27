import type { McpServer } from '@modelcontextprotocol/server';

import type { McpServerDeps } from '../server.ts';
import { registerDeleteRecord } from './delete-record.ts';
import { registerDescribeCollection } from './describe-collection.ts';
import { registerGetRecord } from './get-record.ts';
import { registerListAuditLog } from './list-audit-log.ts';
import { registerListCollections } from './list-collections.ts';
import { registerListRecords } from './list-records.ts';
import { registerReorderRecords } from './reorder-records.ts';
import { registerUpsertRecord } from './upsert-record.ts';
import { registerValidateDataset } from './validate-dataset.ts';

export function registerTools(server: McpServer, deps: McpServerDeps): void {
  registerListCollections(server, deps);
  registerDescribeCollection(server);
  registerListRecords(server, deps);
  registerGetRecord(server, deps);
  registerUpsertRecord(server, deps);
  registerDeleteRecord(server, deps);
  registerReorderRecords(server, deps);
  registerValidateDataset(server, deps);
  registerListAuditLog(server, deps);
}

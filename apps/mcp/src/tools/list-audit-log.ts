import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import type { McpServerDeps } from '../server.ts';
import { jsonResult } from './shared.ts';

interface AuditRow {
  readonly id: number;
  readonly time: string;
  readonly github_login: string;
  readonly tool: string;
  readonly collection: string;
  readonly record_id: string;
  readonly record_before: string | null;
  readonly record_after: string | null;
}

const parseJson = (value: string | null): unknown =>
  value === null ? null : JSON.parse(value);

export function registerListAuditLog(
  server: McpServer,
  deps: McpServerDeps,
): void {
  server.registerTool(
    'list_audit_log',
    {
      description:
        'Read the write audit log, newest first. There is no undo tool.',
      inputSchema: z.object({
        limit: z.number().int().min(1).max(200).optional(),
      }),
    },
    async ({ limit }) => {
      const result = await deps.db
        .prepare(
          'SELECT id, time, github_login, tool, collection, record_id, record_before, record_after FROM audit_log ORDER BY id DESC LIMIT ?',
        )
        .bind(limit ?? 50)
        .all<AuditRow>();

      return jsonResult({
        entries: result.results.map((row) => ({
          id: row.id,
          time: row.time,
          githubLogin: row.github_login,
          tool: row.tool,
          collection: row.collection,
          recordId: row.record_id,
          recordBefore: parseJson(row.record_before),
          recordAfter: parseJson(row.record_after),
        })),
      });
    },
  );
}

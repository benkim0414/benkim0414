import path from 'node:path';

import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    cloudflareTest(async () => {
      const migrations = await readD1Migrations(
        path.join(__dirname, '../../packages/schema/migrations'),
      );

      return {
        main: './src/index.ts',
        miniflare: {
          compatibilityDate: '2026-12-24',
          compatibilityFlags: ['nodejs_compat'],
          d1Databases: {
            DB: 'mcp-test-db',
          },
          bindings: {
            TEST_MIGRATIONS: migrations,
            MCP_SERVER_URL: 'https://mcp.test/mcp',
            AUTH_SERVER_URL: 'https://auth.test',
          },
          serviceBindings: {
            AUTH: () =>
              new Response('The auth Worker is not available in tests.', {
                status: 503,
              }),
          },
        },
      };
    }),
  ],
  test: {
    watch: false,
    // The first request loads the whole Worker. That takes more than the default
    // 5 seconds on a busy CI runner.
    testTimeout: 30_000,
    globals: true,
    include: ['src/**/*.spec.ts'],
    reporters: ['default'],
    coverage: {
      reportsDirectory: '../../coverage/apps/mcp',
      provider: 'v8',
    },
  },
});

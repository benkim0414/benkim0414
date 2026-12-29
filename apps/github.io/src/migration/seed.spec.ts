import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { datasetSchema, validateDataset } from '@benkim0414/schema';
import { moduleDataset } from './build-dataset';

describe('data backend seed', () => {
  it('exports canonical JSON that the shared schema preserves', () => {
    const canonical = JSON.parse(
      JSON.stringify(datasetSchema.parse(moduleDataset)),
    );

    expect(moduleDataset).toStrictEqual(canonical);
  });

  it('validates the module data set and writes it when SEED_OUT is set', () => {
    const violations = validateDataset(moduleDataset);

    if (process.env.SEED_OUT) {
      let workspaceRoot = process.cwd();

      while (!existsSync(join(workspaceRoot, 'pnpm-workspace.yaml'))) {
        const parent = dirname(workspaceRoot);

        if (parent === workspaceRoot) {
          break;
        }

        workspaceRoot = parent;
      }

      const outputPath = join(workspaceRoot, 'tmp/data-backend/seed.json');

      mkdirSync(dirname(outputPath), { recursive: true });
      writeFileSync(
        outputPath,
        `${JSON.stringify(moduleDataset, null, 2)}\n`,
        'utf8',
      );
    }

    expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
  });
});

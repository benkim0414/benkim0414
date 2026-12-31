#!/usr/bin/env node
// A local data API for the data-loading journey. It serves only the synthetic data
// set of packages/schema. It needs Node 24, which can import TypeScript.
//
//   node .claude/skills/verify/scripts/data-api.mjs <port> <ok|hang>
//   node .claude/skills/verify/scripts/data-api.mjs --write <path>
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname } from 'node:path';

import { syntheticPortfolioDataset } from '../../../../packages/schema/src/fixtures/dataset.ts';

const body = JSON.stringify(syntheticPortfolioDataset);
const [first, second] = process.argv.slice(2);

if (first === '--write' && second) {
  mkdirSync(dirname(second), { recursive: true });
  writeFileSync(second, body);
} else if (/^\d+$/.test(first ?? '') && ['ok', 'hang'].includes(second)) {
  createServer((request, response) => {
    console.log(`${request.method} ${request.url}`);
    if (second === 'hang') return;
    const found = request.url === '/v1/snapshot';
    response.writeHead(found ? 200 : 404, {
      'access-control-allow-origin': '*',
      'content-type': 'application/json',
    });
    response.end(found ? body : '{}');
  }).listen(Number(first), '127.0.0.1');
} else {
  console.error('Usage: data-api.mjs <port> <ok|hang> | --write <path>');
  process.exitCode = 1;
}

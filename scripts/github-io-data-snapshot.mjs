#!/usr/bin/env node
// Writes the fallback snapshot that a release bundles. Each failure stops the
// release, so that it cannot contain a missing, old, or invalid snapshot.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import {
  datasetSchema,
  validateDataset,
} from '../packages/schema/src/index.ts';

const OUTPUT_PATH = 'apps/github.io/public/data/snapshot.json';
const TIMEOUT_MS = 30_000;

async function downloadDataset(apiUrl) {
  const url = `${apiUrl.replace(/\/+$/, '')}/v1/snapshot`;
  let response;
  let text;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    text = await response.text();
  } catch (error) {
    throw new Error(`The request for ${url} failed: ${error.message}`);
  }
  if (!response.ok) {
    throw new Error(`The request for ${url} gave status ${response.status}.`);
  }
  let input;
  try {
    input = JSON.parse(text);
  } catch {
    throw new Error(`The response of ${url} is not valid JSON.`);
  }
  const violations = validateDataset(input);
  if (violations.length > 0) {
    throw new Error(
      [
        `The data set of ${url} is not valid.`,
        ...violations.map(
          ({ rule, collection, recordId, field, message }) =>
            `${rule}: ${collection}/${recordId}/${field}: ${message}`,
        ),
      ].join('\n'),
    );
  }

  return datasetSchema.parse(input);
}

try {
  rmSync(OUTPUT_PATH, { force: true });
  const apiUrl = process.env.DATA_API_URL;
  if (!apiUrl) {
    throw new Error('Set DATA_API_URL to the address of the data API.');
  }
  const dataset = await downloadDataset(apiUrl);
  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  writeFileSync(OUTPUT_PATH, JSON.stringify(dataset));
  console.log(`Wrote ${OUTPUT_PATH}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

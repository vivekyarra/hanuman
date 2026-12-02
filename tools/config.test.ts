// devvit.json must validate against the official schema shipped with @devvit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';

test('devvit.json matches the Devvit config schema', () => {
  const schema = JSON.parse(readFileSync('node_modules/@devvit/shared-types/schemas/config-file.v1.json', 'utf8'));
  const cfg = JSON.parse(readFileSync('devvit.json', 'utf8'));
  const products = JSON.parse(readFileSync('node_modules/@devvit/shared-types/schemas/products.json', 'utf8'));
  const ajv = new Ajv2020({ strict: false, allErrors: true, logger: false });
  ajv.addSchema(products, 'https://developers.reddit.com/schema/products.json');
  const validate = ajv.compile(schema);
  const ok = validate(cfg);
  assert.ok(ok, JSON.stringify(validate.errors, null, 2));
});

test('app is never published by a script', () => {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  for (const [k, v] of Object.entries<string>(pkg.scripts)) assert.ok(!/devvit publish/.test(v), `script ${k} publishes`);
});

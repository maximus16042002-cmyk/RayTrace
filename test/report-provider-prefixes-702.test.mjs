import test from 'node:test';
import assert from 'node:assert/strict';
import { redact } from '../proxy/redact.mjs';
import { redactSecrets } from '../src/report.mjs';

// Fake values in each provider's documented shape, built from parts so this
// file holds nothing a secret scanner would flag (#702).
const HEX40 = 'a1b2c3d4e5f60718293a' + '4b5c6d7e8f9012345678';
const ALNUM40 = 'Q7wE2rT9yU4iO1pA6sD3' + 'fG8hJ5kL0zX2cV7bN4mM';
const TOKENS = [
  ['pulumi_token', 'pu' + 'l-' + HEX40],
  ['newrelic_key', 'NR' + 'AK-' + 'Q7WE2RT9YU4IO1PA6SD3FG8HJ5K'],
  ['heroku_api_key', 'HR' + 'KU-' + 'AA' + (ALNUM40 + ALNUM40).slice(0, 56) + '_-'],
  ['doppler_token', 'dp.' + 'audit.' + ALNUM40],
];
const reportText = (out) => (typeof out === 'string' ? out : out.text);

test('Pulumi, New Relic, Heroku and Doppler audit tokens are masked by their prefix', () => {
  for (const [type, token] of TOKENS) {
    const { text, counts } = redact(`$ echo $PROVIDER_TOKEN\n${token} end`);
    assert.ok(!text.includes(token), `${type} leaked by the proxy: ${text}`);
    assert.equal(counts[type], 1, `${type}: ${JSON.stringify(counts)}`);
    assert.ok(text.endsWith(`[REDACTED:${type}] end`), text);
    assert.ok(!reportText(redactSecrets(`${token} end`)).includes(token.slice(5)), `${type} leaked by the report`);
  }
});

test("an Atlassian token's =checksum tail is masked with the rest of it", () => {
  const token = 'ATATT3' + 'xFfGF0' + (ALNUM40 + ALNUM40 + ALNUM40 + ALNUM40).slice(0, 170) + '=9A1B2C3D';
  const { text } = redact(`token: ${token} end`);
  assert.equal(text, 'token: [REDACTED:atlassian_token] end');
  assert.equal(reportText(redactSecrets(`${token} end`)).includes('9A1B2C3D'), false);
});

test('words that only start like these prefixes are left alone', () => {
  for (const word of ['pul-request', 'pul-' + HEX40.slice(0, 39), 'NRAK-123', 'HRKU-short', 'HRKU-' + 'AB' + ALNUM40, 'dp.audit.short', 'ATATT3 docs']) {
    assert.equal(redact(`see ${word} here`).text, `see ${word} here`, word);
  }
});

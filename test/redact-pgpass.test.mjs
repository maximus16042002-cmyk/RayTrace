import test from 'node:test';
import assert from 'node:assert/strict';
import { redact } from '../proxy/redact.mjs';
import { redactSecrets } from '../src/report.mjs';

// Fake value, built from parts (#724).
const S = 'Zx9Qw7Er5Ty3' + 'Ui1Op8As';
const reportText = (out) => (typeof out === 'string' ? out : out.text);

test("a ~/.pgpass line's password is masked and the other fields stay readable", () => {
  for (const [line, kept] of [
    [`db.internal:5432:app:admin:${S}`, 'db.internal:5432:app:admin:'],
    [`*:*:*:postgres:${S}`, '*:*:*:postgres:'],
    [`localhost:*:*:ci_user:${S}`, 'localhost:*:*:ci_user:'],
    [`db:5432:app:admin:p\\:art${S}`, 'db:5432:app:admin:'],
  ]) {
    const { text, counts } = redact(`$ cat ~/.pgpass\n${line}\n`);
    assert.equal(text, `$ cat ~/.pgpass\n${kept}[REDACTED:pgpass_password]\n`, line);
    assert.deepEqual(counts, { pgpass_password: 1 }, line);
    assert.equal(reportText(redactSecrets(`$ cat ~/.pgpass\n${line}\n`)), `$ cat ~/.pgpass\n${kept}[REDACTED]\n`, line);
  }
});

test('several lines, and lines inside a JSON-escaped tool result, are all masked', () => {
  const file = `db1:5432:a:u:${S}1\ndb2:6432:b:v:${S}2`;
  assert.equal(redact(file).counts.pgpass_password, 2);
  const escaped = JSON.stringify({ output: `${file}\n` });
  const { text } = redact(escaped);
  assert.ok(!text.includes(S), text);
  assert.ok(!reportText(redactSecrets(escaped)).includes(S));
  // The last line of a JSON string with no trailing newline keeps its closing quote.
  assert.equal(redact(JSON.stringify({ output: `db:5432:a:u:${S}` })).text, '{"output":"db:5432:a:u:[REDACTED:pgpass_password]"}');
  assert.equal(reportText(redactSecrets(JSON.stringify({ output: `db:5432:a:u:${S}` }))), '{"output":"db:5432:a:u:[REDACTED]"}');
});

test('colon-separated text that is not a .pgpass line stays readable', () => {
  for (const text of [
    'root:x:0:0:root:/root:/bin/bash',
    'daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin',
    '2026-12-13 10:20:30',
    'see db.internal:5432:app:admin:pw in the docs',
    'host:port:database:username:password',
    'a:b:c:d:e',
  ]) {
    assert.equal(redact(text).text, text, text);
    assert.equal(reportText(redactSecrets(text)), text, text);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { rulesOnlySummary } from './summaries.mjs';

// #703: the rules-only summary kept its own shell-tool list without
// `powershell` and `terminal`, so their failures read as ordinary steps.
const entry = { payload: { model: 'gpt', input: [] }, response: { status: 'completed', output: [] } };
const failing = 'ok\nError: missing file foo.mjs\ndone';

for (const from of ['Bash', 'PowerShell', 'powershell', 'terminal', 'shell_command', 'run_terminal_cmd']) {
  test(`a failed ${from} command is summarised as an issue`, () => {
    assert.equal(rulesOnlySummary(entry, 'x', [{ from, output: failing }]).text, `Hit an issue in ${from}: Error: missing file foo.mjs`);
  });
}

test('a PowerShell result that is only a non-zero exit is an issue', () => {
  assert.match(rulesOnlySummary(entry, 'y', [{ from: 'PowerShell', output: 'Exit code 1' }]).text, /^Hit an issue in PowerShell: /);
});

test('an error line read by a file tool is still not a failed command', () => {
  const text = rulesOnlySummary(entry, 'z', [{ from: 'Read', output: 'throw new Error("missing url in src/a.mjs");' }]).text;
  assert.doesNotMatch(text, /Hit an issue/);
});

test("Claude Code's `Exit code N` and `exit status N` are read as failures for any shell tool", () => {
  for (const output of ['Exit code 1', 'Exit code: 2', 'exit status 127', 'exit 3']) {
    assert.match(rulesOnlySummary(entry, 'w', [{ from: 'Bash', output }]).text, /^Hit an issue in Bash: /, output);
  }
  for (const output of ['Exit code 0', 'exit status 0', 'exited cleanly']) {
    assert.doesNotMatch(rulesOnlySummary(entry, 'w', [{ from: 'Bash', output }]).text, /Hit an issue/, output);
  }
});

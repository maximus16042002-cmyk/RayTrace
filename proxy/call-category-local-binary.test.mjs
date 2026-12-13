import test from 'node:test';
import assert from 'node:assert/strict';
import { shellCategory } from './call-category.mjs';
import { isTestRunnerCommand } from './test-claims.mjs';

// #705: pnpm, yarn and bun run a local binary when no script has that name.
test('a binary run through pnpm, yarn or bun is placed as that binary', () => {
  for (const [command, category] of [
    ['pnpm vitest run', 'test'], ['yarn jest', 'test'], ['bun vitest', 'test'], ['pnpm playwright test', 'test'],
    ['yarn mocha', 'test'], ['pnpm eslint .', 'test'], ['pnpm prettier --check .', 'test'],
    ['pnpm --filter web vitest run', 'test'], ['pnpm -C app vitest', 'test'],
  ]) assert.equal(shellCategory(command), category, command);
});

test("the binary's own flags still decide: --fix and --write edit", () => {
  assert.equal(shellCategory('yarn eslint --fix .'), 'edit');
  assert.equal(shellCategory('yarn prettier --write .'), 'edit');
});

test('it agrees with the test-run detector', () => {
  for (const command of ['pnpm vitest run', 'yarn jest', 'bun vitest', 'pnpm playwright test', 'yarn mocha']) {
    assert.equal(isTestRunnerCommand(command), true, command);
    assert.equal(shellCategory(command), 'test', command);
  }
});

test('script names and npm keep their categories', () => {
  for (const [command, category] of [
    ['pnpm build', 'build'], ['pnpm dev', 'run'], ['pnpm test', 'test'], ['pnpm tsc', 'test'], ['yarn', 'build'], ['bun ./x.ts', 'run'],
  ]) assert.equal(shellCategory(command), category, command);
  assert.equal(shellCategory('npm vitest'), null); // npm runs binaries only through exec or npx
  assert.equal(shellCategory('pnpm deploy'), null);
});

test('a fixing script is an edit even though its name starts with lint or check', () => {
  for (const command of ['npm run lint:fix', 'pnpm lint:fix', 'make lint-fix', 'npm run check:fix', 'npm run fix:lint']) {
    assert.equal(shellCategory(command), 'edit', command);
  }
  for (const command of ['npm run lint', 'npm run format:check', 'npm run lint:fixtures']) assert.equal(shellCategory(command), 'test', command);
});

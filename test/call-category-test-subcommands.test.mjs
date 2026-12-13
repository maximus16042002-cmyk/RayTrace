// #726: test, build and run subcommands of tools that test-claims already knows,
// and the launchers it treats as launchers, get the same category in the trace.
import test from 'node:test';
import assert from 'node:assert/strict';

import { shellCategory } from '../proxy/call-category.mjs';
import { isTestRunnerCommand } from '../proxy/test-claims.mjs';

test('every command test-claims counts as a test run is categorised as test', () => {
  for (const command of ['swift test', 'php artisan test', 'cargo nextest run', 'mix test', 'rails test', 'rake test',
    'bundle exec rake test', 'composer test', 'dart test', 'flutter test', 'bazel test //...', 'bazelisk test //app:all',
    'sbt test', 'stack test', 'cabal test', 'zig build test', 'pipenv run pytest -q', 'hatch run test', 'rye run test',
    'conda run -n env pytest', 'pdm run --frozen pytest tests/']) {
    assert.equal(isTestRunnerCommand(command), true, command);
    assert.equal(shellCategory(command), 'test', command);
  }
});

test('build and run subcommands of the same tools are placed too', () => {
  const cases = {
    'swift build': 'build', 'swift package resolve': 'build', 'swift run': 'run', 'swift script.swift': 'run',
    'bazel build //...': 'build', 'bazel run //app': 'run', 'flutter build apk': 'build', 'flutter pub get': 'build',
    'dart run bin/main.dart': 'run', 'mix compile': 'build', 'mix deps.get': 'build', 'mix phx.server': 'run',
    'sbt compile': 'build', 'sbt run': 'run', 'cabal build': 'build', 'stack exec app': 'run', 'rails server': 'run',
    'zig build': 'build', 'composer run test': 'test', 'composer run-script lint': 'test', 'flutter analyze': 'test',
    'pipenv install': 'build', 'hatch run build': 'build', 'rye run dev': 'run',
    // A launcher flag's value is not the program: this was the `httpx` program before.
    'uv run --with httpx python app.py': 'run', 'conda run --name env python app.py': 'run',
  };
  for (const [command, category] of Object.entries(cases)) assert.equal(shellCategory(command), category, command);
});

test('what was already placed stays as it was', () => {
  const cases = {
    'composer install': 'build', 'composer require monolog/monolog': 'build', 'php artisan migrate': 'run',
    'php script.php': 'run', 'uv run pytest': 'test', 'uv run check.py': 'run',
    'poetry run black .': 'edit', 'bundle exec rspec': 'test', 'bundle install': 'build', 'conda install numpy': 'build',
    'cargo test': 'test', 'go test ./...': 'test', 'dotnet test': 'test',
  };
  for (const [command, category] of Object.entries(cases)) assert.equal(shellCategory(command), category, command);
  // Subcommands no rule places are left to the model, as before.
  for (const command of ['rails db:migrate', 'mix format', 'composer dump-autoload']) assert.equal(shellCategory(command), null, command);
});

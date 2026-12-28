import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/dev-stage.mjs', import.meta.url));
// Async subprocesses keep the test runner responsive under parallel load.
const launch = (...args) =>
  new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script, ...args], { timeout: 30000 });
    let stdout = '',
      stderr = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (data) => {
      stdout += data;
    });
    child.stderr.on('data', (data) => {
      stderr += data;
    });
    child.on('error', reject);
    child.on('close', (status, signal) => {
      if (signal) {
        reject(new Error('launcher terminated: ' + signal));
        return;
      }
      resolve({ status, stdout, stderr });
    });
  });

test('the project exposes only Stage 1, 2 and 3 launch scripts', () => {
  const { scripts } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.deepEqual(
    Object.keys(scripts).filter((name) => /^stage\d+$/.test(name)),
    ['stage1', 'stage2', 'stage3'],
  );
});

test('Stage 3 validates launch options without starting Vite', async () => {
  for (const args of [
    ['3', '--check'],
    ['3', '--diamond', '--check'],
  ]) {
    const result = await launch(...args);
    assert.equal(result.status, 0);
    assert.equal(result.stderr, '');
    const config = JSON.parse(result.stdout.trim().replace('[SYNC DEV] ', ''));
    assert.equal(config.stageId, 3);
    assert.deepEqual(config.gems, args.includes('--diamond') ? ['blue', 'green'] : []);
  }
});

test('invalid arguments produce actionable errors and usage', async () => {
  for (const stage of ['0', '2.5', '5']) {
    const result = await launch(stage);
    assert.equal(result.status, 2);
    assert.equal(result.stderr.trim(), '[SYNC DEV] Invalid stage. Available stages: 1, 2, 3.');
  }
  for (const [args, message] of [
    [['2', '--example'], /Unknown option: --example/],
    [['2', '--diamonds=stage2'], /Unknown diamond for Stage 2: stage2/],
    [['2', '--diamond', '--diamonds=stage1'], /Specify at most one diamond option/],
  ]) {
    const result = await launch(...args);
    assert.equal(result.status, 2);
    assert.match(result.stderr, message);
    assert.match(result.stderr, /Usage: npm run stage2/);
  }
});

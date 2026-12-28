import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { commitTitle, deploy } from '../scripts/deploy.mjs';

/** Real git with a local remote; only GitHub itself is faked. */
function setup(t, { conclusion = 'success' } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'sync-deploy-'));
  t.after(() => rmSync(root, { recursive: true, force: true, maxRetries: 5 }));
  // Git hooks set GIT_DIR and friends, which would point these commands at the real project.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')),
  );
  const git = (cwd, ...args) => {
    const result = spawnSync('git', args, { cwd, env, encoding: 'utf8' });
    return {
      ok: result.status === 0,
      output: result.stdout.trimEnd(),
      error: result.stderr.trim(),
    };
  };
  const must = (cwd, ...args) => {
    const result = git(cwd, ...args);
    assert.ok(result.ok, `git ${args.join(' ')}: ${result.error}`);
    return result.output;
  };
  const remote = join(root, 'remote.git');
  const work = join(root, 'work');
  const other = join(root, 'other');
  must(root, 'init', '--bare', '-b', 'main', remote);
  const configure = (cwd) => {
    must(cwd, 'config', 'user.name', 'Test');
    must(cwd, 'config', 'user.email', 'test@example.com');
    must(cwd, 'config', 'commit.gpgsign', 'false');
    must(cwd, 'config', 'core.autocrlf', 'false');
  };
  must(root, 'clone', remote, work);
  configure(work);
  must(work, 'switch', '-C', 'main');
  writeFileSync(join(work, 'game.txt'), 'start\n');
  must(work, 'add', '.');
  must(work, 'commit', '-m', 'start');
  must(work, 'push', '-u', 'origin', 'main');
  must(root, 'clone', remote, other);
  configure(other);

  const calls = [];
  const start = (options = {}) => {
    const answers = ['nieuwe deur', 'ja'];
    return deploy({
      run: (command, args) => {
        calls.push([command, ...args].join(' '));
        assert.equal(command, 'git', 'no other program is needed');
        return git(work, ...args);
      },
      check: () => ({ ok: true }),
      findPipeline: async () => ({ status: 'completed', conclusion, url: 'run-url' }),
      ask: async () => answers.shift(),
      log: () => {},
      wait: async () => {},
      ...options,
    });
  };
  const online = (file) => git(remote, 'show', `main:${file}`).output;
  return { work, other, must, calls, start, online };
}

test('deploy brings uncommitted work to main without a pull request', async (t) => {
  const { work, must, calls, start, online } = setup(t);
  writeFileSync(join(work, 'door.txt'), 'open\n');
  assert.equal(await start(), 'deployed');
  assert.equal(online('door.txt'), 'open');
  assert.equal(must(work, 'branch', '--show-current'), 'main');
  assert.equal(must(work, 'rev-parse', 'HEAD'), must(work, 'rev-parse', 'origin/main'));
  assert.ok(!calls.some((call) => /--force|push -f/.test(call)));
  assert.equal(await start(), 'nothing');
});

test('deploy keeps newer work from main', async (t) => {
  const { work, other, must, start, online } = setup(t);
  writeFileSync(join(other, 'other.txt'), 'new\n');
  must(other, 'add', '.');
  must(other, 'commit', '-m', 'other');
  must(other, 'push', 'origin', 'main');
  writeFileSync(join(work, 'door.txt'), 'open\n');
  assert.equal(await start(), 'deployed');
  assert.equal(online('other.txt'), 'new');
  assert.equal(online('door.txt'), 'open');
});

test('deploy stops on a conflict without pushing and keeps the work', async (t) => {
  const { work, other, must, calls, start, online } = setup(t);
  writeFileSync(join(other, 'game.txt'), 'theirs\n');
  must(other, 'commit', '-am', 'theirs');
  must(other, 'push', 'origin', 'main');
  writeFileSync(join(work, 'game.txt'), 'mine\n');
  await assert.rejects(start(), /botst met nieuwer werk[\s\S]*game\.txt/);
  assert.equal(online('game.txt'), 'theirs');
  assert.equal(readFileSync(join(work, 'game.txt'), 'utf8'), 'mine\n');
  assert.equal(must(work, 'status', '--porcelain'), '');
  assert.ok(!calls.some((call) => call.startsWith('git push')));
});

test('deploy changes nothing without a yes or in a trial run', async (t) => {
  const { work, must, start } = setup(t);
  writeFileSync(join(work, 'door.txt'), 'open\n');
  const answers = ['nieuwe deur', 'nee'];
  await assert.rejects(start({ ask: async () => answers.shift() }), /Gestopt/);
  assert.equal(await start({ dryRun: true }), 'dry-run');
  assert.equal(must(work, 'log', '--format=%s'), 'start');
  assert.equal(must(work, 'status', '--porcelain'), '?? door.txt');
});

test('deploy sends nothing when the local check fails, and can be started again', async (t) => {
  const { work, start, online } = setup(t);
  writeFileSync(join(work, 'door.txt'), 'open\n');
  await assert.rejects(start({ check: () => ({ ok: false }) }), /controle is mislukt/);
  assert.equal(online('door.txt'), '');
  // The work is already committed, so only the confirmation is asked.
  assert.equal(await start({ ask: async () => 'ja' }), 'deployed');
  assert.equal(online('door.txt'), 'open');
});

test('deploy does not overwrite work that reached main during the check', async (t) => {
  const { work, other, must, start, online } = setup(t);
  writeFileSync(join(work, 'door.txt'), 'open\n');
  const check = () => {
    writeFileSync(join(other, 'other.txt'), 'new\n');
    must(other, 'add', '.');
    must(other, 'commit', '-m', 'other');
    must(other, 'push', 'origin', 'main');
    return { ok: true };
  };
  await assert.rejects(start({ check }), /Pushen is mislukt/);
  assert.equal(online('other.txt'), 'new');
  assert.equal(online('door.txt'), '');
});

test('deploy reports a failed pipeline', async (t) => {
  const { work, start } = setup(t, { conclusion: 'failure' });
  writeFileSync(join(work, 'door.txt'), 'open\n');
  await assert.rejects(start(), /online zetten is mislukt/);
});

test('deploy still succeeds when the pipeline cannot be followed', async (t) => {
  const { work, start, online } = setup(t);
  writeFileSync(join(work, 'door.txt'), 'open\n');
  assert.equal(await start({ findPipeline: async () => null }), 'sent');
  assert.equal(online('door.txt'), 'open');
});

test('deploy adds a commit type when it is missing', () => {
  assert.equal(commitTitle('nieuwe deur'), 'feat: nieuwe deur');
  assert.equal(commitTitle('fix(menu): knop'), 'fix(menu): knop');
});

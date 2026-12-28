import { spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';
import { pathToFileURL } from 'node:url';

const SITE = 'https://jaszy-md.github.io/SYNC/';
const REPOSITORY = 'jaszy-md/SYNC';
const ACTIONS = `https://github.com/${REPOSITORY}/actions`;
// Without a login GitHub answers 60 questions an hour, so ask twice a minute for 20 minutes.
const POLL_MS = 30_000;
const MAX_POLLS = 40;
const COMMIT_TYPE = /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore)(\([^)]+\))?!?: /;

/** An expected stop: only the message is shown, no stack trace. */
export class DeployStop extends Error {}

export function commitTitle(description) {
  const text = description.trim();
  return COMMIT_TYPE.test(text) ? text : `feat: ${text}`;
}

function runCommand(command, args, { show = false } = {}) {
  const result = spawnSync(command, args, {
    encoding: 'utf8',
    stdio: show ? 'inherit' : ['ignore', 'pipe', 'pipe'],
  });
  const output = `${result.stdout ?? ''}`.trimEnd();
  if (result.error?.code === 'ENOENT')
    throw new DeployStop(
      `Het programma "${command}" is niet gevonden. Sluit je terminal of VS Code helemaal af en probeer opnieuw.`,
    );
  const error = result.error?.message ?? `${result.stderr ?? ''}`.trim();
  return { ok: result.status === 0, output, error };
}

function runCheck() {
  // npm is a .cmd file on Windows, so start its script with Node instead.
  return runCommand(process.execPath, [process.env.npm_execpath, 'run', 'check'], { show: true });
}

// The repository is public, so following the pipeline needs no login and no extra program.
async function findPublicPipeline(commit) {
  try {
    const response = await fetch(
      `https://api.github.com/repos/${REPOSITORY}/actions/workflows/ci.yml/runs?head_sha=${commit}&event=push`,
      { signal: AbortSignal.timeout(10_000) },
    );
    const [run] = (await response.json()).workflow_runs ?? [];
    return run && { status: run.status, conclusion: run.conclusion, url: run.html_url };
  } catch {
    // Following is a service only: the work is already sent.
    return null;
  }
}

export async function deploy({
  run = runCommand,
  check = runCheck,
  findPipeline = findPublicPipeline,
  ask,
  log = console.log,
  wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  dryRun = false,
}) {
  const need = (message, command, ...args) => {
    const result = run(command, args);
    if (!result.ok) throw new DeployStop(`${message}\n${result.error || result.output}`.trim());
    return result.output;
  };

  need(
    'Je zit niet op een branch. Ga eerst terug met: git switch main',
    'git',
    'symbolic-ref',
    '--short',
    'HEAD',
  );
  if (run('git', ['ls-files', '--unmerged']).output)
    throw new DeployStop('Er staat nog een conflict open. Los dat eerst op.');
  need(
    'De nieuwste main ophalen is mislukt. Heb je internet, en toegang tot de repository?',
    'git',
    'fetch',
    'origin',
    'main',
  );

  const readStatus = () =>
    need('Git status lezen is mislukt.', 'git', 'status', '--porcelain', '--untracked-files=all');
  const status = readStatus();
  const commits = need(
    'Commits lezen is mislukt.',
    'git',
    'log',
    '--format=%h %s',
    'origin/main..HEAD',
  );
  if (!status && !commits) {
    log('Er is niets nieuws om online te zetten.');
    return 'nothing';
  }
  if (/(^|[\s/"])\.env/m.test(status))
    throw new DeployStop('Er staat een .env-bestand tussen. Dat hoort niet op GitHub.');

  if (commits) log(`\nCommits die meegaan:\n${commits}`);
  if (status) log(`\nBestanden die meegaan:\n${status}`);
  if (dryRun) {
    log('\nProef: er is niets gewijzigd of verstuurd.');
    return 'dry-run';
  }

  const description = status ? await ask('\nWat is er veranderd? (korte zin) ') : '';
  if (status && !description.trim()) throw new DeployStop('Geen omschrijving, dus gestopt.');
  const answer = await ask('Dit komt voor iedereen online. Doorgaan? (ja/nee) ');
  if (!/^ja?$/i.test(answer.trim())) throw new DeployStop('Gestopt. Er is niets gewijzigd.');

  if (status) {
    need('Bestanden toevoegen is mislukt.', 'git', 'add', '--all');
    need('Committen is mislukt.', 'git', 'commit', '-m', commitTitle(description));
  }
  if (!run('git', ['merge-base', '--is-ancestor', 'origin/main', 'HEAD']).ok) {
    log('Nieuw werk van main samenvoegen...');
    const merge = run('git', ['merge', '--no-edit', 'origin/main']);
    if (!merge.ok) {
      const files = run('git', ['diff', '--name-only', '--diff-filter=U']).output;
      run('git', ['merge', '--abort']);
      throw new DeployStop(
        `Je werk botst met nieuwer werk op main. Er is niets verstuurd.\nJe werk staat veilig in een lokale commit.\n${files || merge.error}`,
      );
    }
  }

  const head = need('De commit lezen is mislukt.', 'git', 'rev-parse', 'HEAD');
  log('\nCode controleren...');
  if (!check().ok)
    throw new DeployStop(
      'De controle is mislukt. Er is niets verstuurd; je werk staat in een lokale commit.\nLos de fout op en start opnieuw.',
    );

  log('Versturen naar GitHub...');
  // Never forced: when main moved in the meantime, git refuses and nothing is lost.
  need(
    'Pushen is mislukt. Er is niets verstuurd. Staat er net nieuw werk op main, start dan opnieuw.',
    'git',
    'push',
    'origin',
    `${head}:refs/heads/main`,
  );

  log('Verstuurd. GitHub test, bouwt en publiceert nu. Je mag dit venster sluiten.');
  for (let count = 0; count < MAX_POLLS; count += 1) {
    const pipeline = await findPipeline(head);
    if (pipeline?.status === 'completed') {
      if (pipeline.conclusion !== 'success')
        throw new DeployStop(`Verstuurd, maar online zetten is mislukt. Bekijk ${pipeline.url}`);
      log(`\nKlaar, het staat online: ${SITE}`);
      return 'deployed';
    }
    await wait(POLL_MS);
  }
  log(`Verstuurd, maar de uitslag is nog niet bekend. Bekijk ${ACTIONS}`);
  return 'sent';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  try {
    await deploy({
      ask: (question) => terminal.question(question),
      dryRun: process.argv.includes('--proef'),
    });
  } catch (error) {
    if (!(error instanceof DeployStop)) throw error;
    console.error(`\n${error.message}`);
    process.exitCode = 1;
  } finally {
    terminal.close();
  }
}

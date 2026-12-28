import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../src/', import.meta.url));
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)],
  );

test('stages import only their own feature and core, entities, ui or shared', () => {
  const violations = [];
  for (const file of walk(path.join(root, 'stages')).filter((f) => f.endsWith('.js'))) {
    const ownStage = path.relative(root, file).split(path.sep)[1];
    for (const match of readFileSync(file, 'utf8').matchAll(
      /(?:from\s*|import\s*\(\s*|import\s*)['"]([^'"]+)['"]/g,
    )) {
      assert.ok(match[1].startsWith('.'), 'stage imports must be relative: ' + file);
      const target = path
        .relative(root, path.resolve(path.dirname(file), match[1]))
        .split(path.sep);
      const allowed =
        ['core', 'entities', 'ui', 'shared'].includes(target[0]) ||
        (target[0] === 'stages' && target[1] === ownStage);
      if (!allowed) violations.push(path.relative(root, file) + ' -> ' + match[1]);
    }
  }
  assert.deepEqual(violations, []);
});

test('shared modules never import stage implementations', () => {
  for (const file of walk(path.join(root, 'shared')).filter((f) => f.endsWith('.js'))) {
    for (const match of readFileSync(file, 'utf8').matchAll(
      /(?:from\s*|import\s*\(\s*|import\s*)['"]([^'"]+)['"]/g,
    )) {
      if (!match[1].startsWith('.')) continue;
      const target = path
        .relative(root, path.resolve(path.dirname(file), match[1]))
        .split(path.sep);
      assert.notEqual(target[0], 'stages', path.relative(root, file) + ' -> ' + match[1]);
    }
  }
});

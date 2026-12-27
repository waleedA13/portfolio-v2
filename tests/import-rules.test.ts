import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import test from 'node:test';

const files = globSync('src/**/*.{ts,astro}');
const importsOf = (file: string) =>
  [...readFileSync(file, 'utf8').matchAll(/(?:from|import)\s+['"](\.[^'"]+)['"]/g)].map((m) => normalize(join(dirname(file), m[1])));

test('data imports only data, and lib imports only lib', () => {
  for (const folder of ['src/data/', 'src/lib/']) {
    for (const file of files.filter((f) => f.startsWith(folder))) {
      for (const target of importsOf(file)) assert.ok(target.startsWith(folder), `${file} imports ${target}`);
    }
  }
});

test('a feature imports only lib and its own files', () => {
  for (const file of files.filter((f) => f.startsWith('src/features/'))) {
    const own = file.split('/').slice(0, 3).join('/') + '/';
    for (const target of importsOf(file)) {
      assert.ok([own, 'src/lib/', 'src/styles/'].some((ok) => target.startsWith(ok)), `${file} imports ${target}`);
    }
  }
});

test('raw colors live only in the token file', () => {
  for (const file of globSync('src/{components,features,layouts,pages}/**/*.{astro,css}').concat('src/styles/base.css')) {
    const styles = file.endsWith('.css') ? readFileSync(file, 'utf8') : readFileSync(file, 'utf8').split('<style>')[1] ?? '';
    assert.doesNotMatch(styles.replace(/url\([^)]*\)/g, ''), /#[0-9a-f]{3,8}\b|rgba?\(/i, file);
  }
});

import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { test } from 'node:test';

const root = new URL('../', import.meta.url);
const html = await readFile(new URL('index.html', root), 'utf8');
const localFiles = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((match) => match[1]).filter((path) => !/^(https?:|mailto:|#)/.test(path));

for (const path of new Set(localFiles)) {
  test(`the page links to a file that exists: ${path}`, async () => {
    await assert.doesNotReject(access(new URL(path, root)), `Add ${path} before publishing.`);
  });
}

test('every id the scripts ask for is in the page', async () => {
  const main = await readFile(new URL('js/main.js', root), 'utf8');
  for (const [, id] of main.matchAll(/byId\('([^']+)'\)/g)) assert.match(html, new RegExp(`id="${id}"`));
});

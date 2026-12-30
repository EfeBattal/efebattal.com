import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { formatDate, readEdition } from '../js/news.js';

const story = (extra) => ({ title: 'A title', source: 'example.com', url: 'https://example.com/a', ...extra });
const edition = (stories, date = '2026-12-29') => ({ date, stories });

test('formats dates without shifting the day', () => {
  assert.equal(formatDate('2026-12-29'), 'Tuesday, 29 December 2026');
  assert.equal(formatDate('2028-02-29'), 'Tuesday, 29 February 2028');
});

test('refuses dates that do not exist', () => {
  for (const date of ['2026-02-29', '2026-13-01', '29/12/2026', '', undefined, null]) assert.equal(formatDate(date), null);
});

test('keeps the first three usable stories', () => {
  const result = readEdition(edition([story({ title: ' ' }), story({ title: '1' }), story({ title: '2' }), story({ title: '3' }), story({ title: '4' })]));
  assert.deepEqual(result.stories.map(({ title }) => title), ['1', '2', '3']);
});

test('refuses links that would run code', () => {
  assert.equal(readEdition(edition([story(), story(), story({ url: 'javascript:alert(1)' })])), null);
});

test('refuses incomplete or malformed editions', () => {
  for (const data of [null, undefined, [], {}, 'text', edition([]), edition('text'), edition([story(), story(), null]), edition([story(), story(), story()], 'today')]) {
    assert.equal(readEdition(data), null);
  }
});

test('the edition in the repository is valid', async () => {
  assert.ok(readEdition(JSON.parse(await readFile(new URL('../data/news.json', import.meta.url), 'utf8'))));
});

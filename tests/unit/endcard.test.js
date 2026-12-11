import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PERSON } from '../../site/data.js';

const html = readFileSync('site/index.html', 'utf8');
const at = html.indexOf('<section id="endcard"'), end = html.slice(at, html.indexOf('</section>', at));

test('the end card gives the four ways to reach him, as the data has them, before any script runs', () => {
  const row = end.slice(end.indexOf('class="reach'));
  const links = [...row.matchAll(/<a href="([^"]+)"([^>]*)>([^<]+)<\/a>/g)].map(m => ({ href: m[1].replace(/&amp;/g, '&'), attrs: m[2], text: m[3] }));
  assert.deepEqual(links.map(l => [l.href, l.text]), [
    [`mailto:${PERSON.email}`, PERSON.email], [PERSON.linkedin, 'LinkedIn ↗'], [PERSON.github, 'GitHub ↗'], [PERSON.scholar, 'Scholar ↗'],
  ]);
  // the three that leave the site open beside it, and are not handed the page
  for (const l of links.slice(1)) assert.match(l.attrs, /target="_blank" rel="noopener"/, l.text);
  // what to do next comes first, then how to reach him
  assert.ok(end.indexOf('class="actions"') > 0 && end.indexOf('class="actions"') < end.indexOf('class="reach'));
});

test('the end card carries no phone number', () => {
  assert.doesNotMatch(end, /tel:|\+?\d[\d\s().-]{8,}\d/);
});

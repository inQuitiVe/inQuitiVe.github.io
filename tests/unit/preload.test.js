import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = join(dirname(fileURLToPath(import.meta.url)), '../../site');
const html = readFileSync(join(SITE, 'index.html'), 'utf8');
const ENTRY = 'src/main.js';

// every module the entry script reaches through static imports, as paths from the site's root
function reached() {
  const map = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
  const resolve = (from, spec) => {
    if (spec.startsWith('.')) return normalize(join(dirname(from), spec));
    const key = Object.keys(map).filter(k => (k.endsWith('/') ? spec.startsWith(k) : spec === k)).sort((a, b) => b.length - a.length)[0];
    assert.ok(key, `${from} imports "${spec}", which the import map does not name`);
    return normalize(map[key] + spec.slice(key.length));
  };
  const seen = new Set([ENTRY]), queue = [ENTRY];
  while (queue.length) {
    const file = queue.shift(), code = readFileSync(join(SITE, file), 'utf8');
    for (const m of code.matchAll(/(?:^|[\s;}])(?:import|export)\b[^'";]*?\bfrom\s*['"]([^'"]+)['"]|(?:^|[\s;}])import\s*['"]([^'"]+)['"]/g)) {
      const to = resolve(file, m[1] ?? m[2]);
      if (!seen.has(to)) { seen.add(to); queue.push(to); }
    }
  }
  seen.delete(ENTRY);
  return [...seen].sort();
}

const links = [...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)];

test('the page names every module its entry script reaches, so the browser fetches them at once rather than layer by layer', () => {
  assert.deepEqual(links.map(m => normalize(m[1])).sort(), reached());
});

test('the preload list follows the import map: a module fetched before it would be resolved without it', () => {
  assert.ok(links.length > 0);
  assert.ok(links[0].index > html.indexOf('</script>', html.indexOf('<script type="importmap">')));
});

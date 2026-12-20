import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const local = await readFile(new URL('../conquest-engine.js', import.meta.url), 'utf8');
const server = await readFile(new URL('../server/worker.js', import.meta.url), 'utf8');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');

test('local and online modes share the same six starting countries', () => {
  const localIds = [...local.matchAll(/^    ([a-z]+):\\{/gm)].map(m => m[1]).filter(id => ['usa','russia','china','spain','uk','france'].includes(id));
  const serverIds = [...server.matchAll(/^  ([a-z]+):\\{/gm)].map(m => m[1]).filter(id => ['usa','russia','china','spain','uk','france'].includes(id));
  assert.deepEqual([...new Set(localIds)].sort(), ['china','france','russia','spain','uk','usa']);
  assert.deepEqual([...new Set(serverIds)].sort(), ['china','france','russia','spain','uk','usa']);
});

test('the conquest UI describes neutral countries, not AI opponents', () => {
  assert.match(html, /PAÍS NEUTRAL/);
  assert.match(html, /no están controlados por una IA/);
});

test('server validates campaign targets and known action costs', () => {
  assert.match(server, /Object\\.hasOwn\\(COSTS,action\\)/);
  assert.match(server, /Object\\.hasOwn\\(world\\.countries,target\\)/);
});

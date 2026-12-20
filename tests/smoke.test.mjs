import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const local = await readFile(new URL('../conquest-engine.js', import.meta.url), 'utf8');
const server = await readFile(new URL('../server/worker.js', import.meta.url), 'utf8');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');

test('local and online modes share the same six starting countries', () => {
  const ids = ['usa','russia','china','spain','uk','france'];
  for (const id of ids) {
    assert.match(local, new RegExp('^    ' + id + ':\\{', 'm'));
    assert.match(server, new RegExp('^  ' + id + ':\\{', 'm'));
  }
});

test('the conquest UI describes neutral countries, not AI opponents', () => {
  assert.ok(html.includes('PAÍS NEUTRAL'));
  assert.ok(html.includes('no están controlados por una IA'));
});

test('server validates campaign targets and known action costs', () => {
  assert.ok(server.includes('Object.hasOwn(COSTS,action)'));
  assert.ok(server.includes('Object.hasOwn(world.countries,target)'));
});

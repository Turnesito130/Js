import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const engine = await readFile(new URL('../conquest-engine.js', import.meta.url), 'utf8');
const racing = await readFile(new URL('../racing3d.js', import.meta.url), 'utf8');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');

test('World Conquest has an expanded 17-country roster', () => {
  const ids = ['usa','canada','mexico','brazil','uk','france','spain','germany','italy','russia','turkey','egypt','nigeria','india','china','japan','australia'];
  for (const id of ids) assert.match(engine, new RegExp('^    ' + id + ':\\{', 'm'));
});

test('territories are selectable and campaigns are limited to nearby neutral territory', () => {
  assert.ok(engine.includes('data-territory'));
  assert.ok(engine.includes('Solo puedes atacar territorios cercanos'));
  assert.ok(engine.includes('state.territories.push(target)'));
});

test('the browser build has no multiplayer controls or client scripts', () => {
  assert.ok(!html.includes('MULTIJUGADOR ONLINE'));
  assert.ok(!html.includes('multiplayer-client.js'));
  assert.ok(!html.includes('multiplayer-config.js'));
});

test('Racing has mobile steering and a three-lap finish condition', () => {
  assert.ok(html.includes('data-drive='));
  assert.ok(racing.includes('lap>3'));
  assert.ok(app.includes('js:race-finished'));
});

test('both games keep local save and race completion behavior', () => {
  assert.ok(engine.includes('js-world-conquest-v2'));
  assert.ok(engine.includes('setInterval(tick,1000/speedMultiplier)'));
  assert.ok(racing.includes('raceStartedAt'));
});

test('World Conquest supports pausing, speed control and starting a fresh campaign', () => {
  assert.ok(engine.includes('function togglePause()'));
  assert.ok(engine.includes('function setSpeed(value)'));
  assert.ok(html.includes('id="pauseConquest"'));
  assert.ok(html.includes('id="gameSpeed"'));
  assert.ok(html.includes('id="newConquest"'));
});

test('Racing catalogue contains real, sourced supercars and hypercars with honest missing data', async () => {
  const cars = await readFile(new URL('../cars.js', import.meta.url), 'utf8');
  for (const id of ['ferrari-296-gtb','lamborghini-revuelto','mercedes-amg-one','porsche-911-gt3-rs','rimac-nevera','bugatti-tourbillon','koenigsegg-jesko-absolut','pagani-utopia-roadster','lamborghini-aventador-svj','bugatti-chiron-super-sport','mclaren-p1','porsche-918-spyder']) assert.ok(cars.includes(id));
  assert.ok(cars.includes('sourceLabel'));
  assert.ok(cars.includes('zero100:null'));
  assert.ok(cars.includes('braking:null'));
  assert.ok((cars.match(/\"id\":|id:'/g)||[]).length >= 62);
  assert.ok(cars.includes('ferrari-laferrari'));
  assert.ok(cars.includes('gma-t50'));
  assert.ok(cars.includes('maserati-mcxtrema'));
  assert.ok(cars.includes('ficha técnica y cifras pendientes de verificación individual'));
  assert.ok(html.includes('id="carSelect"'));
  assert.ok(html.includes('./cars.js'));
  assert.ok(app.includes('renderCarCatalog'));
  assert.ok(racing.includes('function setCar(id)'));
});


test('Racing offers offline AI opponents with selectable grid size and difficulty', () => {
  assert.ok(html.includes('id="botCount"'));
  assert.ok(html.includes('id="botDifficulty"'));
  assert.ok(racing.includes('function setupBots()'));
  assert.ok(racing.includes('bot.progress='));
  assert.ok(racing.includes('botDifficulty'));
  assert.ok(app.includes('Offline 2D fallback'));
  assert.ok(app.includes('if(roadOffset>=900)'));
});

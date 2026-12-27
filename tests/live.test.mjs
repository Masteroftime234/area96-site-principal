import { test, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/live.js';

afterEach(() => mock.restoreAll());

async function call(replies) {
  mock.method(console, 'warn', () => {});
  mock.method(globalThis, 'fetch', async (url) => {
    const reply = replies[new URL(url).hostname];
    if (reply instanceof Error) throw reply;
    return Response.json(reply.body ?? {}, { status: reply.status ?? 200 });
  });
  const headers = {};
  let body;
  await handler({}, { setHeader: (k, v) => { headers[k] = v; }, end: (b) => { body = JSON.parse(b); } });
  return { headers, body };
}

const roblox = { body: { data: [{ playing: 12 }] } };
const discord = { body: { approximate_presence_count: 340 } };

test('renvoie les deux compteurs', async () => {
  const { body, headers } = await call({ 'games.roblox.com': roblox, 'discord.com': discord });
  assert.deepEqual(body, { players: 12, discordOnline: 340 });
  assert.match(headers['Cache-Control'], /s-maxage=60/);
});

test('zéro joueur est un vrai chiffre, pas une panne', async () => {
  const { body } = await call({ 'games.roblox.com': { body: { data: [{ playing: 0 }] } }, 'discord.com': discord });
  assert.equal(body.players, 0);
});

test("la panne d'un service n'empêche pas l'autre", async () => {
  const { body, headers } = await call({ 'games.roblox.com': { status: 503 }, 'discord.com': discord });
  assert.deepEqual(body, { players: null, discordOnline: 340 });
  assert.match(headers['Cache-Control'], /s-maxage=15/);
  assert.equal((await call({ 'games.roblox.com': roblox, 'discord.com': new Error('réseau') })).body.discordOnline, null);
});

test('réponse inattendue : null', async () => {
  const { body } = await call({ 'games.roblox.com': { body: { data: [] } }, 'discord.com': { body: {} } });
  assert.deepEqual(body, { players: null, discordOnline: null });
});

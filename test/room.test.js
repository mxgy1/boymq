'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const WebSocket = require('ws');

const PORT = 3427;
const BASE = `http://127.0.0.1:${PORT}`;
const WS_BASE = `ws://127.0.0.1:${PORT}/ws`;

process.env.PORT = String(PORT);
process.env.ROOM_TTL_MS = '3600000';
const { server, wss } = require('../server.js');
const A_ANSWERS = [0, 1, 0, 3, 2, 1, 0, 2, 3, 1, 2, 0];
const B_ANSWERS = [0, 1, 0, 3, 2, 0, 0, 2, 3, 1, 2, 3];

let serverLog = '';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForHealth(timeoutMs = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const response = await fetch(`${BASE}/healthz`);
      if (response.ok) return;
    } catch (err) {
      /* retry */
    }
    await sleep(100);
  }
  throw new Error('Server did not become healthy. Log:\n' + serverLog);
}

class Client {
  constructor(ws) {
    this.ws = ws;
    this.messages = [];
    this.closed = new Promise((resolve) => ws.once('close', resolve));
    ws.on('message', (data) => {
      try {
        this.messages.push(JSON.parse(data.toString()));
      } catch (err) {
        /* ignore */
      }
    });
  }

  static async open() {
    const ws = new WebSocket(WS_BASE);
    await new Promise((resolve, reject) => {
      ws.once('open', resolve);
      ws.once('error', reject);
    });
    return new Client(ws);
  }

  send(message) {
    this.ws.send(JSON.stringify(message));
  }

  async wait(type, predicate = null, timeoutMs = 5000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const index = this.messages.findIndex((msg) => msg.type === type && (!predicate || predicate(msg)));
      if (index !== -1) {
        const [message] = this.messages.splice(index, 1);
        return message;
      }
      await sleep(10);
    }
    throw new Error(`Timed out waiting for "${type}". Queue: ` + JSON.stringify(this.messages.slice(-6)));
  }

  async close() {
    if (this.ws.readyState === WebSocket.OPEN) this.ws.close();
    await this.closed;
  }
}

async function createAndJoin(a, b) {
  a.send({ type: 'create', name: '阿伟' });
  const created = await a.wait('created');
  const aLobby = await a.wait('state', (msg) => msg.room.status === 'lobby');
  assert.equal(created.code.length, 4);

  b.send({ type: 'join', code: created.code, name: '小帅' });
  const joined = await b.wait('joined');
  const bLobby = await b.wait('state', (msg) => msg.room.status === 'lobby' && msg.room.players.b);
  const aBoth = await a.wait('state', (msg) => Boolean(msg.room.players.b));

  assert.equal(aLobby.room.players.a.name, '阿伟');
  assert.equal(bLobby.room.you, 'b');
  assert.equal(aBoth.room.players.b.name, '小帅');
  assert.equal(aBoth.room.players.a.connected, true);
  assert.equal(aBoth.room.players.b.connected, true);
  assert.equal(joined.code, created.code);
  return { code: created.code, tokenA: created.token, tokenB: joined.token };
}

before(async () => {
  const originalLog = console.log;
  console.log = (...args) => {
    serverLog += args.join(' ') + '\n';
    originalLog(...args);
  };
  await waitForHealth();
});

after(async () => {
  wss.clients.forEach((client) => {
    try { client.terminate(); } catch (err) { /* ignore */ }
  });
  await new Promise((resolve) => wss.close(resolve));
  await new Promise((resolve) => server.close(resolve));
});

test('two players can create, join, answer and see the same result', async () => {
  const a = await Client.open();
  const b = await Client.open();
  try {
    const { code } = await createAndJoin(a, b);

    a.send({ type: 'start' });
    const aPlaying = await a.wait('state', (msg) => msg.room.status === 'playing');
    const bPlaying = await b.wait('state', (msg) => msg.room.status === 'playing');
    assert.equal(aPlaying.room.you, 'a');
    assert.equal(bPlaying.room.you, 'b');

    for (let i = 0; i < A_ANSWERS.length; i += 1) {
      a.send({ type: 'answer', index: i, choice: A_ANSWERS[i] });
      await a.wait('ack');
    }
    for (let i = 0; i < B_ANSWERS.length; i += 1) {
      b.send({ type: 'answer', index: i, choice: B_ANSWERS[i] });
      await b.wait('ack');
    }

    const aResult = await a.wait('state', (msg) => msg.room.status === 'result');
    const bResult = await b.wait('state', (msg) => msg.room.status === 'result');
    assert.equal(aResult.room.result.count, 10);
    assert.equal(aResult.room.result.percent, 83);
    assert.deepEqual(aResult.room.result.answers.a, A_ANSWERS);
    assert.deepEqual(aResult.room.result.answers.b, B_ANSWERS);
    assert.deepEqual(bResult.room.result.answers.a, A_ANSWERS);
    assert.equal(aResult.room.code, code);

    a.send({ type: 'rematch' });
    const aLobby = await a.wait('state', (msg) => msg.room.status === 'lobby');
    const bLobby = await b.wait('state', (msg) => msg.room.status === 'lobby');
    assert.ok(aLobby.room.yourAnswers.every((value) => value === null));
    assert.ok(bLobby.room.yourAnswers.every((value) => value === null));

    a.send({ type: 'leave' });
    const closed = await b.wait('room_closed');
    assert.match(closed.message, /退出/);
  } finally {
    await a.close();
    await b.close();
  }
});

test('a disconnected player can rejoin with the saved token and keep answers', async () => {
  const a = await Client.open();
  const b = await Client.open();
  let b2 = null;
  try {
    const { code, tokenB } = await createAndJoin(a, b);
    a.send({ type: 'start' });
    await a.wait('state', (msg) => msg.room.status === 'playing');
    await b.wait('state', (msg) => msg.room.status === 'playing');

    for (let i = 0; i < 5; i += 1) {
      a.send({ type: 'answer', index: i, choice: A_ANSWERS[i] });
      await a.wait('ack');
    }
    for (let i = 0; i < 3; i += 1) {
      b.send({ type: 'answer', index: i, choice: B_ANSWERS[i] });
      await b.wait('ack');
    }

    const progress = await a.wait('state', (msg) => msg.room.players.b && msg.room.players.b.progress === 3);
    assert.equal(progress.room.players.b.connected, true);

    await b.close();
    const offline = await a.wait('state', (msg) => msg.room.players.b && !msg.room.players.b.connected);
    assert.equal(offline.room.players.b.connected, false);

    b2 = await Client.open();
    b2.send({ type: 'rejoin', code, token: tokenB });
    const rejoined = await b2.wait('rejoined');
    const restored = await b2.wait('state', (msg) => msg.room.players.b && msg.room.players.b.connected);
    assert.equal(rejoined.role, 'b');
    assert.deepEqual(restored.room.yourAnswers.slice(0, 3), B_ANSWERS.slice(0, 3));
    assert.equal(restored.room.players.b.progress, 3);
  } finally {
    await a.close();
    await b.close();
    if (b2) await b2.close();
  }
});

test('invalid room codes and a third player are rejected', async () => {
  const a = await Client.open();
  const b = await Client.open();
  const c = await Client.open();
  try {
    c.send({ type: 'join', code: '9999', name: '路人' });
    const notFound = await c.wait('error');
    assert.equal(notFound.code, 'ROOM_NOT_FOUND');

    const { code } = await createAndJoin(a, b);
    c.send({ type: 'join', code, name: '路人' });
    const full = await c.wait('error');
    assert.equal(full.code, 'ROOM_FULL');
  } finally {
    await a.close();
    await b.close();
    await c.close();
  }
});

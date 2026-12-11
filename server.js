'use strict';

/* ============================================================
   BRO CODE · 兄弟默契局
   Static page + WebSocket rooms in one Node process.
   Server is the only source of truth for answers and score.
   ============================================================ */

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { WebSocketServer, WebSocket } = require('ws');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const ROOM_TTL_MS = Number(process.env.ROOM_TTL_MS) || 30 * 60 * 1000;
const QUESTION_COUNT = 12;
const PUBLIC_DIR = path.join(__dirname, 'public');
const rooms = new Map();

function getLanUrls() {
  const urls = [];
  const interfaces = os.networkInterfaces();
  for (const entries of Object.values(interfaces)) {
    for (const entry of entries || []) {
      if (entry.family === 'IPv4' && !entry.internal) {
        urls.push(`http://${entry.address}:${PORT}`);
      }
    }
  }
  return urls;
}
const LAN_URLS = getLanUrls();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2'
};

/* ------------------------------------------------------------------ */
/* HTTP                                                                */
/* ------------------------------------------------------------------ */

function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data:; connect-src 'self' ws: wss:; base-uri 'none'; " +
    "form-action 'self'; frame-ancestors 'none'"
  );
}

function sendJson(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(data)
  });
  res.end(data);
}

function serveStatic(req, res) {
  const url = new URL(req.url, 'http://localhost');

  if (url.pathname === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('ok');
    return;
  }

  if (url.pathname === '/api/config') {
    const hostname = String(req.headers.host || '').split(':')[0];
    const isLocalHost = hostname === 'localhost' || hostname === '127.0.0.1' ||
      hostname === '::1' || hostname === '[::1]';
    sendJson(res, 200, {
      app: 'bro-code',
      questionCount: QUESTION_COUNT,
      roomTtlMinutes: Math.round(ROOM_TTL_MS / 60000),
      publicUrl: process.env.PUBLIC_URL || null,
      lanUrls: isLocalHost ? LAN_URLS : []
    });
    return;
  }

  if (url.pathname === '/favicon.ico') {
    res.writeHead(204);
    res.end();
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch (err) {
    res.writeHead(400);
    res.end('Bad request');
    return;
  }

  if (pathname === '/') pathname = '/index.html';
  if (/^\/room\/\d{4}\/?$/.test(pathname)) pathname = '/index.html';
  if (pathname === '/index.html') res.setHeader('Cache-Control', 'no-cache');

  const filePath = path.normalize(path.join(PUBLIC_DIR, pathname));
  if (!filePath.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    if (!res.getHeader('Cache-Control')) res.setHeader('Cache-Control', 'no-cache');
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  setSecurityHeaders(res);
  try {
    serveStatic(req, res);
  } catch (err) {
    console.error('HTTP error:', err);
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Internal server error');
    }
  }
});

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function sendWs(ws, message) {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(message));
  } catch (err) {
    console.error('WS send error:', err);
  }
}

function fail(ws, code, message) {
  sendWs(ws, { type: 'error', code, message });
}

function cleanName(value) {
  return Array.from(String(value || '').replace(/[\u0000-\u001f\u007f]/g, '').trim())
    .slice(0, 10)
    .join('');
}

function randomToken() {
  return crypto.randomBytes(18).toString('base64url');
}

function makeCode() {
  for (let i = 0; i < 300; i += 1) {
    const code = String(crypto.randomInt(0, 10000)).padStart(4, '0');
    if (!rooms.has(code)) return code;
  }
  throw new Error('Unable to allocate room code');
}

function newPlayer(name) {
  return {
    name,
    token: randomToken(),
    socket: null,
    answers: new Array(QUESTION_COUNT).fill(null)
  };
}

function isOnline(player) {
  return Boolean(player && player.socket && player.socket.readyState === WebSocket.OPEN);
}

function publicPlayer(player) {
  if (!player) return null;
  return {
    name: player.name,
    connected: isOnline(player),
    progress: player.answers.filter((value) => value !== null).length
  };
}

function stateFor(room, role) {
  const me = room.players[role];
  return {
    type: 'state',
    room: {
      code: room.code,
      status: room.status,
      you: role,
      players: {
        a: publicPlayer(room.players.a),
        b: publicPlayer(room.players.b)
      },
      yourAnswers: me ? me.answers.slice() : [],
      result: room.status === 'result' ? room.result : null
    }
  };
}

function broadcastState(room) {
  for (const role of ['a', 'b']) {
    const player = room.players[role];
    if (!player) continue;
    sendWs(player.socket, stateFor(room, role));
  }
}

function computeResult(room) {
  const a = room.players.a.answers;
  const b = room.players.b.answers;
  const matches = a.map((value, index) => value === b[index]);
  const count = matches.filter(Boolean).length;
  return {
    matches,
    count,
    percent: Math.round((count / QUESTION_COUNT) * 100),
    answers: { a: a.slice(), b: b.slice() }
  };
}

function getSession(ws) {
  if (!ws.ctx) return null;
  const room = rooms.get(ws.ctx.code);
  if (!room) return null;
  const player = room.players[ws.ctx.role];
  if (!player || player.socket !== ws) return null;
  return { room, role: ws.ctx.role, player };
}

function closePlayerSocket(player, code, reason) {
  if (player && player.socket) {
    try {
      player.socket.close(code, reason);
    } catch (err) {
      /* ignore */
    }
    player.socket = null;
  }
}

/* ------------------------------------------------------------------ */
/* WebSocket                                                           */
/* ------------------------------------------------------------------ */

const wss = new WebSocketServer({
  server,
  path: '/ws',
  maxPayload: 32 * 1024
});

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.ctx = null;

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('message', (raw, isBinary) => {
    if (isBinary) {
      fail(ws, 'BAD_MESSAGE', '只支持文本消息');
      return;
    }
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch (err) {
      fail(ws, 'BAD_MESSAGE', '消息格式不正确');
      return;
    }
    if (!msg || typeof msg.type !== 'string') {
      fail(ws, 'BAD_MESSAGE', '缺少消息类型');
      return;
    }
    try {
      handleMessage(ws, msg);
    } catch (err) {
      console.error('Message handler error:', err);
      fail(ws, 'SERVER_ERROR', '服务器开小差了，请重试');
    }
  });

  ws.on('close', () => {
    const ctx = ws.ctx;
    if (!ctx) return;
    const room = rooms.get(ctx.code);
    if (!room) return;
    const player = room.players[ctx.role];
    if (player && player.socket === ws) {
      player.socket = null;
      room.updatedAt = Date.now();
      broadcastState(room);
    }
    ws.ctx = null;
  });

  ws.on('error', (err) => {
    console.error('WS error:', err.message);
  });
});

function handleMessage(ws, msg) {
  switch (msg.type) {
    case 'create':
      handleCreate(ws, msg);
      return;
    case 'join':
      handleJoin(ws, msg);
      return;
    case 'rejoin':
      handleRejoin(ws, msg);
      return;
    case 'start':
      handleStart(ws);
      return;
    case 'answer':
      handleAnswer(ws, msg);
      return;
    case 'rematch':
      handleRematch(ws);
      return;
    case 'leave':
      handleLeave(ws);
      return;
    case 'ping':
      sendWs(ws, { type: 'pong' });
      return;
    default:
      fail(ws, 'UNKNOWN_TYPE', '未知的消息类型');
  }
}

function handleCreate(ws, msg) {
  if (ws.ctx) {
    fail(ws, 'ALREADY_IN_ROOM', '你已经在房间里了');
    return;
  }
  const name = cleanName(msg.name);
  if (!name) {
    fail(ws, 'INVALID_NAME', '先写下你的代号吧');
    return;
  }

  const code = makeCode();
  const room = {
    code,
    status: 'lobby',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    players: {
      a: newPlayer(name),
      b: null
    },
    result: null
  };
  room.players.a.socket = ws;
  rooms.set(code, room);
  ws.ctx = { code, role: 'a' };

  sendWs(ws, {
    type: 'created',
    code,
    role: 'a',
    token: room.players.a.token,
    name
  });
  broadcastState(room);
}

function handleJoin(ws, msg) {
  if (ws.ctx) {
    fail(ws, 'ALREADY_IN_ROOM', '你已经在房间里了');
    return;
  }
  const code = String(msg.code || '').trim();
  if (!/^\d{4}$/.test(code)) {
    fail(ws, 'INVALID_CODE', '房间码是 4 位数字');
    return;
  }
  const name = cleanName(msg.name);
  if (!name) {
    fail(ws, 'INVALID_NAME', '先写下你的代号吧');
    return;
  }
  const room = rooms.get(code);
  if (!room) {
    fail(ws, 'ROOM_NOT_FOUND', '没找到这个房间，检查一下房间码');
    return;
  }
  if (room.players.b) {
    fail(ws, 'ROOM_FULL', '这个房间已经满员了');
    return;
  }
  if (room.status !== 'lobby') {
    fail(ws, 'ROOM_STARTED', '这局已经开始了，等下一局吧');
    return;
  }

  room.players.b = newPlayer(name);
  room.players.b.socket = ws;
  room.updatedAt = Date.now();
  ws.ctx = { code, role: 'b' };

  sendWs(ws, {
    type: 'joined',
    code,
    role: 'b',
    token: room.players.b.token,
    name
  });
  broadcastState(room);
}

function handleRejoin(ws, msg) {
  if (ws.ctx) {
    fail(ws, 'ALREADY_IN_ROOM', '你已经在房间里了');
    return;
  }
  const code = String(msg.code || '').trim();
  const token = String(msg.token || '');
  const room = rooms.get(code);
  if (!room) {
    fail(ws, 'ROOM_NOT_FOUND', '房间已失效，重新开一局吧');
    return;
  }
  let role = null;
  for (const candidate of ['a', 'b']) {
    const player = room.players[candidate];
    if (player && token && player.token === token) {
      role = candidate;
      break;
    }
  }
  if (!role) {
    fail(ws, 'INVALID_TOKEN', '房间凭证失效了，请重新加入');
    return;
  }

  const player = room.players[role];
  if (player.socket && player.socket !== ws) {
    try {
      player.socket.close(4001, 'replaced by another connection');
    } catch (err) {
      /* ignore */
    }
  }
  player.socket = ws;
  room.updatedAt = Date.now();
  ws.ctx = { code, role };

  sendWs(ws, {
    type: 'rejoined',
    code,
    role,
    name: player.name
  });
  broadcastState(room);
}

function handleStart(ws) {
  const session = getSession(ws);
  if (!session) {
    fail(ws, 'NOT_IN_ROOM', '你不在房间里');
    return;
  }
  const { room } = session;
  if (room.status !== 'lobby') {
    fail(ws, 'ALREADY_STARTED', '这局已经开始了');
    return;
  }
  const a = room.players.a;
  const b = room.players.b;
  if (!a || !b) {
    fail(ws, 'PARTNER_MISSING', '还在等兄弟加入');
    return;
  }
  if (!isOnline(a) || !isOnline(b)) {
    fail(ws, 'PARTNER_OFFLINE', '对方暂时不在线，等 TA 回来再开始');
    return;
  }
  room.status = 'playing';
  room.updatedAt = Date.now();
  broadcastState(room);
}

function handleAnswer(ws, msg) {
  const session = getSession(ws);
  if (!session) {
    fail(ws, 'NOT_IN_ROOM', '你不在房间里');
    return;
  }
  const { room, player } = session;
  if (room.status !== 'playing') {
    fail(ws, 'NOT_PLAYING', '现在还不能作答');
    return;
  }

  const index = Number(msg.index);
  const choice = Number(msg.choice);
  if (!Number.isInteger(index) || index < 0 || index >= QUESTION_COUNT) {
    fail(ws, 'INVALID_ANSWER', '题目编号不正确');
    return;
  }
  if (!Number.isInteger(choice) || choice < 0 || choice > 3) {
    fail(ws, 'INVALID_ANSWER', '选项不正确');
    return;
  }

  if (player.answers[index] !== null) {
    sendWs(ws, {
      type: 'ack',
      index,
      choice: player.answers[index],
      duplicate: true
    });
    return;
  }

  player.answers[index] = choice;
  room.updatedAt = Date.now();
  sendWs(ws, { type: 'ack', index, choice });

  const a = room.players.a;
  const b = room.players.b;
  if (a && b && a.answers.every((value) => value !== null) && b.answers.every((value) => value !== null)) {
    room.result = computeResult(room);
    room.status = 'result';
    room.updatedAt = Date.now();
  }
  broadcastState(room);
}

function handleRematch(ws) {
  const session = getSession(ws);
  if (!session) {
    fail(ws, 'NOT_IN_ROOM', '你不在房间里');
    return;
  }
  const { room } = session;
  if (room.status !== 'result') {
    fail(ws, 'NOT_FINISHED', '这一局还没结束');
    return;
  }
  const a = room.players.a;
  const b = room.players.b;
  if (!a || !b || !isOnline(a) || !isOnline(b)) {
    fail(ws, 'PARTNER_OFFLINE', '对方暂时不在线，等 TA 回来再开一局');
    return;
  }

  a.answers.fill(null);
  b.answers.fill(null);
  room.status = 'lobby';
  room.result = null;
  room.updatedAt = Date.now();
  broadcastState(room);
}

function handleLeave(ws) {
  const session = getSession(ws);
  if (!session) {
    sendWs(ws, { type: 'left' });
    ws.ctx = null;
    return;
  }
  const { room, role, player } = session;
  const otherRole = role === 'a' ? 'b' : 'a';
  const other = room.players[otherRole];

  if (room.status === 'result') {
    if (player) player.socket = null;
    room.updatedAt = Date.now();
    ws.ctx = null;
    sendWs(ws, { type: 'left' });
    broadcastState(room);
    return;
  }

  // Leaving before the result closes the room for both players.
  if (other && other.socket) {
    sendWs(other.socket, {
      type: 'room_closed',
      message: '兄弟退出了房间，这局已结束'
    });
    other.socket.ctx = null;
  }
  if (other) other.socket = null;
  if (player) player.socket = null;
  rooms.delete(room.code);
  ws.ctx = null;
  sendWs(ws, { type: 'left' });
}

/* ------------------------------------------------------------------ */
/* Housekeeping                                                        */
/* ------------------------------------------------------------------ */

const heartbeat = setInterval(() => {
  wss.clients.forEach((ws) => {
    if (ws.isAlive === false) {
      ws.terminate();
      return;
    }
    ws.isAlive = false;
    try {
      ws.ping();
    } catch (err) {
      /* ignore */
    }
  });
}, 30000);
heartbeat.unref();

const cleanup = setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (now - room.updatedAt <= ROOM_TTL_MS) continue;
    closePlayerSocket(room.players.a, 4000, 'room expired');
    closePlayerSocket(room.players.b, 4000, 'room expired');
    rooms.delete(code);
  }
}, 60000);
cleanup.unref();

/* ------------------------------------------------------------------ */
/* Start                                                               */
/* ------------------------------------------------------------------ */

server.listen(PORT, HOST, () => {
  console.log(`BRO CODE listening on http://localhost:${PORT}`);
  LAN_URLS.forEach((url) => console.log(`  LAN: ${url}`));
});

function shutdown() {
  console.log('Shutting down...');
  wss.clients.forEach((ws) => {
    try { ws.close(1001, 'server shutting down'); } catch (err) { /* ignore */ }
  });
  wss.close(() => {
    server.close(() => process.exit(0));
  });
  setTimeout(() => process.exit(0), 3000).unref();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

module.exports = { server, wss, rooms };

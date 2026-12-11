'use strict';

/* ==========================================================================
   BRO CODE · 兄弟默契局
   Client logic: WebSocket rooms, realtime progress, server-scored result.
   ========================================================================== */

/* ------------------------------------------------------------------ */
/* Content                                                             */
/* ------------------------------------------------------------------ */

const QUESTIONS = [
  {
    dim:'brain', cat:'脑回路', tag:'深夜响应',
    q:'凌晨 1:47，兄弟突然发来一句「在吗」。你第一反应是？',
    options:[
      ['💸','先装睡，八成是借钱'],
      ['📞','直接打电话：出什么事了'],
      ['🎮','秒回：上号，别废话'],
      ['❓','回个「？」，然后继续刷手机']
    ],
    talk:'下次直接说「我在」，比互相猜来猜去更够意思。'
  },
  {
    dim:'brain', cat:'脑回路', tag:'干饭默契',
    q:'你俩吃饭，盘子里只剩最后一块肉。真正的兄弟会？',
    options:[
      ['😇','假装没看见，留给对方'],
      ['😈','直接夹走，兄弟就是用来坑的'],
      ['🤝','一人一半，用筷子分'],
      ['🍖','再点一盘，谁也别装']
    ],
    talk:'最后一块肉到底归谁，建议现在就定个规矩，免得下次打起来。'
  },
  {
    dim:'ride', cat:'患难度', tag:'失恋急救',
    q:'兄弟被甩了，凌晨打电话给你。你会？',
    options:[
      ['🤬','先陪他骂对方十分钟'],
      ['🍢','什么都不问，带他去撸串'],
      ['🎧','开麦陪他打一宿游戏'],
      ['🧠','认真分析：其实你也有问题']
    ],
    talk:'他难过的时候，要的是道理还是陪伴？下次直接问一句。'
  },
  {
    dim:'code', cat:'底线值', tag:'金钱考验',
    q:'兄弟开口找你借 5000 块。你最多会借？',
    options:[
      ['💸','直接转，兄弟有难必须帮'],
      ['🔍','问清楚用途，能帮就帮'],
      ['🫠','借 500，就当送他了'],
      ['🙅','一分没有，谈钱伤感情']
    ],
    talk:'借钱这件事，最好在没借钱的时候先聊清楚。'
  },
  {
    dim:'bro', cat:'兄弟味', tag:'嘴硬现场',
    q:'兄弟换了个新发型，丑得很明显。你会？',
    options:[
      ['🫣','昧着良心说：帅！'],
      ['📸','笑到拍桌子，然后拍照'],
      ['🫤','委婉地说：挺……有勇气的'],
      ['💈','直接拉他去剃了']
    ],
    talk:'真话和面子，你俩更看重哪个？这题答完可以互相伤害一下。'
  },
  {
    dim:'ride', cat:'患难度', tag:'出门翻车',
    q:'一起旅游，兄弟把身份证弄丢了。你第一反应？',
    options:[
      ['😂','先笑五分钟'],
      ['🧭','立刻查补办攻略'],
      ['🚓','骂归骂，陪他跑派出所'],
      ['🎥','拍个视频留念，必须记录']
    ],
    talk:'下次出门前，证件和充电宝谁负责？提前分工，保命。'
  },
  {
    dim:'bro', cat:'兄弟味', tag:'兄弟边界',
    q:'你俩同时看上一个女生，你会？',
    options:[
      ['🤝','让给他，女人哪有兄弟重要'],
      ['⚔️','公平竞争，各凭本事'],
      ['🧐','先问他是不是认真的'],
      ['💬','都不行动，只在群里分析']
    ],
    talk:'这题没有标准答案，但最好别因为谁都没开口而错过。'
  },
  {
    dim:'ride', cat:'患难度', tag:'酒后真言',
    q:'兄弟喝多了，抱着你开始哭。你会？',
    options:[
      ['🫂','拍拍他：哭吧，哥在'],
      ['📹','掏出手机录像，明天让他社死'],
      ['😭','跟着一起哭，谁还没点委屈'],
      ['📱','赶紧给他对象打电话']
    ],
    talk:'他喝多后最想找谁？下次他清醒时，可以认真问一句。'
  },
  {
    dim:'code', cat:'底线值', tag:'暴富幻想',
    q:'你俩一起买的彩票中了 100 万。第一件事？',
    options:[
      ['💰','平分，各回各家'],
      ['🍜','先吃顿好的，再慢慢想'],
      ['🏠','一起规划，创业或买房'],
      ['🧾','谁买的票算谁的，兄弟明算账']
    ],
    talk:'钱怎么分，最能看出底线。别等真中了才吵。'
  },
  {
    dim:'code', cat:'底线值', tag:'谎言同盟',
    q:'兄弟让你帮忙圆谎，结果他对象来问你。你会？',
    options:[
      ['🎭','演技上线，帮他把戏演完'],
      ['🔪','直接拆穿，不能惯着'],
      ['🫥','装死，已读不回'],
      ['🧐','先问清楚什么事，再决定']
    ],
    talk:'帮兄弟到什么程度？这题值得认真聊一次。'
  },
  {
    dim:'brain', cat:'脑回路', tag:'关系定义',
    q:'如果只能用一个词形容你俩的关系，你会选？',
    options:[
      ['👨‍👦','父子'],
      ['🤡','冤种'],
      ['🪖','战友'],
      ['👯','一个灵魂，两个身体']
    ],
    talk:'你们对这段关系的定义，可能比想象中更不一样。'
  },
  {
    dim:'bro', cat:'兄弟味', tag:'终极拷问',
    q:'下辈子，你还愿意跟这个人做兄弟吗？',
    options:[
      ['🫡','必须的，原班人马'],
      ['😌','愿意，但换个更靠谱的'],
      ['👨','下辈子想当他爹'],
      ['🙅','不了，这辈子已经够够的了']
    ],
    talk:'不管选什么，能一起答完这 12 题，已经是过命的交情。'
  }
];

const DIMENSIONS = {
  brain:{ name:'脑回路', sub:'BRAINWAVE', desc:'是不是一个脑子' },
  ride:{ name:'患难度', sub:'RIDE OR DIE', desc:'出事时靠不靠谱' },
  code:{ name:'底线值', sub:'BRO CODE', desc:'钱和原则怎么选' },
  bro:{ name:'兄弟味', sub:'BRO VIBES', desc:'嘴硬还是心软' }
};

const LEVELS = [
  {
    min:12, chip:'PERFECT BRO', title:'共用大脑',
    desc:'12 题全中。建议去查一下，你俩上辈子是不是同一个人。这已经不是默契，是共用一个脑子。',
    line:'不用说话，对方放什么屁你都知道。'
  },
  {
    min:10, chip:'LIFE-AND-DEATH', title:'过命交情',
    desc:'大部分时候不用开口就知道对方在想什么。这种兄弟，遇到就珍惜，别等失去了才在酒桌上哭。',
    line:'一个眼神，就能完成一次完整对话。'
  },
  {
    min:8, chip:'SAME PANTS', title:'穿一条裤子',
    desc:'大方向完全一致，小细节各怀鬼胎。总体来说，属于能一起干大事、也能一起背锅的组合。',
    line:'大部分时候同频，偶尔互相拆台。'
  },
  {
    min:6, chip:'SURFACE BRO', title:'表面兄弟',
    desc:'一半默契，一半各跑各的。酒桌上称兄道弟，结账时各看各的手机。还有救，但不多。',
    line:'能一起吃饭，不一定能一起扛事。'
  },
  {
    min:4, chip:'PLASTIC ALERT', title:'塑料兄弟情',
    desc:'你俩可能只是恰好认识。建议重新介绍一下自己，从名字开始，别上来就称兄道弟。',
    line:'缘分到了，但好像只到了门口。'
  },
  {
    min:2, chip:'STRANGER DANGER', title:'最熟悉的陌生人',
    desc:'除了知道对方叫什么，暂时没看出别的共同点。缘分这东西，强求不来，真的。',
    line:'你俩的默契，大概都用在互相客气上了。'
  },
  {
    min:0, chip:'GAME OVER', title:'缘分尽了',
    desc:'建议互删，各自安好。能一起答完这 12 题，已经是这段关系最后的体面。',
    line:'谢谢参与，下辈子别再遇见了。'
  }
];

const QUESTION_COUNT = QUESTIONS.length;
const LETTERS = ['A','B','C','D'];
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const SESSION_KEY = 'brocode_session_v1';
const NAME_KEY = 'brocode_name_v1';

/* ------------------------------------------------------------------ */
/* DOM                                                                 */
/* ------------------------------------------------------------------ */

const $ = (selector) => document.querySelector(selector);

const screens = {
  home:$('#screen-home'),
  lobby:$('#screen-lobby'),
  quiz:$('#screen-quiz'),
  waiting:$('#screen-waiting'),
  result:$('#screen-result')
};

const el = {
  connBadge:$('#connBadge'), connText:$('#connText'), exitBtn:$('#exitBtn'),
  brandBtn:$('#brandBtn'), netBanner:$('#netBanner'),
  nameInput:$('#nameInput'), nameCount:$('#nameCount'),
  createBtn:$('#createBtn'), createPane:$('#createPane'),
  codeInput:$('#codeInput'), joinBtn:$('#joinBtn'),
  invitePane:$('#invitePane'), inviteCode:$('#inviteCode'),
  joinInviteBtn:$('#joinInviteBtn'), createInsteadBtn:$('#createInsteadBtn'),
  scanSignal:$('#scanSignal'), scanStatus:$('#scanStatus'), enterNo:$('#enterNo'),
  lobbyTitle:$('#lobbyTitle'), lobbyLead:$('#lobbyLead'), lobbyNote:$('#lobbyNote'),
  roomCode:$('#roomCode'), shareLink:$('#shareLink'), copyLinkBtn:$('#copyLinkBtn'),
  slotA:$('#slotA'), slotAAvatar:$('#slotAAvatar'), slotAName:$('#slotAName'),
  slotAStatus:$('#slotAStatus'), slotABadge:$('#slotABadge'),
  slotB:$('#slotB'), slotBAvatar:$('#slotBAvatar'), slotBName:$('#slotBName'),
  slotBStatus:$('#slotBStatus'), slotBBadge:$('#slotBBadge'),
  startBtn:$('#startBtn'),
  quizRoom:$('#quizRoom'), partnerPill:$('#partnerPill'),
  partnerMiniAvatar:$('#partnerMiniAvatar'), partnerName:$('#partnerName'),
  partnerProgress:$('#partnerProgress'), partnerBar:$('#partnerBar'),
  partnerDot:$('#partnerDot'),
  progressBar:$('#progressBar'), miniDots:$('#miniDots'),
  playerAvatar:$('#playerAvatar'), playerName:$('#playerName'),
  qCounter:$('#qCounter'), qCat:$('#qCat'), qTag:$('#qTag'),
  qText:$('#qText'), options:$('#options'), quizCard:$('#quizCard'),
  quizCounterInline:$('#quizCounterInline'),
  waitingTitle:$('#waitingTitle'), waitingLead:$('#waitingLead'),
  waitProgressText:$('#waitProgressText'), waitBar:$('#waitBar'),
  waitLock:$('#waitLock'), waitJoke:$('#waitJoke'),
  resultNames:$('#resultNames'), resultCode:$('#resultCode'), resultDate:$('#resultDate'),
  scoreRing:$('#scoreRing'), scoreNum:$('#scoreNum'), matchCount:$('#matchCount'),
  levelChip:$('#levelChip'), levelTitle:$('#levelTitle'), levelDesc:$('#levelDesc'),
  matchDots:$('#matchDots'), verdictLine:$('#verdictLine'),
  dims:$('#dims'), badges:$('#badges'), badgeNote:$('#badgeNote'),
  bestQ:$('#bestQ'), bestAnswer:$('#bestAnswer'), bestTip:$('#bestTip'),
  talkQ:$('#talkQ'), talkAnswer:$('#talkAnswer'), talkTip:$('#talkTip'),
  reviewToggle:$('#reviewToggle'), reviewList:$('#reviewList'), reviewArrow:$('#reviewArrow'),
  saveBtn:$('#saveBtn'), copyBtn:$('#copyBtn'), rematchBtn:$('#rematchBtn'),
  leaveDialog:$('#leaveDialog'), stayBtn:$('#stayBtn'), leaveConfirmBtn:$('#leaveConfirmBtn'),
  toast:$('#toast'), liveStatus:$('#liveStatus'), shareCanvas:$('#shareCanvas')
};

/* ------------------------------------------------------------------ */
/* App state                                                           */
/* ------------------------------------------------------------------ */

const app = {
  ws:null,
  connected:false,
  reconnectTimer:null,
  reconnectAttempts:0,
  session:null,
  room:null,
  role:'a',
  code:null,
  screen:'home',
  index:0,
  answers:emptyAnswers(),
  locked:false,
  pending:null,
  advancing:false,
  answerTimer:null,
  advanceTimer:null,
  busyTimer:null,
  busy:false,
  inviteCode:'',
  renderedResultKey:null,
  waitJokeIndex:0
};

const publicConfig = { publicUrl:null, lanUrls:[] };
let scoreRaf = 0;
let toastTimer = null;
let focusTimer = null;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function emptyAnswers(){
  return new Array(QUESTION_COUNT).fill(null);
}

function esc(value){
  return String(value == null ? '' : value).replace(/[&<>"']/g,(char)=>({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[char]));
}

function initial(name){
  const chars = Array.from(String(name || '').trim());
  return chars[0] || '?';
}

function pad(value){
  return String(value).padStart(2,'0');
}

function otherRole(){
  return app.role === 'a' ? 'b' : 'a';
}

function setLive(text){
  el.liveStatus.textContent = text;
}

function showToast(message){
  el.toast.textContent = message;
  el.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2800);
}

function levelFor(count){
  return LEVELS.find((level) => count >= level.min) || LEVELS[LEVELS.length - 1];
}

function dimQuestionIndexes(key){
  return QUESTIONS.map((question, index) => question.dim === key ? index : -1).filter((index) => index >= 0);
}

function computeDimHits(result){
  const hits = {};
  for (const key of Object.keys(DIMENSIONS)){
    hits[key] = dimQuestionIndexes(key).filter((index) => result.matches[index]).length;
  }
  return hits;
}

function getBadges(result, dimHits){
  const badges = [];
  const add = (icon, text, tone) => {
    if (!badges.some((badge) => badge.text === text)) badges.push({ icon, text, tone:tone || 'yellow' });
  };

  if (result.count === QUESTION_COUNT) add('🧠','共用大脑','tone-black');
  if (dimHits.brain === 3) add('👀','一个眼神就懂','tone-blue');
  if (dimHits.ride === 3) add('🫂','过命交情','tone-blue');
  if (dimHits.code === 3) add('🧾','底线同一档','tone-blue');
  if (dimHits.bro === 3) add('😎','兄弟味超标','tone-blue');
  if (result.matches[11]) add('🫡','下辈子还认','tone-red');
  if (result.matches[3] && result.matches[8]) add('💰','金钱观合拍','tone-red');
  if (result.matches[0]) add('🌙','深夜秒回','tone-yellow');
  if (result.matches[1]) add('🍖','干饭搭子','tone-yellow');
  if (result.count <= 3) add('🧊','塑料鉴定成功','tone-red');

  if (!badges.length) add('🫥','默契待充值','tone-red');
  return badges.slice(0,5);
}

function badgeNoteFor(badges, result){
  if (badges.some((badge) => badge.text === '共用大脑')) return '系统建议：立刻结拜，或者去查一下 DNA。';
  if (result.count >= 8) return '以上认证由 BRO CODE 人工（并没有）审核，建议截图存证。';
  if (result.count >= 4) return '别灰心，塑料也是可以回收再利用的。';
  return '建议把这份报告甩给他，看看他还有什么要狡辩的。';
}

/* ------------------------------------------------------------------ */
/* Screen / chrome                                                     */
/* ------------------------------------------------------------------ */

function showScreen(name){
  Object.entries(screens).forEach(([key, node]) => {
    const active = key === name;
    node.hidden = !active;
    node.classList.toggle('is-active', active);
  });
  app.screen = name;
  document.body.dataset.screen = name;
  el.exitBtn.hidden = name === 'home';
  el.exitBtn.textContent = name === 'result' ? '回首页' : '离开房间';
  clearTimeout(focusTimer);
  window.scrollTo({ top:0, left:0, behavior:'auto' });
}

function updateDocumentTitle(){
  if (app.screen === 'home') document.title = 'BRO CODE · 兄弟默契局';
  else if (app.screen === 'result') document.title = '兄弟默契鉴定报告 · BRO CODE';
  else document.title = '房间 ' + (app.code || '----') + ' · BRO CODE';
}

function setConnection(state){
  const labels = { connecting:'连接中', online:'在线', offline:'重连中' };
  app.connected = state === 'online';
  el.connBadge.dataset.state = state;
  el.connText.textContent = labels[state] || '连接中';
  el.connBadge.setAttribute('aria-label','连接状态：' + (labels[state] || '连接中'));
  el.netBanner.classList.toggle('show', state !== 'online' && Boolean(app.session || app.room));
  updateHomeControls();
  updateLobbyStart();
  if (app.screen === 'quiz' && app.room) renderQuiz();
}

function setBusy(busy){
  app.busy = busy;
  updateHomeControls();
  updateLobbyStart();
  updateRematchButton();
}

function updateHomeControls(){
  const online = app.connected;
  const busy = app.busy;
  const codeReady = el.codeInput.value.replace(/\D/g,'').length === 4;
  el.createBtn.disabled = !online || busy;
  el.joinBtn.disabled = !online || busy || !codeReady;
  el.joinInviteBtn.disabled = !online || busy;
}

function updateLobbyStart(){
  if (!el.startBtn) return;
  const room = app.room;
  if (!room || room.status !== 'lobby'){
    el.startBtn.disabled = true;
    return;
  }
  const a = room.players.a;
  const b = room.players.b;
  const both = Boolean(a && b && a.connected && b.connected);
  el.startBtn.disabled = !both || app.busy;
  if (app.busy) el.startBtn.textContent = '正在开始…';
  else if (!b) el.startBtn.textContent = '等兄弟进来…';
  else if (!both) el.startBtn.textContent = '等兄弟回来…';
  else el.startBtn.textContent = '开始验货 →';

  if (el.lobbyNote){
    el.lobbyNote.textContent = both
      ? '任意一方点击开始，你们会同时进入答题。'
      : (!b ? '把邀请链接发给他，两个人都到齐就能开始。' : '等兄弟重新连接后就可以开始。');
  }
}

function updateRematchButton(){
  if (!el.rematchBtn) return;
  const room = app.room;
  const partner = room && room.players ? room.players[otherRole()] : null;
  const ready = Boolean(room && room.status === 'result' && partner && partner.connected && !app.busy);
  el.rematchBtn.disabled = !ready;
  el.rematchBtn.textContent = app.busy
    ? '正在重开…'
    : (ready ? '再来一局 ↻' : '等兄弟回来再开一局');
}

/* ------------------------------------------------------------------ */
/* URL / storage / copy                                                */
/* ------------------------------------------------------------------ */

function getRoomParam(){
  try {
    const pathMatch = window.location.pathname.match(/^\/room\/(\d{4})\/?$/);
    if (pathMatch) return pathMatch[1];
    const value = new URL(window.location.href).searchParams.get('room') || '';
    const digits = value.replace(/\D/g,'').slice(0,4);
    return digits.length === 4 ? digits : '';
  } catch (err){
    return '';
  }
}

function setUrlRoom(code){
  try {
    const url = new URL(window.location.href);
    url.pathname = code ? ('/room/' + code) : '/';
    url.search = '';
    url.hash = '';
    window.history.replaceState({},' ',url.toString());
  } catch (err){
    /* ignore */
  }
}

function buildShareLink(){
  if (!app.code) return '';
  try {
    let base = window.location.origin;
    if (publicConfig.publicUrl){
      base = publicConfig.publicUrl;
    } else if ((window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && publicConfig.lanUrls.length){
      base = publicConfig.lanUrls[0];
    }
    const url = new URL(base);
    const basePath = url.pathname.replace(/\/+$/,'');
    url.pathname = (basePath && basePath !== '/' ? basePath : '') + '/room/' + app.code;
    url.search = '';
    url.hash = '';
    return url.toString();
  } catch (err){
    return '/room/' + app.code;
  }
}

async function loadPublicConfig(){
  try {
    const response = await fetch('/api/config', { headers:{ Accept:'application/json' } });
    if (!response.ok) return;
    const data = await response.json();
    publicConfig.publicUrl = data && data.publicUrl ? String(data.publicUrl).replace(/\/+$/,'') : null;
    publicConfig.lanUrls = data && Array.isArray(data.lanUrls) ? data.lanUrls.map(String) : [];
    if (app.room) {
      el.shareLink.value = buildShareLink();
      if (el.scanSignal) el.scanSignal.textContent = 'LAN';
    }
  } catch (err){
    /* static-only hosting: keep origin */
  }
}

function saveSession(){
  if (!app.session) return;
  try { localStorage.setItem(SESSION_KEY, JSON.stringify(app.session)); } catch (err){ /* ignore */ }
}

function loadSession(){
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw);
    if (!value || !/^\d{4}$/.test(String(value.code)) || !value.token) return null;
    return {
      code:String(value.code),
      token:String(value.token),
      role:value.role === 'b' ? 'b' : 'a',
      name:String(value.name || '')
    };
  } catch (err){
    return null;
  }
}

function clearSession(){
  try { localStorage.removeItem(SESSION_KEY); } catch (err){ /* ignore */ }
}

function saveName(name){
  try { localStorage.setItem(NAME_KEY, name); } catch (err){ /* ignore */ }
}

function loadName(){
  try { return localStorage.getItem(NAME_KEY) || ''; } catch (err){ return ''; }
}

function fallbackCopy(text){
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly','');
  ta.style.position = 'fixed';
  ta.style.top = '0';
  ta.style.left = '-9999px';
  document.body.appendChild(ta);
  ta.select();
  let copied = false;
  try { copied = document.execCommand('copy'); } catch (err){ copied = false; }
  ta.remove();
  return copied;
}

function copyText(text){
  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(ok);
    };
    const timer = setTimeout(() => finish(fallbackCopy(text)), 900);
    if (navigator.clipboard && navigator.clipboard.writeText){
      try {
        navigator.clipboard.writeText(text).then(() => finish(true)).catch(() => finish(fallbackCopy(text)));
      } catch (err){
        finish(fallbackCopy(text));
      }
    } else {
      finish(fallbackCopy(text));
    }
  });
}

function copyInviteLink(){
  if (!app.code){
    showToast('房间码还没准备好');
    return;
  }
  copyText(buildShareLink()).then((ok) => {
    showToast(ok ? '邀请链接已复制，甩给他吧' : '复制失败，请手动复制链接');
  });
}

/* ------------------------------------------------------------------ */
/* WebSocket                                                           */
/* ------------------------------------------------------------------ */

function wsUrl(){
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return protocol + '//' + window.location.host + '/ws';
}

function connect(){
  if (app.ws && (app.ws.readyState === WebSocket.CONNECTING || app.ws.readyState === WebSocket.OPEN)) return;
  setConnection('connecting');

  let ws;
  try {
    ws = new WebSocket(wsUrl());
  } catch (err){
    setConnection('offline');
    scheduleReconnect();
    return;
  }
  app.ws = ws;

  ws.addEventListener('open', () => {
    if (app.ws !== ws) return;
    app.reconnectAttempts = 0;
    if (app.reconnectTimer){
      clearTimeout(app.reconnectTimer);
      app.reconnectTimer = null;
    }
    setConnection('online');
    if (app.session){
      sendWS({ type:'rejoin', code:app.session.code, token:app.session.token });
    }
  });

  ws.addEventListener('message', (event) => {
    if (app.ws !== ws) return;
    let msg;
    try { msg = JSON.parse(event.data); } catch (err){ return; }
    handleMessage(msg);
  });

  ws.addEventListener('close', () => {
    if (app.ws !== ws) return;
    app.ws = null;
    clearTimeout(app.answerTimer);
    app.pending = null;
    app.locked = false;
    app.advancing = false;
    setConnection('offline');
    if (app.screen === 'quiz' && app.room) renderQuiz();
    scheduleReconnect();
  });

  ws.addEventListener('error', () => {
    /* close handles reconnect */
  });
}

function scheduleReconnect(){
  if (app.reconnectTimer) return;
  const delay = Math.min(1000 * Math.pow(1.6, app.reconnectAttempts), 8000);
  app.reconnectAttempts += 1;
  app.reconnectTimer = setTimeout(() => {
    app.reconnectTimer = null;
    connect();
  }, delay);
}

function sendWS(message){
  if (!app.ws || app.ws.readyState !== WebSocket.OPEN){
    showToast('网络还没连上，稍等一下');
    return false;
  }
  try {
    app.ws.send(JSON.stringify(message));
    return true;
  } catch (err){
    showToast('发送失败，请重试');
    return false;
  }
}

function armBusyTimeout(message){
  clearTimeout(app.busyTimer);
  app.busyTimer = setTimeout(() => {
    if (!app.busy) return;
    setBusy(false);
    showToast(message);
  }, 7000);
}

function handleMessage(msg){
  switch (msg.type){
    case 'created':
    case 'joined':
      handleSessionCreated(msg);
      break;
    case 'rejoined':
      handleRejoined(msg);
      break;
    case 'state':
      handleState(msg.room);
      break;
    case 'ack':
      handleAck(msg);
      break;
    case 'error':
      handleServerError(msg);
      break;
    case 'room_closed':
      handleRoomClosed(msg);
      break;
    case 'left':
      break;
    default:
      break;
  }
}

function handleSessionCreated(msg){
  app.session = {
    code:String(msg.code),
    token:String(msg.token),
    role:msg.role === 'b' ? 'b' : 'a',
    name:String(msg.name || '')
  };
  app.code = app.session.code;
  app.role = app.session.role;
  clearTimeout(app.busyTimer);
  app.busy = false;
  saveSession();
  saveName(app.session.name);
  setUrlRoom(app.code);
  updateHomeControls();
}

function handleRejoined(msg){
  if (!app.session) return;
  app.session.role = msg.role === 'b' ? 'b' : 'a';
  app.session.name = String(msg.name || app.session.name || '');
  app.role = app.session.role;
  app.code = String(msg.code || app.session.code);
  clearTimeout(app.busyTimer);
  app.busy = false;
  saveSession();
  updateHomeControls();
}

function handleState(room){
  if (!room || !room.code) return;
  clearTimeout(app.busyTimer);
  app.busy = false;
  app.room = room;
  app.role = room.you === 'b' ? 'b' : 'a';
  app.code = String(room.code);
  app.answers = Array.isArray(room.yourAnswers) ? room.yourAnswers.slice() : emptyAnswers();
  if (app.session){
    app.session.code = app.code;
    app.session.role = app.role;
    saveSession();
  }
  document.body.dataset.role = app.role;
  setUrlRoom(app.code);
  updateRoomChrome(room);
  updateHomeControls();

  if (room.status === 'lobby'){
    app.index = 0;
    app.locked = false;
    app.advancing = false;
    app.pending = null;
    clearTimeout(app.answerTimer);
    clearTimeout(app.advanceTimer);
    if (scoreRaf) cancelAnimationFrame(scoreRaf);
    scoreRaf = 0;
    app.renderedResultKey = null;
    document.querySelectorAll('.confetti-piece').forEach((node) => node.remove());
    if (app.screen === 'result') showToast('新的一局开始了');
    renderLobby(room);
    showScreen('lobby');
    updateDocumentTitle();
    return;
  }

  if (room.status === 'playing'){
    updatePartnerUI(room);
    if (app.screen === 'quiz'){
      if (!app.advancing && !app.pending) ensureQuizProgress();
      else renderDots();
      return;
    }
    if (app.screen === 'waiting'){
      renderWaiting(room);
      return;
    }
    const next = app.answers.findIndex((value) => value === null);
    if (next === -1){
      showWaiting(room);
      return;
    }
    app.index = next;
    app.locked = false;
    app.advancing = false;
    app.pending = null;
    showScreen('quiz');
    renderQuiz();
    updateDocumentTitle();
    return;
  }

  if (room.status === 'result'){
    const key = resultKey(room);
    if (app.screen !== 'result' || app.renderedResultKey !== key){
      showScreen('result');
      renderResult(room);
      updateDocumentTitle();
    } else {
      updateRematchButton();
    }
  }
}

function handleAck(msg){
  clearTimeout(app.answerTimer);
  const index = Number(msg.index);
  if (!Number.isInteger(index) || index < 0 || index >= QUESTION_COUNT) return;
  app.answers[index] = Number(msg.choice);

  if (app.pending && app.pending.index === index){
    app.pending = null;
    app.advancing = true;
    app.locked = true;
    clearTimeout(app.advanceTimer);
    app.advanceTimer = setTimeout(() => advanceFrom(index), 320);
    renderDots();
    return;
  }

  if (app.screen === 'quiz' && !app.advancing && !app.pending) ensureQuizProgress();
}

function handleServerError(msg){
  clearTimeout(app.busyTimer);
  app.busy = false;
  const message = msg.message || '出了点小问题，请重试';

  if ((msg.code === 'ROOM_NOT_FOUND' || msg.code === 'INVALID_TOKEN') && app.session){
    const code = app.session.code;
    clearSession();
    app.session = null;
    resetToHome(app.inviteCode || code);
    showToast(message);
    return;
  }

  if (app.pending){
    app.pending = null;
    app.locked = false;
    if (app.screen === 'quiz') renderQuiz();
  }

  updateHomeControls();
  updateLobbyStart();
  updateRematchButton();

  if (msg.code === 'INVALID_NAME') el.nameInput.focus();
  if (msg.code === 'INVALID_CODE') el.codeInput.focus();
  showToast(message);
}

function handleRoomClosed(msg){
  clearSession();
  app.session = null;
  resetToHome(null);
  showToast(msg.message || '房间已结束');
}

/* ------------------------------------------------------------------ */
/* Home                                                                */
/* ------------------------------------------------------------------ */

function getName(){
  const name = Array.from(el.nameInput.value.trim()).slice(0,10).join('');
  if (!name){
    showToast('先写下你的代号吧');
    el.nameInput.focus();
    return null;
  }
  return name;
}

function createRoom(){
  if (app.busy) return;
  const name = getName();
  if (!name) return;
  if (!app.connected){
    showToast('网络还没连上，稍等一下');
    return;
  }
  app.busy = true;
  updateHomeControls();
  if (!sendWS({ type:'create', name })){
    setBusy(false);
    return;
  }
  saveName(name);
  armBusyTimeout('创建房间超时，请重试');
}

function joinRoom(code){
  if (app.busy) return;
  const roomCode = String(code || '').replace(/\D/g,'').slice(0,4);
  if (roomCode.length !== 4){
    showToast('请输入 4 位房间码');
    el.codeInput.focus();
    return;
  }
  const name = getName();
  if (!name) return;
  if (!app.connected){
    showToast('网络还没连上，稍等一下');
    return;
  }
  app.busy = true;
  updateHomeControls();
  if (!sendWS({ type:'join', code:roomCode, name })){
    setBusy(false);
    return;
  }
  saveName(name);
  armBusyTimeout('加入房间超时，请重试');
}

function applyInvite(code){
  const roomCode = String(code || '').replace(/\D/g,'').slice(0,4);
  if (roomCode.length !== 4){
    showCreatePane();
    return;
  }
  app.inviteCode = roomCode;
  el.inviteCode.textContent = roomCode;
  el.codeInput.value = roomCode;
  el.createPane.hidden = true;
  el.invitePane.hidden = false;
  el.enterNo.textContent = 'INVITE / ' + roomCode;
  setUrlRoom(roomCode);
  updateHomeControls();
  updateDocumentTitle();
}

function showCreatePane(){
  app.inviteCode = '';
  el.createPane.hidden = false;
  el.invitePane.hidden = true;
  el.codeInput.value = '';
  el.enterNo.textContent = 'NO. 001';
  setUrlRoom(null);
  updateHomeControls();
  updateDocumentTitle();
}

/* ------------------------------------------------------------------ */
/* Lobby                                                               */
/* ------------------------------------------------------------------ */

function updateRoomChrome(room){
  const code = room && room.code ? String(room.code) : '';
  if (el.roomCode){
    el.roomCode.innerHTML = code.split('').map((digit) => '<span>' + esc(digit) + '</span>').join('');
  }
  if (el.quizRoom) el.quizRoom.textContent = code || '0000';
  if (el.resultCode) el.resultCode.textContent = code || '0000';
  if (el.shareLink) el.shareLink.value = code ? buildShareLink() : '';
  updateDocumentTitle();
}

function paintSlot(role, player, isYou){
  const isA = role === 'a';
  const slot = isA ? el.slotA : el.slotB;
  const avatar = isA ? el.slotAAvatar : el.slotBAvatar;
  const name = isA ? el.slotAName : el.slotBName;
  const status = isA ? el.slotAStatus : el.slotBStatus;
  const badge = isA ? el.slotABadge : el.slotBBadge;

  slot.className = 'player-card' + (isYou ? ' is-you' : '') + (isA ? ' slot-a' : ' slot-b');

  if (!player){
    slot.classList.add('is-empty');
    avatar.className = 'player-avatar';
    avatar.textContent = '?';
    name.textContent = '等待加入';
    status.innerHTML = '<i></i>把链接发给他';
    badge.textContent = 'WAITING';
    return;
  }

  if (!player.connected) slot.classList.add('is-offline');
  avatar.className = 'player-avatar';
  avatar.textContent = initial(player.name);
  name.textContent = player.name + (isYou ? '（你）' : '');
  status.innerHTML = '<i></i>' + (player.connected ? (isA ? '已就位' : '已加入') : '等待重连…');
  badge.textContent = !player.connected ? 'OFFLINE' : (isA ? 'HOST' : 'GUEST');
}

function renderLobby(room){
  updateRoomChrome(room);
  paintSlot('a', room.players.a, app.role === 'a');
  paintSlot('b', room.players.b, app.role === 'b');

  const a = room.players.a;
  const b = room.players.b;
  const both = Boolean(a && b && a.connected && b.connected);
  const partner = app.role === 'a' ? b : a;

  if (both){
    el.lobbyTitle.innerHTML = '两个人都到齐了，<br>准备开始。';
    el.lobbyLead.textContent = '任意一方点击开始，你们会同时进入答题，然后各自完成。';
  } else if (partner && !partner.connected){
    el.lobbyTitle.innerHTML = '兄弟暂时掉线了，<br>等他回来。';
    el.lobbyLead.textContent = '房间会保留 30 分钟，他重新连接后就可以继续。';
  } else if (app.role === 'a'){
    el.lobbyTitle.innerHTML = '房间开好了，<br>等兄弟进来。';
    el.lobbyLead.textContent = '把邀请链接甩给他。两个人都到齐，就可以开始。';
  } else {
    el.lobbyTitle.innerHTML = '你已经入场，<br>等开局。';
    el.lobbyLead.textContent = '房间已经开好，任意一方都可以点击开始。';
  }

  updateLobbyStart();
  updateRematchButton();
  setLive('房间 ' + room.code + '，' + (both ? '双方已到齐。' : '等待对方加入。'));
  clearTimeout(focusTimer);
  focusTimer = setTimeout(() => el.lobbyTitle.focus({ preventScroll:true }), 80);
}

/* ------------------------------------------------------------------ */
/* Quiz                                                                */
/* ------------------------------------------------------------------ */

function updatePartnerUI(room){
  const role = otherRole();
  const partner = room && room.players ? room.players[role] : null;
  const name = partner && partner.name ? partner.name : '兄弟';
  el.partnerMiniAvatar.textContent = initial(name);
  el.partnerMiniAvatar.style.background = role === 'b' ? 'var(--blue-soft)' : 'var(--yellow)';
  el.partnerName.textContent = name;
  el.partnerPill.classList.toggle('is-offline', !partner || !partner.connected);

  if (!partner){
    el.partnerProgress.textContent = '等待加入';
    el.partnerBar.style.width = '0%';
    el.partnerPill.classList.add('is-offline');
  } else if (!partner.connected){
    el.partnerProgress.textContent = '掉线了…';
    el.partnerBar.style.width = ((partner.progress || 0) / QUESTION_COUNT * 100) + '%';
  } else if (partner.progress >= QUESTION_COUNT){
    el.partnerProgress.textContent = '已交卷';
    el.partnerBar.style.width = '100%';
  } else {
    el.partnerProgress.textContent = '已答 ' + partner.progress + ' / ' + QUESTION_COUNT;
    el.partnerBar.style.width = ((partner.progress || 0) / QUESTION_COUNT * 100) + '%';
  }
}

function renderDots(){
  el.miniDots.innerHTML = QUESTIONS.map((_, index) => {
    const done = app.answers[index] !== null;
    const current = index === app.index;
    return '<span class="' + (done ? 'done ' : '') + (current ? 'current' : '') + '"></span>';
  }).join('');
}

function renderQuiz(){
  const room = app.room;
  if (!room) return;
  const question = QUESTIONS[app.index];
  if (!question) return;
  const answer = app.answers[app.index];
  const pendingChoice = app.pending && app.pending.index === app.index ? app.pending.choice : null;

  el.qCounter.textContent = pad(app.index + 1);
  el.quizCounterInline.textContent = String(app.index + 1);
  el.qCat.textContent = question.cat;
  el.qTag.textContent = question.tag;
  el.qText.textContent = question.q;
  el.progressBar.style.width = (((app.index + 1) / QUESTION_COUNT) * 100) + '%';

  const me = room.players[app.role];
  if (me){
    el.playerAvatar.textContent = initial(me.name);
    el.playerAvatar.style.background = app.role === 'b' ? 'var(--blue-soft)' : 'var(--yellow)';
    el.playerName.textContent = me.name;
  }
  updatePartnerUI(room);
  updateRoomChrome(room);
  renderDots();

  el.options.innerHTML = question.options.map((option, index) => {
    const selected = answer !== null ? answer === index : pendingChoice === index;
    const disabled = app.locked || answer !== null;
    return '<button class="option' + (selected ? ' is-selected' : '') + '" type="button"'
      + ' data-index="' + index + '" aria-pressed="' + selected + '"'
      + (disabled ? ' disabled' : '') + '>'
      + '<span class="letter">' + LETTERS[index] + '</span>'
      + '<span class="opt-emoji" aria-hidden="true">' + option[0] + '</span>'
      + '<span class="opt-text">' + esc(option[1]) + '</span>'
      + '<span class="opt-mark" aria-hidden="true">✓</span>'
      + '</button>';
  }).join('');

  el.quizCard.classList.remove('is-entering');
  void el.quizCard.offsetWidth;
  el.quizCard.classList.add('is-entering');

  setLive('第 ' + (app.index + 1) + ' 题，共 ' + QUESTION_COUNT + ' 题。' + question.q);
  clearTimeout(focusTimer);
  focusTimer = setTimeout(() => el.qText.focus({ preventScroll:true }), 80);
}

function selectOption(index){
  if (app.screen !== 'quiz' || app.locked) return;
  if (index < 0 || index >= QUESTIONS[app.index].options.length) return;
  if (app.answers[app.index] !== null) return;
  if (!app.connected){
    showToast('网络断了，正在重连…');
    return;
  }

  app.locked = true;
  app.pending = { index:app.index, choice:index };
  const buttons = el.options.querySelectorAll('.option');
  buttons.forEach((button, i) => {
    button.classList.toggle('is-selected', i === index);
    button.setAttribute('aria-pressed', String(i === index));
    button.disabled = true;
  });

  if (!sendWS({ type:'answer', index:app.index, choice:index })){
    app.pending = null;
    app.locked = false;
    renderQuiz();
    return;
  }

  clearTimeout(app.answerTimer);
  app.answerTimer = setTimeout(() => {
    if (!app.pending) return;
    app.pending = null;
    app.locked = false;
    showToast('网络有点慢，请再试一次');
    if (app.screen === 'quiz') renderQuiz();
  }, 6000);
}

function advanceFrom(index){
  app.advancing = false;
  if (app.screen !== 'quiz') return;
  if (app.index !== index) return;
  if (index < QUESTION_COUNT - 1){
    app.index = index + 1;
    app.locked = false;
    renderQuiz();
  } else {
    app.locked = false;
    showWaiting(app.room);
  }
}

function ensureQuizProgress(){
  if (app.screen !== 'quiz' || app.advancing || app.pending) return;
  if (app.answers[app.index] === null) return;
  const next = app.answers.findIndex((value) => value === null);
  if (next === -1){
    showWaiting(app.room);
    return;
  }
  app.index = next;
  app.locked = false;
  renderQuiz();
}

/* ------------------------------------------------------------------ */
/* Waiting                                                             */
/* ------------------------------------------------------------------ */

const WAIT_JOKES = [
  '先别催，他可能正在第 7 题上怀疑人生。',
  '他还没交卷，可能正在跟自己的良心讨价还价。',
  '正在等他的脑电波上传，信号有点弱。',
  '别慌，慢工出细活，虽然这也不是什么细活。',
  '他可能正在想：这题选 A 会不会显得我不够兄弟。'
];

function showWaiting(room){
  app.advancing = false;
  app.locked = false;
  app.pending = null;
  clearTimeout(app.answerTimer);
  app.waitJokeIndex = Math.floor(Math.random() * WAIT_JOKES.length);
  showScreen('waiting');
  renderWaiting(room || app.room);
  clearTimeout(focusTimer);
  focusTimer = setTimeout(() => el.waitingTitle.focus({ preventScroll:true }), 80);
}

function renderWaiting(room){
  if (!room) return;
  updateRoomChrome(room);
  const role = otherRole();
  const partner = room.players[role];
  const progress = partner ? Math.min(QUESTION_COUNT, partner.progress || 0) : 0;

  el.waitProgressText.textContent = progress + ' / ' + QUESTION_COUNT;
  el.waitBar.style.width = ((progress / QUESTION_COUNT) * 100) + '%';

  if (!partner){
    el.waitingLead.textContent = '兄弟还没进入房间。把房间链接发给他吧。';
    el.waitLock.textContent = '⏳ 等待兄弟加入';
  } else if (!partner.connected){
    el.waitingLead.textContent = '兄弟暂时掉线了。等他重新连接，结果会自动出现。';
    el.waitLock.textContent = '⏳ 等待兄弟重连';
  } else if (progress >= QUESTION_COUNT){
    el.waitingLead.textContent = '他也答完了，正在把两个大脑拖进同一个群聊…';
    el.waitLock.textContent = '✨ 马上揭晓';
  } else {
    el.waitingLead.textContent = '兄弟正在答题。等他交卷，结果会自动出现。';
    el.waitLock.textContent = '🔒 等兄弟答完，一起揭晓';
    el.waitJoke.textContent = WAIT_JOKES[app.waitJokeIndex];
  }

  setLive('你的 12 题已答完。兄弟已答 ' + progress + ' 题。');
  updateDocumentTitle();
}

/* ------------------------------------------------------------------ */
/* Result                                                              */
/* ------------------------------------------------------------------ */

function resultKey(room){
  const result = room && room.result;
  if (!result) return '';
  return room.code + '|' + result.count + '|' + result.answers.a.join('') + '|' + result.answers.b.join('');
}

function answerLine(name, choice, question, tone){
  return '<div class="answer-line">'
    + '<span class="mini-avatar" style="background:' + (tone === 'b' ? 'var(--blue-soft)' : 'var(--yellow)') + '" aria-hidden="true">' + esc(initial(name)) + '</span>'
    + '<span><b>' + esc(name) + '</b>：' + esc(question.options[choice][1]) + '</span>'
    + '</div>';
}

function renderResult(room){
  const result = room && room.result;
  if (!result) return;
  const a = room.players.a ? room.players.a.name : 'A';
  const b = room.players.b ? room.players.b.name : 'B';
  const level = levelFor(result.count);
  const dimHits = computeDimHits(result);
  const badges = getBadges(result, dimHits);

  app.renderedResultKey = resultKey(room);
  updateRoomChrome(room);
  el.resultNames.textContent = a + ' × ' + b;
  el.resultCode.textContent = room.code;
  el.resultDate.textContent = new Date().toLocaleDateString('zh-CN',{
    year:'numeric', month:'2-digit', day:'2-digit'
  }).replace(/\//g,'.');

  el.levelChip.textContent = level.chip;
  el.levelTitle.textContent = level.title;
  el.levelDesc.textContent = level.desc;
  el.verdictLine.textContent = level.line;
  el.matchCount.textContent = result.count;
  el.scoreRing.setAttribute('aria-label','默契指数 ' + result.percent + '%，12 题中 ' + result.count + ' 题一致');
  el.matchDots.innerHTML = result.matches.map((match, index) => (
    '<span class="match-dot ' + (match ? 'is-match' : 'is-diff') + '" title="第 ' + (index + 1) + ' 题' + (match ? '同频' : '不同') + '">' + (match ? '✓' : '×') + '</span>'
  )).join('');

  el.dims.innerHTML = Object.entries(DIMENSIONS).map(([key, dim]) => {
    const hits = dimHits[key];
    const blocks = [0,1,2].map((index) => '<i class="' + (index < hits ? 'on' : '') + '"></i>').join('');
    return '<div class="dim-row">'
      + '<div class="dim-label"><b>' + dim.name + '</b><small>' + dim.sub + '</small></div>'
      + '<div class="dim-blocks" aria-hidden="true">' + blocks + '</div>'
      + '<div class="dim-score">' + hits + ' / 3</div>'
      + '</div>';
  }).join('');

  el.badges.innerHTML = badges.map((badge) => (
    '<span class="badge ' + (badge.tone || '') + '"><span aria-hidden="true">' + badge.icon + '</span>' + esc(badge.text) + '</span>'
  )).join('');
  el.badgeNote.textContent = badgeNoteFor(badges, result);

  const firstMatch = result.matches.findIndex(Boolean);
  const firstDiff = result.matches.findIndex((match) => !match);

  if (firstMatch >= 0){
    const question = QUESTIONS[firstMatch];
    el.bestQ.textContent = question.q;
    el.bestAnswer.innerHTML = '<div class="answer-line"><span class="mini-avatar" aria-hidden="true">✓</span>'
      + '<span><b>' + esc(a) + '</b> 和 <b>' + esc(b) + '</b> 都选了</span></div>'
      + '<div class="answer-line"><span class="mini-avatar" style="background:var(--blue-soft)" aria-hidden="true">' + esc(initial(a)) + '</span>'
      + '<span>「' + esc(question.options[result.answers.a[firstMatch]][1]) + '」</span></div>';
    el.bestTip.textContent = '这种不用商量的默契，记得偶尔也要说出口。';
  } else {
    el.bestQ.textContent = '一道都没对上，也是一种天赋';
    el.bestAnswer.innerHTML = '<div class="answer-line"><span class="mini-avatar" aria-hidden="true">♡</span>'
      + '<span>你们像两条平行线，但偏偏坐在了同一张桌子上。</span></div>';
    el.bestTip.textContent = '去听听对方的答案吧，那里有一个你还没认识的世界。';
  }

  if (firstDiff >= 0){
    const question = QUESTIONS[firstDiff];
    el.talkQ.textContent = question.q;
    el.talkAnswer.innerHTML = answerLine(a, result.answers.a[firstDiff], question, 'a')
      + answerLine(b, result.answers.b[firstDiff], question, 'b');
    el.talkTip.textContent = question.talk;
  } else {
    el.talkQ.textContent = '你们把答案活成了同一种样子';
    el.talkAnswer.innerHTML = '<div class="answer-line"><span class="mini-avatar" aria-hidden="true">✦</span>'
      + '<span>十二题全部同频，没有留下任何分歧。</span></div>';
    el.talkTip.textContent = '下一次，试试一起做一件谁都没做过的事，制造一点新的默契。';
  }

  el.reviewList.innerHTML = QUESTIONS.map((question, index) => {
    const match = result.matches[index];
    return '<article class="review-item ' + (match ? 'is-match' : 'is-diff') + '">'
      + '<div class="rev-top"><span class="rev-num">Q' + pad(index + 1) + '</span>'
      + '<span class="rev-badge">' + (match ? '✓ 同频' : '◇ 不同') + '</span></div>'
      + '<h4>' + esc(question.q) + '</h4>'
      + '<div class="rev-answers">'
      + '<div class="rev-line"><span class="mini-avatar" aria-hidden="true">' + esc(initial(a)) + '</span>'
      + '<span><b>' + esc(a) + '</b>：' + esc(question.options[result.answers.a[index]][1]) + '</span></div>'
      + '<div class="rev-line"><span class="mini-avatar" style="background:var(--blue-soft)" aria-hidden="true">' + esc(initial(b)) + '</span>'
      + '<span><b>' + esc(b) + '</b>：' + esc(question.options[result.answers.b[index]][1]) + '</span></div>'
      + '</div></article>';
  }).join('');

  el.reviewToggle.setAttribute('aria-expanded','false');
  el.reviewList.hidden = true;
  animateScore(result.percent);
  updateRematchButton();
  setLive('测试完成。你们的默契指数是 ' + result.percent + '%，12 题中 ' + result.count + ' 题一致。等级：' + level.title + '。');
  clearTimeout(focusTimer);
  focusTimer = setTimeout(() => el.levelTitle.focus({ preventScroll:true }), 80);

  if (!REDUCED && result.count >= 8) setTimeout(spawnConfetti, 300);
}

function animateScore(target){
  if (scoreRaf) cancelAnimationFrame(scoreRaf);
  if (REDUCED){
    el.scoreNum.textContent = String(target);
    el.scoreRing.style.setProperty('--p', String(target));
    return;
  }
  const duration = 1100;
  const start = performance.now();
  el.scoreNum.textContent = '0';
  el.scoreRing.style.setProperty('--p','0');

  function tick(now){
    const progress = Math.min(1,(now - start) / duration);
    const eased = 1 - Math.pow(1 - progress,3);
    const value = target * eased;
    el.scoreNum.textContent = String(Math.round(value));
    el.scoreRing.style.setProperty('--p', value.toFixed(2));
    if (progress < 1){
      scoreRaf = requestAnimationFrame(tick);
    } else {
      scoreRaf = 0;
      el.scoreNum.textContent = String(target);
      el.scoreRing.style.setProperty('--p', String(target));
    }
  }
  scoreRaf = requestAnimationFrame(tick);
}

/* ------------------------------------------------------------------ */
/* Rematch / leave                                                     */
/* ------------------------------------------------------------------ */

function rematch(){
  if (app.busy || !app.room || app.room.status !== 'result') return;
  const partner = app.room.players[otherRole()];
  if (!partner || !partner.connected){
    showToast('等兄弟回来再开一局');
    return;
  }
  app.busy = true;
  updateRematchButton();
  if (!sendWS({ type:'rematch' })){
    setBusy(false);
    return;
  }
  armBusyTimeout('重开超时，请再试一次');
}

function requestLeave(){
  if (app.screen === 'home') return;
  if (app.screen === 'result'){
    sendWS({ type:'leave' });
    resetToHome(null);
    return;
  }
  if (typeof el.leaveDialog.showModal === 'function'){
    el.leaveDialog.showModal();
  } else if (window.confirm('现在离开会让房间关门，确定吗？')){
    leaveCurrentRoom();
  }
}

function leaveCurrentRoom(){
  sendWS({ type:'leave' });
  resetToHome(null);
}

function resetToHome(inviteCode){
  clearSession();
  clearTimeout(app.busyTimer);
  clearTimeout(app.answerTimer);
  clearTimeout(app.advanceTimer);
  cancelAnimationFrame(scoreRaf);
  scoreRaf = 0;
  document.querySelectorAll('.confetti-piece').forEach((node) => node.remove());
  app.session = null;
  app.room = null;
  app.code = null;
  app.role = 'a';
  app.answers = emptyAnswers();
  app.index = 0;
  app.locked = false;
  app.pending = null;
  app.advancing = false;
  app.busy = false;
  app.renderedResultKey = null;
  document.body.dataset.role = 'a';

  if (inviteCode){
    applyInvite(inviteCode);
  } else {
    showCreatePane();
  }
  showScreen('home');
  updateDocumentTitle();
  updateHomeControls();
  setConnection(app.connected ? 'online' : 'offline');
  if (el.leaveDialog.open) el.leaveDialog.close();
}

/* ------------------------------------------------------------------ */
/* Result card                                                         */
/* ------------------------------------------------------------------ */

function roundRect(ctx,x,y,w,h,r){
  const radius = Math.min(r,w / 2,h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius,y);
  ctx.arcTo(x + w,y,x + w,y + h,radius);
  ctx.arcTo(x + w,y + h,x,y + h,radius);
  ctx.arcTo(x,y + h,x,y,radius);
  ctx.arcTo(x,y,x + w,y,radius);
  ctx.closePath();
}

function wrapLines(ctx,text,maxWidth){
  const lines = [];
  let line = '';
  Array.from(String(text)).forEach((char) => {
    const test = line + char;
    if (ctx.measureText(test).width > maxWidth && line){
      lines.push(line);
      line = char;
    } else {
      line = test;
    }
  });
  if (line) lines.push(line);
  return lines;
}

function fitFont(ctx,text,maxWidth,startSize,family,weight){
  let size = startSize;
  while (size > 16){
    ctx.font = weight + ' ' + size + 'px ' + family;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  return size;
}

function drawBadgePill(ctx,x,y,text,fill,color){
  ctx.font = '800 18px "Microsoft YaHei","PingFang SC",sans-serif';
  const width = Math.min(300,ctx.measureText(text).width + 34);
  roundRect(ctx,x,y,width,40,8);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text,x + 16,y + 21);
  return width;
}

function buildShareCard(){
  const canvas = el.shareCanvas;
  const ctx = canvas.getContext('2d');
  const W = 1080;
  const H = 1440;
  const room = app.room;
  const result = room && room.result;
  if (!result) return false;
  const a = room.players.a.name;
  const b = room.players.b.name;
  const level = levelFor(result.count);
  const dimHits = computeDimHits(result);
  const badges = getBadges(result, dimHits);
  const sans = '"Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif';
  const mono = '"Cascadia Mono","Consolas","Microsoft YaHei",monospace';

  ctx.clearRect(0,0,W,H);
  ctx.fillStyle = '#FFD82E';
  ctx.fillRect(0,0,W,H);

  // halftone field
  ctx.fillStyle = 'rgba(17,17,17,.10)';
  for (let x = 44; x < W - 30; x += 26){
    for (let y = 38; y < H - 30; y += 26){
      ctx.beginPath();
      ctx.arc(x,y,1.1,0,Math.PI * 2);
      ctx.fill();
    }
  }

  // frame
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 8;
  roundRect(ctx,26,26,W - 52,H - 52,22);
  ctx.stroke();

  // header
  ctx.fillStyle = '#111111';
  ctx.fillRect(0,0,W,156);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 54px "Arial Black","Microsoft YaHei",sans-serif';
  ctx.fillText('BRO CODE',62,88);
  ctx.fillStyle = 'rgba(255,255,255,.62)';
  ctx.font = '500 14px ' + mono;
  ctx.fillText('BROTHERHOOD / FRIENDSHIP REPORT',64,122);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFD82E';
  ctx.font = '700 15px ' + mono;
  ctx.fillText('OFFICIAL · NO.001',1018,84);
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.font = '500 12px ' + mono;
  ctx.fillText('SCANNED BY BRO-CODE 3000',1018,114);

  // names
  const names = a + '  ×  ' + b;
  const nameSize = fitFont(ctx,names,760,58,sans,'900');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#111111';
  ctx.font = '900 ' + nameSize + 'px ' + sans;
  ctx.fillText(names,62,252);
  ctx.fillStyle = 'rgba(17,17,17,.64)';
  ctx.font = '700 18px ' + sans;
  ctx.fillText('的兄弟默契鉴定报告',64,288);

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(17,17,17,.58)';
  ctx.font = '500 13px ' + mono;
  const date = new Date().toLocaleDateString('zh-CN',{ year:'numeric',month:'2-digit',day:'2-digit' }).replace(/\//g,'.');
  ctx.fillText('ROOM ' + room.code,1018,244);
  ctx.fillText(date,1018,270);

  // score panel
  roundRect(ctx,56,324,968,438,22);
  ctx.fillStyle = '#111111';
  ctx.fill();
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 3;
  ctx.stroke();

  const cx = 250;
  const cy = 542;
  const radius = 126;
  ctx.beginPath();
  ctx.arc(cx,cy,radius,0,Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,.16)';
  ctx.lineWidth = 18;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx,cy,radius,-Math.PI / 2,-Math.PI / 2 + Math.PI * 2 * (result.percent / 100));
  ctx.strokeStyle = '#2F4BFF';
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 112px ' + sans;
  ctx.fillText(String(result.percent),cx - 8,cy - 8);
  ctx.fillStyle = '#FFD82E';
  ctx.font = '700 36px ' + mono;
  ctx.fillText('%',cx + 92,cy + 16);
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.font = '500 13px ' + mono;
  ctx.fillText('TACIT MATCH',cx,cy + 88);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#FFD82E';
  ctx.font = '700 13px ' + mono;
  ctx.fillText(level.chip,444,388);

  ctx.fillStyle = '#FFFFFF';
  const titleSize = fitFont(ctx,level.title,490,58,sans,'900');
  ctx.font = '900 ' + titleSize + 'px ' + sans;
  ctx.fillText(level.title,442,452);

  ctx.fillStyle = 'rgba(255,255,255,.72)';
  ctx.font = '500 19px ' + sans;
  const descLines = wrapLines(ctx,level.desc,520).slice(0,4);
  descLines.forEach((line,index) => ctx.fillText(line,444,496 + index * 29));

  ctx.fillStyle = '#FFD82E';
  ctx.font = '900 26px ' + sans;
  const countText = result.count + ' / 12';
  ctx.fillText(countText,444,640);
  const countWidth = ctx.measureText(countText).width;
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.font = '500 15px ' + sans;
  ctx.fillText('题做出了同样的选择',444 + countWidth + 9,639);

  ctx.fillStyle = 'rgba(255,255,255,.40)';
  ctx.font = '500 12px ' + mono;
  ctx.fillText('SCORE VERIFIED BY SERVER · NO CHEATING',444,696);

  // dimension panel
  roundRect(ctx,56,792,968,300,18);
  ctx.fillStyle = '#FFFDF7';
  ctx.fill();
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#111111';
  ctx.font = '900 22px ' + sans;
  ctx.fillText('默契成分',84,840);
  ctx.fillStyle = 'rgba(17,17,17,.46)';
  ctx.font = '500 11px ' + mono;
  ctx.fillText('SYNC BREAKDOWN',84,862);

  const dimEntries = Object.entries(DIMENSIONS);
  dimEntries.forEach(([key,dim],row) => {
    const y = 896 + row * 47;
    ctx.fillStyle = 'rgba(17,17,17,.62)';
    ctx.font = '700 17px ' + sans;
    ctx.fillText(dim.name,84,y);
    ctx.fillStyle = 'rgba(17,17,17,.32)';
    ctx.font = '500 10px ' + mono;
    ctx.fillText(dim.sub,160,y);
    for (let i = 0; i < 3; i += 1){
      roundRect(ctx,360 + i * 76,y - 16,64,20,4);
      ctx.fillStyle = i < dimHits[key] ? '#2F4BFF' : '#E9E2D5';
      ctx.fill();
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.textAlign = 'right';
    ctx.fillStyle = '#111111';
    ctx.font = '700 15px ' + mono;
    ctx.fillText(dimHits[key] + ' / 3',1008,y);
    ctx.textAlign = 'left';
  });

  // badges
  ctx.fillStyle = '#111111';
  ctx.font = '900 19px ' + sans;
  ctx.fillText('兄弟认证',62,1134);
  ctx.fillStyle = 'rgba(17,17,17,.45)';
  ctx.font = '500 10px ' + mono;
  ctx.fillText('BADGES',154,1133);

  let badgeX = 62;
  let badgeY = 1156;
  badges.slice(0,4).forEach((badge,index) => {
    const text = badge.icon + '  ' + badge.text;
    ctx.font = '800 18px ' + sans;
    const width = Math.min(260,ctx.measureText(text).width + 34);
    if (badgeX + width > 1018){
      badgeX = 62;
      badgeY += 50;
    }
    drawBadgePill(ctx,badgeX,badgeY,text,index === 0 ? '#FFD82E' : '#FFFDF7','#111111');
    badgeX += width + 12;
  });

  // quote
  ctx.fillStyle = '#111111';
  ctx.font = '900 25px ' + sans;
  ctx.fillText('答案没有对错，只有你俩到底有多熟。',62,1294);
  ctx.fillStyle = 'rgba(17,17,17,.55)';
  ctx.font = '500 15px ' + sans;
  ctx.fillText('BRO CODE · 兄弟默契局 · 本报告不含任何科学依据，但建议当真。',62,1326);

  ctx.strokeStyle = 'rgba(17,17,17,.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(62,1366);
  ctx.lineTo(1018,1366);
  ctx.stroke();
  ctx.fillStyle = 'rgba(17,17,17,.55)';
  ctx.font = '500 11px ' + mono;
  ctx.fillText('NO BRO NO LIFE',62,1392);
  ctx.textAlign = 'right';
  ctx.fillText('MADE FOR TWO BROS',1018,1392);
  ctx.textAlign = 'left';

  return true;
}

function saveCard(){
  if (!app.room || !app.room.result){
    showToast('结果还没准备好');
    return;
  }
  try {
    if (!buildShareCard()) return;
    const canvas = el.shareCanvas;
    const filename = '兄弟默契报告_' +
      app.room.players.a.name.replace(/[\\/:*?"<>|]/g,'_') + '_' +
      app.room.players.b.name.replace(/[\\/:*?"<>|]/g,'_') + '.png';

    const download = (url) => {
      const link = document.createElement('a');
      link.download = filename;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      link.remove();
    };

    if (canvas.toBlob){
      canvas.toBlob((blob) => {
        if (!blob){
          download(canvas.toDataURL('image/png'));
          return;
        }
        const url = URL.createObjectURL(blob);
        download(url);
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      },'image/png');
    } else {
      download(canvas.toDataURL('image/png'));
    }
    showToast('战报图已生成，去下载里看看');
  } catch (err){
    showToast('保存失败，可以直接截图保存');
  }
}

function copyResult(){
  const room = app.room;
  const result = room && room.result;
  if (!result){
    showToast('结果还没准备好');
    return;
  }
  const a = room.players.a.name;
  const b = room.players.b.name;
  const level = levelFor(result.count);
  const dimHits = computeDimHits(result);
  const firstDiff = result.matches.findIndex((match) => !match);
  const lines = [
    '【BRO CODE 兄弟默契鉴定报告】',
    a + ' × ' + b,
    '默契指数：' + result.percent + '% · ' + result.count + ' / 12 题同频',
    '等级：' + level.title + '（' + level.chip + '）',
    '默契成分：脑回路 ' + dimHits.brain + '/3 · 患难度 ' + dimHits.ride + '/3 · 底线值 ' + dimHits.code + '/3 · 兄弟味 ' + dimHits.bro + '/3',
    ''
  ];
  if (firstDiff >= 0){
    const question = QUESTIONS[firstDiff];
    lines.push('最值得聊的一题：' + question.q);
    lines.push(a + '：' + question.options[result.answers.a[firstDiff]][1]);
    lines.push(b + '：' + question.options[result.answers.b[firstDiff]][1]);
    lines.push(question.talk);
  } else {
    lines.push('十二题全部同频，你们把答案活成了同一种样子。');
  }
  lines.push('');
  lines.push('房间 ' + room.code + ' · 来 BRO CODE 开一局：' + buildShareLink());
  lines.push('答案没有对错，只有你俩到底有多熟。');

  copyText(lines.join('\n')).then((ok) => {
    showToast(ok ? '战绩文字已复制，发给他吧' : '复制失败，请手动复制');
  });
}

/* ------------------------------------------------------------------ */
/* Confetti                                                            */
/* ------------------------------------------------------------------ */

function spawnConfetti(){
  if (REDUCED) return;
  const colors = ['#FFD82E','#2F4BFF','#FF4D2E','#FFFDF7','#111111'];
  for (let i = 0; i < 20; i += 1){
    const piece = document.createElement('span');
    const onLeft = i % 2 === 0;
    piece.className = 'confetti-piece';
    piece.style.left = (onLeft ? Math.random() * 18 : 82 + Math.random() * 17) + 'vw';
    piece.style.background = colors[i % colors.length];
    piece.style.width = (5 + Math.random() * 5) + 'px';
    piece.style.height = (8 + Math.random() * 7) + 'px';
    piece.style.border = '1px solid rgba(17,17,17,.25)';
    piece.style.animationDuration = (2.5 + Math.random() * 1.6) + 's';
    piece.style.animationDelay = (Math.random() * 0.5) + 's';
    piece.style.setProperty('--drift',(Math.random() * 100 - 50) + 'px');
    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), 5000);
  }
}

/* ------------------------------------------------------------------ */
/* Events                                                              */
/* ------------------------------------------------------------------ */

function bindEvents(){
  el.createBtn.addEventListener('click', createRoom);
  el.joinBtn.addEventListener('click', () => joinRoom(el.codeInput.value));
  el.joinInviteBtn.addEventListener('click', () => joinRoom(app.inviteCode));
  el.createInsteadBtn.addEventListener('click', showCreatePane);
  el.copyLinkBtn.addEventListener('click', copyInviteLink);
  el.shareLink.addEventListener('click', () => el.shareLink.select());
  el.startBtn.addEventListener('click', () => {
    if (app.busy) return;
    app.busy = true;
    updateLobbyStart();
    if (!sendWS({ type:'start' })){
      setBusy(false);
      return;
    }
    armBusyTimeout('开始超时，请再试一次');
  });

  el.codeInput.addEventListener('input', () => {
    el.codeInput.value = el.codeInput.value.replace(/\D/g,'').slice(0,4);
    updateHomeControls();
  });
  el.nameInput.addEventListener('input', () => {
    el.nameCount.textContent = Array.from(el.nameInput.value).length + '/10';
  });
  el.nameInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter'){
      event.preventDefault();
      if (!el.invitePane.hidden) joinRoom(app.inviteCode);
      else createRoom();
    }
  });
  el.codeInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter'){
      event.preventDefault();
      joinRoom(el.codeInput.value);
    }
  });

  el.options.addEventListener('click', (event) => {
    const button = event.target.closest('.option');
    if (!button) return;
    selectOption(Number(button.dataset.index));
  });

  el.reviewToggle.addEventListener('click', () => {
    const open = el.reviewToggle.getAttribute('aria-expanded') !== 'true';
    el.reviewToggle.setAttribute('aria-expanded',String(open));
    el.reviewList.hidden = !open;
  });

  el.saveBtn.addEventListener('click', saveCard);
  el.copyBtn.addEventListener('click', copyResult);
  el.rematchBtn.addEventListener('click', rematch);
  el.exitBtn.addEventListener('click', requestLeave);
  el.brandBtn.addEventListener('click', () => {
    if (app.screen === 'home') window.scrollTo({ top:0,behavior:'smooth' });
    else requestLeave();
  });

  el.stayBtn.addEventListener('click', () => el.leaveDialog.close());
  el.leaveConfirmBtn.addEventListener('click', leaveCurrentRoom);
  el.leaveDialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    el.leaveDialog.close();
  });

  document.addEventListener('keydown', (event) => {
    if (app.screen !== 'quiz' || el.leaveDialog.open) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (['1','2','3','4'].includes(event.key)){
      event.preventDefault();
      selectOption(Number(event.key) - 1);
    }
  });

  window.addEventListener('beforeunload', () => {
    if (app.ws && app.ws.readyState === WebSocket.OPEN) app.ws.close();
  });
}

/* ------------------------------------------------------------------ */
/* Init                                                                */
/* ------------------------------------------------------------------ */

function init(){
  const savedName = loadName();
  if (savedName){
    el.nameInput.value = savedName.slice(0,10);
    el.nameCount.textContent = Array.from(el.nameInput.value).length + '/10';
  }

  const invite = getRoomParam();
  let saved = loadSession();
  if (saved && invite && saved.code !== invite){
    clearSession();
    saved = null;
  }

  app.inviteCode = invite;
  if (saved){
    app.session = saved;
    app.role = saved.role;
    app.code = saved.code;
    app.busy = true;
    el.scanSignal.textContent = 'SYNC';
    el.scanStatus.textContent = 'REJOIN';
  } else if (invite){
    applyInvite(invite);
  } else {
    showCreatePane();
  }

  showScreen('home');
  updateDocumentTitle();
  updateHomeControls();
  bindEvents();
  loadPublicConfig();
  connect();

  if (!saved){
    clearTimeout(focusTimer);
    focusTimer = setTimeout(() => el.nameInput.focus({ preventScroll:true }), 500);
  } else {
    armBusyTimeout('恢复房间超时，请重新进入');
  }
}

init();

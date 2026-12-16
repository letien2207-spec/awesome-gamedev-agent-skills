/* English Quest — RPG pixel + học tiếng Anh. Phaser, không cần asset ngoài. */
const W = 960, H = 640, T = 32, COLS = 30, ROWS = 20;
const FONT = 'Trebuchet MS, Verdana, sans-serif';

// ---------- Lưu tiến trình ----------
const SAVE_KEY = 'english-quest-v1';
const G = Object.assign(
  { level: 0, plvl: 1, xp: 0, hp: 5, weak: {}, right: 0, wrong: 0 },
  (() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch (e) { return {}; } })()
);
const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); } catch (e) {} };
const maxHp = () => 5 + Math.floor(G.plvl / 2);
const xpNeed = () => 4 + G.plvl * 3;

function speak(text) {
  try {
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = 0.9;
    speechSynthesis.speak(u);
  } catch (e) {}
}

// ---------- Pixel art (16x16) ----------
const PAL = {
  k: '#1b1b2f', w: '#ffffff', s: '#f2c9a0', r: '#d9453d', b: '#3b6fd8', g: '#4caf50',
  G: '#2e7d32', l: '#a5d86e', y: '#f4d03f', o: '#e67e22', n: '#7b4a2b', p: '#8e44ad',
  c: '#aab4bf', d: '#5d6772', m: '#e8749a',
};
const SPR = {
  player: [
    '................', '.....kkkkkk.....', '....krrrrrrk....', '...krrrrrrrrk...',
    '...knnnnnnnnk...', '...knsssssnnk...', '...ksksssksk....', '...kssssssssk...',
    '....kssmmssk....', '...kbbbbbbbbk...', '..ksbbbyybbbsk..', '..ksbbbbbbbbsk..',
    '...kbbbbbbbbk...', '....kddkkddk....', '....knnk.knnk...', '................',
  ],
  slime: [
    '................', '................', '................', '......kkkk......',
    '....kkgggglkk...', '...kgggggllggk..', '..kgglgggggggk..', '..kgllggggggGk..',
    '..kggggkggkgGk..', '..kggggwggwgGk..', '..kgggggggggGk..', '..kgGgggggggGGk.',
    '...kGGGGGGGGGk..', '....kkkkkkkkk...', '................', '................',
  ],
  bat: [
    '................', '................', '.k..........k...', '.kk........kk...',
    '.kpk..kk..kpk...', '.kppk.kppk.kppk.', '.kpppkppppkpppk.', '..kpppppppppppk.',
    '..kppwppppwppk..', '...kpppppppppk..', '....kppkkppk....', '.....kk..kk.....',
    '................', '................', '................', '................',
  ],
  ghost: [
    '................', '.....kkkkkk.....', '...kkwwwwwwkk...', '..kwwwwwwwwwwk..',
    '..kwwkkwwkkwwk..', '..kwwkkwwkkwwk..', '..kwwwwwwwwwwk..', '..kwwwkkkkwwwk..',
    '..kwwwwwwwwwwk..', '..kwwwwwwwwwwk..', '..kwwkwwwwkwwk..', '...kk.kwwk.kk...',
    '................', '................', '................', '................',
  ],
  heart: [
    '................', '..kkk...kkk.....', '.krrrk.krrrk....', '.krwrrkrrrrk....',
    '.krrrrrrrrrk....', '..krrrrrrrk.....', '...krrrrrk......', '....krrrk.......',
    '.....krk........', '......k.........', '................', '................',
    '................', '................', '................', '................',
  ],
};

function spriteCanvas(rows, tint) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 16;
  const x = c.getContext('2d');
  rows.forEach((row, j) => {
    for (let i = 0; i < 16; i++) {
      const ch = row[i];
      if (!ch || ch === '.') continue;
      x.fillStyle = PAL[ch] || '#f0f';
      x.fillRect(i, j, 1, 1);
    }
  });
  if (tint) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = tint; x.fillRect(0, 0, 16, 16); }
  return c;
}

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- Boot: tạo texture ----------
class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    const add = (key, canvas) => {
      const tex = this.textures.addCanvas(key, canvas);
      try { tex.setFilter(Phaser.Textures.FilterMode.NEAREST); } catch (e) {}
    };
    for (const k of Object.keys(SPR)) add(k, spriteCanvas(SPR[k]));
    ['slime', 'bat', 'ghost'].forEach(k => add(k + '_boss', spriteCanvas(SPR[k], 'rgba(217,69,61,0.35)')));

    const r = rng(7);
    const tile = (draw) => { const c = document.createElement('canvas'); c.width = 16; c.height = 16; draw(c.getContext('2d')); return c; };
    add('grass', tile(x => {
      x.fillStyle = '#5fb55a'; x.fillRect(0, 0, 16, 16);
      for (let i = 0; i < 14; i++) { x.fillStyle = r() > 0.5 ? '#4ea24b' : '#74c66d'; x.fillRect((r() * 15) | 0, (r() * 15) | 0, 1, 1); }
    }));
    add('tree', tile(x => {
      x.fillStyle = '#5fb55a'; x.fillRect(0, 0, 16, 16);
      x.fillStyle = '#7b4a2b'; x.fillRect(7, 10, 2, 5);
      x.fillStyle = '#1b1b2f'; x.fillRect(3, 1, 10, 1); x.fillRect(2, 2, 12, 8); x.fillRect(3, 10, 10, 1);
      x.fillStyle = '#2e7d32'; x.fillRect(3, 2, 10, 8);
      x.fillStyle = '#3f9d3f'; x.fillRect(4, 3, 7, 5);
      x.fillStyle = '#7ccf6e'; x.fillRect(5, 3, 3, 2);
    }));
    add('water', tile(x => {
      x.fillStyle = '#3b8fd8'; x.fillRect(0, 0, 16, 16);
      x.fillStyle = '#7cc0f0';
      for (let i = 0; i < 4; i++) x.fillRect((i * 5 + 1) % 14, 3 + i * 4, 4, 1);
    }));
    add('path', tile(x => {
      x.fillStyle = '#d9b77a'; x.fillRect(0, 0, 16, 16);
      for (let i = 0; i < 10; i++) { x.fillStyle = r() > 0.5 ? '#c7a566' : '#e6c98f'; x.fillRect((r() * 15) | 0, (r() * 15) | 0, 1, 1); }
    }));
    this.scene.start('Title');
  }
}

// ---------- Title ----------
class Title extends Phaser.Scene {
  constructor() { super('Title'); }
  create() {
    this.add.rectangle(W / 2, H / 2, W, H, 0x14142b);
    for (let i = 0; i < 40; i++) this.add.rectangle(Math.random() * W, Math.random() * 330, 3, 3, 0xffffff, Math.random());
    this.add.text(W / 2, 110, 'ENGLISH QUEST', { fontFamily: FONT, fontSize: '72px', fontStyle: 'bold', color: '#f4d03f', stroke: '#1b1b2f', strokeThickness: 10 }).setOrigin(0.5);
    this.add.text(W / 2, 175, 'Đánh quái · Qua màn · Học tiếng Anh', { fontFamily: FONT, fontSize: '26px', color: '#ffffff' }).setOrigin(0.5);
    const p = this.add.image(W / 2 - 150, 330, 'player').setScale(8);
    const m = this.add.image(W / 2 + 150, 330, 'slime').setScale(8);
    this.tweens.add({ targets: [p, m], y: 316, yoyo: true, repeat: -1, duration: 600 });

    const hasSave = G.level > 0 || G.plvl > 1;
    const mk = (y, label, fn) => {
      const b = this.add.rectangle(W / 2, y, 360, 62, 0x3b6fd8).setStrokeStyle(4, 0xffffff).setInteractive({ useHandCursor: true });
      this.add.text(W / 2, y, label, { fontFamily: FONT, fontSize: '28px', fontStyle: 'bold', color: '#fff' }).setOrigin(0.5);
      b.on('pointerover', () => b.setFillStyle(0x5a8cf0)); b.on('pointerout', () => b.setFillStyle(0x3b6fd8));
      b.on('pointerdown', fn);
    };
    const start = (fresh) => {
      if (fresh) Object.assign(G, { level: 0, plvl: 1, xp: 0, hp: 5, weak: {}, right: 0, wrong: 0 });
      G.hp = maxHp(); save(); this.scene.start('World');
    };
    mk(440, hasSave ? 'Tiếp tục' : 'Bắt đầu', () => start(false));
    if (hasSave) mk(520, 'Chơi lại từ đầu', () => start(true));
    this.add.text(W / 2, 600, 'Di chuyển: phím mũi tên / WASD / chạm màn hình   ·   Trả lời: click hoặc phím 1-4', { fontFamily: FONT, fontSize: '18px', color: '#9aa5b1' }).setOrigin(0.5);
    this.input.keyboard.once('keydown-ENTER', () => start(false));
  }
}

// ---------- World ----------
class World extends Phaser.Scene {
  constructor() { super('World'); }
  create() {
    const lv = LEVELS[G.level % LEVELS.length];
    const R = rng(1000 + G.level * 97);
    this.blocked = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
    const grid = Array.from({ length: ROWS }, () => Array(COLS).fill('g'));
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1) grid[y][x] = 't';
      else if (R() < 0.1) grid[y][x] = 't';
    }
    for (let p = 0; p < 3; p++) { // ao nước
      const cx = 6 + ((R() * 18) | 0), cy = 2 + ((R() * 15) | 0);
      for (let y = -1; y <= 1; y++) for (let x = -2; x <= 2; x++) if (R() < 0.8) grid[cy + y][cx + x] = 'w';
    }
    for (let x = 1; x < COLS - 1; x++) { grid[10][x] = 'p'; }          // đường chính luôn thông
    for (let y = 8; y <= 12; y++) for (let x = 1; x <= 3; x++) if (grid[y][x] !== 'p') grid[y][x] = 'g';
    for (let y = 8; y <= 12; y++) for (let x = 25; x <= 28; x++) if (grid[y][x] !== 'p') grid[y][x] = 'g';

    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const c = grid[y][x];
      const base = c === 'p' ? 'path' : c === 'w' ? 'water' : 'grass';
      this.add.image(x * T + T / 2, y * T + T / 2, base).setScale(2);
      if (c === 't') { this.add.image(x * T + T / 2, y * T + T / 2, 'tree').setScale(2); this.blocked[y][x] = true; }
      if (c === 'w') this.blocked[y][x] = true;
    }
    this.grid = grid;

    // người chơi
    this.player = this.add.image(2.5 * T, 10.5 * T, 'player').setScale(2).setDepth(10);
    this.target = null;

    // quái
    this.monsters = [];
    const reach = this.reachable(2, 10);
    const free = [];
    reach.forEach(k => { const [x, y] = k.split(',').map(Number); if (x > 6 && x < 25) free.push([x, y]); });
    const n = 4 + G.level;
    for (let i = 0; i < n && free.length; i++) {
      const [x, y] = free.splice((R() * free.length) | 0, 1)[0];
      const m = this.add.image(x * T + T / 2, y * T + T / 2, lv.monster).setScale(2).setDepth(5);
      m.tx = x; m.ty = y; this.monsters.push(m);
    }
    this.boss = this.add.image(27.5 * T, 10.5 * T, lv.monster + '_boss').setScale(4).setDepth(5);
    this.add.text(27.5 * T, 10.5 * T - 52, 'BOSS', { fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: '#fff', backgroundColor: '#d9453d', padding: { x: 6, y: 2 } }).setOrigin(0.5).setDepth(11);

    // HUD
    const hud = this.add.rectangle(0, 0, W, 44, 0x1b1b2f, 0.85).setOrigin(0).setDepth(50);
    this.hudText = this.add.text(12, 10, '', { fontFamily: FONT, fontSize: '20px', color: '#fff' }).setDepth(51);
    this.msg = this.add.text(W / 2, H - 40, '', { fontFamily: FONT, fontSize: '22px', color: '#fff', backgroundColor: '#1b1b2fcc', padding: { x: 12, y: 6 } }).setOrigin(0.5).setDepth(51);
    this.say(`Màn ${G.level + 1}: ${lv.name} — hạ hết quái nhỏ rồi thách đấu BOSS bên phải!`);

    this.keys = this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D');
    this.input.on('pointerdown', p => { this.target = { x: p.x, y: p.y }; });
    this.input.on('pointermove', p => { if (p.isDown) this.target = { x: p.x, y: p.y }; });
    this.input.on('pointerup', () => { this.target = null; });

    this.time.addEvent({ delay: 700, loop: true, callback: () => this.wander() });
    this.events.on('resume', (_s, res) => this.afterBattle(res));
    this.busy = false;
    this.refreshHud();
  }
  say(t) { this.msg.setText(t).setAlpha(1); this.tweens.killTweensOf(this.msg); this.tweens.add({ targets: this.msg, alpha: 0, delay: 3500, duration: 800 }); }
  refreshHud() {
    const lv = LEVELS[G.level % LEVELS.length];
    this.hudText.setText(`Màn ${G.level + 1} · ${lv.name}    Lv ${G.plvl}    HP ${'♥'.repeat(G.hp)}${'♡'.repeat(Math.max(0, maxHp() - G.hp))}    XP ${G.xp}/${xpNeed()}    Quái còn: ${this.monsters.length}`);
  }
  reachable(sx, sy) {
    const seen = new Set([sx + ',' + sy]); const q = [[sx, sy]];
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || this.blocked[ny][nx] || seen.has(k)) continue;
        seen.add(k); q.push([nx, ny]);
      }
    }
    return seen;
  }
  free(x, y) { return x >= 0 && y >= 0 && x < COLS && y < ROWS && !this.blocked[y][x]; }
  wander() {
    for (const m of this.monsters) {
      if (Math.random() < 0.4) continue;
      const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][(Math.random() * 4) | 0];
      const nx = m.tx + dx, ny = m.ty + dy;
      if (!this.free(nx, ny) || nx > 25) continue;
      m.tx = nx; m.ty = ny;
      this.tweens.add({ targets: m, x: nx * T + T / 2, y: ny * T + T / 2, duration: 450 });
    }
  }
  canStand(px, py) {
    const r = 9;
    for (const [ox, oy] of [[-r, -r], [r, -r], [-r, r], [r, r]]) {
      if (!this.free(Math.floor((px + ox) / T), Math.floor((py + oy) / T))) return false;
    }
    return true;
  }
  update(_t, dt) {
    if (this.busy) return;
    let vx = 0, vy = 0; const k = this.keys;
    if (k.LEFT.isDown || k.A.isDown) vx -= 1;
    if (k.RIGHT.isDown || k.D.isDown) vx += 1;
    if (k.UP.isDown || k.W.isDown) vy -= 1;
    if (k.DOWN.isDown || k.S.isDown) vy += 1;
    if (!vx && !vy && this.target) {
      const dx = this.target.x - this.player.x, dy = this.target.y - this.player.y, d = Math.hypot(dx, dy);
      if (d > 6) { vx = dx / d; vy = dy / d; }
    }
    const len = Math.hypot(vx, vy);
    if (len) {
      const sp = 150 * dt / 1000 / Math.max(1, len);
      const nx = this.player.x + vx * sp, ny = this.player.y + vy * sp;
      if (this.canStand(nx, this.player.y)) this.player.x = nx;
      if (this.canStand(this.player.x, ny)) this.player.y = ny;
      if (vx) this.player.setFlipX(vx < 0);
    }
    for (const m of this.monsters) {
      if (Math.hypot(m.x - this.player.x, m.y - this.player.y) < 26) return this.fight(m, false);
    }
    if (Math.hypot(this.boss.x - this.player.x, this.boss.y - this.player.y) < 44) {
      if (this.monsters.length) {
        if (!this.warned) { this.warned = true; this.say(`BOSS chưa chịu đấu! Hạ nốt ${this.monsters.length} quái nhỏ đã.`); this.time.delayedCall(2500, () => (this.warned = false)); }
        this.player.x -= 40;
      } else this.fight(this.boss, true);
    }
  }
  fight(mon, isBoss) {
    this.busy = true; this.target = null; this.cur = mon;
    this.scene.pause();
    this.scene.launch('Battle', { isBoss, level: G.level });
  }
  afterBattle(res) {
    this.busy = false;
    if (res === 'win') {
      if (this.cur === this.boss) { return this.nextLevel(); }
      this.monsters = this.monsters.filter(m => m !== this.cur); this.cur.destroy();
      this.say(this.monsters.length ? 'Hạ được 1 quái! Tiếp tục nào.' : 'Hết quái nhỏ — BOSS đang chờ ở bên phải!');
    } else if (res === 'lose') {
      G.hp = maxHp(); this.player.setPosition(2.5 * T, 10.5 * T);
      this.say('Em ngất rồi... nhưng đã hồi đầy HP. Ôn lại từ vựng và thử lại!');
    }
    this.refreshHud(); save();
  }
  nextLevel() {
    this.busy = true;
    const last = G.level + 1 >= LEVELS.length;
    const ov = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.75).setDepth(100);
    this.add.text(W / 2, 220, last ? '🏆 HOÀN THÀNH TẤT CẢ CÁC MÀN!' : 'QUA MÀN!', { fontFamily: FONT, fontSize: '54px', fontStyle: 'bold', color: '#f4d03f', stroke: '#000', strokeThickness: 8 }).setOrigin(0.5).setDepth(101);
    const total = G.right + G.wrong;
    this.add.text(W / 2, 330, `Đúng ${G.right}/${total} câu (${total ? Math.round(G.right * 100 / total) : 0}%)\nNhấn Enter hoặc chạm để tiếp tục`, { fontFamily: FONT, fontSize: '26px', color: '#fff', align: 'center' }).setOrigin(0.5).setDepth(101);
    G.level = last ? 0 : G.level + 1; G.hp = maxHp(); save();
    const go = () => this.scene.restart();
    this.time.delayedCall(500, () => { this.input.keyboard.once('keydown-ENTER', go); ov.setInteractive().once('pointerdown', go); });
  }
}

// ---------- Battle ----------
class Battle extends Phaser.Scene {
  constructor() { super('Battle'); }
  init(d) { this.d = d; }
  create() {
    const lv = LEVELS[this.d.level % LEVELS.length];
    this.lv = lv; this.locked = false; this.typed = ''; this.q = null;
    this.mhpMax = this.d.isBoss ? 6 + this.d.level * 2 : 3 + this.d.level;
    this.mhp = this.mhpMax;
    this.add.rectangle(W / 2, 0, W, 330, this.d.isBoss ? 0x3a1c3a : 0x25406b).setOrigin(0.5, 0);
    this.add.rectangle(W / 2, 330, W, H - 330, 0x1b1b2f).setOrigin(0.5, 0);
    this.add.rectangle(W / 2, 330, W, 6, 0xffffff).setOrigin(0.5, 0);
    this.mon = this.add.image(W / 2, 175, lv.monster + (this.d.isBoss ? '_boss' : '')).setScale(this.d.isBoss ? 13 : 9);
    this.tweens.add({ targets: this.mon, y: 165, yoyo: true, repeat: -1, duration: 700 });
    this.add.text(W / 2, 22, (this.d.isBoss ? 'BOSS ' : '') + lv.monster.toUpperCase(), { fontFamily: FONT, fontSize: '24px', fontStyle: 'bold', color: '#fff' }).setOrigin(0.5);
    this.hpBg = this.add.rectangle(W / 2, 56, 304, 22, 0x000000).setStrokeStyle(3, 0xffffff);
    this.hpBar = this.add.rectangle(W / 2 - 150, 56, 300, 16, 0xd9453d).setOrigin(0, 0.5);
    this.me = this.add.text(16, 296, '', { fontFamily: FONT, fontSize: '22px', fontStyle: 'bold', color: '#fff', stroke: '#000', strokeThickness: 4 });
    this.add.text(W - 16, 296, `Lv ${G.plvl}  Sát thương ${this.dmg()}`, { fontFamily: FONT, fontSize: '20px', color: '#f4d03f', stroke: '#000', strokeThickness: 4 }).setOrigin(1, 0);
    this.prompt = this.add.text(W / 2, 360, '', { fontFamily: FONT, fontSize: '30px', fontStyle: 'bold', color: '#fff', align: 'center', wordWrap: { width: 860 } }).setOrigin(0.5, 0);
    this.sub = this.add.text(W / 2, 425, '', { fontFamily: FONT, fontSize: '22px', color: '#9aa5b1', align: 'center' }).setOrigin(0.5, 0);
    this.fb = this.add.text(W / 2, 598, '', { fontFamily: FONT, fontSize: '26px', fontStyle: 'bold', color: '#fff', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5);
    this.btns = [];
    this.input.keyboard.on('keydown', e => this.onKey(e));
    this.input.keyboard.addCapture('SPACE,UP,DOWN,LEFT,RIGHT,BACKSPACE');
    this.hud(); this.next();
  }
  dmg() { return 1 + Math.floor(G.plvl / 3); }
  hud() {
    this.me.setText('HP ' + '♥'.repeat(Math.max(0, G.hp)) + '♡'.repeat(Math.max(0, maxHp() - G.hp)));
    this.hpBar.width = 300 * Math.max(0, this.mhp) / this.mhpMax;
  }
  pickWord() {
    // ưu tiên từ đã sai, và từ của màn hiện tại
    const pool = [];
    for (let i = 0; i <= Math.min(this.d.level, LEVELS.length - 1); i++) {
      LEVELS[i].words.forEach(w => { let wt = i === this.d.level ? 3 : 1; wt += (G.weak[w[0]] || 0) * 3; for (let k = 0; k < wt; k++) pool.push(w); });
    }
    return pool[(Math.random() * pool.length) | 0];
  }
  allWords() { return LEVELS.slice(0, this.d.level + 1).flatMap(l => l.words); }
  distract(list, correct, n) {
    const o = Phaser.Utils.Array.Shuffle(list.filter(x => x !== correct)).slice(0, n); return o;
  }
  next() {
    this.locked = false; this.typed = ''; this.fb.setText('');
    this.btns.forEach(b => b.destroy()); this.btns = [];
    const roll = Math.random();
    const gram = this.lv.grammar;
    if (roll < 0.28) {
      const w = this.pickWord(), all = this.allWords();
      const opts = Phaser.Utils.Array.Shuffle([w, ...this.distract(all, w, 3)]);
      this.q = { kind: 'choice', word: w[0], text: `"${w[0]}" nghĩa là gì?`, sub: 'Chọn nghĩa tiếng Việt đúng', opts: opts.map(o => o[1]), ans: opts.indexOf(w), say: w[0], key: w[0] };
      speak(w[0]);
    } else if (roll < 0.52) {
      const w = this.pickWord(), all = this.allWords();
      const opts = Phaser.Utils.Array.Shuffle([w, ...this.distract(all, w, 3)]);
      this.q = { kind: 'choice', word: w[0], text: `"${w[1]}" tiếng Anh là gì?`, sub: 'Chọn từ tiếng Anh đúng', opts: opts.map(o => o[0]), ans: opts.indexOf(w), say: w[0], key: w[0] };
    } else if (roll < 0.78) {
      const w = this.pickWord();
      this.q = { kind: 'spell', word: w[0], text: `Gõ từ tiếng Anh: "${w[1]}"`, sub: `Gợi ý: ${w[0][0]}${w[0].slice(1).replace(/[^ ]/g, ' _').trim()}   (${w[0].replace(' ', '').length} chữ cái)   Enter để đánh`, say: w[0], key: w[0] };
    } else {
      const g = Phaser.Utils.Array.GetRandom(gram);
      const opts = Phaser.Utils.Array.Shuffle(g[1].map((t, i) => ({ t, ok: i === g[2] })));
      this.q = { kind: 'choice', text: g[0], sub: 'Chọn từ điền vào chỗ trống', opts: opts.map(o => o.t), ans: opts.findIndex(o => o.ok), say: g[0].replace('___', g[1][g[2]]), key: g[0] };
    }
    this.prompt.setText(this.q.text); this.sub.setText(this.q.sub);
    if (this.q.kind === 'choice') {
      this.q.opts.forEach((t, i) => {
        const x = 260 + (i % 2) * 440, y = 485 + Math.floor(i / 2) * 78;
        const r = this.add.rectangle(x, y, 420, 64, 0x3b6fd8).setStrokeStyle(4, 0xffffff).setInteractive({ useHandCursor: true });
        const tx = this.add.text(x, y, `${i + 1}. ${t}`, { fontFamily: FONT, fontSize: '26px', fontStyle: 'bold', color: '#fff' }).setOrigin(0.5);
        r.on('pointerover', () => !this.locked && r.setFillStyle(0x5a8cf0)); r.on('pointerout', () => r.setFillStyle(0x3b6fd8));
        r.on('pointerdown', () => this.answer(i));
        r.tx = tx; this.btns.push(r, tx);
      });
    } else {
      this.box = this.add.rectangle(W / 2, 510, 560, 70, 0x000000).setStrokeStyle(4, 0xf4d03f);
      this.boxT = this.add.text(W / 2, 510, '|', { fontFamily: 'monospace', fontSize: '38px', fontStyle: 'bold', color: '#f4d03f' }).setOrigin(0.5);
      this.btns.push(this.box, this.boxT);
      // bàn phím ảo cho điện thoại
      const inp = this.add.text(W / 2, 560, '[ chạm đây nếu dùng điện thoại ]', { fontFamily: FONT, fontSize: '16px', color: '#9aa5b1' }).setOrigin(0.5).setInteractive();
      inp.on('pointerdown', () => { const v = window.prompt('Gõ từ tiếng Anh:'); if (v != null) { this.typed = v; this.answer(); } });
      this.btns.push(inp);
    }
  }
  onKey(e) {
    if (this.locked) return;
    if (this.q.kind === 'choice') {
      const n = parseInt(e.key, 10); if (n >= 1 && n <= 4) this.answer(n - 1);
    } else {
      if (e.key === 'Enter') return this.answer();
      if (e.key === 'Backspace') this.typed = this.typed.slice(0, -1);
      else if (/^[a-zA-Z' -]$/.test(e.key) && this.typed.length < 24) this.typed += e.key;
      this.boxT.setText(this.typed + '|');
    }
  }
  answer(i) {
    if (this.locked) return; this.locked = true;
    const q = this.q;
    const ok = q.kind === 'choice' ? i === q.ans : this.typed.trim().toLowerCase() === q.word.toLowerCase();
    if (ok) {
      G.right++; if (G.weak[q.key]) G.weak[q.key] = Math.max(0, G.weak[q.key] - 1);
      this.mhp -= this.dmg(); this.hud();
      this.fb.setText(`✔ Chính xác! -${this.dmg()}`).setColor('#7CFC7C');
      this.tweens.add({ targets: this.mon, x: W / 2 + 18, yoyo: true, repeat: 3, duration: 50 });
      this.mon.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL); this.time.delayedCall(180, () => { this.mon.clearTint(); this.mon.setTintMode(Phaser.TintModes.MULTIPLY); });
      speak(q.say);
    } else {
      G.wrong++; G.weak[q.key] = (G.weak[q.key] || 0) + 1; G.hp--; this.hud();
      const right = q.kind === 'choice' ? q.opts[q.ans] : q.word;
      this.fb.setText(`✘ Sai rồi! Đáp án: ${right}`).setColor('#ff7b7b');
      this.cameras.main.shake(250, 0.012);
      speak(q.say);
    }
    save();
    this.time.delayedCall(ok ? 900 : 1800, () => this.after());
  }
  after() {
    if (this.mhp <= 0) return this.end('win');
    if (G.hp <= 0) return this.end('lose');
    this.next();
  }
  end(res) {
    const xp = this.d.isBoss ? 8 + this.d.level * 3 : 3;
    let t = res === 'win' ? `🎉 Thắng! +${xp} XP` : 'Em đã ngã xuống...';
    if (res === 'win') {
      G.xp += xp;
      while (G.xp >= xpNeed()) { G.xp -= xpNeed(); G.plvl++; G.hp = maxHp(); t += `\n⬆ Lên cấp ${G.plvl}!`; }
      G.hp = Math.min(maxHp(), G.hp + 1);
    }
    save();
    this.btns.forEach(b => b.destroy());
    this.prompt.setText(t).setColor(res === 'win' ? '#f4d03f' : '#ff7b7b').setY(370); this.sub.setY(500).setText('Nhấn Enter hoặc chạm để tiếp tục'); this.fb.setText('');
    const go = () => { this.input.keyboard.removeAllListeners(); this.scene.stop(); this.scene.resume('World', res); };
    this.time.delayedCall(400, () => { this.input.keyboard.once('keydown-ENTER', go); this.input.once('pointerdown', go); });
  }
}

window.game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', width: W, height: H, backgroundColor: '#14142b',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [Boot, Title, World, Battle],
});

/* English Quest — RPG pixel + học tiếng Anh. Phaser 4.
   Hình vẽ bằng code trong art.js, dữ liệu màn chơi trong maps.js, nội dung học trong words.js. */
const W = 960, H = 640, S = 3;              // màn hình 960x640, pixel art phóng x3
const MW = 1024, MH = 768;                  // kích thước map (pixel gốc)
const CELL = 8, GW = MW / CELL, GH = MH / CELL;
const FONT = 'Trebuchet MS, Verdana, sans-serif';

// ---------- Lưu tiến trình ----------
const SAVE_KEY = 'english-quest-v2';
const FRESH = () => ({ level: 0, plvl: 1, xp: 0, hp: 5, weak: {}, right: 0, wrong: 0, beat: {}, done: 0 });
const G = Object.assign(FRESH(), (() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch (e) { return {}; } })());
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
const shuffle = (a) => Phaser.Utils.Array.Shuffle(a);

// Nhân vật dạng LPC: khung 64x64, 13 cột; hàng đi bộ 8-11 (lên, trái, xuống, phải), chém 12-15
const CHARS = ['player', 'teacher', 'gardener', 'blacksmith', 'guard', 'fisherman', 'skeleton'];
const LPC_COLS = 13, WALK_ROW = { u: 8, l: 9, d: 10, r: 11 }, SLASH_ROW = { u: 12, l: 13, d: 14, r: 15 };
const CS = 1.5;                                     // tỉ lệ hiển thị nhân vật trên map
const idle = (d) => WALK_ROW[d] * LPC_COLS;
const DIRS = ['d', 'l', 'r', 'u'];
// Vũ khí theo cấp — mỗi thanh kiếm cũng là một từ tiếng Anh để học
const WEAPONS = [
  [49, 'wooden sword', 'kiếm gỗ'], [2, 'old sword', 'kiếm cũ'], [4, 'short sword', 'kiếm ngắn'],
  [5, 'iron sword', 'kiếm sắt'], [6, 'knight sword', 'kiếm hiệp sĩ'], [8, 'golden sword', 'kiếm vàng'],
  [19, 'leaf sword', 'kiếm lá'], [12, 'ice sword', 'kiếm băng'], [29, 'fire sword', 'kiếm lửa'],
  [15, 'magic sword', 'kiếm phép thuật'], [27, 'thunder sword', 'kiếm sấm sét'], [42, 'crystal sword', 'kiếm pha lê'],
];
const weapon = (lvl = G.plvl) => WEAPONS[Math.min(lvl, WEAPONS.length) - 1];
const swordKey = (lvl) => 'sword_' + String(weapon(lvl)[0]).padStart(2, '0');
// Câu giao tiếp ngư dân dạy
const PHRASES = [
  ['Nice to meet you.', 'Rất vui được gặp bạn.'], ['How are you today?', 'Hôm nay bạn thế nào?'],
  ['What is your name?', 'Bạn tên là gì?'], ['Can you help me, please?', 'Bạn giúp tôi được không?'],
  ['Thank you very much.', 'Cảm ơn bạn rất nhiều.'], ['See you later!', 'Hẹn gặp lại!'],
  ['I am hungry.', 'Tôi đói bụng.'], ['Where is the toilet?', 'Nhà vệ sinh ở đâu?'],
];
const NPC_NAME = {
  teacher: 'Thầy giáo · Teacher', gardener: 'Bà làm vườn · Gardener', blacksmith: 'Thợ rèn · Blacksmith',
  fisherman: 'Ngư dân · Fisherman', guard: 'Lính gác · Guard',
};
const KIND = { slime: ['Slime', 'Slime'], bat: ['Bat', 'Dơi'], ghost: ['Ghost', 'Bóng ma'], mushroom: ['Mushroom', 'Nấm độc'], golem: ['Golem', 'Người đá'] };
const RECENT = [];   // khoá các câu vừa hỏi (qua mọi trận) để câu hỏi không lặp lại

function addTex(scene, key, canvas) {
  const tex = scene.textures.addCanvas(key, canvas);
  try { tex.setFilter(Phaser.Textures.FilterMode.NEAREST); } catch (e) {}
  return tex;
}

// ---------- Boot: tạo toàn bộ texture ----------
class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    this.add.text(W / 2, H / 2, 'Đang tải...', { fontFamily: FONT, fontSize: '28px', color: '#fff' }).setOrigin(0.5);
    for (const k of CHARS) this.load.spritesheet(k, ASSETS['chars/' + k], { frameWidth: 64, frameHeight: 64 });
    for (const [n] of WEAPONS) { const key = 'sword_' + String(n).padStart(2, '0'); this.load.image(key, ASSETS['swords/' + key]); }
  }
  create() {
    const A = ART, C = A.C, add = (k, c) => { addTex(this, k, c); return c; };
    const T = {};
    [1, 4, 7].forEach((s, i) => (T['g' + i] = add('tree_g' + i, A.tree(C.leaf, s))));
    [2, 5].forEach((s, i) => (T['a' + i] = add('tree_a' + i, A.tree(C.autumn, s))));
    [3, 6].forEach((s, i) => (T['o' + i] = add('tree_o' + i, A.tree(C.olive, s))));
    [8, 9, 10].forEach((s, i) => (T['d' + i] = add('tree_d' + i, A.tree(C.dark, s))));
    [1, 2].forEach((s, i) => (T['p' + i] = add('pine' + i, A.pine(s))));
    add('bush0', A.bush(C.leaf, 1)); add('bush1', A.bush(C.leaf, 2)); add('bush2', A.bush(C.olive, 3)); add('bush_d', A.bush(C.dark, 4));
    add('rock0', A.rock(1)); add('rock1', A.rock(2)); add('boulder0', A.boulder(1)); add('boulder1', A.boulder(4));
    add('crop_c', A.crop(C.cabbage, 1)); add('crop_p', A.crop(C.plum, 2));
    add('house_thatch', A.house({ roof: 'thatch', wall: 'timber', seed: 1 }));
    add('house_tile', A.house({ roof: 'tile', wall: 'plank', seed: 2 }));
    add('house_slate', A.house({ roof: 'slate', wall: 'stone', seed: 3 }));
    add('wm_body', A.windmillBody()); add('wm_blades', A.windmillBlades());
    add('fence_h', A.fence(false)); add('fence_v', A.fence(true));
    add('well', A.well()); add('heart', A.heart());
    add('pillar', A.pillar()); add('torch', A.torch()); add('wall', A.wall(424)); add('sign', A.sign()); add('crown', A.crown());
    for (const k of Object.keys(KIND)) { add('mon_' + k, A.monster(k, false)); add('mon_' + k + '_boss', A.monster(k, true)); }
    add('battlebg0', A.battleBg([T.g0, T.a0, T.g1, T.o0, T.g2]));
    // nền trận đánh nhìn ngang cho từng màn
    add('side0', A.sideBg({ sky: ['#6ec6ff', '#d8f2ff'], hills: '#5f9e4a', trees: [T.g0, T.a0, T.g1, T.a1, T.g2] }));
    add('side1', A.sideBg({ sky: ['#7fd0f0', '#e0f6e8'], hills: '#3f7a3a', trees: [T.g0, T.o0, T.g1, T.p0, T.o1, T.g2] }));
    add('side2', A.sideBg({ sky: ['#5fb6f5', '#e4f4ff'], hills: '#5a8f62', water: true, trees: [T.g1, T.p0, T.g2, T.p1] }));
    add('side3', A.sideBg({ sky: ['#9cc7e8', '#eef3f6'], mountains: true, trees: [T.p0, T.p1], ground: 'rock' }));
    add('side4', A.sideBg({ sky: ['#120a24', '#4a2a6a'], moon: true, wall: true, ground: 'castle' }));

    for (const k of CHARS) {
      try { this.textures.get(k).setFilter(Phaser.Textures.FilterMode.NEAREST); } catch (e) {}
      for (const d of DIRS) {
        this.anims.create({ key: `${k}-walk-${d}`, frameRate: 10, repeat: -1, frames: this.anims.generateFrameNumbers(k, { start: WALK_ROW[d] * LPC_COLS + 1, end: WALK_ROW[d] * LPC_COLS + 8 }) });
        this.anims.create({ key: `${k}-slash-${d}`, frameRate: 14, repeat: 0, frames: this.anims.generateFrameNumbers(k, { start: SLASH_ROW[d] * LPC_COLS, end: SLASH_ROW[d] * LPC_COLS + 5 }) });
      }
    }
    this.scene.start('Title');
  }
}

// ---------- Title ----------
class Title extends Phaser.Scene {
  constructor() { super('Title'); }
  create() {
    this.add.image(0, 0, 'battlebg0').setOrigin(0).setScale(S);
    this.add.rectangle(W / 2, 330 + 155, W, 310, 0x1b1b2f);
    this.add.rectangle(W / 2, 330, W, 6, 0xffffff);
    this.add.text(W / 2, 70, 'ENGLISH QUEST', { fontFamily: FONT, fontSize: '72px', fontStyle: 'bold', color: '#f4d03f', stroke: '#1b1b2f', strokeThickness: 10 }).setOrigin(0.5);
    this.add.text(W / 2, 128, '5 màn · Quái trong bụi cỏ · Mini boss · Boss lớn', { fontFamily: FONT, fontSize: '26px', color: '#ffffff', stroke: '#1b1b2f', strokeThickness: 5 }).setOrigin(0.5);
    this.add.sprite(W / 2 - 170, 318, 'player', idle('d')).setScale(4).setOrigin(0.5, 1).play('player-walk-d');
    const wz = this.add.sprite(W / 2, 318, 'teacher', idle('d')).setScale(4).setOrigin(0.5, 1);
    const m = this.add.image(W / 2 + 170, 300, 'mon_slime').setScale(6).setOrigin(0.5, 1);
    this.tweens.add({ targets: [wz, m], y: '-=8', yoyo: true, repeat: -1, duration: 600 });

    const hasSave = G.level > 0 || G.plvl > 1 || G.done > 0;
    const mk = (y, label, fn) => {
      const b = this.add.rectangle(W / 2, y, 380, 62, 0x3b6fd8).setStrokeStyle(4, 0xffffff).setInteractive({ useHandCursor: true });
      this.add.text(W / 2, y, label, { fontFamily: FONT, fontSize: '28px', fontStyle: 'bold', color: '#fff' }).setOrigin(0.5);
      b.on('pointerover', () => b.setFillStyle(0x5a8cf0)); b.on('pointerout', () => b.setFillStyle(0x3b6fd8));
      b.on('pointerdown', fn);
    };
    const start = (fresh) => {
      if (fresh) Object.assign(G, FRESH());
      G.hp = maxHp(); save(); this.scene.start('World');
    };
    mk(410, hasSave ? `Tiếp tục (Màn ${G.level + 1})` : 'Bắt đầu', () => start(false));
    if (hasSave) mk(490, 'Chơi lại từ đầu', () => start(true));
    this.add.text(W / 2, 575, 'Di chuyển: mũi tên / WASD / chạm   ·   Nói chuyện: Space   ·   Trả lời: click hoặc 1-4', { fontFamily: FONT, fontSize: '18px', color: '#9aa5b1' }).setOrigin(0.5);
    this.input.keyboard.once('keydown-ENTER', () => start(false));
  }
}

// ---------- World ----------
class World extends Phaser.Scene {
  constructor() { super('World'); }

  create() {
    const li = Math.max(0, Math.min(G.level, MAPS.length - 1));
    G.level = li;
    const M = MAPS[li], lv = LEVELS[li];
    Object.assign(this, { li, M, lv, objs: [], blocked: new Uint8Array(GW * GH), seed: 11 + li * 31, busy: false, dialog: null, target: null, stepAcc: 0, cool: 30, boss: null, crown: null, warnAt: 0, readyTold: false });

    // --- mặt đất (vẽ một lần rồi giữ trong cache) ---
    const gk = 'ground' + li;
    if (!this.textures.exists(gk)) { const g = ART.ground(MW, MH, M.ground); addTex(this, gk, g.canvas); this.registry.set('mask' + li, g.mask); }
    this.mask = this.registry.get('mask' + li);
    this.add.image(0, 0, gk).setOrigin(0).setScale(S).setDepth(-10);
    for (let cy = 0; cy < GH; cy++) for (let cx = 0; cx < GW; cx++) this.blocked[cy * GW + cx] = this.walkable(cx * CELL + 4, cy * CELL + 4) ? 0 : 1;

    (M.ground.patches || []).forEach((p, i) => this.tallGrass(p, i));
    if (M.build) M.build(this);
    this.forest();
    this.decor();

    // --- nhân vật ---
    [this.px, this.py] = M.start;
    this.face = 'r';
    this.player = this.add.sprite(this.px * S, this.py * S, 'player', idle(this.face)).setScale(CS).setOrigin(0.5, 62 / 64);
    this.pLabel = this.label('Hero', '#2e7d32');
    this.npcs = M.npcs.map(([k, x, y]) => this.npc(k, x, y));
    this.bubble = this.add.text(0, 0, 'Space', { fontFamily: FONT, fontSize: '15px', fontStyle: 'bold', color: '#1b1b2f', backgroundColor: '#ffffff', padding: { x: 6, y: 2 } }).setOrigin(0.5).setDepth(99999).setVisible(false);
    this.makeBoss();

    // --- camera + HUD ---
    const cam = this.cameras.main;
    cam.setBounds(0, 0, MW * S, MH * S); cam.startFollow(this.player, true, 0.12, 0.12); cam.setRoundPixels(true);
    cam.fadeIn(500, 0, 0, 0);
    this.add.rectangle(0, 0, W, 40, 0x1b1b2f, 0.85).setOrigin(0).setDepth(100000).setScrollFactor(0);
    this.hudText = this.add.text(12, 9, '', { fontFamily: FONT, fontSize: '18px', color: '#fff' }).setDepth(100001).setScrollFactor(0);
    this.goalText = this.add.text(W - 12, 11, '', { fontFamily: FONT, fontSize: '16px', fontStyle: 'bold', color: '#f4d03f' }).setOrigin(1, 0).setDepth(100001).setScrollFactor(0);
    this.msg = this.add.text(W / 2, H - 40, '', { fontFamily: FONT, fontSize: '22px', color: '#fff', backgroundColor: '#1b1b2fcc', padding: { x: 12, y: 6 }, align: 'center', wordWrap: { width: 900 } }).setOrigin(0.5).setDepth(100001).setScrollFactor(0).setAlpha(0);
    this.card();

    this.keys = this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,SPACE,E,ENTER');
    this.input.keyboard.addCapture('SPACE,UP,DOWN,LEFT,RIGHT');
    this.input.on('pointerdown', p => {
      if (this.dialog) return this.advanceDialog();
      if (this.busy) return;
      const wx = p.worldX / S, wy = p.worldY / S;
      const hit = this.npcs.find(n => Math.hypot(n.nx - wx, n.ny - 14 - wy) < 16 && Math.hypot(n.nx - this.px, n.ny - this.py) < 40);
      if (hit) return hit.talk();
      this.target = { x: wx, y: wy };
    });
    this.input.on('pointermove', p => { if (p.isDown && this.target) this.target = { x: p.worldX / S, y: p.worldY / S }; });
    this.input.on('pointerup', () => { this.target = null; });
    const onResume = (_s, res) => this.afterBattle(res);
    this.events.on('resume', onResume);
    this.events.once('shutdown', () => this.events.off('resume', onResume));
    this.refreshHud();
  }

  // Thẻ tên màn khi vào màn
  card() {
    const t1 = this.add.text(W / 2, 250, `MÀN ${this.li + 1}`, { fontFamily: FONT, fontSize: '30px', fontStyle: 'bold', color: '#f4d03f', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);
    const t2 = this.add.text(W / 2, 300, this.lv.name, { fontFamily: FONT, fontSize: '54px', fontStyle: 'bold', color: '#fff', stroke: '#000', strokeThickness: 8 }).setOrigin(0.5);
    const t3 = this.add.text(W / 2, 352, 'Chủ đề: ' + this.lv.sub, { fontFamily: FONT, fontSize: '22px', color: '#fff', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5);
    const all = [t1, t2, t3];
    all.forEach(t => t.setScrollFactor(0).setDepth(150000));
    this.tweens.add({ targets: all, alpha: 0, delay: 1800, duration: 700, onComplete: () => all.forEach(t => t.destroy()) });
    const b = this.M.boss;
    this.time.delayedCall(2500, () => this.say(b.kind === 'king'
      ? 'Vua Bộ Xương đang chờ ở cuối thảm đỏ. Câu hỏi ở đây khó nhất — tổng hợp cả 5 màn!'
      : `Đi theo đường mòn, vào bụi cỏ đánh quái để lên Lv ${b.lv}, rồi hạ ${b.en} ở cuối đường để qua màn!`));
  }

  // ---- tiện ích map ----
  inOpen(x, y) { return this.M.open.some(r => x >= r[0] && x < r[2] && y >= r[1] && y < r[3]); }
  openDist(x, y) {
    let m = 1e9;
    for (const [x0, y0, x1, y1] of this.M.open) m = Math.min(m, Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1)));
    return m;
  }
  walkable(x, y) { return this.inOpen(x, y) && this.mask[y * MW + x] !== 3; }
  inGrass(x, y, pad = 0) { return (this.M.ground.patches || []).some(([x0, y0, x1, y1]) => x >= x0 - pad && x < x1 + pad && y >= y0 - pad && y < y1 + pad); }
  cells(x0, y0, x1, y1, fn) {
    for (let cy = Math.max(0, Math.floor(y0 / CELL)); cy <= Math.min(GH - 1, Math.floor((y1 - 0.01) / CELL)); cy++)
      for (let cx = Math.max(0, Math.floor(x0 / CELL)); cx <= Math.min(GW - 1, Math.floor((x1 - 0.01) / CELL)); cx++) fn(cx, cy);
  }
  block(x0, y0, x1, y1) { this.cells(x0, y0, x1, y1, (cx, cy) => (this.blocked[cy * GW + cx] = 1)); }
  unblock(x0, y0, x1, y1) { this.cells(x0, y0, x1, y1, (cx, cy) => (this.blocked[cy * GW + cx] = this.walkable(cx * CELL + 4, cy * CELL + 4) ? 0 : 1)); }
  solid(x, y) {
    if (x < 0 || y < 0 || x >= MW || y >= MH) return true;
    return this.blocked[Math.floor(y / CELL) * GW + Math.floor(x / CELL)] === 1;
  }
  canStand(x, y) { return !(this.solid(x - 5, y - 4) || this.solid(x + 5, y - 4) || this.solid(x - 5, y) || this.solid(x + 5, y)); }
  areaFree(x, y, r) {
    for (const [ox, oy, orr] of this.objs) if (Math.hypot(ox - x, oy - y) < r + orr * 0.6) return false;
    for (const [dx, dy] of [[0, 0], [-r, 0], [r, 0], [0, -r / 2], [0, 4]]) {
      const X = Math.round(x + dx), Y = Math.round(y + dy);
      if (X < 0 || Y < 0 || X >= MW || Y >= MH) continue;
      if (this.mask[Y * MW + X] !== 0) return false;
    }
    return !this.solid(x, y);
  }
  anchor(key) {
    const t = this.textures.get(key).getSourceImage();
    if (t.ax !== undefined) return [t.ax, t.ay];
    const footY = { wm_body: 102, well: 22, fence_h: 13, fence_v: 16 }[key] ?? (key.startsWith('tree') ? 60 : key.startsWith('pine') ? 53 : t.height - 2);
    return [t.width / 2, footY];
  }
  place(key, x, y, o = {}) {
    const t = this.textures.get(key).getSourceImage(), [ax, ay] = this.anchor(key);
    const img = this.add.image(x * S, y * S, key).setScale(S).setOrigin(ax / t.width, ay / t.height).setDepth(y * S);
    if (o.block) this.block(x + o.block[0], y + o.block[1], x + o.block[2], y + o.block[3]);
    if (o.r) this.objs.push([x, y, o.r]);
    if (o.sway && ART.hash(x, y, 5) < 0.4) this.tweens.add({ targets: img, scaleX: S * 1.015, yoyo: true, repeat: -1, duration: 1500 + (x % 7) * 120 });
    return img;
  }
  torch(x, y) {
    this.place('torch', x, y, { block: [-3, -3, 3, 0], r: 8 });
    const glow = this.add.ellipse(x * S, (y - 20) * S, 90, 90, 0xffb347, 0.18).setDepth(y * S + 1).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, scale: 1.25, alpha: 0.1, yoyo: true, repeat: -1, duration: 300 + (x % 5) * 60 });
  }
  label(text, bg) {
    return this.add.text(0, 0, text, { fontFamily: FONT, fontSize: '14px', fontStyle: 'bold', color: '#fff', backgroundColor: bg || '#1b1b2fcc', padding: { x: 5, y: 1 } }).setOrigin(0.5, 1).setDepth(99990);
  }

  // Bụi cỏ cao: mỗi hàng cỏ là một ảnh riêng có độ sâu theo y, nên nhân vật đi vào sẽ bị cỏ che chân
  tallGrass([x0, y0, x1, y1], i) {
    const key = `tg${this.li}_${i}`, w = x1 - x0, rows = Math.ceil((y1 - y0) / 6);
    if (!this.textures.exists(key)) {
      const tex = addTex(this, key, ART.grassRows(w, rows, !!this.M.dry, i + this.li * 7));
      for (let r = 0; r < rows; r++) tex.add('r' + r, 0, 0, r * 12, w, 12);
    }
    for (let r = 0; r < rows; r++) {
      const base = y0 + r * 6 + 6;
      this.add.image(x0 * S, (base - 12) * S, key, 'r' + r).setOrigin(0).setScale(S).setDepth(base * S);
    }
  }

  // Rừng kín mọi chỗ không đi được. Cây sát lối đi là sprite riêng (để che/được che đúng),
  // cây ở xa vẽ gộp vào một ảnh cho nhẹ máy.
  forest() {
    const M = this.M, keys = M.trees, R = (a, b) => ART.hash(a, b, this.seed + 77), pts = [];
    for (const [x0, y0, x1, y1] of M.open) {
      for (let x = x0 - 8; x <= x1 + 8; x += 16) pts.push([x, y0 - 8], [x, y1 + 10]);
      for (let y = y0; y <= y1 + 10; y += 14) pts.push([x0 - 10, y], [x1 + 10, y]);
    }
    for (let y = -4, k = 0; y < MH + 60; y += 15) for (let x = -10; x < MW + 24; x += 19, k++) pts.push([x + (R(k, 1) - 0.5) * 10, y + (R(k, 2) - 0.5) * 8]);
    // Tán cây cao ~60px: cây phía nam một khoảng trống phải lùi xuống, nếu không sẽ che mất lối đi
    const southBand = (x, y) => M.open.some(([x0, , x1, y1]) => x > x0 - 18 && x < x1 + 18 && y > y1 && y < y1 + 54);
    const list = [], hedge = M.hedge || ['bush0', 'bush1', 'bush2'];
    pts.forEach(([x, y], i) => {
      x = Math.round(x); y = Math.round(y);
      if (this.openDist(x, y) < 7) return;
      const ks = southBand(x, y) ? hedge : keys;           // trong dải sát mép nam chỉ trồng bụi thấp
      list.push([x, y, ks[(R(i, 3) * ks.length) | 0]]);
    });
    // mép dưới: hàng bụi thấp làm rào
    for (const [x0, , x1, y1] of M.open) for (let x = x0 - 6, j = 0; x <= x1 + 6; x += 12, j++) {
      const y = y1 + 7;
      if (this.openDist(x, y) >= 5) list.push([x, y, hedge[(R(x, y1) * hedge.length) | 0]]);
    }
    list.sort((a, b) => a[1] - b[1]);
    const near = (x, y) => M.open.some(([x0, y0, x1, y1]) => x > x0 - 34 && x < x1 + 34 && y > y0 - 12 && y < y1 + 72);
    const fk = 'forest' + this.li, bake = !this.textures.exists(fk);
    let c, cx;
    if (bake) { c = document.createElement('canvas'); c.width = MW; c.height = MH; cx = c.getContext('2d'); cx.imageSmoothingEnabled = false; }
    for (const [x, y, key] of list) {
      if (near(x, y)) this.place(key, x, y, { sway: /tree|pine/.test(key) });
      else if (bake) { const [ax, ay] = this.anchor(key); cx.drawImage(this.textures.get(key).getSourceImage(), x - ax, y - ay); }
    }
    if (bake) addTex(this, fk, c);
    this.add.image(0, 0, fk).setOrigin(0).setScale(S).setDepth(-5);
  }
  // Bụi cây, đá trang trí trên đường đi (không chắn lối)
  decor() {
    const M = this.M; if (!M.decor || !M.decor.length) return;
    const R = (a, b) => ART.hash(a, b, this.seed + 91);
    const avoid = [M.start, [M.boss.x, M.boss.y], ...M.npcs.map(n => [n[1], n[2]])];
    if (M.exit) avoid.push([M.exit[0], (M.exit[1] + M.exit[3]) / 2]);
    for (let i = 0, n = 0; i < 400 && n < 26; i++) {
      const r = M.open[(R(i, 1) * M.open.length) | 0];
      const x = Math.round(r[0] + 10 + R(i, 2) * (r[2] - r[0] - 20)), y = Math.round(r[1] + 14 + R(i, 3) * (r[3] - r[1] - 20));
      if (M.keep && M.keep.some(k => x >= k[0] && x < k[2] && y >= k[1] && y < k[3])) continue;
      if (avoid.some(([ax, ay]) => Math.hypot(ax - x, ay - y) < 44)) continue;
      if (!this.areaFree(x, y, 16) || this.inGrass(x, y, 14)) continue;
      if (![[-20, 0], [20, 0], [0, -16], [0, 16]].every(([dx, dy]) => this.inOpen(x + dx, y + dy))) continue;
      const key = M.decor[(R(i, 4) * M.decor.length) | 0], big = /tree|pine/.test(key);
      this.place(key, x, y, { block: big ? [-5, -6, 5, 1] : [-7, -5, 7, 0], r: big ? 16 : 10, sway: big });
      n++;
    }
  }

  npc(key, x, y) {
    const s = this.add.sprite(x * S, y * S, key, idle('d')).setScale(CS).setOrigin(0.5, 62 / 64).setDepth(y * S);
    s.nx = x; s.ny = y; s.key = key; s.talk = () => this.talk(key, s);
    this.block(x - 5, y - 4, x + 5, y);
    this.label(NPC_NAME[key], '#3b6fd8cc').setPosition(x * S, y * S - 82);
    this.time.addEvent({ delay: 2200 + x, loop: true, callback: () => { if (!this.dialog) s.setFrame(idle(DIRS[(Math.random() * 4) | 0])); } });
    return s;
  }

  makeBoss() {
    const b = this.M.boss;
    if (G.beat[this.li]) return this.openExit();
    let top;
    if (b.kind === 'king') {
      const aura = this.add.ellipse(b.x * S, (b.y - 2) * S, 130, 44, 0x9b59ff, 0.4).setDepth(b.y * S - 1);
      this.tweens.add({ targets: aura, scaleX: 1.3, scaleY: 1.3, alpha: 0.15, yoyo: true, repeat: -1, duration: 900 });
      this.boss = this.add.sprite(b.x * S, b.y * S, 'skeleton', idle('d')).setScale(2.4).setOrigin(0.5, 62 / 64).setDepth(b.y * S).setTint(0xc89bff);
      this.bossExtra = [aura];
      this.time.addEvent({ delay: 2600, loop: true, callback: () => { if (!this.busy && this.boss) this.boss.play('skeleton-slash-d').once('animationcomplete', () => this.boss && this.boss.setFrame(idle('d'))); } });
      top = b.y * S - 128;
    } else {
      const sc = S * 2, h = 16 * sc * 0.85 - ART.monTop(b.kind) * sc;
      this.boss = this.add.image(b.x * S, b.y * S, 'mon_' + b.kind + '_boss').setScale(sc).setOrigin(0.5, 0.85).setDepth(b.y * S);
      const crown = this.add.image(b.x * S, b.y * S - h + 6, 'crown').setScale(S).setOrigin(0.5, 1).setDepth(b.y * S + 1);
      this.tweens.add({ targets: this.boss, scaleY: sc * 0.9, yoyo: true, repeat: -1, duration: 500 });
      this.tweens.add({ targets: crown, y: crown.y + h * 0.1, yoyo: true, repeat: -1, duration: 500 });
      this.bossExtra = [crown];
      top = b.y * S - h - 18;
    }
    this.bossLabel = this.label(`${b.en} · Lv ${b.lv}`, '#c0392b').setPosition(b.x * S, top);
    this.block(b.x - 10, b.y - 8, b.x + 10, b.y);
  }
  openExit(announce) {
    const ex = this.M.exit; if (!ex) return;
    const y = (ex[1] + ex[3]) / 2;
    const sg = this.place('sign', ex[0] - 18, y - 16, { block: [-2, -3, 2, 0] });
    const lb = this.label(`→ Màn ${this.li + 2}: ${LEVELS[this.li + 1].name}`, '#2e7d32').setPosition((ex[0] - 18) * S, (y - 36) * S);
    if (announce) { [sg, lb].forEach(o => o.setAlpha(0)); this.tweens.add({ targets: [sg, lb], alpha: 1, duration: 600 }); }
  }

  // ---- hội thoại ----
  openDialog(name, lines) {
    this.busy = true; this.target = null;
    this.player.anims.stop();
    const box = this.add.container(0, 0).setScrollFactor(0).setDepth(200000);
    box.add(this.add.rectangle(W / 2, H - 110, W - 40, 180, 0xfdf6e3).setStrokeStyle(6, 0x1b1b2f));
    box.add(this.add.text(48, H - 190, name, { fontFamily: FONT, fontSize: '22px', fontStyle: 'bold', color: '#fff', backgroundColor: '#3b6fd8', padding: { x: 10, y: 4 } }));
    const t = this.add.text(48, H - 150, '', { fontFamily: FONT, fontSize: '24px', color: '#1b1b2f', wordWrap: { width: W - 100 }, lineSpacing: 6 });
    const hint = this.add.text(W - 50, H - 40, '▼ Space / chạm', { fontFamily: FONT, fontSize: '16px', color: '#6b6f73' }).setOrigin(1, 0.5);
    box.add([t, hint]);
    this.dialog = { box, t, lines, i: 0 };
    this.showLine();
  }
  showLine() {
    const d = this.dialog, l = d.lines[d.i];
    d.t.setText(typeof l === 'string' ? l : l.text);
    if (l.say) speak(l.say);
  }
  advanceDialog() {
    const d = this.dialog; if (!d) return;
    d.i++;
    if (d.i >= d.lines.length) { d.box.destroy(); this.dialog = null; this.time.delayedCall(150, () => (this.busy = false)); return; }
    this.showLine();
  }
  talk(key) {
    ({ teacher: () => this.teacherTalk(), gardener: () => this.farmerTalk(), blacksmith: () => this.smithTalk(), fisherman: () => this.fisherTalk(), guard: () => this.guardTalk() })[key]();
  }
  teacherTalk() {
    const lv = this.lv, b = this.M.boss;
    G.hp = maxHp(); this.refreshHud(); save();
    const weak = lv.words.filter(w => (G.weak[w[0]] || 0) > 0);
    const chosen = [...shuffle(weak), ...shuffle(lv.words.slice())].filter((w, i, a) => a.indexOf(w) === i).slice(0, 3);
    this.openDialog(NPC_NAME.teacher, [
      `Thầy đã hồi đầy máu cho em ♥. Màn ${this.li + 1} học chủ đề "${lv.sub}". Thầy dạy em vài từ nhé.`,
      ...chosen.map(w => ({ text: `"${w[0]}"  nghĩa là  "${w[1]}".\nNghe này: ${w[0]}!`, say: w[0] })),
      b.kind === 'king'
        ? 'Vua Bộ Xương ngồi ở cuối thảm đỏ. Nó hỏi 12 câu khó, trộn kiến thức của cả 5 màn. Cố lên!'
        : `Cuối đường là ${b.en} (${b.vi}) chặn lối ra. Nó chỉ chịu đấu khi em đạt Lv ${b.lv} — hãy vào bụi cỏ đánh quái nhỏ để lên cấp!`,
      weak.length ? 'Thầy ưu tiên những từ em hay sai. Quay lại gặp thầy để hồi máu và ôn bài nhé!' : 'Quay lại gặp thầy bất cứ lúc nào để hồi máu và học thêm.',
    ]);
  }
  smithTalk() {
    const [, en, vi] = weapon(), nxt = WEAPONS[Math.min(G.plvl, WEAPONS.length - 1)];
    this.openDialog(NPC_NAME.blacksmith, [
      { text: `Vũ khí của cháu là "${en}" — nghĩa là "${vi}".`, say: en },
      G.plvl < WEAPONS.length ? { text: `Lên cấp ${G.plvl + 1} bác sẽ rèn cho cháu "${nxt[1]}" (${nxt[2]}). Đánh quái để lấy kinh nghiệm nhé!`, say: nxt[1] } : 'Cháu đã có thanh kiếm mạnh nhất rồi!',
      { text: 'Từ vựng của bác: sword = thanh kiếm, shield = cái khiên, hammer = cái búa.', say: 'sword, shield, hammer' },
    ]);
  }
  fisherTalk() {
    const ph = shuffle(PHRASES.slice()).slice(0, 2);
    this.openDialog(NPC_NAME.fisherman, [
      'Ngồi câu cá buồn lắm, chú dạy cháu câu giao tiếp cho vui:',
      ...ph.map(([en, vi]) => ({ text: `"${en}"\n= ${vi}`, say: en })),
    ]);
  }
  guardTalk() {
    const b = this.M.boss;
    this.openDialog(NPC_NAME.guard, G.beat[this.li] ? ['Cháu đã hạ ' + b.en + '! Lối ra ở cuối đường phía đông nam đã mở.'] : [
      'Đi theo con đường đất về phía đông rồi rẽ xuống phía nam là tới lối ra thị trấn.',
      `Nhưng ${b.en} (${b.vi}) đang chặn lối ra. Phải đạt Lv ${b.lv} và đánh bại nó mới sang được Rừng Xanh!`,
      'Quái nhỏ trốn trong bụi cỏ cao ven đường. Đi vào cỏ là có thể gặp chúng — đánh để lấy kinh nghiệm và lên cấp.',
    ]);
  }
  farmerTalk() {
    const lv = this.lv, tip = Phaser.Utils.Array.GetRandom(lv.tips), g = Phaser.Utils.Array.GetRandom(lv.grammar);
    const sentence = g[0].replace('___', g[1][0]);
    this.openDialog(NPC_NAME.gardener, [
      'Ồ, chàng phiêu lưu! Bà có mẹo ngữ pháp hay lắm:',
      tip,
      { text: `Ví dụ: "${sentence}"`, say: sentence },
      'Càng đi xa, câu hỏi càng khó. Nhớ học kỹ ở thị trấn nhé!',
    ]);
  }

  say(t) { this.msg.setText(t).setAlpha(1); this.tweens.killTweensOf(this.msg); this.tweens.add({ targets: this.msg, alpha: 0, delay: 4500, duration: 800 }); }
  refreshHud() {
    this.hudText.setText(`Màn ${this.li + 1}/${MAPS.length} · ${this.lv.name}   Lv ${G.plvl}   HP ${'♥'.repeat(Math.max(0, G.hp))}${'♡'.repeat(Math.max(0, maxHp() - G.hp))}   XP ${G.xp}/${xpNeed()}`);
    const b = this.M.boss;
    this.goalText.setText(!this.boss ? 'Mục tiêu: đi tới lối ra →'
      : G.plvl < b.lv ? `Mục tiêu: đạt Lv ${b.lv} (đánh quái trong cỏ)` : `Mục tiêu: hạ ${b.en}`);
  }

  update(_t, dt) {
    const k = this.keys;
    if (this.dialog) {
      if (Phaser.Input.Keyboard.JustDown(k.SPACE) || Phaser.Input.Keyboard.JustDown(k.ENTER) || Phaser.Input.Keyboard.JustDown(k.E)) this.advanceDialog();
      return;
    }
    if (this.busy) return;

    // NPC gần nhất
    const near = this.npcs.find(n => Math.hypot(n.nx - this.px, n.ny - this.py) < 26);
    this.bubble.setVisible(!!near);
    if (near) {
      this.bubble.setPosition(near.nx * S, (near.ny - 36) * S);
      if (Phaser.Input.Keyboard.JustDown(k.SPACE) || Phaser.Input.Keyboard.JustDown(k.E)) {
        near.setFrame(idle({ d: 'u', u: 'd', l: 'r', r: 'l' }[this.face]));
        return near.talk();
      }
    }

    let vx = 0, vy = 0, moved = 0;
    if (k.LEFT.isDown || k.A.isDown) vx -= 1;
    if (k.RIGHT.isDown || k.D.isDown) vx += 1;
    if (k.UP.isDown || k.W.isDown) vy -= 1;
    if (k.DOWN.isDown || k.S.isDown) vy += 1;
    if (!vx && !vy && this.target) {
      const dx = this.target.x - this.px, dy = this.target.y - this.py, d = Math.hypot(dx, dy);
      if (d > 3) { vx = dx / d; vy = dy / d; }
    }
    const len = Math.hypot(vx, vy);
    if (len) {
      const sp = 72 * Math.min(dt, 50) / 1000 / len, ox = this.px, oy = this.py;
      const nx = this.px + vx * sp, ny = this.py + vy * sp;
      if (this.canStand(nx, this.py)) this.px = nx;
      if (this.canStand(this.px, ny)) this.py = ny;
      moved = Math.hypot(this.px - ox, this.py - oy);
      this.face = Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? 'l' : 'r') : (vy < 0 ? 'u' : 'd');
      this.player.play('player-walk-' + this.face, true);
    } else { this.player.anims.stop(); this.player.setFrame(idle(this.face)); }
    this.player.setPosition(Math.round(this.px * S), Math.round(this.py * S)).setDepth(this.py * S + 1);
    this.pLabel.setPosition(this.player.x, this.player.y - 82);

    // gặp quái ngẫu nhiên trong bụi cỏ
    if (moved) {
      if (this.cool > 0) this.cool -= moved;
      else if (this.M.wild.length && this.inGrass(this.px, this.py)) {
        this.stepAcc += moved;
        if (this.stepAcc >= 14) { this.stepAcc = 0; if (Math.random() < 0.14) return this.encounter(); }
      }
    }
    // boss chặn lối ra / lối ra
    const b = this.M.boss;
    if (this.boss) {
      const trig = b.kind === 'king' ? Math.hypot(b.x - this.px, b.y - this.py) < 50 : this.px > b.x - 38;
      if (trig && G.plvl < b.lv) return this.tooWeak();
      if (trig) return this.fight(b.kind === 'king' ? 'boss' : 'mini', b.kind);
    } else if (this.M.exit) {
      const [x0, y0, , y1] = this.M.exit;
      if (this.px >= x0 - 4 && this.py >= y0 && this.py <= y1) return this.nextMap();
    }
  }
  // Chưa đủ cấp: boss đẩy người chơi lùi lại
  tooWeak() {
    const b = this.M.boss;
    let dx = this.px - b.x, dy = this.py - b.y, d = Math.hypot(dx, dy) || 1;
    if (b.kind !== 'king') { dx = -1; dy = 0; d = 1; }
    for (let r = 64; r <= 140; r += 4) {
      const nx = b.x + dx / d * r, ny = b.y + dy / d * r;
      if (this.canStand(nx, ny)) { this.px = nx; this.py = ny; break; }
    }
    this.target = null;
    this.cameras.main.shake(160, 0.006);
    const now = this.time.now;
    if (!this.warnAt || now - this.warnAt > 2500) {
      this.warnAt = now;
      this.say(`${b.en}: "Too weak!" — Em cần đạt Lv ${b.lv} mới được thách đấu (hiện Lv ${G.plvl}). Vào bụi cỏ đánh quái nhỏ để lên cấp!`);
      speak('Too weak!');
    }
  }
  encounter() {
    this.busy = true; this.target = null;
    this.player.anims.stop(); this.player.setFrame(idle(this.face));
    const kind = Phaser.Utils.Array.GetRandom(this.M.wild);
    const ex = this.add.text(this.player.x, this.player.y - 104, '!', { fontFamily: FONT, fontSize: '42px', fontStyle: 'bold', color: '#ffe14d', stroke: '#1b1b2f', strokeThickness: 7 }).setOrigin(0.5, 1).setDepth(99999);
    this.tweens.add({ targets: ex, y: ex.y - 14, duration: 150, yoyo: true });
    this.time.delayedCall(650, () => { ex.destroy(); this.fight('wild', kind); });
  }
  fight(mode, kind) {
    this.busy = true; this.target = null; this.curMode = mode;
    this.player.anims.stop(); this.player.setFrame(idle(this.face));
    this.bubble.setVisible(false);
    this.cameras.main.flash(250, 255, 255, 255);
    const name = mode === 'wild' ? KIND[kind][0] : this.M.boss.en, vi = mode === 'wild' ? KIND[kind][1] : this.M.boss.vi;
    this.time.delayedCall(260, () => { this.scene.pause(); this.scene.launch('Battle', { mode, kind, level: this.li, name, vi }); });
  }
  afterBattle(res) {
    this.busy = false; this.cool = 40; this.stepAcc = 0;
    if (res === 'win') {
      if (this.curMode === 'boss') return this.ending();
      if (this.curMode === 'mini') {
        const b = this.M.boss, parts = [this.boss, this.bossLabel, ...this.bossExtra];
        G.beat[this.li] = true; this.boss = null;
        parts.forEach(p => this.tweens.killTweensOf(p));
        this.tweens.add({ targets: parts, alpha: 0, duration: 500, onComplete: () => parts.forEach(p => p.destroy()) });
        this.unblock(b.x - 10, b.y - 8, b.x + 10, b.y);
        this.openExit(true);
        this.say(`Đã hạ ${b.en}! Lối ra sang màn ${this.li + 2} đã mở →`);
      } else {
        const b = this.M.boss;
        if (this.boss && G.plvl >= b.lv && !this.readyTold) { this.readyTold = true; this.say(`Đã đạt Lv ${G.plvl}! Giờ em đủ sức thách đấu ${b.en} ở cuối đường.`); }
        else this.say(this.boss && G.plvl < b.lv ? `Hạ được quái! Cần Lv ${b.lv} để đấu ${b.en} (hiện Lv ${G.plvl}).` : 'Hạ được quái! Đi tiếp nào.');
      }
    } else if (res === 'lose') {
      G.hp = maxHp(); [this.px, this.py] = this.M.start;
      this.say('Em ngất rồi... đã quay về đầu màn và hồi đầy HP. Hỏi thầy giáo ôn bài rồi thử lại!');
    }
    this.refreshHud(); save();
  }
  nextMap() {
    this.busy = true; this.player.anims.stop();
    G.level = this.li + 1; G.hp = maxHp(); save();
    this.cameras.main.fadeOut(600, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.restart());
  }
  ending() {
    this.busy = true;
    const total = G.right + G.wrong, pct = total ? Math.round(G.right * 100 / total) : 0;
    const ov = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.8).setDepth(300000).setScrollFactor(0);
    const z = (o) => o.setOrigin(0.5).setDepth(300001).setScrollFactor(0);
    z(this.add.text(W / 2, 170, 'CHIẾN THẮNG!', { fontFamily: FONT, fontSize: '64px', fontStyle: 'bold', color: '#f4d03f', stroke: '#000', strokeThickness: 8 }));
    z(this.add.text(W / 2, 330, `Em đã đánh bại Skeleton King (Vua Bộ Xương)\nvà hoàn thành cả ${MAPS.length} màn!\n\nCấp ${G.plvl} · Vũ khí: ${weapon()[1]} (${weapon()[2]})\nTrả lời đúng ${G.right}/${total} câu (${pct}%)`, { fontFamily: FONT, fontSize: '26px', color: '#fff', align: 'center', lineSpacing: 6 }));
    z(this.add.text(W / 2, 520, 'Chạm hoặc nhấn Enter để về màn hình chính', { fontFamily: FONT, fontSize: '20px', color: '#9aa5b1' }));
    speak('Victory! Congratulations!');
    Object.assign(G, { level: 0, beat: {}, done: (G.done || 0) + 1, hp: maxHp() }); save();
    const go = () => this.scene.start('Title');
    this.time.delayedCall(800, () => { this.input.keyboard.once('keydown-ENTER', go); ov.setInteractive().once('pointerdown', go); });
  }
}

// ---------- Battle ----------
// Số câu cần trả lời đúng: quái nhỏ 2-4, mini boss 5-9, boss lớn 12. Mỗi câu sai mất 1 HP.
// Tỉ lệ loại câu theo độ khó: [Anh→Việt, Việt→Anh, gõ chính tả, ngữ pháp, chọn câu đúng]
const HAND = [14, -66];          // vị trí bàn tay (so với chân) của nhân vật quay phải, tỉ lệ x4
const QTYPES = { 1: [4, 4, 1, 1, 0], 2: [3, 3, 2, 2, 0], 3: [2, 2, 3, 2, 1], 4: [1, 2, 3, 3, 2], 5: [0, 1, 3, 3, 3] };
class Battle extends Phaser.Scene {
  constructor() { super('Battle'); }
  init(d) { this.d = d; }
  create() {
    const d = this.d, L = LEVELS[d.level];
    Object.assign(this, { L, diff: L.diff, used: new Set(), locked: true, typed: '', q: null, btns: [] });
    this.hits = d.mode === 'wild' ? 2 + Math.floor(this.diff / 2) : d.mode === 'mini' ? 4 + this.diff : 12;
    this.mhp = this.hits;
    // ---- sân khấu nhìn ngang: anh hùng bên trái, quái bên phải ----
    this.add.image(0, 0, 'side' + d.level).setOrigin(0).setScale(S);
    if (d.mode === 'boss') this.add.rectangle(W / 2, 165, W, 330, 0x2a0a4a, 0.25);
    this.add.rectangle(W / 2, 330, W, H - 330, 0x1b1b2f).setOrigin(0.5, 0);
    this.add.rectangle(W / 2, 330, W, 6, 0xffffff).setOrigin(0.5, 0);
    const FY = 308;                                              // mặt đất (chân nhân vật)
    this.heroX = 210; this.monX = d.mode === 'boss' ? 720 : 700;
    this.heroShadow = this.add.ellipse(-80, FY, 90, 18, 0x000000, 0.3);
    this.monShadow = this.add.ellipse(this.monX, FY, d.mode === 'wild' ? 110 : 160, 22, 0x000000, 0.3);
    if (d.mode === 'boss') {
      this.aura = this.add.ellipse(this.monX, FY - 4, 240, 56, 0x9b59ff, 0.45);
      this.tweens.add({ targets: this.aura, scaleX: 1.2, alpha: 0.2, yoyo: true, repeat: -1, duration: 800 });
      this.mon = this.add.sprite(this.monX, FY, 'skeleton', idle('l')).setScale(4.3).setOrigin(0.5, 62 / 64).setTint(0xc89bff);
      this.monTint = 0xc89bff;
    } else {
      const sc = d.mode === 'mini' ? 11 : 8, fly = d.kind === 'bat' || d.kind === 'ghost';
      const oy = ART.monBot(d.kind) / 16, baseY = FY - (fly ? 50 : 0);
      this.mon = this.add.image(this.monX, baseY, 'mon_' + d.kind + (d.mode === 'mini' ? '_boss' : '')).setScale(sc).setOrigin(0.5, oy);
      if (fly) this.tweens.add({ targets: this.mon, y: baseY - 16, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.InOut' });
      this.monIdle = () => { if (!fly) this.tweens.add({ targets: this.mon, scaleY: sc * 0.92, yoyo: true, repeat: -1, duration: 600 }); };
      if (d.mode === 'mini') {
        this.crownImg = this.add.image(this.monX, 0, 'crown').setScale(6).setOrigin(0.5, 1);
        this.crownOff = (ART.monBot(d.kind) - ART.monTop(d.kind)) * sc - 8;
      }
    }
    this.monY = this.mon.y;
    // anh hùng bước vào trận từ bên trái
    this.hero = this.add.sprite(-80, FY, 'player', idle('r')).setScale(4).setOrigin(0.5, 62 / 64).play('player-walk-r');
    this.tweens.add({ targets: this.hero, x: this.heroX, duration: 700, onComplete: () => { this.hero.anims.stop(); this.hero.setFrame(idle('r')); } });
    // kiếm đang trang bị luôn cầm trên tay khi chờ trả lời
    this.held = this.add.image(-80, FY, swordKey()).setDisplaySize(76, 76).setOrigin(0.15, 0.85).setAngle(-8);
    this.tweens.add({ targets: this.held, angle: -14, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.InOut' });
    if (d.mode === 'wild') { this.mon.setScale(0); this.tweens.add({ targets: this.mon, scaleX: 8, scaleY: 8, duration: 350, delay: 300, ease: 'Back.Out', onComplete: this.monIdle }); }
    else { this.mon.setAlpha(0); this.tweens.add({ targets: this.mon, alpha: 1, duration: 600, delay: 200 }); if (this.monIdle) this.monIdle(); }
    // ---- bảng thông tin: anh hùng trái trên, quái phải trên ----
    const panel = (x, w) => this.add.rectangle(x, 10, w, 86, 0x1b1b2f, 0.72).setOrigin(0, 0).setStrokeStyle(3, 0xffffff);
    panel(12, 330); panel(W - 372, 360);
    this.add.text(26, 18, `Hero · Lv ${G.plvl}`, { fontFamily: FONT, fontSize: '20px', fontStyle: 'bold', color: '#fff' });
    this.me = this.add.text(26, 44, '', { fontFamily: FONT, fontSize: '22px', fontStyle: 'bold', color: '#ff7b7b' });
    this.add.image(300, 52, swordKey()).setDisplaySize(52, 52);
    this.add.text(26, 72, weapon()[1], { fontFamily: FONT, fontSize: '14px', color: '#f4d03f' });
    const tag = d.mode === 'wild' ? '' : d.mode === 'mini' ? 'MINI BOSS · ' : 'BOSS · ';
    this.add.text(W - 358, 18, `${tag}${d.name} · ${d.vi}`, { fontFamily: FONT, fontSize: d.mode === 'wild' ? '19px' : '16px', fontStyle: 'bold', color: d.mode === 'wild' ? '#fff' : '#ffb0a8' });
    this.add.rectangle(W - 358, 56, 280, 20, 0x000000).setOrigin(0, 0.5).setStrokeStyle(2, 0xffffff);
    this.hpBar = this.add.rectangle(W - 356, 56, 276, 14, 0xd9453d).setOrigin(0, 0.5);
    this.hpTxt = this.add.text(W - 70, 56, '', { fontFamily: FONT, fontSize: '16px', fontStyle: 'bold', color: '#fff' }).setOrigin(0, 0.5);
    this.add.text(W - 358, 72, `Màn ${d.level + 1} · Độ khó ${'★'.repeat(this.diff)}`, { fontFamily: FONT, fontSize: '14px', color: '#f4d03f' });
    this.prompt = this.add.text(W / 2, 360, '', { fontFamily: FONT, fontSize: '30px', fontStyle: 'bold', color: '#fff', align: 'center', wordWrap: { width: 880 } }).setOrigin(0.5, 0);
    this.sub = this.add.text(W / 2, 425, '', { fontFamily: FONT, fontSize: '22px', color: '#9aa5b1', align: 'center', wordWrap: { width: 900 } }).setOrigin(0.5, 0);
    this.fb = this.add.text(W / 2, 615, '', { fontFamily: FONT, fontSize: '24px', fontStyle: 'bold', color: '#fff', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5);
    this.input.keyboard.on('keydown', e => this.onKey(e));
    this.input.keyboard.addCapture('SPACE,UP,DOWN,LEFT,RIGHT,BACKSPACE');
    this.hud();
    // lời mở đầu trận
    const N = d.name.toUpperCase();
    const intro = d.mode === 'wild' ? [`A wild ${N} appeared!`, `Một con ${d.vi} hoang dã xuất hiện! Trả lời đúng ${this.hits} câu để hạ nó.`]
      : d.mode === 'mini' ? [`${N} blocks the way!`, `${d.vi} chặn đường! Trả lời đúng ${this.hits} câu để qua màn.`]
        : [`${N}: "You shall not pass!"`, `${d.vi}: trả lời đúng ${this.hits} câu khó để chiến thắng!`];
    this.prompt.setText(intro[0]).setColor('#f4d03f'); this.sub.setText(intro[1]);
    speak(intro[0]);
    this.time.delayedCall(1700, () => { this.prompt.setColor('#fff'); this.next(); });
  }
  update() {
    this.heroShadow.x = this.hero.x;
    this.held.setPosition(this.hero.x + HAND[0], this.hero.y + HAND[1]);
    this.monShadow.x = this.mon.x;
    if (this.aura) this.aura.x = this.mon.x;
    if (this.crownImg) this.crownImg.setPosition(this.mon.x, this.mon.y - this.crownOff * (this.mon.scaleY / this.mon.scaleX)).setAlpha(this.mon.alpha);
  }
  hud() {
    this.me.setText('HP ' + '♥'.repeat(Math.max(0, G.hp)) + '♡'.repeat(Math.max(0, maxHp() - G.hp)));
    this.hpBar.width = 276 * Math.max(0, this.mhp) / this.hits;
    this.hpTxt.setText(`${Math.max(0, this.mhp)}/${this.hits}`);
  }

  // ---- bộ câu hỏi ----
  wordPool() {
    if (this.diff >= 5) return LEVELS.slice(1).flatMap(l => l.words);           // boss: ôn từ nhiều màn
    if (this.d.level > 0 && Math.random() < 0.15) return LEVELS[this.d.level - 1].words;   // thỉnh thoảng ôn màn trước
    return this.L.words;
  }
  gramPool() { return this.diff >= 5 ? LEVELS.slice(2).flatMap(l => l.grammar) : this.L.grammar; }
  sentPool() { return this.diff >= 5 ? LEVELS.slice(2).flatMap(l => l.sentences || []) : (this.L.sentences || []); }
  // Chọn ngẫu nhiên, tránh câu đã hỏi trong trận và các câu vừa hỏi gần đây; từ hay sai được ưu tiên
  pick(arr, keyOf) {
    const recent = RECENT.slice(-Math.floor(arr.length * 0.6));
    let pool = arr.filter(x => !this.used.has(keyOf(x)) && !recent.includes(keyOf(x)));
    if (!pool.length) pool = arr.filter(x => !this.used.has(keyOf(x)));
    if (!pool.length) pool = arr;
    const wts = pool.map(x => 1 + Math.min(4, G.weak[keyOf(x)] || 0) * 1.5);
    let r = Math.random() * wts.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pool.length; i++) { r -= wts[i]; if (r <= 0) return pool[i]; }
    return pool[pool.length - 1];
  }
  remember(key) { this.used.add(key); RECENT.push(key); while (RECENT.length > 30) RECENT.shift(); }
  spellHint(word, h) {
    const n = word.replace(/ /g, '').length, nw = word.split(' ').length;
    const cnt = `${n} chữ cái` + (nw > 1 ? `, ${nw} từ` : '');
    if (h <= 1) return 'Gợi ý: ' + [...word].map((c, i) => (c === ' ' ? ' ' : i % 2 === 0 ? c : '_')).join(' ');
    if (h === 2) return 'Gợi ý: ' + [...word].map((c, i) => (c === ' ' ? ' ' : i === 0 ? c : '_')).join(' ');
    if (h === 3) return `Gợi ý: bắt đầu bằng "${word[0]}" · ${cnt}`;
    return `Gợi ý: ${cnt}`;
  }
  makeQuestion() {
    const wts = QTYPES[this.diff].slice();
    if (!this.sentPool().length) wts[4] = 0;
    let r = Math.random() * wts.reduce((a, b) => a + b, 0), t = 0;
    while (t < 4 && (r >= wts[t] || !wts[t])) { r -= wts[t]; t++; }
    const hint = this.diff + (this.d.mode === 'wild' ? 0 : 1);       // gặp boss thì gợi ý ít hơn
    if (t <= 1) {
      const pool = this.wordPool(), w = this.pick(pool, x => x[0]);
      const opts = shuffle([w, ...shuffle(pool.filter(x => x[0] !== w[0] && x[1] !== w[1])).slice(0, 3)]);
      if (t === 0) { speak(w[0]); return { kind: 'choice', text: `"${w[0]}" nghĩa là gì?`, sub: 'Chọn nghĩa tiếng Việt đúng', opts: opts.map(o => o[1]), ans: opts.indexOf(w), say: w[0], key: w[0] }; }
      return { kind: 'choice', text: `"${w[1]}" trong tiếng Anh là gì?`, sub: 'Chọn từ tiếng Anh đúng', opts: opts.map(o => o[0]), ans: opts.indexOf(w), say: w[0], key: w[0] };
    }
    if (t === 2) {
      let pool = this.wordPool();
      const f = pool.filter(w => (this.diff >= 4 ? w[0].length >= 5 : this.diff <= 1 ? w[0].length <= 6 : true));
      if (f.length >= 4) pool = f;
      const w = this.pick(pool, x => x[0]);
      return { kind: 'spell', word: w[0], text: `Gõ tiếng Anh: "${w[1]}"`, sub: this.spellHint(w[0], hint) + '   ·   Enter để đánh', say: w[0], key: w[0] };
    }
    if (t === 3) {
      const g = this.pick(this.gramPool(), x => 'g:' + x[0]);
      const opts = shuffle(g[1].map((s, i) => ({ s, ok: i === 0 })));
      return { kind: 'choice', text: g[0], sub: 'Chọn từ điền vào chỗ trống', opts: opts.map(o => o.s), ans: opts.findIndex(o => o.ok), say: g[0].replace('___', g[1][0]), key: 'g:' + g[0] };
    }
    const s = this.pick(this.sentPool(), x => 's:' + x[0]);
    const opts = shuffle(s.map((x, i) => ({ x, ok: i === 0 })));
    return { kind: 'choice', text: 'Câu nào ĐÚNG ngữ pháp?', sub: 'Chỉ có 1 câu đúng', opts: opts.map(o => o.x), ans: opts.findIndex(o => o.ok), say: s[0], key: 's:' + s[0] };
  }
  next() {
    this.locked = false; this.typed = ''; this.fb.setText('');
    this.btns.forEach(b => b.destroy()); this.btns = [];
    const q = this.q = this.makeQuestion();
    this.remember(q.key);
    const tall = q.kind === 'choice' && q.opts.some(o => o.length > 18);
    this.prompt.setY(tall ? 346 : 360).setText(q.text); this.sub.setY(tall ? 398 : 425).setText(q.sub);
    if (q.kind === 'choice') {
      q.opts.forEach((t, i) => {
        const x = tall ? W / 2 : 260 + (i % 2) * 440, y = tall ? 452 + i * 42 : 485 + Math.floor(i / 2) * 78;
        const r = this.add.rectangle(x, y, tall ? 900 : 420, tall ? 38 : 64, 0x3b6fd8).setStrokeStyle(tall ? 3 : 4, 0xffffff).setInteractive({ useHandCursor: true });
        const tx = this.add.text(x, y, `${i + 1}. ${t}`, { fontFamily: FONT, fontSize: tall ? '20px' : '26px', fontStyle: 'bold', color: '#fff' }).setOrigin(0.5);
        r.on('pointerover', () => !this.locked && r.setFillStyle(0x5a8cf0)); r.on('pointerout', () => r.setFillStyle(0x3b6fd8));
        r.on('pointerdown', () => this.answer(i));
        this.btns.push(r, tx);
      });
    } else {
      this.box = this.add.rectangle(W / 2, 510, 560, 70, 0x000000).setStrokeStyle(4, 0xf4d03f);
      this.boxT = this.add.text(W / 2, 510, '|', { fontFamily: 'monospace', fontSize: '38px', fontStyle: 'bold', color: '#f4d03f' }).setOrigin(0.5);
      const hint = this.add.text(W / 2, 562, 'Điện thoại: chạm vào ô để hiện bàn phím', { fontFamily: FONT, fontSize: '16px', color: '#9aa5b1' }).setOrigin(0.5);
      this.btns.push(this.box, this.boxT, hint);
      this.showInput();
    }
  }
  // Ô nhập HTML trong suốt đặt đè lên ô chữ: chạm vào là điện thoại hiện bàn phím
  showInput() {
    this.hideInput();
    const el = document.createElement('input');
    Object.assign(el, { type: 'text', autocomplete: 'off', autocapitalize: 'none', spellcheck: false, enterKeyHint: 'go' });
    el.setAttribute('autocorrect', 'off');
    el.style.cssText = 'position:fixed;opacity:0.01;font-size:16px;border:0;background:transparent;color:transparent;caret-color:transparent;z-index:10';
    const place = () => {
      const r = this.game.canvas.getBoundingClientRect(), k = r.width / W;
      Object.assign(el.style, { left: r.left + (W / 2 - 280) * k + 'px', top: r.top + (510 - 35) * k + 'px', width: 560 * k + 'px', height: 70 * k + 'px' });
    };
    place(); window.addEventListener('resize', place);
    el.addEventListener('input', () => { this.typed = el.value.slice(0, 24); this.boxT.setText(this.typed + '|'); });
    el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); this.answer(); } });
    document.body.appendChild(el);
    this.inputEl = el; this.inputPlace = place;
  }
  hideInput() {
    if (!this.inputEl) return;
    window.removeEventListener('resize', this.inputPlace);
    this.inputEl.blur(); this.inputEl.remove(); this.inputEl = null;
  }
  onKey(e) {
    if (this.locked || !this.q || (this.inputEl && document.activeElement === this.inputEl)) return;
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
    this.hideInput();
    const q = this.q, norm = (s) => s.trim().toLowerCase().replace(/\s+/g, ' ').replace(/[’]/g, "'");
    const ok = q.kind === 'choice' ? i === q.ans : norm(this.typed) === norm(q.word);
    if (ok) {
      G.right++; if (G.weak[q.key]) G.weak[q.key] = Math.max(0, G.weak[q.key] - 1);
      this.mhp--; this.hud();
      this.fb.setText('✔ Chính xác!').setColor('#7CFC7C');
      this.heroAttack(q.kind === 'spell');
    } else {
      G.wrong++; G.weak[q.key] = (G.weak[q.key] || 0) + 1; G.hp--; this.hud();
      const right = q.kind === 'choice' ? q.opts[q.ans] : q.word;
      this.fb.setText(`✘ Sai rồi! Đáp án: ${right}`).setColor('#ff7b7b');
      this.monAttack();
    }
    speak(q.say);
    save();
    this.time.delayedCall(ok ? 1100 : 2000, () => this.after());
  }
  // ---- chiêu thức ----
  floatText(x, y, t, color, size = 34) {
    const o = this.add.text(x, y, t, { fontFamily: FONT, fontSize: size + 'px', fontStyle: 'bold', color, stroke: '#000', strokeThickness: 6 }).setOrigin(0.5).setDepth(50);
    this.tweens.add({ targets: o, y: y - 60, alpha: 0, duration: 900, ease: 'Quad.Out', onComplete: () => o.destroy() });
  }
  sparks(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = 40 + Math.random() * 60;
      const p = this.add.rectangle(x, y, 10, 10, color).setDepth(40);
      this.tweens.add({ targets: p, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, scale: 0.2, alpha: 0, duration: 380, ease: 'Quad.Out', onComplete: () => p.destroy() });
    }
  }
  // Anh hùng chạy tới, vung kiếm, rồi quay về. Câu gõ chính tả = chiêu "Power Slash" (hiệu ứng mạnh hơn)
  heroAttack(power) {
    const h = this.hero, tx = this.monX - (this.d.mode === 'boss' ? 170 : 130);
    this.floatText(tx, 150, power ? 'POWER SLASH!' : 'Slash!', power ? '#ffe14d' : '#ffffff', power ? 30 : 24);
    h.play('player-walk-r', true);
    this.tweens.add({ targets: h, x: tx, duration: 200, onComplete: () => {
      h.play('player-slash-r'); this.held.setVisible(false);
      const px = h.x + 30, py = h.y - 76, R = power ? 120 : 90;
      const sw = this.add.image(px, py, swordKey()).setDisplaySize(power ? 110 : 84, power ? 110 : 84).setOrigin(0.15, 0.85).setAngle(-95).setDepth(30);
      this.tweens.add({ targets: sw, angle: 80, duration: 170, onComplete: () => this.tweens.add({ targets: sw, alpha: 0, duration: 120, onComplete: () => sw.destroy() }) });
      const g = this.add.graphics().setDepth(29);
      g.lineStyle(power ? 12 : 7, power ? 0xffe14d : 0xffffff, 0.9);
      g.beginPath(); g.arc(px, py + 10, R, Phaser.Math.DegToRad(-80), Phaser.Math.DegToRad(50)); g.strokePath();
      if (power) { g.lineStyle(5, 0xff8c1a, 0.9); g.beginPath(); g.arc(px, py + 10, R - 14, Phaser.Math.DegToRad(-70), Phaser.Math.DegToRad(45)); g.strokePath(); }
      this.tweens.add({ targets: g, alpha: 0, duration: 300, onComplete: () => g.destroy() });
      this.time.delayedCall(110, () => this.hitMonster(power));
      h.once('animationcomplete', () => {
        h.play('player-walk-l');
        this.tweens.add({ targets: h, x: this.heroX, duration: 260, onComplete: () => { h.anims.stop(); h.setFrame(idle('r')); this.held.setVisible(true); } });
      });
    } });
  }
  hitMonster(power) {
    const m = this.mon, cy = m.y - m.displayHeight * 0.45;
    this.sparks(m.x - 20, cy, power ? 0xffe14d : 0xffffff, power ? 16 : 9);
    this.floatText(m.x, cy - 40, '-1', '#ffe14d');
    m.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(140, () => { m.setTintMode(Phaser.TintModes.MULTIPLY); if (this.monTint) m.setTint(this.monTint); else m.clearTint(); });
    this.tweens.add({ targets: m, x: this.monX + (power ? 50 : 30), duration: 90, yoyo: true, ease: 'Quad.Out' });
    if (power) this.cameras.main.shake(180, 0.008);
  }
  // Quái lao vào anh hùng (bộ xương thì chạy tới chém)
  monAttack() {
    const m = this.mon, tx = this.heroX + (this.d.mode === 'boss' ? 160 : 120);
    const hit = () => {
      const h = this.hero;
      this.sparks(h.x + 10, h.y - 70, 0xff5050, 10);
      this.floatText(h.x, h.y - 150, '-1 ♥', '#ff7b7b');
      h.setTint(0xff6060); this.time.delayedCall(300, () => h.clearTint());
      this.tweens.add({ targets: h, x: this.heroX - 28, duration: 90, yoyo: true });
      this.cameras.main.shake(250, 0.012);
    };
    if (this.d.mode === 'boss') {
      m.play('skeleton-walk-l', true);
      this.tweens.add({ targets: m, x: tx, duration: 280, onComplete: () => {
        m.play('skeleton-slash-l'); this.time.delayedCall(180, hit);
        m.once('animationcomplete', () => { m.play('skeleton-walk-r'); this.tweens.add({ targets: m, x: this.monX, duration: 320, onComplete: () => { m.anims.stop(); m.setFrame(idle('l')); } }); });
      } });
    } else {
      this.tweens.add({ targets: m, x: tx, duration: 220, ease: 'Quad.In', yoyo: true, hold: 90, onYoyo: hit });
    }
  }
  after() {
    if (this.mhp <= 0) return this.end('win');
    if (G.hp <= 0) return this.end('lose');
    this.next();
  }
  end(res) {
    const d = this.d, xp = d.mode === 'boss' ? 30 : d.mode === 'mini' ? 8 + d.level * 3 : 3 + d.level;
    let t = res === 'win' ? `Thắng! +${xp} XP` : 'Em đã ngã xuống...';
    if (res === 'win') {
      G.xp += xp;
      while (G.xp >= xpNeed()) {
        G.xp -= xpNeed(); G.plvl++; G.hp = maxHp();
        const w = weapon(); t += `\nLên cấp ${G.plvl}! Vũ khí mới: ${w[1]} (${w[2]})`;
        this.time.delayedCall(500, () => speak(w[1]));
      }
      G.hp = d.mode === 'mini' ? maxHp() : Math.min(maxHp(), G.hp + 1);
      this.tweens.killTweensOf(this.mon);
      this.sparks(this.mon.x, this.mon.y - this.mon.displayHeight * 0.4, 0xffffff, 20);
      this.tweens.add({ targets: this.mon, alpha: 0, scaleY: 0.2, duration: 450 });
      this.tweens.add({ targets: this.hero, y: this.hero.y - 40, yoyo: true, repeat: 1, duration: 180, delay: 300 });
    } else {
      this.tweens.add({ targets: this.hero, angle: -90, alpha: 0.6, y: this.hero.y - 10, duration: 500 });
      this.held.setVisible(false);
    }
    save();
    this.btns.forEach(b => b.destroy());
    this.prompt.setText(t).setColor(res === 'win' ? '#f4d03f' : '#ff7b7b').setY(370); this.sub.setY(500).setText('Nhấn Enter hoặc chạm để tiếp tục'); this.fb.setText('');
    const go = () => { this.hideInput(); this.input.keyboard.removeAllListeners(); this.scene.stop(); this.scene.resume('World', res); };
    this.time.delayedCall(400, () => { this.input.keyboard.once('keydown-ENTER', go); this.input.once('pointerdown', go); });
  }
}

window.game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', width: W, height: H, backgroundColor: '#14142b',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [Boot, Title, World, Battle],
});

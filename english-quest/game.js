/* English Quest — RPG pixel + học tiếng Anh. Phaser 4, hình vẽ bằng code trong art.js. */
const W = 960, H = 640, S = 3;              // màn hình 960x640, pixel art phóng x3
const MW = 1024, MH = 768;                  // kích thước map (pixel gốc)
const CELL = 8, GW = MW / CELL, GH = MH / CELL;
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

// Nhân vật dạng LPC: khung 64x64, 13 cột; hàng đi bộ 8-11 (lên, trái, xuống, phải), chém 12-15
const CHARS = ['player', 'teacher', 'gardener', 'blacksmith', 'guard', 'fisherman', 'skeleton'];
const LPC_COLS = 13, WALK_ROW = { u: 8, l: 9, d: 10, r: 11 }, SLASH_ROW = { u: 12, l: 13, d: 14, r: 15 };
const CS = 1.5;                                     // tỉ lệ hiển thị nhân vật trên map
const idle = (d) => WALK_ROW[d] * LPC_COLS;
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
const DIRS = ['d', 'l', 'r', 'u'];

// ---------- Boot: tạo toàn bộ texture ----------
class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    this.add.text(W / 2, H / 2, 'Đang tải...', { fontFamily: FONT, fontSize: '28px', color: '#fff' }).setOrigin(0.5);
    for (const k of CHARS) this.load.spritesheet(k, ASSETS['chars/' + k], { frameWidth: 64, frameHeight: 64 });
    for (const [n] of WEAPONS) { const key = 'sword_' + String(n).padStart(2, '0'); this.load.image(key, ASSETS['swords/' + key]); }
  }
  create() {
    const A = ART, C = A.C;
    const add = (key, canvas) => {
      const tex = this.textures.addCanvas(key, canvas);
      try { tex.setFilter(Phaser.Textures.FilterMode.NEAREST); } catch (e) {}
      return tex;
    };
    const trees = { g: [], a: [], o: [] };
    [1, 4, 7].forEach((s, i) => { const c = A.tree(C.leaf, s); trees.g.push(c); add('tree_g' + i, c); });
    [2, 5].forEach((s, i) => { const c = A.tree(C.autumn, s); trees.a.push(c); add('tree_a' + i, c); });
    [3, 6].forEach((s, i) => { const c = A.tree(C.olive, s); trees.o.push(c); add('tree_o' + i, c); });
    [1, 2].forEach((s, i) => add('pine' + i, A.pine(s)));
    add('bush0', A.bush(C.leaf, 1)); add('bush1', A.bush(C.leaf, 2)); add('bush2', A.bush(C.olive, 3));
    add('rock0', A.rock(1)); add('rock1', A.rock(2));
    add('crop_c', A.crop(C.cabbage, 1)); add('crop_p', A.crop(C.plum, 2));
    add('house_thatch', A.house({ roof: 'thatch', wall: 'timber', seed: 1 }));
    add('house_tile', A.house({ roof: 'tile', wall: 'plank', seed: 2 }));
    add('house_slate', A.house({ roof: 'slate', wall: 'stone', seed: 3 }));
    add('wm_body', A.windmillBody()); add('wm_blades', A.windmillBlades());
    add('fence_h', A.fence(false)); add('fence_v', A.fence(true));
    add('well', A.well());
    add('heart', A.heart());
    for (const k of ['slime', 'bat', 'ghost']) { add('mon_' + k, A.monster(k, false)); add('mon_' + k + '_boss', A.monster(k, true)); }
    add('battlebg', A.battleBg([trees.g[0], trees.a[0], trees.g[1], trees.o[0], trees.g[2]]));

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
    this.add.image(0, 0, 'battlebg').setOrigin(0).setScale(S);
    this.add.rectangle(W / 2, 330 + 155, W, 310, 0x1b1b2f);
    this.add.rectangle(W / 2, 330, W, 6, 0xffffff);
    this.add.text(W / 2, 70, 'ENGLISH QUEST', { fontFamily: FONT, fontSize: '72px', fontStyle: 'bold', color: '#f4d03f', stroke: '#1b1b2f', strokeThickness: 10 }).setOrigin(0.5);
    this.add.text(W / 2, 128, 'Đánh quái · Qua màn · Học tiếng Anh', { fontFamily: FONT, fontSize: '26px', color: '#ffffff', stroke: '#1b1b2f', strokeThickness: 5 }).setOrigin(0.5);
    const p = this.add.sprite(W / 2 - 170, 318, 'player', idle('d')).setScale(4).setOrigin(0.5, 1).play('player-walk-d');
    const wz = this.add.sprite(W / 2, 318, 'teacher', idle('d')).setScale(4).setOrigin(0.5, 1);
    const m = this.add.image(W / 2 + 170, 300, 'mon_slime').setScale(6).setOrigin(0.5, 1);
    this.tweens.add({ targets: [wz, m], y: 292, yoyo: true, repeat: -1, duration: 600 });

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
    mk(410, hasSave ? 'Tiếp tục' : 'Bắt đầu', () => start(false));
    if (hasSave) mk(490, 'Chơi lại từ đầu', () => start(true));
    this.add.text(W / 2, 575, 'Di chuyển: mũi tên / WASD / chạm   ·   Nói chuyện: Space   ·   Trả lời: click hoặc 1-4', { fontFamily: FONT, fontSize: '18px', color: '#9aa5b1' }).setOrigin(0.5);
    this.input.keyboard.once('keydown-ENTER', () => start(false));
  }
}

// ---------- World ----------
class World extends Phaser.Scene {
  constructor() { super('World'); }

  create() {
    const lv = LEVELS[G.level % LEVELS.length];
    this.blocked = new Uint8Array(GW * GH);
    this.objs = [];       // [x, y, r] để tránh đặt chồng
    this.seed = 11 + G.level * 31;

    // --- mặt đất ---
    // Bố cục theo trục: đường chính chạy ngang, lối đá chạy dọc từ cửa nhà xuống đường
    const ROAD_Y = 294;
    this.groundSpec = {
      seed: 3,
      roads: [{ pts: [[0, ROAD_Y], [MW, ROAD_Y]], w: 11 }],
      cobbles: [],
      flags: [
        { a: [140, 182], b: [140, ROAD_Y - 8], w: 11 },
        { a: [300, 182], b: [300, ROAD_Y - 8], w: 11 },
        { a: [222, 122], b: [222, ROAD_Y - 8], w: 11 },
        { a: [470, 196], b: [470, ROAD_Y - 8], w: 11 },
        { a: [150, 252], b: [290, 252], w: 9 },
      ],
      dirt: [],
      dirtRects: [[440, 166, 500, 196, 8], [905, 276, 990, 314, 8]],
      ponds: [],
      pondRects: [[164, 194, 206, 222], [728, 540, 800, 584]],
      plots: [[520, 196, 84, 48]],
    };
    if (!this.textures.exists('ground')) {
      const g = ART.ground(MW, MH, this.groundSpec);
      const tex = this.textures.addCanvas('ground', g.canvas);
      try { tex.setFilter(Phaser.Textures.FilterMode.NEAREST); } catch (e) {}
      this.registry.set('groundMask', g.mask);
    }
    this.mask = this.registry.get('groundMask');
    this.add.image(0, 0, 'ground').setOrigin(0).setScale(S).setDepth(-10);
    for (let cy = 0; cy < GH; cy++) for (let cx = 0; cx < GW; cx++)
      if (this.mask[(cy * CELL + 4) * MW + cx * CELL + 4] === 3) this.blocked[cy * GW + cx] = 1;

    // --- làng ---
    const HB = { block: [-28, -24, 28, -7], r: 48 };
    for (const [key, hx, hy] of [['house_thatch', 140, 178], ['house_tile', 300, 178], ['house_slate', 222, 118]]) {
      this.place(key, hx, hy, HB);
    }
    this.place('wm_body', 470, 170, { block: [-17, -18, 17, 0], r: 34 });
    this.blades = this.add.image(470 * S, 96 * S, 'wm_blades').setScale(S).setDepth(171 * S);
    this.tweens.add({ targets: this.blades, angle: 360, duration: 9000, repeat: -1 });
    this.place('well', 380, 222, { block: [-13, -10, 13, 0], r: 18 });
    for (let k = 0; k < 7; k++) { this.place('fence_h', 516 + k * 14, 194, { block: [-7, -6, 7, 0], r: 0 }); this.place('fence_h', 516 + k * 14, 252, { block: [-7, -6, 7, 0], r: 0 }); }
    for (let k = 0; k < 4; k++) this.place('fence_v', 612, 206 + k * 14, { block: [-3, -12, 3, 0], r: 0 });
    for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++)
      this.place(r % 2 ? 'crop_p' : 'crop_c', 528 + c * 12, 206 + r * 8, { r: 0 });
    this.objs.push([560, 220, 60], [220, 220, 30]);
    [['bush0', 100, 196], ['bush1', 258, 204], ['bush2', 184, 160]].forEach(([b, bx, by]) => this.place(b, bx, by, { block: [-9, -6, 9, 0], r: 12 }));
    this.place('bush0', 250, 150, { block: [-9, -6, 9, 0], r: 12 });

    // --- cây: viền rừng + rải rác, mùa thay đổi theo màn ---
    const season = [['tree_g0', 'tree_g1', 'tree_g2', 'tree_a0', 'pine0'], ['tree_a0', 'tree_a1', 'tree_g1', 'tree_o0', 'pine1'], ['pine0', 'pine1', 'tree_o0', 'tree_o1', 'tree_g2']][G.level % 3];
    const rnd = (k, s) => ART.hash(k, s, this.seed);
    const tryTree = (x, y, k) => {
      const key = season[(rnd(k, 3) * season.length) | 0];
      if (!this.areaFree(x, y, 14)) return;
      const isPine = key.startsWith('pine');
      this.place(key, x, y, { block: isPine ? [-4, -5, 4, 1] : [-5, -6, 5, 1], r: isPine ? 12 : 16, sway: true });
    };
    let k = 0;
    for (let x = 8; x < MW; x += 20) { tryTree(x + (rnd(k, 1) * 8 | 0), 40 + (rnd(k, 2) * 8 | 0), k++); tryTree(x + 10, 18, k++); tryTree(x, MH - 6, k++); tryTree(x + 10, MH - 28 + (rnd(k, 2) * 6 | 0), k++); }
    for (let y = 40; y < MH; y += 22) { if (Math.abs(y - 280) > 26) { tryTree(10, y, k++); tryTree(MW - 10, y, k++); } tryTree(30 + (rnd(k, 1) * 6 | 0), y + 11, k++); if (Math.abs(y - 280) > 26) tryTree(MW - 30, y + 11, k++); }
    for (let i = 0; i < 260; i++) {
      const x = 20 + rnd(i, 7) * (MW - 40), y = 60 + rnd(i, 8) * (MH - 80);
      if (x < 640 && y < 320) continue;                 // giữ làng thoáng
      if (rnd(i, 9) < (y > 600 && x < 600 ? 0.9 : 0.35)) tryTree(x | 0, y | 0, 1000 + i);
    }
    for (let i = 0; i < 40; i++) {
      const x = 40 + rnd(i, 11) * (MW - 80) | 0, y = 60 + rnd(i, 12) * (MH - 100) | 0;
      if (this.areaFree(x, y, 10)) this.place(rnd(i, 13) < 0.5 ? 'rock' + (i % 2) : 'bush' + (i % 3), x, y, { block: [-7, -5, 7, 0], r: 10 });
    }
    for (let x = MW - 14; x < MW; x += 4) for (let y = 250; y < 320; y += 4) this.block(x, y, x + 4, y + 4);

    // --- nhân vật ---
    this.px = 150; this.py = 236;
    this.player = this.add.sprite(this.px * S, this.py * S, 'player', idle('d')).setScale(CS).setOrigin(0.5, 62 / 64);
    this.face = 'd';
    this.npcs = [
      this.npc('teacher', 438, 206, 'Thầy Từ Vựng', () => this.wizardTalk()),
      this.npc('gardener', 500, 230, 'Bà làm vườn', () => this.farmerTalk()),
      this.npc('blacksmith', 340, 206, 'Bác thợ rèn', () => this.smithTalk()),
      this.npc('fisherman', 186, 236, 'Chú ngư dân', () => this.fisherTalk()),
      this.npc('guard', 628, 280, 'Lính gác', () => this.guardTalk()),
    ];
    this.bubble = this.add.text(0, 0, 'Space', { fontFamily: FONT, fontSize: '16px', fontStyle: 'bold', color: '#1b1b2f', backgroundColor: '#ffffff', padding: { x: 6, y: 2 } }).setOrigin(0.5).setDepth(99999).setVisible(false);

    // --- quái ---
    this.monsters = [];
    const n = 5 + G.level;
    for (let i = 0, tries = 0; i < n && tries < 500; tries++) {
      const x = 640 + rnd(tries, 21) * 340 | 0, y = 70 + rnd(tries, 22) * 640 | 0;
      if (!this.areaFree(x, y, 8) || Math.abs(y - 296) < 30 && x > 900) continue;
      const m = this.add.image(x * S, y * S, 'mon_' + lv.monster).setScale(S).setOrigin(0.5, 0.85).setDepth(y * S);
      m.nx = x; m.ny = y; m.hx = x; m.hy = y; this.monsters.push(m); i++;
      this.tweens.add({ targets: m, scaleY: S * 0.88, yoyo: true, repeat: -1, duration: 420 + i * 30 });
    }
    this.boss = this.add.sprite(975 * S, 300 * S, 'skeleton', idle('l')).setScale(2).setOrigin(0.5, 62 / 64).setDepth(300 * S);
    this.boss.nx = 975; this.boss.ny = 300;
    this.time.addEvent({ delay: 2600, loop: true, callback: () => { if (!this.busy) this.boss.play('skeleton-slash-l').once('animationcomplete', () => this.boss.setFrame(idle('l'))); } });
    this.add.text(975 * S, 300 * S - 115, 'BOSS', { fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: '#fff', backgroundColor: '#d9453d', padding: { x: 6, y: 2 } }).setOrigin(0.5).setDepth(99998);

    // --- camera + HUD ---
    const cam = this.cameras.main;
    cam.setBounds(0, 0, MW * S, MH * S); cam.startFollow(this.player, true, 0.12, 0.12); cam.setRoundPixels(true);
    this.add.rectangle(0, 0, W, 44, 0x1b1b2f, 0.85).setOrigin(0).setDepth(100000).setScrollFactor(0);
    this.hudText = this.add.text(12, 10, '', { fontFamily: FONT, fontSize: '20px', color: '#fff' }).setDepth(100001).setScrollFactor(0);
    this.msg = this.add.text(W / 2, H - 40, '', { fontFamily: FONT, fontSize: '22px', color: '#fff', backgroundColor: '#1b1b2fcc', padding: { x: 12, y: 6 }, align: 'center', wordWrap: { width: 900 } }).setOrigin(0.5).setDepth(100001).setScrollFactor(0);
    this.say(`Màn ${G.level + 1}: ${lv.name}. Nói chuyện với dân làng để học từ, rồi ra đồng cỏ phía đông đánh quái!`);

    this.keys = this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,SPACE,E,ENTER');
    this.input.keyboard.addCapture('SPACE,UP,DOWN,LEFT,RIGHT');
    this.input.on('pointerdown', p => {
      if (this.dialog) return this.advanceDialog();
      const wx = p.worldX / S, wy = p.worldY / S;
      const hit = this.npcs.find(n => Math.hypot(n.nx - wx, n.ny - 14 - wy) < 16 && Math.hypot(n.nx - this.px, n.ny - this.py) < 40);
      if (hit) return hit.talk();
      this.target = { x: wx, y: wy };
    });
    this.input.on('pointermove', p => { if (p.isDown && this.target) this.target = { x: p.worldX / S, y: p.worldY / S }; });
    this.input.on('pointerup', () => { this.target = null; });
    this.time.addEvent({ delay: 800, loop: true, callback: () => this.wander() });
    this.events.on('resume', (_s, res) => this.afterBattle(res));
    this.busy = false;
    this.refreshHud();
  }

  // ---- tiện ích map ----
  block(x0, y0, x1, y1) {
    for (let cy = Math.max(0, Math.floor(y0 / CELL)); cy <= Math.min(GH - 1, Math.floor((y1 - 0.01) / CELL)); cy++)
      for (let cx = Math.max(0, Math.floor(x0 / CELL)); cx <= Math.min(GW - 1, Math.floor((x1 - 0.01) / CELL)); cx++) this.blocked[cy * GW + cx] = 1;
  }
  solid(x, y) {
    if (x < 0 || y < 0 || x >= MW || y >= MH) return true;
    return this.blocked[Math.floor(y / CELL) * GW + Math.floor(x / CELL)] === 1;
  }
  areaFree(x, y, r) {
    for (const [ox, oy, orr] of this.objs) if (Math.hypot(ox - x, oy - y) < r + orr * 0.6) return false;
    for (const [dx, dy] of [[0, 0], [-r, 0], [r, 0], [0, -r / 2], [0, 4]]) {
      const X = Math.round(x + dx), Y = Math.round(y + dy);
      if (X < 0 || Y < 0 || X >= MW || Y >= MH) continue;
      if (this.mask[Y * MW + X] !== 0) return false;
    }
    return !this.solid(x, y);
  }
  place(key, x, y, o = {}) {
    const tex = this.textures.get(key).getSourceImage();
    const footY = { house: 84, wm_body: 102, well: 22, fence_h: 13, fence_v: 16 }[key] ?? (key.startsWith('tree') ? 60 : key.startsWith('pine') ? 53 : tex.height - 2);
    const ox = tex.ax !== undefined ? tex.ax / tex.width : 0.5, oy = tex.ay !== undefined ? tex.ay / tex.height : footY / tex.height;
    const img = this.add.image(x * S, y * S, key).setScale(S).setOrigin(ox, oy).setDepth(y * S);
    if (o.block) this.block(x + o.block[0], y + o.block[1], x + o.block[2], y + o.block[3]);
    if (o.r) this.objs.push([x, y, o.r]);
    if (o.sway && ART.hash(x, y, 5) < 0.5) this.tweens.add({ targets: img, scaleX: S * 1.015, yoyo: true, repeat: -1, duration: 1500 + (x % 7) * 120 });
    return img;
  }
  npc(key, x, y, name, talk) {
    const s = this.add.sprite(x * S, y * S, key, idle('d')).setScale(CS).setOrigin(0.5, 62 / 64).setDepth(y * S);
    s.nx = x; s.ny = y; s.name = name; s.talk = talk;
    this.block(x - 5, y - 4, x + 5, y);
    this.time.addEvent({ delay: 2200 + x, loop: true, callback: () => { if (!this.dialog) s.setFrame(idle(DIRS[(Math.random() * 4) | 0])); } });
    return s;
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
  wizardTalk() {
    const lv = LEVELS[G.level % LEVELS.length];
    const weak = Object.keys(G.weak).filter(w => G.weak[w] > 0 && lv.words.some(x => x[0] === w));
    const pool = Phaser.Utils.Array.Shuffle(lv.words.slice());
    const chosen = [...lv.words.filter(w => weak.includes(w[0])), ...pool].filter((w, i, a) => a.indexOf(w) === i).slice(0, 3);
    this.openDialog('Thầy Từ Vựng', [
      `Chào em! Quái vật ở ${lv.name} chỉ sợ ai thuộc từ vựng chủ đề "${lv.sub}". Thầy dạy em vài từ nhé.`,
      ...chosen.map(w => ({ text: `"${w[0]}"  nghĩa là  "${w[1]}".\nNghe này: ${w[0]}!`, say: w[0] })),
      weak.length ? 'Thầy ưu tiên những từ em hay sai. Ôn kỹ rồi đi đánh quái nhé!' : 'Nhớ kỹ nhé! Quay lại gặp thầy bất cứ lúc nào để học thêm.',
    ]);
  }
  smithTalk() {
    const [, en, vi] = weapon(), nxt = WEAPONS[Math.min(G.plvl, WEAPONS.length - 1)];
    this.openDialog('Bác thợ rèn', [
      { text: `Vũ khí của cháu là "${en}" — nghĩa là "${vi}".`, say: en },
      G.plvl < WEAPONS.length ? { text: `Lên cấp ${G.plvl + 1} bác sẽ rèn cho cháu "${nxt[1]}" (${nxt[2]}). Đánh quái để lấy kinh nghiệm nhé!`, say: nxt[1] } : 'Cháu đã có thanh kiếm mạnh nhất rồi!',
      { text: 'Từ vựng của bác: sword = thanh kiếm, shield = cái khiên, hammer = cái búa.', say: 'sword, shield, hammer' },
    ]);
  }
  fisherTalk() {
    const ph = Phaser.Utils.Array.Shuffle(PHRASES.slice()).slice(0, 2);
    this.openDialog('Chú ngư dân', [
      'Ngồi câu cá buồn lắm, chú dạy cháu câu giao tiếp cho vui:',
      ...ph.map(([en, vi]) => ({ text: `"${en}"\n= ${vi}`, say: en })),
    ]);
  }
  guardTalk() {
    this.openDialog('Lính gác', this.monsters.length ? [
      `Phía đông có ${this.monsters.length} con quái đang lảng vảng. Gặp chúng, trả lời đúng câu hỏi tiếng Anh để đánh!`,
      'Cuối đường có Bộ Xương canh cổng. Hạ hết quái nhỏ thì nó mới chịu đấu.',
    ] : ['Quái nhỏ đã hết! Bộ Xương ở cuối đường phía đông đang chờ cháu đấy.']);
  }
  farmerTalk() {
    const lv = LEVELS[G.level % LEVELS.length];
    const tip = Phaser.Utils.Array.GetRandom(lv.tips);
    const g = Phaser.Utils.Array.GetRandom(lv.grammar);
    const sentence = g[0].replace('___', g[1][g[2]]);
    this.openDialog('Bà làm vườn', [
      'Ồ, chàng phiêu lưu! Bà có mẹo ngữ pháp hay lắm:',
      tip,
      { text: `Ví dụ: "${sentence}"`, say: sentence },
      `Boss ở cuối con đường phía đông. Hạ hết ${this.monsters.length} con quái nhỏ thì nó mới chịu ra mặt.`,
    ]);
  }

  say(t) { this.msg.setText(t).setAlpha(1); this.tweens.killTweensOf(this.msg); this.tweens.add({ targets: this.msg, alpha: 0, delay: 4000, duration: 800 }); }
  refreshHud() {
    const lv = LEVELS[G.level % LEVELS.length];
    this.hudText.setText(`Màn ${G.level + 1} · ${lv.name}    Lv ${G.plvl}    HP ${'♥'.repeat(Math.max(0, G.hp))}${'♡'.repeat(Math.max(0, maxHp() - G.hp))}    XP ${G.xp}/${xpNeed()}    Quái còn: ${this.monsters.length}`);
  }

  wander() {
    for (const m of this.monsters) {
      if (Math.random() < 0.35) continue;
      const nx = m.nx + (Math.random() * 2 - 1) * 16, ny = m.ny + (Math.random() * 2 - 1) * 12;
      if (Math.hypot(nx - m.hx, ny - m.hy) > 50 || this.solid(nx, ny) || this.solid(nx - 5, ny) || this.solid(nx + 5, ny)) continue;
      m.nx = nx; m.ny = ny; m.setFlipX(nx < m.x / S);
      this.tweens.add({ targets: m, x: nx * S, y: ny * S, duration: 700, onUpdate: () => m.setDepth(m.y) });
    }
  }
  canStand(x, y) {
    return !(this.solid(x - 5, y - 4) || this.solid(x + 5, y - 4) || this.solid(x - 5, y) || this.solid(x + 5, y));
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
      this.bubble.setPosition(near.nx * S, (near.ny - 32) * S);
      if (Phaser.Input.Keyboard.JustDown(k.SPACE) || Phaser.Input.Keyboard.JustDown(k.E)) {
        near.setFrame(idle({ d: 'u', u: 'd', l: 'r', r: 'l' }[this.face]));
        return near.talk();
      }
    }

    let vx = 0, vy = 0;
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
      const sp = 72 * dt / 1000 / len;
      const nx = this.px + vx * sp, ny = this.py + vy * sp;
      if (this.canStand(nx, this.py)) this.px = nx;
      if (this.canStand(this.px, ny)) this.py = ny;
      this.face = Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? 'l' : 'r') : (vy < 0 ? 'u' : 'd');
      this.player.play('player-walk-' + this.face, true);
    } else { this.player.anims.stop(); this.player.setFrame(idle(this.face)); }
    this.player.setPosition(Math.round(this.px * S), Math.round(this.py * S)).setDepth(this.py * S + 1);

    for (const m of this.monsters) if (Math.hypot(m.x / S - this.px, m.y / S - this.py) < 12) return this.fight(m, false);
    if (Math.hypot(this.boss.nx - this.px, this.boss.ny - this.py) < 24) {
      if (this.monsters.length) {
        if (!this.warned) { this.warned = true; this.say(`BOSS chưa chịu đấu! Hạ nốt ${this.monsters.length} quái nhỏ đã.`); this.time.delayedCall(2500, () => (this.warned = false)); }
        this.px -= 14;
      } else this.fight(this.boss, true);
    }
  }
  fight(mon, isBoss) {
    this.busy = true; this.target = null; this.cur = mon;
    this.player.anims.stop();
    this.cameras.main.flash(250, 255, 255, 255);
    this.time.delayedCall(260, () => { this.scene.pause(); this.scene.launch('Battle', { isBoss, level: G.level }); });
  }
  afterBattle(res) {
    this.busy = false;
    if (res === 'win') {
      if (this.cur === this.boss) return this.nextLevel();
      this.monsters = this.monsters.filter(m => m !== this.cur); this.cur.destroy();
      this.say(this.monsters.length ? 'Hạ được 1 quái! Tiếp tục nào.' : 'Hết quái nhỏ — BOSS đang chờ ở cuối đường phía đông!');
    } else if (res === 'lose') {
      G.hp = maxHp(); this.px = 150; this.py = 236;
      this.say('Em ngất rồi... nhưng đã hồi đầy HP. Hỏi Thầy Từ Vựng ôn từ rồi thử lại!');
    }
    this.refreshHud(); save();
  }
  nextLevel() {
    this.busy = true;
    const last = G.level + 1 >= LEVELS.length;
    const ov = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.75).setDepth(300000).setScrollFactor(0);
    this.add.text(W / 2, 220, last ? 'HOÀN THÀNH TẤT CẢ CÁC MÀN!' : 'QUA MÀN!', { fontFamily: FONT, fontSize: '54px', fontStyle: 'bold', color: '#f4d03f', stroke: '#000', strokeThickness: 8 }).setOrigin(0.5).setDepth(300001).setScrollFactor(0);
    const total = G.right + G.wrong;
    this.add.text(W / 2, 330, `Đúng ${G.right}/${total} câu (${total ? Math.round(G.right * 100 / total) : 0}%)\nNhấn Enter hoặc chạm để tiếp tục`, { fontFamily: FONT, fontSize: '26px', color: '#fff', align: 'center' }).setOrigin(0.5).setDepth(300001).setScrollFactor(0);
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
    this.add.image(0, 0, 'battlebg').setOrigin(0).setScale(S);
    if (this.d.isBoss) this.add.rectangle(W / 2, 165, W, 330, 0x5a1030, 0.35);
    this.add.rectangle(W / 2, 330, W, H - 330, 0x1b1b2f).setOrigin(0.5, 0);
    this.add.rectangle(W / 2, 330, W, 6, 0xffffff).setOrigin(0.5, 0);
    if (this.d.isBoss) this.mon = this.add.sprite(W / 2 + 40, 300, 'skeleton', idle('d')).setScale(4.5).setOrigin(0.5, 62 / 64);
    else {
      this.mon = this.add.image(W / 2, 285, 'mon_' + lv.monster).setScale(9).setOrigin(0.5, 0.9);
      this.tweens.add({ targets: this.mon, scaleY: this.mon.scaleY * 0.9, yoyo: true, repeat: -1, duration: 600 });
    }
    this.monX = this.mon.x;
    this.hero = this.add.sprite(150, 345, 'player', idle('u')).setScale(4).setOrigin(0.5, 62 / 64);
    this.add.image(W - 70, 250, swordKey()).setDisplaySize(84, 84);
    this.add.text(W - 16, 270, weapon()[1], { fontFamily: FONT, fontSize: '16px', color: '#fff', stroke: '#000', strokeThickness: 4 }).setOrigin(1, 0);
    this.add.text(W / 2, 22, this.d.isBoss ? 'BOSS SKELETON' : lv.monster.toUpperCase(), { fontFamily: FONT, fontSize: '24px', fontStyle: 'bold', color: '#fff', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5);
    this.add.rectangle(W / 2, 56, 304, 22, 0x000000).setStrokeStyle(3, 0xffffff);
    this.hpBar = this.add.rectangle(W / 2 - 150, 56, 300, 16, 0xd9453d).setOrigin(0, 0.5);
    this.me = this.add.text(230, 296, '', { fontFamily: FONT, fontSize: '22px', fontStyle: 'bold', color: '#fff', stroke: '#000', strokeThickness: 4 });
    this.add.text(W - 16, 296, `Lv ${G.plvl}  Sát thương ${this.dmg()}`, { fontFamily: FONT, fontSize: '20px', color: '#f4d03f', stroke: '#000', strokeThickness: 4 }).setOrigin(1, 0);
    this.prompt = this.add.text(W / 2, 360, '', { fontFamily: FONT, fontSize: '30px', fontStyle: 'bold', color: '#fff', align: 'center', wordWrap: { width: 860 } }).setOrigin(0.5, 0);
    this.sub = this.add.text(W / 2, 425, '', { fontFamily: FONT, fontSize: '22px', color: '#9aa5b1', align: 'center' }).setOrigin(0.5, 0);
    this.fb = this.add.text(W / 2, 610, '', { fontFamily: FONT, fontSize: '26px', fontStyle: 'bold', color: '#fff', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5);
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
    const pool = [];
    for (let i = 0; i <= Math.min(this.d.level, LEVELS.length - 1); i++) {
      LEVELS[i].words.forEach(w => { let wt = i === this.d.level ? 3 : 1; wt += (G.weak[w[0]] || 0) * 3; for (let k = 0; k < wt; k++) pool.push(w); });
    }
    return pool[(Math.random() * pool.length) | 0];
  }
  allWords() { return LEVELS.slice(0, this.d.level + 1).flatMap(l => l.words); }
  distract(list, correct, n) { return Phaser.Utils.Array.Shuffle(list.filter(x => x !== correct)).slice(0, n); }
  next() {
    this.locked = false; this.typed = ''; this.fb.setText('');
    this.btns.forEach(b => b.destroy()); this.btns = [];
    const roll = Math.random();
    if (roll < 0.28) {
      const w = this.pickWord(), opts = Phaser.Utils.Array.Shuffle([w, ...this.distract(this.allWords(), w, 3)]);
      this.q = { kind: 'choice', word: w[0], text: `"${w[0]}" nghĩa là gì?`, sub: 'Chọn nghĩa tiếng Việt đúng', opts: opts.map(o => o[1]), ans: opts.indexOf(w), say: w[0], key: w[0] };
      speak(w[0]);
    } else if (roll < 0.52) {
      const w = this.pickWord(), opts = Phaser.Utils.Array.Shuffle([w, ...this.distract(this.allWords(), w, 3)]);
      this.q = { kind: 'choice', word: w[0], text: `"${w[1]}" tiếng Anh là gì?`, sub: 'Chọn từ tiếng Anh đúng', opts: opts.map(o => o[0]), ans: opts.indexOf(w), say: w[0], key: w[0] };
    } else if (roll < 0.78) {
      const w = this.pickWord();
      this.q = { kind: 'spell', word: w[0], text: `Gõ từ tiếng Anh: "${w[1]}"`, sub: `Gợi ý: ${w[0][0]}${w[0].slice(1).replace(/[^ ]/g, ' _').trim()}   (${w[0].replace(' ', '').length} chữ cái)   Enter để đánh`, say: w[0], key: w[0] };
    } else {
      const g = Phaser.Utils.Array.GetRandom(this.lv.grammar);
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
        this.btns.push(r, tx);
      });
    } else {
      this.box = this.add.rectangle(W / 2, 510, 560, 70, 0x000000).setStrokeStyle(4, 0xf4d03f);
      this.boxT = this.add.text(W / 2, 510, '|', { fontFamily: 'monospace', fontSize: '38px', fontStyle: 'bold', color: '#f4d03f' }).setOrigin(0.5);
      this.add.text(W / 2, 562, 'Điện thoại: chạm vào ô để hiện bàn phím', { fontFamily: FONT, fontSize: '16px', color: '#9aa5b1' }).setOrigin(0.5).setName('hint');
      this.btns.push(this.box, this.boxT, this.children.getByName('hint'));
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
    if (this.locked || (this.inputEl && document.activeElement === this.inputEl)) return;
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
    const q = this.q;
    const ok = q.kind === 'choice' ? i === q.ans : this.typed.trim().toLowerCase() === q.word.toLowerCase();
    if (ok) {
      G.right++; if (G.weak[q.key]) G.weak[q.key] = Math.max(0, G.weak[q.key] - 1);
      this.mhp -= this.dmg(); this.hud();
      this.fb.setText(`✔ Chính xác! -${this.dmg()}`).setColor('#7CFC7C');
      this.hero.play('player-slash-u').once('animationcomplete', () => this.hero.setFrame(idle('u')));
      const sw = this.add.image(this.hero.x + 30, this.hero.y - 120, swordKey()).setDisplaySize(70, 70);
      this.tweens.add({ targets: sw, x: this.monX, y: this.mon.y - 90, angle: 540, duration: 320, onComplete: () => sw.destroy() });
      this.tweens.add({ targets: this.mon, x: this.monX + 18, yoyo: true, repeat: 3, duration: 50, delay: 300 });
      this.mon.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      this.time.delayedCall(180, () => { this.mon.clearTint(); this.mon.setTintMode(Phaser.TintModes.MULTIPLY); });
    } else {
      G.wrong++; G.weak[q.key] = (G.weak[q.key] || 0) + 1; G.hp--; this.hud();
      const right = q.kind === 'choice' ? q.opts[q.ans] : q.word;
      this.fb.setText(`✘ Sai rồi! Đáp án: ${right}`).setColor('#ff7b7b');
      if (this.d.isBoss) this.mon.play('skeleton-slash-d').once('animationcomplete', () => this.mon.setFrame(idle('d')));
      else this.tweens.add({ targets: this.mon, y: this.mon.y + 20, yoyo: true, duration: 100 });
      this.hero.setTint(0xff6060); this.time.delayedCall(300, () => this.hero.clearTint());
      this.cameras.main.shake(250, 0.012);
    }
    speak(q.say);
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
    let t = res === 'win' ? `Thắng! +${xp} XP` : 'Em đã ngã xuống...';
    if (res === 'win') {
      G.xp += xp;
      while (G.xp >= xpNeed()) {
        G.xp -= xpNeed(); G.plvl++; G.hp = maxHp();
        const w = weapon(); t += `\nLên cấp ${G.plvl}! Vũ khí mới: ${w[1]} (${w[2]})`;
        this.time.delayedCall(500, () => speak(w[1]));
      }
      G.hp = Math.min(maxHp(), G.hp + 1);
      this.tweens.add({ targets: this.mon, alpha: 0, scaleX: 0, duration: 400 });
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

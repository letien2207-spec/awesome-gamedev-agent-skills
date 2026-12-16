/* Pixel art vẽ bằng code (không cần file ảnh). Mọi hàm trả về <canvas> ở độ phân giải gốc;
   game phóng to x3 với lọc NEAREST để giữ nét pixel. */
const ART = (() => {
  const C = {
    outline: '#1c2a1a',
    leaf: ['#1f4a2a', '#2d6a33', '#43913b', '#69b944', '#a3d95a'],
    autumn: ['#5c2f16', '#8f4a1c', '#c4742a', '#e9a43e', '#f7d474'],
    olive: ['#2d4a1e', '#4a6e26', '#6f9632', '#9cbd45', '#cfe070'],
    pine: ['#153b31', '#21553e', '#337852', '#4c9c64', '#7cc47c'],
    trunk: ['#352012', '#57361d', '#7c512c', '#a0703f'],
    grass: ['#3a7b2d', '#489234', '#58a63b', '#6dba46', '#8ccf55'],
    thatch: ['#4c2d16', '#774a23', '#a26a32', '#cc984e', '#ecc77d'],
    shingle: ['#3e2617', '#65402a', '#8d5c39', '#b27a4c'],
    wall: ['#cbb995', '#e9dcbd', '#fbf3dd'],
    timber: ['#3f2817', '#5e3c22'],
    stone: ['#4f545a', '#767c82', '#9ea4a8', '#c6cac9', '#e2e4e0'],
    dirt: ['#76492a', '#946338', '#b17f4a', '#cc9e63', '#e2bd82'],
    water: ['#24578f', '#2f73b8', '#4793d8', '#7cc0f0', '#d0f0ff'],
    cabbage: ['#173f43', '#22625f', '#35887c', '#5bb59d', '#a5e3c6'],
    plum: ['#2f1a45', '#4d2c6e', '#6e4499', '#9a6cc4', '#c9a6ea'],
  };

  function cv(w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; return [c, x];
  }
  const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  const dith = (x, y) => BAYER[y & 3][x & 3] / 16 - 0.5;
  function hash(x, y, s = 0) {
    let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function vnoise(x, y, sc, s) {
    const fx = x / sc, fy = y / sc, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
    const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }
  const pick = (pal, v) => pal[Math.max(0, Math.min(pal.length - 1, Math.floor(v * pal.length)))];
  const P = (x, col, X, Y, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(X, Y, w, h); };

  // Khối cầu có đổ bóng (ánh sáng từ trên-trái), mép lởm chởm như tán lá
  function blob(x, cx, cy, r, pal, seed, bump = 0.35, bias = 0) {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const d = Math.hypot(i, j);
      if (d > r + 0.3) continue;
      if (d > r - 1.6 && hash(cx + i, cy + j, seed) < bump) continue;
      const lit = (-(i * 0.55 + j * 0.85) / r) * 0.5 + 0.5;
      const n = vnoise(cx + i, cy + j, 2.5, seed) * 0.35;
      const v = lit * 0.8 + n - 0.12 + dith(cx + i, cy + j) * 0.28 - (d / r) * 0.12 + bias;
      P(x, pick(pal, v), cx + i, cy + j);
    }
  }
  // Viền tối 1px quanh mọi pixel đặc
  function outline(x, w, h, col = C.outline) {
    const a = x.getImageData(0, 0, w, h).data, out = [];
    for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) {
      if (a[(y * w + X) * 4 + 3]) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = X + dx, yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < w && yy < h && a[(yy * w + xx) * 4 + 3] > 200) { out.push(X, y); break; }
      }
    }
    x.fillStyle = col;
    for (let i = 0; i < out.length; i += 2) x.fillRect(out[i], out[i + 1], 1, 1);
  }
  function shadow(x, cx, cy, rx, ry) {
    x.save(); x.globalCompositeOperation = 'destination-over'; x.fillStyle = 'rgba(16,40,20,0.38)';
    for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++)
      if ((i * i) / (rx * rx) + (j * j) / (ry * ry) <= 1) x.fillRect(cx + i, cy + j, 1, 1);
    x.restore();
  }
  function trunk(x, X, Y, w, h, seed) {
    for (let j = 0; j < h; j++) {
      const flare = j > h - 4 ? (j - (h - 4)) : 0;
      for (let i = -flare; i < w + flare; i++) {
        const t = (i + flare) / (w + flare * 2);
        let v = t < 0.2 ? 0.1 : t < 0.55 ? 0.45 : t < 0.8 ? 0.75 : 0.3;
        if (hash(X + i, Y + j, seed) < 0.15) v -= 0.3;
        P(x, pick(C.trunk, v), X + i, Y + j);
      }
    }
  }

  // ---- Cây lá rộng 48x64 ----
  function tree(pal = C.leaf, seed = 1) {
    const [c, x] = cv(48, 64);
    trunk(x, 20, 38, 8, 22, seed);
    const r = (k) => (hash(k, seed, 99) - 0.5) * 4 | 0;
    const blobs = [
      [24 + r(1), 33, 13, -0.12], [11 + r(2), 28, 10, -0.08], [37 + r(3), 28, 10, -0.08],
      [16 + r(4), 17 + r(5), 11, 0], [32 + r(6), 16 + r(7), 11, 0], [24, 22, 12, 0.02],
      [24 + r(8), 8, 8, 0.08],
    ];
    blobs.forEach(([bx, by, br, bias], k) => blob(x, bx, by, br, pal, seed * 10 + k, 0.35, bias));
    // vài chùm lá sáng nổi lên
    for (let k = 0; k < 5; k++) {
      const bx = 10 + (hash(k, seed, 5) * 28 | 0), by = 6 + (hash(k, seed, 6) * 24 | 0);
      blob(x, bx, by, 3, pal, seed * 7 + k, 0.2, 0.25);
    }
    outline(x, 48, 64); shadow(x, 24, 60, 15, 4);
    return c;
  }

  // ---- Cây thông 32x56 ----
  function pine(seed = 1) {
    const [c, x] = cv(32, 56);
    trunk(x, 13, 44, 6, 9, seed);
    for (let k = 0; k < 5; k++) {
      const top = 3 + k * 8, hgt = 14, half = 5 + k * 2.6;
      for (let j = 0; j < hgt; j++) {
        const hw = Math.round((j / hgt) * half) + 1;
        for (let i = -hw; i <= hw; i++) {
          if (j === hgt - 1 && hash(i, k, seed) < 0.4) continue;
          const t = (i + hw) / (2 * hw);
          const v = 0.95 - t * 0.75 - (j / hgt) * 0.15 + dith(16 + i, top + j) * 0.3 + (hash(16 + i, top + j, seed) - 0.5) * 0.2;
          P(x, pick(C.pine, v), 16 + i, top + j);
        }
      }
    }
    outline(x, 32, 56); shadow(x, 16, 53, 10, 3);
    return c;
  }

  function bush(pal = C.leaf, seed = 1) {
    const [c, x] = cv(26, 20);
    blob(x, 8, 12, 6, pal, seed, 0.3, -0.05); blob(x, 18, 12, 6, pal, seed + 1, 0.3, -0.05); blob(x, 13, 8, 6, pal, seed + 2, 0.3, 0.08);
    if (hash(seed, 3) < 0.5) for (let k = 0; k < 4; k++) P(x, k % 2 ? '#f26b6b' : '#fff1a8', 6 + (hash(k, seed) * 14 | 0), 6 + (hash(seed, k) * 8 | 0));
    outline(x, 26, 20); shadow(x, 13, 18, 11, 2);
    return c;
  }
  function rock(seed = 1) {
    const [c, x] = cv(16, 13);
    blob(x, 8, 7, 5, C.stone, seed, 0.15, 0.05); blob(x, 5, 9, 3, C.stone, seed + 1, 0.1, 0);
    outline(x, 16, 13); shadow(x, 8, 11, 7, 2);
    return c;
  }
  function crop(pal, seed = 1) {
    const [c, x] = cv(12, 12);
    blob(x, 6, 6, 4, pal, seed, 0.25, 0.05);
    P(x, pal[4], 5, 4); P(x, pal[4], 6, 5);
    outline(x, 12, 12); shadow(x, 6, 10, 5, 1);
    return c;
  }

  // ---- Nhà mái tranh 80x88 ----
  function house(seed = 1) {
    const [c, x] = cv(80, 88);
    // ống khói (sau mái)
    for (let j = 0; j < 20; j++) for (let i = 0; i < 9; i++) P(x, pick(C.stone, (i < 2 ? 0.25 : i > 6 ? 0.3 : 0.6) + (hash(i, j >> 1, 3) - 0.5) * 0.3), 56 + i, 2 + j);
    P(x, C.stone[0], 55, 1, 11, 2);
    // tường
    for (let j = 50; j < 84; j++) for (let i = 8; i < 72; i++) {
      let v = 0.62 + dith(i, j) * 0.15 + (hash(i, j, 4) - 0.5) * 0.12;
      if (j < 54) v -= 0.5; // bóng dưới mái
      P(x, pick(C.wall, v), i, j);
    }
    // nền đá
    for (let j = 78; j < 84; j++) for (let i = 6; i < 74; i++) {
      const cell = ((i + (j > 80 ? 3 : 0)) / 6 | 0);
      const edge = (i + (j > 80 ? 3 : 0)) % 6 === 0 || j === 80;
      P(x, edge ? C.stone[0] : pick(C.stone, 0.45 + hash(cell, j > 80, 5) * 0.35), i, j);
    }
    // khung gỗ
    for (const bx of [8, 26, 52, 70]) for (let j = 54; j < 78; j++) { P(x, C.timber[0], bx, j); P(x, C.timber[1], bx + 1, j); }
    for (let i = 8; i < 72; i++) { P(x, C.timber[0], i, 66); P(x, C.timber[1], i, 65); }
    // cửa sổ
    for (const wx of [13, 57]) {
      P(x, C.timber[0], wx - 1, 55, 12, 12); P(x, '#f3ead6', wx, 56, 10, 10);
      P(x, '#2f5f92', wx + 1, 57, 8, 8); P(x, '#4f88c0', wx + 1, 57, 3, 3); P(x, '#a8d6f5', wx + 2, 58, 1, 1);
      P(x, '#f3ead6', wx + 4, 57, 1, 8); P(x, '#f3ead6', wx + 1, 60, 8, 1);
      P(x, '#7a4a2a', wx - 1, 67, 12, 2); // bậu cửa
      for (let k = 0; k < 5; k++) P(x, k % 2 ? '#f26b6b' : '#ffd25c', wx + k * 2, 66);
    }
    // cửa
    P(x, C.timber[0], 34, 61, 12, 19);
    for (let j = 62; j < 80; j++) for (let i = 35; i < 45; i++) P(x, (i - 35) % 3 === 0 ? '#5a361d' : (i < 38 ? '#9c6438' : '#80502c'), i, j);
    P(x, '#f4d03f', 43, 71); P(x, C.stone[2], 32, 80, 16, 3); P(x, C.stone[3], 32, 80, 16, 1);
    // mái tranh (hình thang)
    for (let j = 10; j < 54; j++) {
      const t = (j - 10) / 44, l = Math.round(22 - t * 22), r = Math.round(58 + t * 22);
      for (let i = l; i < r; i++) {
        const row = (j - 10) % 6, band = (j - 10) / 6 | 0;
        let v = row === 5 ? 0.18 : row === 0 ? 0.72 : 0.5;
        const h = hash(i >> 1, band, 7 + seed);
        if (h < 0.18) v -= 0.18; else if (h > 0.85) v += 0.18;
        v += (1 - (i - l) / (r - l)) * 0.12 - 0.06 + dith(i, j) * 0.12;
        if (j < 13) v = 0.1 + hash(i, j, 8) * 0.25; // nóc
        if (j > 51) v = 0.08;                       // mép mái
        P(x, pick(C.thatch, v), i, j);
      }
    }
    outline(x, 80, 88);
    return c;
  }

  // ---- Cối xay gió: thân 48x104 + cánh 88x88 ----
  function windmillBody() {
    const [c, x] = cv(48, 104);
    for (let j = 30; j < 102; j++) {
      const t = (j - 30) / 72, l = Math.round(13 - t * 7), r = Math.round(35 + t * 7);
      for (let i = l; i < r; i++) {
        const u = (i - l) / (r - l);
        let v = u < 0.15 ? 0.85 : u < 0.6 ? 0.7 : u < 0.85 ? 0.45 : 0.25;
        if ((j - 30) % 5 === 0) v -= 0.25;
        v += (hash(i >> 2, (j - 30) / 5 | 0, 11) - 0.5) * 0.15;
        P(x, pick(C.wall, v * 0.9 + 0.1), i, j);
      }
    }
    for (let j = 92; j < 102; j++) for (let i = 4; i < 44; i++) if (i >= Math.round(13 - ((j - 30) / 72) * 7) - 1 && i < Math.round(35 + ((j - 30) / 72) * 7) + 1)
      P(x, (i + (j > 96 ? 3 : 0)) % 6 === 0 || j === 96 ? C.stone[0] : pick(C.stone, 0.45 + hash((i + (j > 96 ? 3 : 0)) / 6 | 0, j > 96, 12) * 0.35), i, j);
    // cửa vòm + cửa sổ
    for (let j = 80; j < 96; j++) for (let i = 19; i < 29; i++) { if (j < 83 && (i < 20 + (83 - j) || i > 27 - (83 - j))) continue; P(x, (i - 19) % 3 === 0 ? '#4d2e18' : '#8a5530', i, j); }
    P(x, '#2f5f92', 21, 52, 6, 8); P(x, '#f3ead6', 23, 52, 1, 8); P(x, '#4f88c0', 21, 52, 2, 2);
    P(x, '#2f5f92', 22, 66, 4, 6);
    // mái nón
    for (let j = 6; j < 36; j++) {
      const hw = Math.round(2 + (j - 6) * 0.48);
      for (let i = -hw; i <= hw; i++) {
        const u = (i + hw) / (2 * hw + 1);
        let v = 0.85 - u * 0.7 + ((j % 4 === 0) ? -0.3 : 0) + dith(24 + i, j) * 0.15;
        if (j > 33) v = 0.05;
        P(x, pick(C.shingle, v), 24 + i, j);
      }
    }
    P(x, C.shingle[0], 23, 2, 2, 4);
    outline(x, 48, 104);
    return c;
  }
  function windmillBlades() {
    const [c, x] = cv(88, 88), o = 44;
    const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    for (const [dx, dy] of dirs) {
      const px = -dy, py = dx;
      for (let r = 0; r < 42; r++) { P(x, '#5e3c22', o + dx * r, o + dy * r); P(x, '#7c512c', o + dx * r + px, o + dy * r + py); }
      for (let r = 9; r < 41; r++) for (let k = 2; k < 11; k++) {
        const lattice = r % 6 === 3 || k === 2 || k === 10 || r === 9 || r === 40;
        P(x, lattice ? '#6b4426' : (k < 6 ? '#f4ead2' : '#d9cbab'), o + dx * r + px * k, o + dy * r + py * k);
      }
    }
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j <= 10) P(x, i + j < 0 ? '#8d5c39' : '#4c2f1b', o + i, o + j);
    outline(x, 88, 88);
    return c;
  }

  function fence(vertical = false) {
    const [c, x] = cv(16, 16);
    const wood = (X, Y, w, h) => { P(x, '#5e3c22', X, Y, w, h); P(x, '#a0703f', X, Y, w, 1); P(x, '#8a5a33', X, Y + 1, Math.max(1, w - 1), Math.max(0, h - 2)); };
    if (!vertical) { wood(0, 6, 16, 3); wood(0, 11, 16, 2); wood(2, 4, 3, 11); wood(11, 4, 3, 11); }
    else { wood(6, 0, 4, 16); wood(5, 3, 6, 3); }
    outline(x, 16, 16);
    return c;
  }
  function well() {
    const [c, x] = cv(30, 26);
    for (let j = -8; j <= 8; j++) for (let i = -13; i <= 13; i++) {
      const e = (i * i) / 169 + (j * j) / 64;
      if (e > 1) continue;
      if (e < 0.55) P(x, pick(C.water, 0.45 + dith(i, j) * 0.3 + (j < -2 ? 0.25 : 0)), 15 + i, 10 + j);
      else P(x, pick(C.stone, 0.4 + (j < 0 ? 0.3 : 0) + hash(Math.atan2(j, i) * 4 | 0, 0, 13) * 0.3), 15 + i, 10 + j);
    }
    for (let j = 10; j < 22; j++) for (let i = 2; i < 29; i++) {
      const cell = ((i + ((j / 4 | 0) % 2) * 3) / 6) | 0;
      const edge = (i + ((j / 4 | 0) % 2) * 3) % 6 === 0 || j % 4 === 0;
      if (j < 10 + Math.sqrt(Math.max(0, 1 - ((i - 15) * (i - 15)) / 169)) * 8) continue;
      P(x, edge ? C.stone[0] : pick(C.stone, 0.4 + hash(cell, j / 4 | 0, 14) * 0.4), i, j);
    }
    outline(x, 30, 26); shadow(x, 15, 22, 14, 3);
    return c;
  }

  // ---- Nhân vật chibi 16x24, 4 hướng x 3 khung (đứng, bước 1, bước 2) ----
  const DOWN = [
    '................', '.....KKKKKK.....', '....KHHhhHHK....', '...KHHhhHHHHK...',
    '...KHHHHHHHHK...', '..KHHHHHHHHHHK..', '..KHSSHHHHSSHK..', '..KHSSSSSSSSHK..',
    '..KSSESSSSESSK..', '..KSSESSSSESSK..', '..KSrSSSSSSrSK..', '...KSSSssSSSK...',
    '....KKSSSSKK....', '...KCCCCCCCCK...', '..KCCCCCCCCCCK..', '..KSCCCCCCCCSK..',
    '..KScCCCCCCcSK..', '...KccccccccK...', '...KPPPPPPPPK...', '...KPPPpPPPPK...',
  ];
  const UP = DOWN.slice(0, 6).concat([
    '..KHHHHHHHHHHK..', '..KHHHHHHHHHHK..', '..KHHHHhHHHHHK..', '..KHHHHHHHHHHK..',
    '..KSHHHHHHHHSK..', '...KSHHHHHHSK...',
  ], DOWN.slice(12));
  const SIDE = [
    '................', '....KKKKKK......', '...KHHhhHHK.....', '..KHHhhHHHHK....',
    '..KHHHHHHHHHK...', '..KHHHHHHHHHHK..', '..KHHHHHHSSSHK..', '..KHHHHSSSSSSK..',
    '..KHHHSSSSSESK..', '..KHHHSSSSSESK..', '..KHHSSSSSSrSK..', '...KHSSSSSSSK...',
    '....KKSSSSKK....', '....KCCCCCCK....', '...KCCCCCCCCK...', '...KCCSSCCCCK...',
    '...KCcSScCCCK...', '...KccccccccK...', '....KPPPPPPK....', '....KPPPPPPK....',
  ];
  const LEGS_F = [
    ['...KPPK..KPPK...', '...KPPK..KPPK...', '...KBBK..KBBK...', '...KKKK..KKKK...'],
    ['...KPPK..KPPK...', '...KPPK..KBBK...', '...KBBK..KKKK...', '...KKKK.........'],
    ['...KPPK..KPPK...', '...KBBK..KPPK...', '...KKKK..KBBK...', '.........KKKK...'],
  ];
  const LEGS_S = [
    ['....KPPKPPK.....', '....KPPKPPK.....', '....KBBKBBK.....', '....KKKKKKK.....'],
    ['...KPPK.KPPK....', '..KPPK...KPPK...', '..KBBK...KBBK...', '..KKKK...KKKK...'],
    ['....KPPKPPK.....', '....KPPPPPK.....', '....KBBBBBK.....', '....KKKKKKK.....'],
  ];
  const HATS = {
    straw: {
      f: ['................', '......KKKK......', '.....KTTTTK.....', '....KTTTTTTK....', '..KKKttttttKKK..', '.KTTTTTTTTTTTTK.', '..KKKKKKKKKKKK..'],
      s: ['................', '.....KKKK.......', '....KTTTTK......', '...KTTTTTTK.....', '..KKttttttKKK...', '.KTTTTTTTTTTTTK.', '..KKKKKKKKKKKK..'],
    },
    wizard: {
      f: ['.......KK.......', '......KTTK......', '.....KTTyTK.....', '....KTTTTTTK....', '...KTTTTTTTTK...', '..KKttttttttKK..', '.KTTTTTTTTTTTTK.'],
      s: ['........KK......', '.......KTTK.....', '......KTTTK.....', '.....KTTyTTK....', '...KTTTTTTTTK...', '..KKttttttttKK..', '.KTTTTTTTTTTTTK.'],
    },
    cap: {
      f: ['................', '.....KKKKKK.....', '....KTTTTTTK....', '...KTTTwwTTTK...', '...KTTTTTTTTK...', '..KttttttttttK..', '..KHKKKKKKKKHK..'],
      s: ['................', '....KKKKKK......', '...KTTTTTTK.....', '..KTTTTwwTTK....', '..KTTTTTTTTTK...', '..KHttttttttttK.', '..KHKKKKKKKKKK..'],
    },
  };
  const BEARD_F = { 10: '..KSWWSSSSWWSK..', 11: '...KWWWWWWWWK...', 12: '....KWWWWWWK....', 13: '...KCKWWWWKCK...', 14: '..KCCCKWWKCCCK..' };
  const BEARD_S = { 10: '..KHHSSSSWWWSK..', 11: '...KHSSWWWWWK...', 12: '....KKWWWWWK....', 13: '....KCCWWWKK....' };

  function character(st) {
    const [c, x] = cv(48, 96);
    const map = {
      K: st.outline || '#2a1d1a', H: st.hair, h: st.hairL || st.hair, S: st.skin || '#f5cfa6', s: '#d9a57c',
      E: '#2a1d1a', r: '#ee9a8c', C: st.shirt, c: st.shirtD, P: st.pants, p: st.pantsD || st.pants,
      B: st.shoes || '#3b2a20', T: st.hatC, t: st.hatD, y: '#f4d03f', w: '#ffffff', W: '#f1f1f4',
    };
    ['down', 'left', 'right', 'up'].forEach((d, row) => {
      for (let f = 0; f < 3; f++) {
        const front = d === 'down' || d === 'up';
        let rows = (d === 'down' ? DOWN : d === 'up' ? UP : SIDE).slice();
        if (st.hat) { const hat = HATS[st.hat][front ? 'f' : 's']; for (let i = 0; i < 7; i++) rows[i] = hat[i]; }
        if (st.beard && d !== 'up') { const b = front ? BEARD_F : BEARD_S; for (const k in b) rows[k] = b[k]; }
        rows = rows.concat((front ? LEGS_F : LEGS_S)[f]);
        const bob = f === 0 ? 0 : 0;
        rows.forEach((line, j) => {
          for (let i = 0; i < 16; i++) {
            const ch = line[i]; if (!ch || ch === '.') continue;
            const X = d === 'left' ? 15 - i : i;
            P(x, map[ch] || '#f0f', f * 16 + X, row * 24 + j + bob);
          }
        });
      }
    });
    return c;
  }

  // ---- Quái 16x16 có đổ bóng ----
  const MON = {
    slime: { pal: ['#1d5a2a', '#2e8a3a', '#4cb04a', '#86d65e', '#d6f7a8'], rows: [
      '................', '................', '................', '......KKKK......',
      '....KKXXXXKK....', '...KXXXXXXXXK...', '..KXXXXXXXXXXK..', '..KXXXXXXXXXXK..',
      '..KXXXEXXEXXXK..', '..KXXXEXXEXXXK..', '..KXXXXXXXXXXK..', '..KXXXXMMXXXXK..',
      '...KXXXXXXXXK...', '....KKKKKKKK....', '................', '................'] },
    bat: { pal: ['#2a1640', '#4a2770', '#7040a0', '#9a6cc4', '#d2b2ef'], rows: [
      '................', '................', '.K............K.', '.KK....KK....KK.',
      '.KXK..KXXK..KXK.', '.KXXK.KXXK.KXXK.', '.KXXXKXXXXKXXXK.', '..KXXXXXXXXXXK..',
      '..KXXEXXXXEXXK..', '...KXXXXXXXXK...', '....KXXMMXXK....', '.....KK..KK.....',
      '................', '................', '................', '................'] },
    ghost: { pal: ['#6f7a96', '#a6b1c8', '#d3dbea', '#eef2fa', '#ffffff'], rows: [
      '................', '.....KKKKKK.....', '...KKXXXXXXKK...', '..KXXXXXXXXXXK..',
      '..KXXEEXXEEXXK..', '..KXXEEXXEEXXK..', '..KXXXXXXXXXXK..', '..KXXXXMMXXXXK..',
      '..KXXXXMMXXXXK..', '..KXXXXXXXXXXK..', '..KXXKXXXXKXXK..', '...KK.KXXK.KK...',
      '................', '................', '................', '................'] },
  };
  function monster(kind, boss) {
    const m = MON[kind], [c, x] = cv(16, 16);
    m.rows.forEach((line, j) => {
      for (let i = 0; i < 16; i++) {
        const ch = line[i]; if (ch === '.') continue;
        let col;
        if (ch === 'K') col = boss ? '#4a0f0f' : '#1b1b2f';
        else if (ch === 'E') col = boss ? '#ffef5a' : '#1b1b2f';
        else if (ch === 'M') col = '#1b1b2f';
        else { const v = (-(i - 8) * 0.5 - (j - 8) * 0.8) / 8 * 0.5 + 0.55 + dith(i, j) * 0.25; col = pick(m.pal, v); }
        P(x, col, i, j);
      }
    });
    if (boss) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(200,40,40,0.28)'; x.fillRect(0, 0, 16, 16); }
    return c;
  }
  function heart() {
    const [c, x] = cv(9, 8);
    ['.KK...KK.', 'KrrK.KrrK', 'KrwrKrrrK', 'KrrrrrrrK', '.KrrrrrK.', '..KrrrK..', '...KrK...', '....K....']
      .forEach((l, j) => [...l].forEach((ch, i) => ch !== '.' && P(x, { K: '#1b1b2f', r: '#e04848', w: '#fff' }[ch], i, j)));
    return c;
  }

  // ---- Mặt đất cả map (vẽ một lần) ----
  function distSeg(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
    const t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0;
    return Math.hypot(px - ax - t * dx, py - ay - t * dy);
  }
  function distLine(px, py, pts) {
    let m = 1e9;
    for (let k = 0; k < pts.length - 1; k++) m = Math.min(m, distSeg(px, py, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1]));
    return m;
  }
  // spec: { roads:[{pts,w}], cobbles:[{pts,w}], dirt:[[cx,cy,r]], ponds:[[cx,cy,rx,ry]], plots:[[x,y,w,h]], seed }
  function ground(w, h, spec) {
    const [c, x] = cv(w, h);
    const img = x.createImageData(w, h), d = img.data;
    const mask = new Uint8Array(w * h); // 0 cỏ, 1 đất, 2 đá lát, 3 nước, 4 ruộng
    const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
    const pals = {}; for (const k in C) if (Array.isArray(C[k])) pals[k] = C[k].map(hex);
    const pk = (pal, v) => pal[Math.max(0, Math.min(pal.length - 1, Math.floor(v * pal.length)))];
    const sd = spec.seed || 1;
    // khung bao của từng con đường để bỏ qua pixel ở xa (tính nhanh hơn)
    const bb = (pts, pad) => [Math.min(...pts.map(p => p[0])) - pad, Math.min(...pts.map(p => p[1])) - pad, Math.max(...pts.map(p => p[0])) + pad, Math.max(...pts.map(p => p[1])) + pad];
    const inBB = (b, X, y) => X >= b[0] && X <= b[2] && y >= b[1] && y <= b[3];
    spec.roads.forEach(r => (r.bb = bb(r.pts, r.w + 6))); spec.cobbles.forEach(r => (r.bb = bb(r.pts, r.w + 4)));
    for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) {
      let col, m = 0;
      const n1 = vnoise(X, y, 14, sd), n2 = vnoise(X, y, 5, sd + 1), dd = dith(X, y);
      col = pk(pals.grass, n1 * 0.55 + n2 * 0.35 + dd * 0.22 + 0.08);
      const wob = (vnoise(X, y, 6, sd + 2) - 0.5) * 5;
      for (const r of spec.roads) {
        if (!inBB(r.bb, X, y)) continue;
        const dist = distLine(X, y, r.pts) - r.w - wob;
        if (dist < 0) { m = 1; col = dist > -1.5 ? pals.dirt[0] : pk(pals.dirt, 0.25 + vnoise(X, y, 4, sd + 3) * 0.5 + dd * 0.3); }
        else if (dist < 1.5) col = pals.grass[0];
      }
      for (const [cx, cy, rr] of spec.dirt) {
        const dist = Math.hypot(X - cx, y - cy) - rr - wob * 1.6;
        if (dist < 0) { m = 1; col = dist > -1.5 ? pals.dirt[0] : pk(pals.dirt, 0.25 + vnoise(X, y, 4, sd + 3) * 0.5 + dd * 0.3); }
        else if (dist < 1.5 && !m) col = pals.grass[0];
      }
      for (const [px0, py0, pw, ph] of spec.plots) {
        if (X >= px0 && X < px0 + pw && y >= py0 && y < py0 + ph) {
          m = 4; const row = (y - py0) % 8;
          col = X === px0 || X === px0 + pw - 1 || y === py0 + ph - 1 ? pals.dirt[0] : row < 2 ? pals.dirt[0] : row < 4 ? pals.dirt[1] : pk(pals.dirt, 0.5 + dd * 0.3);
        }
      }
      for (const cb of spec.cobbles) {
        if (!inBB(cb.bb, X, y)) continue;
        const dist = distLine(X, y, cb.pts) - cb.w - wob * 0.4;
        if (dist < 0) {
          m = 2;
          const S = 5, gx = Math.floor(X / S), gy = Math.floor(y / S);
          let d1 = 1e9, d2 = 1e9, best = 0;
          for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
            const cx = (gx + ox) * S + hash(gx + ox, gy + oy, 21) * S, cy = (gy + oy) * S + hash(gx + ox, gy + oy, 22) * S;
            const dq = Math.hypot(X - cx, y - cy);
            if (dq < d1) { d2 = d1; d1 = dq; best = (gx + ox) * 7919 + (gy + oy); } else if (dq < d2) d2 = dq;
          }
          col = d2 - d1 < 1.1 || dist > -1 ? pals.stone[0] : pk(pals.stone, 0.35 + hash(best, 0, 23) * 0.45 + dd * 0.15);
        }
      }
      for (const [cx, cy, rx, ry] of spec.ponds) {
        const e = ((X - cx) * (X - cx)) / (rx * rx) + ((y - cy) * (y - cy)) / (ry * ry) + (vnoise(X, y, 5, sd + 4) - 0.5) * 0.25;
        if (e < 1) {
          m = 3;
          let v = 0.3 + (1 - e) * 0.25 + dd * 0.15;
          if (e > 0.82) v = 0.08; else if (y < cy - ry * 0.55) v += 0.15;
          if (hash(X >> 2, y, 25) < 0.06 && e < 0.7) v = 0.85;
          col = pk(pals.water, v);
        } else if (e < 1.25) { col = pk(pals.stone, 0.35 + hash(X >> 1, y >> 1, 26) * 0.45); }
      }
      mask[y * w + X] = m;
      const k = (y * w + X) * 4; d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    // bụi cỏ, hoa, sỏi
    const R = (k, s) => hash(k, s, sd + 30);
    for (let k = 0; k < w * h / 90; k++) {
      const X = R(k, 1) * w | 0, y = R(k, 2) * h | 0, m = mask[y * w + X];
      if (m === 0) {
        const t = R(k, 3);
        if (t < 0.75) { P(x, C.grass[4], X, y); P(x, C.grass[3], X - 1, y + 1); P(x, C.grass[3], X + 1, y + 1); P(x, C.grass[0], X, y + 2); }
        else if (t < 0.9) { const fc = ['#ffffff', '#ffe066', '#ff8fb1', '#9fd3ff'][R(k, 4) * 4 | 0]; P(x, fc, X, y); P(x, fc, X + 2, y + 1); P(x, '#f4a63a', X + 1, y); }
      } else if (m === 1 && R(k, 3) < 0.25) { P(x, C.dirt[4], X, y); P(x, C.dirt[0], X, y + 1); }
    }
    return { canvas: c, mask };
  }

  function battleBg(trees) {
    const [c, x] = cv(320, 110);
    for (let y = 0; y < 110; y++) for (let X = 0; X < 320; X++) P(x, pick(C.grass, 0.25 + vnoise(X, y, 10, 3) * 0.5 + dith(X, y) * 0.2 + y / 400), X, y);
    for (let k = 0; k < 14; k++) x.drawImage(trees[k % trees.length], -20 + k * 26, -26 + (k % 2) * 6);
    for (let k = 0; k < 13; k++) x.drawImage(trees[(k + 1) % trees.length], -8 + k * 27, -8 + (k % 3) * 3);
    for (let y = 0; y < 110; y++) for (let X = 0; X < 320; X++) {
      const e = ((X - 160) ** 2) / (70 * 70) + ((y - 92) ** 2) / (12 * 12);
      if (e < 1) P(x, e > 0.85 ? C.grass[0] : pick(C.grass, 0.45 + dith(X, y) * 0.2 - e * 0.2), X, y);
    }
    return c;
  }

  return { C, tree, pine, bush, rock, crop, house, windmillBody, windmillBlades, fence, well, character, monster, heart, ground, battleBg, hash };
})();

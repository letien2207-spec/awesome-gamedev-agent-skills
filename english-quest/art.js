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
    dark: ['#1e1630', '#2f2147', '#46315f', '#62457a', '#8a68a0'],
    wood: ['#3f2817', '#5e3c22', '#7c512c', '#a0703f', '#c08d55'],
    castle: ['#2c2b36', '#45434f', '#5f5c6a', '#7e7a88', '#a19cab'],
  };
  // bảng màu nền đất theo loại map
  const BASES = {
    grass: C.grass,
    rock: ['#5e5a48', '#746f5a', '#8a846c', '#a29b80', '#bbb497'],
    castle: ['#24222f', '#2e2b3c', '#383548', '#433f55', '#504b63'],
  };
  const DRY = ['#5a4a1e', '#7d6a2a', '#a8913c', '#cbb558', '#e6d98a'];
  const TALL = ['#1d4a22', '#2a6a2c', '#3f8f35', '#5fb043', '#94d65c'];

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

  // ---- Nhà 3/4 trực diện ----
  const ROOFS = {
    thatch: ['#4c2d16', '#774a23', '#a26a32', '#cc984e', '#ecc77d'],
    tile: ['#4e1a14', '#7d2a1f', '#a83f2b', '#cf5f43', '#ec8a66'],
    slate: ['#1d283a', '#2c3d5c', '#435a82', '#6680aa', '#9cb2d4'],
  };
  function shade(hexc, f) {
    const n = parseInt(hexc.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const t = (v) => Math.max(0, Math.min(255, Math.round(f < 1 ? v * f : v + (255 - v) * (f - 1))));
    return '#' + ((1 << 24) | (t(r) << 16) | (t(g) << 8) | t(b)).toString(16).slice(1);
  }
  function inPoly(px, py, pts) {
    let ins = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) ins = !ins;
    }
    return ins;
  }
  function poly(x, pts, fn) {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    for (let Y = Math.floor(Math.min(...ys)); Y <= Math.ceil(Math.max(...ys)); Y++)
      for (let X = Math.floor(Math.min(...xs)); X <= Math.ceil(Math.max(...xs)); X++)
        if (inPoly(X + 0.5, Y + 0.5, pts)) { const col = fn(X, Y); if (col) P(x, col, X, Y); }
  }
  function line(x, [x0, y0], [x1, y1], col) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0;
    for (let i = 0; i <= n; i++) P(x, col, Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n));
  }

  // opts: { roof: 'thatch'|'tile'|'slate', wall: 'timber'|'plank'|'stone', trim, seed }
  // Góc nhìn 3/4 trực diện: tường trước nhìn thẳng, đầu hồi tam giác ở giữa,
  // hai mái kéo lùi về sau (lên trên màn hình); mái trái sáng, mái phải tối.
  function house(opts = {}) {
    const kind = opts.roof || 'thatch', roof = ROOFS[kind], wallKind = opts.wall || 'timber', seed = opts.seed || 1;
    const trim = opts.trim || '#f3ead6';
    const Wd = 56, Hh = 30, G = 22, Dp = 22, OV = 5;
    const cw = 84, ch = 98, ox = 12, oy = 92, cx = ox + Wd / 2;
    const [c, x] = cv(cw, ch);
    const wallPal = wallKind === 'stone' ? C.stone.slice(1) : wallKind === 'plank' ? ['#6e4426', '#8a5a33', '#a8743f', '#c48d52'] : C.wall;
    const wallCol = (u, hgt, X, Y) => {
      let v;
      if (wallKind === 'plank') {
        const row = Math.floor(hgt * 11), edge = (hgt * 11) % 1 < 0.16;
        v = edge ? 0.05 : 0.45 + hash(Math.floor(u * 5 + (row % 2) * 0.5), row, seed) * 0.4;
      } else if (wallKind === 'stone') {
        const row = Math.floor(hgt * 8), off = (row % 2) * 0.5, col = Math.floor(u * 8 + off);
        const eu = (u * 8 + off) % 1, eh = (hgt * 8) % 1;
        v = eu < 0.1 || eh < 0.16 ? 0.02 : 0.3 + hash(col, row, seed) * 0.45 + (eh > 0.75 ? 0.2 : 0);
      } else v = 0.6 + dith(X, Y) * 0.18 + (hash(X, Y, seed) - 0.5) * 0.1;
      return pick(wallPal, v);
    };
    const timber = (u, hgt) => wallKind === 'timber' && (u < 0.04 || u > 0.96 || Math.abs(hgt - 0.6) < 0.035) ? '#563621' : null;

    // 1) hai mái (vẽ trước, đầu hồi đè lên)
    const eY = oy - Hh + 3, apex = [cx, oy - Hh - G];
    const EL = [ox - OV, eY], ER = [ox + Wd + OV, eY];
    const roofCol = (s, t, X, Y, light) => {
      let v;
      const rows = kind === 'thatch' ? 5 : kind === 'tile' ? 7 : 8;
      const tr = (t * rows) % 1, row = Math.floor(t * rows);
      if (kind === 'thatch') {
        v = tr < 0.18 ? 0.12 : tr > 0.8 ? 0.72 : 0.5;
        const h = hash(Math.floor(s * 30), row, seed + 7); if (h < 0.2) v -= 0.16; else if (h > 0.86) v += 0.14;
      } else {
        const cols = kind === 'tile' ? 6 : 8, cu = s * cols + (row % 2) * 0.5, eu = cu % 1;
        v = tr < 0.16 ? 0.1 : eu < 0.1 ? 0.22 : 0.45 + tr * 0.2 + (hash(Math.floor(cu), row, seed) - 0.5) * 0.14;
      }
      return pick(roof, v + light + dith(X, Y) * 0.08);
    };
    for (const side of [-1, 1]) {
      const E = side < 0 ? EL : ER;
      poly(x, [E, apex, [apex[0], apex[1] - Dp], [E[0], E[1] - Dp]], (X, Y) => {
        const s = (X - E[0]) / (apex[0] - E[0]);                       // 0 mép mái → 1 nóc
        const t = (E[1] + s * (apex[1] - E[1]) - Y) / Dp;               // 0 trước → 1 sau
        return roofCol(s, t, X, Y, side < 0 ? 0.12 : -0.18);
      });
    }
    // nóc mái
    for (let Y = apex[1] - Dp; Y <= apex[1]; Y++) { P(x, roof[0], cx - 1, Y); P(x, roof[3], cx, Y); P(x, roof[1], cx + 1, Y); }

    // 2) ống khói trên mái phải
    const kx = cx + 12, ky = apex[1] - Dp + 12;
    P(x, C.stone[0], kx - 1, ky - 13, 10, 15);
    for (let Y = ky - 12; Y < ky + 1; Y++) for (let X = kx; X < kx + 8; X++)
      P(x, (Y - ky) % 3 === 0 ? C.stone[0] : pick(C.stone, (X < kx + 2 ? 0.75 : 0.45) + hash((X + ((Y / 3 | 0) % 2) * 2) >> 2, Y / 3 | 0, 6) * 0.25), X, Y);
    P(x, '#22201e', kx, ky - 12, 8, 2); P(x, C.stone[3], kx - 1, ky - 13, 10, 1);

    // 3) tường trước
    poly(x, [[ox, oy], [ox + Wd, oy], [ox + Wd, oy - Hh], [ox, oy - Hh]], (X, Y) => {
      const u = (X - ox) / Wd, hgt = (oy - Y) / Hh;
      if (hgt < 0.12) {
        const o = (Y % 4 < 2 ? 0 : 3), bx = Math.floor((X - ox + o) / 6);
        return (X - ox + o) % 6 === 0 || Y === oy - 2 ? C.stone[0] : pick(C.stone, 0.4 + hash(bx, Y >> 1, 4) * 0.4);
      }
      let col = timber(u, hgt) || wallCol(u, hgt, X, Y);
      if (hgt > 0.85) col = shade(col, 0.65);                                       // bóng mái
      if (u > 0.9) col = shade(col, 0.85);                                          // cạnh phải hơi tối
      return col;
    });
    // 4) đầu hồi tam giác + viền mái
    const gl = [ox, oy - Hh], gr = [ox + Wd, oy - Hh], ga = [cx, oy - Hh - G + 3];
    poly(x, [gl, gr, ga], (X, Y) => {
      const u = (X - ox) / Wd, hgt = (oy - Y) / Hh;
      const col = wallKind === 'timber' && Math.abs(u - 0.5) < 0.025 ? '#563621' : wallCol(u, hgt, X, Y);
      return Y > oy - Hh - 4 ? shade(col, 0.7) : col;
    });
    for (let i = 0; i < 3; i++) {
      line(x, [EL[0] + i * 0.0, EL[1] - i], [apex[0], apex[1] - i], i === 1 ? trim : shade(trim, 0.6));
      line(x, [ER[0], ER[1] - i], [apex[0], apex[1] - i], i === 1 ? shade(trim, 0.85) : shade(trim, 0.55));
    }
    // cửa sổ tròn trên đầu hồi
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
      const d = Math.hypot(i, j);
      if (d <= 4.4) P(x, d > 3.3 ? '#3a2515' : (i === 0 || j === 0) ? trim : (j < 0 ? '#3f6f9e' : '#25476e'), cx + i, oy - Hh - 9 + j);
    }
    // cửa sổ hai bên
    for (const wx of [ox + 5, ox + Wd - 17]) {
      const wy = oy - 22;
      P(x, '#3a2515', wx - 1, wy - 1, 14, 12); P(x, trim, wx, wy, 12, 10);
      P(x, '#25476e', wx + 1, wy + 1, 10, 8); P(x, '#3f6f9e', wx + 1, wy + 1, 10, 3); P(x, '#a8d6f5', wx + 2, wy + 2, 2, 1);
      P(x, trim, wx + 5, wy + 1, 1, 8); P(x, trim, wx + 1, wy + 4, 10, 1);
      P(x, '#6e4426', wx - 1, wy + 10, 14, 3); P(x, '#8a5a33', wx - 1, wy + 10, 14, 1);
      for (let k = 0; k < 6; k++) { P(x, k % 2 ? '#f26b6b' : '#ffd25c', wx + k * 2, wy + 9); P(x, '#3f8a3a', wx + 1 + k * 2, wy + 9); }
    }
    // cửa chính, mái hiên, thảm, chậu hoa
    const dx0 = cx - 6, dyb = oy - 3;
    P(x, '#3a2515', dx0 - 2, dyb - 19, 16, 20);
    for (let Y = dyb - 17; Y < dyb; Y++) for (let X = dx0; X < dx0 + 12; X++) {
      if (Y < dyb - 14 && (X === dx0 || X === dx0 + 11)) continue;
      P(x, (X - dx0) % 4 === 0 ? '#3b5f8a' : (X < dx0 + 5 ? '#6f9fd0' : '#5585b8'), X, Y);
    }
    P(x, '#f4d03f', dx0 + 9, dyb - 9, 1, 2);
    P(x, roof[1], dx0 - 4, dyb - 22, 20, 3); P(x, roof[3], dx0 - 4, dyb - 22, 20, 1);
    P(x, '#3b6fd8', dx0 - 1, dyb + 1, 14, 3); P(x, '#5a8cf0', dx0 - 1, dyb + 1, 14, 1);
    for (const px of [dx0 - 7, dx0 + 15]) { P(x, '#a0522d', px, dyb - 4, 5, 5); P(x, '#c96a3a', px, dyb - 4, 5, 1); blob(x, px + 2, dyb - 7, 3, C.leaf, px, 0.2, 0.1); P(x, '#f26b6b', px + 1, dyb - 8); P(x, '#ffd25c', px + 3, dyb - 7); }

    outline(x, cw, ch);
    x.save(); x.globalCompositeOperation = 'destination-over';
    poly(x, [[ox + Wd + OV, eY - Dp], [ox + Wd + OV + 7, eY - Dp + 4], [ox + Wd + 7, oy + 4], [ox, oy + 4], [ox, oy], [ox + Wd + OV, oy]], () => 'rgba(16,40,20,0.35)');
    x.restore();
    c.ax = cx; c.ay = oy;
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
    mushroom: { pal: ['#8a7458', '#b89c78', '#dcc59f', '#f0e0bf', '#fff6e0'], top: 1,
      ext: { R: ['#5a1010', '#8a1e1e', '#bf2f2f', '#e04848', '#f47a6a'], W: '#fff8e8' }, rows: [
      '................', '.....KKKKKK.....', '...KKRRWWRRKK...', '..KRRRRWWRRRRK..',
      '.KRWWRRRRRRWWRK.', '.KRWWRRRRRRWWRK.', '.KRRRRRWWRRRRRK.', '..KKKKKKKKKKKK..',
      '....KXXXXXXK....', '....KXEXXEXK....', '....KXEXXEXK....', '....KXXMMXXK....',
      '....KXXXXXXK....', '.....KKKKKK.....', '................', '................'] },
    golem: { pal: ['#4f545a', '#6b7178', '#8e9499', '#b1b6b8', '#d4d7d5'], top: 1,
      ext: { G: '#6f9632', E: '#f4d03f' }, rows: [
      '................', '....KKKKKKKK....', '...KXXXXXXXXK...', '..KXXXGXXXXXXK..',
      '..KXXEEXXEEXXK..', '..KXXXXXXXXXXK..', '.KKXXXXMMXXXXKK.', 'KXXKXXXXXXXXKXXK',
      'KXXKXXGXXXXXKXXK', 'KXXKXXXXXXXGKXXK', '.KK.KXXXXXXK.KK.', '....KXXKKXXK....',
      '...KXXK..KXXK...', '...KKKK..KKKK...', '................', '................'] },
  };
  MON.slime.top = 3; MON.bat.top = 2; MON.ghost.top = 1;
  function monster(kind, boss) {
    const m = MON[kind], [c, x] = cv(16, 16);
    m.rows.forEach((line, j) => {
      for (let i = 0; i < 16; i++) {
        const ch = line[i]; if (ch === '.') continue;
        let col;
        if (ch === 'K') col = boss ? '#4a0f0f' : '#1b1b2f';
        else if (ch === 'E') col = boss ? '#ffef5a' : '#1b1b2f';
        else if (m.ext && m.ext[ch] && ch !== 'E') { const e = m.ext[ch]; col = typeof e === 'string' ? e : pick(e, (-(i - 8) * 0.5 - (j - 8) * 0.8) / 8 * 0.5 + 0.55 + dith(i, j) * 0.25); }
        else if (ch === 'E' && m.ext && m.ext.E && !boss) col = m.ext.E;
        else if (ch === 'M') col = '#1b1b2f';
        else { const v = (-(i - 8) * 0.5 - (j - 8) * 0.8) / 8 * 0.5 + 0.55 + dith(i, j) * 0.25; col = pick(m.pal, v); }
        P(x, col, i, j);
      }
    });
    if (boss) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(200,40,40,0.28)'; x.fillRect(0, 0, 16, 16); }
    return c;
  }
  // ---- Cỏ cao: mỗi hàng 12px là một frame, game xếp hàng cách nhau 6px để nhân vật lẫn vào cỏ ----
  function grassRows(w, rows, dry, seed) {
    const pal = dry ? DRY : TALL, RH = 12, [c, x] = cv(w, rows * RH);
    for (let r = 0; r < rows; r++) {
      const base = r * RH + RH - 1;
      for (let X = 1; X < w - 2; X += 3) {
        const jx = X + (hash(X, r, seed) * 2 | 0), hgt = 6 + (hash(X, r, seed + 1) * 5 | 0), lean = hash(X, r, seed + 2) < 0.5 ? -1 : 1;
        for (let j = 0; j < hgt; j++) {
          const t = j / hgt, xx = jx + Math.round(lean * t * t * 2);
          P(x, pick(pal, 0.05 + t * 0.9 + dith(xx, base - j) * 0.2), xx, base - j);
          if (t < 0.5) P(x, pick(pal, t * 0.7), xx + 1, base - j);
        }
      }
    }
    return c;
  }
  function boulder(seed = 1) {
    const [c, x] = cv(30, 26);
    blob(x, 15, 12, 10, C.stone, seed, 0.12, 0.02); blob(x, 8, 17, 6, C.stone, seed + 1, 0.1, -0.06); blob(x, 22, 18, 5, C.stone, seed + 2, 0.1, -0.1);
    for (let k = 0; k < 7; k++) P(x, C.olive[2 + (k % 3)], 9 + (hash(k, seed, 3) * 11 | 0), 4 + (hash(k, seed, 4) * 4 | 0));
    outline(x, 30, 26); shadow(x, 15, 23, 13, 2);
    return c;
  }
  function pillar() {
    const [c, x] = cv(16, 48), st = C.castle;
    for (let y = 8; y < 41; y++) for (let X = 3; X < 13; X++) {
      const t = (X - 3) / 9;
      let v = t < 0.2 ? 0.85 : t < 0.5 ? 0.62 : t < 0.8 ? 0.42 : 0.22;
      if (X === 5 || X === 8 || X === 11) v -= 0.18;
      P(x, pick(st, v + dith(X, y) * 0.1), X, y);
    }
    for (let X = 1; X < 15; X++) { P(x, pick(st, 0.9 - X / 30), X, 3, 1, 2); P(x, pick(st, 0.55 - X / 40), X, 5, 1, 3); P(x, pick(st, 0.8 - X / 30), X, 41, 1, 2); P(x, pick(st, 0.45 - X / 40), X, 43, 1, 3); }
    outline(x, 16, 48); shadow(x, 8, 46, 8, 2);
    return c;
  }
  function torch() {
    const [c, x] = cv(10, 24);
    for (let y = 10; y < 23; y++) { P(x, C.trunk[1], 4, y); P(x, C.trunk[3], 5, y); }
    for (let X = 2; X < 8; X++) P(x, X < 4 ? '#5a5f66' : '#3a3e44', X, 8, 1, 2);
    const F = { R: '#c0392b', O: '#f39c12', Y: '#f7dc6f', W: '#ffffff' };
    ['....R.....', '...ROR....', '..ROYOR...', '..OYWYO...', '..OYYYO...', '...OYO....', '...RRR....']
      .forEach((l, j) => [...l].forEach((ch, i) => ch !== '.' && P(x, F[ch], i, 1 + j)));
    outline(x, 10, 24);
    return c;
  }
  // Tường thành có lỗ châu mai
  function wall(w) {
    const h = 44, [c, x] = cv(w, h), st = C.castle;
    for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) {
      if (y < 8 && (X % 14) >= 8) continue;                       // khe châu mai
      const row = y >> 2, bx = (X + (row & 1) * 4) % 8, by = y & 3;
      let v = bx === 0 || by === 0 ? 0.08 : by === 1 ? 0.7 : 0.45 + hash((X + (row & 1) * 4) >> 3, row, 9) * 0.2;
      if (y > h - 6) v -= 0.15;
      P(x, pick(st, v + dith(X, y) * 0.08), X, y);
    }
    outline(x, w, h);
    return c;
  }
  function sign() {
    const [c, x] = cv(20, 22);
    for (let y = 9; y < 21; y++) { P(x, C.trunk[1], 9, y); P(x, C.trunk[3], 10, y); }
    for (let y = 2; y < 11; y++) for (let X = 1; X < 19; X++) P(x, y === 2 || y === 10 || X === 1 || X === 18 ? C.wood[1] : pick(C.wood, 0.6 + (y === 3 ? 0.3 : 0) + dith(X, y) * 0.15), X, y);
    for (let X = 4; X < 14; X++) P(x, '#fff8e0', X, 6);
    for (let k = 0; k < 3; k++) { P(x, '#fff8e0', 13 - k, 6 - k - 1); P(x, '#fff8e0', 13 - k, 6 + k + 1); }
    P(x, '#fff8e0', 14, 6);
    outline(x, 20, 22); shadow(x, 10, 20, 4, 1);
    return c;
  }
  function crown() {
    const [c, x] = cv(11, 7), K = { K: '#1b1b2f', Y: '#f4d03f', O: '#c9971f', R: '#e74c3c' };
    ['.K...K...K.', 'KYK.KYK.KYK', 'KYYKYYYKYYK', 'KYYYYRYYYYK', 'KYYYYYYYYYK', 'KOOOOOOOOOK', '.KKKKKKKKK.']
      .forEach((l, j) => [...l].forEach((ch, i) => ch !== '.' && P(x, K[ch], i, j)));
    return c;
  }
  const monTop = (k) => MON[k].top;
  const monBot = (k) => { const r = MON[k].rows; for (let j = 15; j >= 0; j--) if (/[^.]/.test(r[j])) return j + 1; return 16; };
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
    for (const k of ['roads', 'cobbles', 'dirt', 'ponds', 'plots', 'flags', 'dirtRects', 'pondRects', 'patches', 'floors', 'carpets', 'bridges']) spec[k] = spec[k] || [];
    const GB = BASES[spec.base || 'grass'], gpal = GB.map(hex), dryP = DRY.map(hex), wood = C.wood.map(hex);
    const floorP = (spec.floorPal === 'castle' ? C.castle : C.stone).map(hex);
    const RED = ['#4a0c18', '#6e1424', '#931f30', '#b52c3c', '#d24a55'].map(hex), GOLD = hex('#d9a93a');
    // khung bao của từng con đường để bỏ qua pixel ở xa (tính nhanh hơn)
    const bb = (pts, pad) => [Math.min(...pts.map(p => p[0])) - pad, Math.min(...pts.map(p => p[1])) - pad, Math.max(...pts.map(p => p[0])) + pad, Math.max(...pts.map(p => p[1])) + pad];
    const inBB = (b, X, y) => X >= b[0] && X <= b[2] && y >= b[1] && y <= b[3];
    spec.roads.forEach(r => (r.bb = bb(r.pts, r.w + 6))); spec.cobbles.forEach(r => (r.bb = bb(r.pts, r.w + 4)));
    spec.flags.forEach(f => (f.bb = [Math.min(f.a[0], f.b[0]) - f.w - 4, Math.min(f.a[1], f.b[1]) - f.w - 4, Math.max(f.a[0], f.b[0]) + f.w + 4, Math.max(f.a[1], f.b[1]) + f.w + 4]));
    const SAND = ['#6f5a40', '#9c8461', '#c2a67d', '#dcc39a', '#f0dfbd'].map(hex);
    const sdRR = (X, y, x0, y0, x1, y1, r) => { const qx = Math.max(x0 + r - X, X - (x1 - r), 0), qy = Math.max(y0 + r - y, y - (y1 - r), 0); return Math.hypot(qx, qy) - r - (X > x0 + r && X < x1 - r || y > y0 + r && y < y1 - r ? 0 : 0); };
    const sdBox = (X, y, x0, y0, x1, y1, r) => { const dx = Math.max(x0 - X, X - x1), dy = Math.max(y0 - y, y - y1); if (dx > -r && dy > -r) return sdRR(X, y, x0, y0, x1, y1, r); return Math.max(dx, dy); };
    // đá bước chân: mỗi ô 8px có một viên đá dẹt hình bầu dục
    const stoneAt = (X, y, f) => {
      const Z = 8, gx = Math.floor(X / Z), gy = Math.floor(y / Z); let best = null;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        const i = gx + ox, j = gy + oy;
        const cx = i * Z + Z / 2 + (hash(i, j, 41) - 0.5) * 2.5, cy = j * Z + Z / 2 + (hash(i, j, 42) - 0.5) * 2;
        if (distSeg(cx, cy, f.a[0], f.a[1], f.b[0], f.b[1]) > f.w - 2) continue;
        const r = 3.1 + hash(i, j, 43) * 1.1, rx = r * (0.9 + hash(i, j, 44) * 0.35), ry = r * 0.78;
        const e = ((X - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (!best || e < best.e) best = { e, cx, cy, id: i * 131 + j };
      }
      return best;
    };
    for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) {
      let col, m = 0;
      const n1 = vnoise(X, y, 14, sd), n2 = vnoise(X, y, 5, sd + 1), dd = dith(X, y);
      col = pk(gpal, n1 * 0.55 + n2 * 0.35 + dd * 0.22 + 0.08);
      const wob = (vnoise(X, y, 6, sd + 2) - 0.5) * 5;
      for (const r of spec.roads) {
        if (!inBB(r.bb, X, y)) continue;
        const raw = distLine(X, y, r.pts), dist = raw - r.w - wob * 0.45;
        if (dist < 0) {
          m = 1;
          const rut = Math.abs(raw - r.w * 0.42 + (vnoise(X, y, 9, sd + 8) - 0.5) * 1.5) < 1.1;
          col = dist > -1.5 ? pals.dirt[0] : rut ? pals.dirt[1] : pk(pals.dirt, 0.3 + vnoise(X, y, 4, sd + 3) * 0.45 + dd * 0.3);
        }
        else if (dist < 1.5) col = gpal[0];
      }
      for (const [cx, cy, rr] of spec.dirt) {
        const dist = Math.hypot(X - cx, y - cy) - rr - wob * 1.6;
        if (dist < 0) { m = 1; col = dist > -1.5 ? pals.dirt[0] : pk(pals.dirt, 0.25 + vnoise(X, y, 4, sd + 3) * 0.5 + dd * 0.3); }
        else if (dist < 1.5 && !m) col = gpal[0];
      }
      for (const [x0, y0, x1, y1, rr] of spec.dirtRects) {
        const dist = sdBox(X, y, x0, y0, x1, y1, rr) - wob * 0.4;
        if (dist < 0) { m = 1; col = dist > -1.5 ? pals.dirt[0] : pk(pals.dirt, 0.3 + vnoise(X, y, 4, sd + 3) * 0.45 + dd * 0.3); }
      }
      for (const f of spec.flags) {
        if (!inBB(f.bb, X, y)) continue;
        const st = stoneAt(X, y, f);
        if (st && st.e < 1) {
          m = 2;
          const dy2 = y - st.cy, dx2 = X - st.cx;
          if (st.e > 0.62) col = dy2 > 0.3 || dx2 > 2.5 ? SAND[0] : SAND[4];
          else col = pk(SAND, 0.5 + hash(st.id, 0, 45) * 0.25 - dy2 * 0.04 + dd * 0.12);
        } else {
          const up = stoneAt(X, y - 1, f), up2 = stoneAt(X, y - 2, f);
          if ((up && up.e < 1) || (up2 && up2.e < 1)) col = col.map(v => v * 0.68);
        }
      }
      for (const [x0, y0, x1, y1] of spec.pondRects) {
        const dist = sdBox(X, y, x0, y0, x1, y1, 5);
        if (dist < -3) {
          m = 3;
          const top = sdBox(X, y - 3, x0, y0, x1, y1, 5) >= -3;
          let v = top ? 0.12 : 0.38 + dd * 0.12 + vnoise(X, y, 6, sd + 9) * 0.12;
          if (!top && hash(X >> 2, y, 25) < 0.05) v = 0.85;
          col = pk(pals.water, v);
        } else if (dist < 0) {
          m = 3;
          const cell = hash(Math.floor((X + (y % 6 < 3 ? 0 : 2)) / 4), Math.floor(y / 3), 46);
          col = pk(pals.stone, (dist < -2.2 ? 0.15 : dist > -0.8 ? 0.85 : 0.5) + cell * 0.2);
        }
      }
      for (const [px0, py0, pw, ph] of spec.plots) {
        if (X >= px0 && X < px0 + pw && y >= py0 && y < py0 + ph) {
          m = 4; const row = (y - py0) % 8;
          col = X === px0 || X === px0 + pw - 1 || y === py0 + ph - 1 ? pals.dirt[0] : row < 2 ? pals.dirt[0] : row < 4 ? pals.dirt[1] : pk(pals.dirt, 0.5 + dd * 0.3);
        }
      }
      for (const [x0, y0, x1, y1] of spec.patches) {
        if (X >= x0 && X < x1 && y >= y0 && y < y1) { m = 5; col = pk(spec.dry ? dryP : gpal, 0.02 + vnoise(X, y, 3, sd + 12) * 0.3 + dd * 0.2); }
      }
      for (const [x0, y0, x1, y1] of spec.floors) {
        if (X < x0 || X >= x1 || y < y0 || y >= y1) continue;
        m = 2;
        const row = (y - y0) >> 3, ty = (y - y0) & 7, sx = X - x0 + (row & 1) * 4, tx = sx & 7, tile = hash(sx >> 3, row, 47);
        const v = tx === 0 || ty === 0 ? 0.02 : tx === 1 || ty === 1 ? 0.78 : tx === 7 || ty === 7 ? 0.25 : 0.42 + tile * 0.22 + dd * 0.1;
        col = pk(floorP, v);
      }
      let ce = -1;
      for (const [x0, y0, x1, y1] of spec.carpets) if (X >= x0 && X < x1 && y >= y0 && y < y1) ce = Math.max(ce, Math.min(X - x0, x1 - 1 - X, y - y0, y1 - 1 - y));
      if (ce >= 0) { m = 2; col = ce < 1 ? RED[0] : ce < 3 ? GOLD : pk(RED, 0.45 + ((X + y) % 6 === 0 ? 0.25 : 0) + dd * 0.15); }
      for (const cb of spec.cobbles) {
        if (!inBB(cb.bb, X, y)) continue;
        const dist = distLine(X, y, cb.pts) - cb.w - wob * 0.4;
        if (dist < 0) {
          m = 2;
          const S = 7, gx = Math.floor(X / S), gy = Math.floor(y / S);
          let d1 = 1e9, d2 = 1e9, best = 0, bx = 0, by = 0;
          for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
            const cx = (gx + ox) * S + 1 + hash(gx + ox, gy + oy, 21) * (S - 2), cy = (gy + oy) * S + 1 + hash(gx + ox, gy + oy, 22) * (S - 2);
            const dq = Math.hypot(X - cx, y - cy);
            if (dq < d1) { d2 = d1; d1 = dq; best = (gx + ox) * 7919 + (gy + oy); bx = cx; by = cy; } else if (dq < d2) d2 = dq;
          }
          const edge = d2 - d1, base = 0.42 + hash(best, 0, 23) * 0.3;
          const dir = (X - bx) * 0.6 + (y - by) * 0.8;                 // >0: nửa dưới-phải của viên đá
          if (edge < 1.2 || dist > -1) col = pals.stone[0];
          else if (edge < 2.4) col = pk(pals.stone, dir > 0 ? base - 0.22 : base + 0.25);
          else col = pk(pals.stone, base + dd * 0.12 - dir * 0.03);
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
      for (const [x0, y0, x1, y1] of spec.bridges) {
        const vert = y1 - y0 > x1 - x0;
        if (X >= x0 && X < x1 && y >= y0 && y < y1) {
          m = 2;
          const a = vert ? y - y0 : X - x0, b = vert ? X - x0 : y - y0, L = vert ? x1 - x0 : y1 - y0;
          if (b < 3 || b >= L - 3) col = pk(wood, b < 1 || b >= L - 1 ? 0 : (a % 12 < 3 ? 0.9 : 0.35));
          else if (a % 5 === 4) col = wood[0];
          else col = pk(wood, 0.42 + hash((a / 5) | 0, 0, 48) * 0.3 + dd * 0.1 + (a % 5 === 0 ? 0.15 : 0));
        } else if (m === 3 && (vert ? X >= x1 && X < x1 + 3 && y >= y0 && y < y1 : y >= y1 && y < y1 + 3 && X >= x0 && X < x1)) col = col.map(v => v * 0.6);
      }
      mask[y * w + X] = m;
      const k = (y * w + X) * 4; d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = 255;
    }
    for (let y = h - 1; y >= 2; y--) for (let X = 0; X < w; X++) {
      const m = mask[y * w + X]; if (m !== 1) continue;
      const k = (y * w + X) * 4;
      const up1 = mask[(y - 1) * w + X] === 0, up2 = mask[(y - 2) * w + X] === 0;
      const f = up1 ? 0.62 : up2 ? 0.8 : 1;
      if (f < 1) { d[k] *= f; d[k + 1] *= f; d[k + 2] *= f; }
      if (y + 1 < h && mask[(y + 1) * w + X] === 0) { const kk = ((y + 1) * w + X) * 4; d[kk] = Math.min(255, d[kk] * 1.18); d[kk + 1] = Math.min(255, d[kk + 1] * 1.18); d[kk + 2] = Math.min(255, d[kk + 2] * 1.1); }
    }
    x.putImageData(img, 0, 0);
    // bụi cỏ, hoa, sỏi
    const R = (k, s) => hash(k, s, sd + 30);
    for (let k = 0; k < w * h / 90; k++) {
      const X = R(k, 1) * w | 0, y = R(k, 2) * h | 0, m = mask[y * w + X];
      if (m === 0) {
        const t = R(k, 3);
        if (t < 0.75) { P(x, GB[4], X, y); P(x, GB[3], X - 1, y + 1); P(x, GB[3], X + 1, y + 1); P(x, GB[0], X, y + 2); }
        else if (t < 0.9 && GB === C.grass) { const fc = ['#ffffff', '#ffe066', '#ff8fb1', '#9fd3ff'][R(k, 4) * 4 | 0]; P(x, fc, X, y); P(x, fc, X + 2, y + 1); P(x, '#f4a63a', X + 1, y); }
      } else if (m === 1 && R(k, 3) < 0.35) {                       // sỏi có bóng
        const s2 = R(k, 5) < 0.3;
        P(x, C.stone[3], X, y, s2 ? 2 : 1, 1); P(x, C.stone[1], X, y + 1, s2 ? 2 : 1, 1); P(x, C.dirt[0], X + (s2 ? 2 : 1), y + 1);
      }
    }
    // cỏ mọc lấn mép đường
    for (let k = 0; k < w * h / 25; k++) {
      const X = 1 + (R(k, 11) * (w - 2) | 0), y = 3 + (R(k, 12) * (h - 4) | 0);
      if (mask[y * w + X] !== 0) continue;
      const below = mask[(y + 2) * w + X], above = mask[(y - 2) * w + X];
      if (below === 1 || below === 2 || above === 1 || above === 2 || mask[y * w + X + 2] === 1 || mask[y * w + X - 2] === 1) {
        const tx = X + (R(k, 13) < 0.5 ? -1 : 1);
        P(x, GB[1], tx, y + 1); P(x, GB[3], tx, y); P(x, GB[4], tx, y - 1);
        if (R(k, 14) < 0.5) { P(x, GB[2], tx + 1, y + 2); P(x, GB[3], tx + 1, y + 1); }
      }
    }
    return { canvas: c, mask };
  }

  // ---- Nền trận đánh nhìn ngang 320x110: trời, núi/đồi, hàng cây, mặt đất ----
  // o: { sky:[trên, dưới], hills, mountains, water, wall, moon, trees:[canvas], ground:'grass'|'rock'|'castle' }
  function sideBg(o) {
    const w = 320, h = 110, GY = 84, [c, x] = cv(w, h);
    const rgb = (s) => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
    const mix = (a, b, f) => '#' + a.map((v, i) => Math.round(v + (b[i] - v) * f).toString(16).padStart(2, '0')).join('');
    const top = rgb(o.sky[0]), bot = rgb(o.sky[1]);
    for (let y = 0; y < GY; y++) for (let X = 0; X < w; X++) {
      const f = Math.max(0, Math.min(1, y / GY + dith(X, y) * 0.1));
      P(x, mix(top, bot, Math.round(f * 6) / 6), X, y);
    }
    if (o.moon) {
      for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) if (i * i + j * j <= 81) P(x, (i + 3) ** 2 + (j + 2) ** 2 < 10 || (i - 4) ** 2 + (j - 3) ** 2 < 5 ? '#d6d2b0' : '#f4f1d0', 262 + i, 20 + j);
      for (let k = 0; k < 40; k++) P(x, '#e8e4ff', hash(k, 1, 71) * w | 0, hash(k, 2, 71) * 50 | 0);
    } else {
      for (let k = 0; k < 4; k++) {                                  // mây
        const cx = 30 + k * 80 + (hash(k, 3, 72) * 30 | 0), cy = 12 + (hash(k, 4, 72) * 16 | 0);
        for (let b = 0; b < 4; b++) { const bx = cx + b * 7 - 10, r = 4 + (b % 2) * 2; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r && j < r - 1) P(x, j > r / 3 ? '#dbe9f5' : '#ffffff', bx + i, cy + j); }
      }
    }
    if (o.mountains) for (let X = 0; X < w; X++) {
      const pk = GY - 18 - vnoise(X, 0, 34, 7) * 46;
      for (let y = Math.floor(pk); y < GY; y++) {
        const slope = vnoise(X + 1, 0, 34, 7) - vnoise(X - 1, 0, 34, 7);
        let col = pick(['#4d5560', '#626b77', '#7a8490', '#96a0aa'], 0.45 + (slope > 0 ? 0.3 : -0.2) + dith(X, y) * 0.15);
        if (y - pk < 5 && pk < GY - 44) col = slope > 0 ? '#ffffff' : '#d5dde6';
        P(x, col, X, y);
      }
    }
    if (o.hills) for (let X = 0; X < w; X++) {
      const hy = GY - 10 - vnoise(X, 0, 26, 3) * 16;
      for (let y = Math.floor(hy); y < GY; y++) P(x, y - hy < 2 ? shade(o.hills, 1.15) : shade(o.hills, 0.95 + dith(X, y) * 0.1), X, y);
    }
    if (o.wall) for (let y = 18; y < GY; y++) for (let X = 0; X < w; X++) {
      if (y < 24 && X % 16 >= 10) continue;
      const row = y >> 2, bx = (X + (row & 1) * 4) % 8, by = y & 3;
      const win = (X % 64 > 26 && X % 64 < 38 && y > 36 && y < 62) && !(y < 42 && Math.abs(X % 64 - 32) > 6 - (y - 36));
      P(x, win ? (y > 50 ? '#f5b041' : '#1a1424') : pick(C.castle, bx === 0 || by === 0 ? 0.05 : by === 1 ? 0.55 : 0.32 + hash((X + (row & 1) * 4) >> 3, row, 9) * 0.18), X, y);
    }
    if (o.water) for (let y = GY - 12; y < GY; y++) for (let X = 0; X < w; X++) P(x, hash(X >> 2, y, 25) < 0.06 ? '#d0f0ff' : pick(C.water, 0.3 + (y - GY + 12) / 30 + dith(X, y) * 0.1), X, y);
    if (o.trees && o.trees.length) {                                  // hàng cây thu nhỏ, tối hơn cho có chiều sâu
      const [t, tx] = cv(w, h);
      for (let k = 0; k < 18; k++) {
        const src = o.trees[k % o.trees.length], tw = src.width >> 1, th = src.height >> 1;
        tx.drawImage(src, -10 + k * 19 + (hash(k, 5, 73) * 6 | 0), GY + 3 - th - (k % 2) * 3, tw, th);
      }
      tx.globalCompositeOperation = 'source-atop'; tx.fillStyle = 'rgba(10,30,50,0.28)'; tx.fillRect(0, 0, w, h);
      x.drawImage(t, 0, 0);
    }
    const GB = o.ground === 'castle' ? C.castle : BASES[o.ground || 'grass'];
    for (let y = GY; y < h; y++) for (let X = 0; X < w; X++) {
      let v = 0.25 + (y - GY) / 45 + vnoise(X, y, 8, 5) * 0.2 + dith(X, y) * 0.15;
      if (o.ground === 'castle') { const d = y - GY, ln = d === 3 || d === 9 || d === 17 || d === 26; v = ln ? 0.05 : 0.35 + (X % (16 + d) === 0 ? -0.2 : 0) + dith(X, y) * 0.1; }
      P(x, y === GY ? GB[0] : pick(GB, v), X, y);
    }
    if (o.ground !== 'castle') for (let k = 0; k < 90; k++) {
      const X = hash(k, 6, 74) * w | 0, y = GY + 2 + (hash(k, 7, 74) * 24 | 0);
      P(x, GB[4], X, y); P(x, GB[3], X - 1, y + 1); P(x, GB[3], X + 1, y + 1);
    }
    return c;
  }
  function battleBg(trees, base = 'grass') {
    const [c, x] = cv(320, 110), GB = BASES[base];
    for (let y = 0; y < 110; y++) for (let X = 0; X < 320; X++) P(x, pick(GB, 0.25 + vnoise(X, y, 10, 3) * 0.5 + dith(X, y) * 0.2 + y / 400), X, y);
    for (let k = 0; k < 14; k++) x.drawImage(trees[k % trees.length], -20 + k * 26, -26 + (k % 2) * 6);
    for (let k = 0; k < 13; k++) x.drawImage(trees[(k + 1) % trees.length], -8 + k * 27, -8 + (k % 3) * 3);
    for (let y = 0; y < 110; y++) for (let X = 0; X < 320; X++) {
      const e = ((X - 160) ** 2) / (70 * 70) + ((y - 92) ** 2) / (12 * 12);
      if (e < 1) P(x, e > 0.85 ? GB[0] : pick(GB, 0.45 + dith(X, y) * 0.2 - e * 0.2), X, y);
    }
    return c;
  }

  return { C, tree, pine, bush, rock, crop, house, windmillBody, windmillBlades, fence, well, character, monster, heart, ground, battleBg, hash,
    grassRows, boulder, pillar, torch, wall, sign, crown, monTop, monBot, sideBg };
})();

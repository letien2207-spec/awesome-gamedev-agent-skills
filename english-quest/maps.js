/* Dữ liệu 5 màn. Toạ độ là pixel gốc trên map 1024x768.
   open:   các hình chữ nhật đi được — mọi chỗ khác là rừng (cây tự mọc kín)
   ground: thông số vẽ mặt đất (ART.ground); patches = bụi cỏ cao có quái
   boss:   mini boss chặn lối ra (kind = loại quái) hoặc boss lớn (kind 'king'); lv = cấp tối thiểu để được thách đấu
   exit:   lối ra sang màn sau, mở khi hạ boss */
const MAPS = [
  // ---------- Màn 1: Thị trấn ----------
  {
    trees: ['tree_g0', 'tree_g1', 'tree_g2', 'tree_a0', 'tree_a1', 'pine0'],
    open: [[20, 50, 660, 335], [600, 250, 780, 340], [600, 330, 800, 640], [680, 540, 1024, 720]],
    ground: {
      seed: 3,
      roads: [{ pts: [[30, 294], [700, 294], [700, 600], [1024, 600]], w: 11 }],
      flags: [
        { a: [140, 182], b: [140, 286], w: 11 }, { a: [300, 182], b: [300, 286], w: 11 },
        { a: [222, 122], b: [222, 286], w: 11 }, { a: [470, 196], b: [470, 286], w: 11 },
        { a: [150, 252], b: [290, 252], w: 9 },
      ],
      dirtRects: [[440, 166, 500, 196, 8], [900, 582, 990, 618, 8]],
      pondRects: [[164, 194, 206, 222]],
      plots: [[520, 196, 84, 48]],
      patches: [[720, 330, 800, 450], [610, 420, 684, 560], [780, 548, 870, 584], [740, 620, 880, 700]],
    },
    start: [150, 236],
    npcs: [['teacher', 438, 206], ['gardener', 500, 230], ['blacksmith', 340, 206], ['fisherman', 186, 236], ['guard', 640, 276]],
    wild: ['slime'],
    boss: { kind: 'slime', x: 940, y: 600, en: 'King Slime', vi: 'Vua Slime', lv: 2 },
    exit: [1000, 560, 1024, 640],
    keep: [[20, 50, 660, 335]],          // không rải cây trang trí trong làng
    decor: ['bush0', 'bush1', 'rock0', 'tree_g1', 'tree_a0'],
    build(sc) {
      const HB = { block: [-28, -24, 28, -7], r: 48 };
      for (const [key, hx, hy] of [['house_thatch', 140, 178], ['house_tile', 300, 178], ['house_slate', 222, 118]]) sc.place(key, hx, hy, HB);
      sc.place('wm_body', 470, 170, { block: [-17, -18, 17, 0], r: 34 });
      const bl = sc.add.image(470 * S, 96 * S, 'wm_blades').setScale(S).setDepth(171 * S);
      sc.tweens.add({ targets: bl, angle: 360, duration: 9000, repeat: -1 });
      sc.place('well', 380, 222, { block: [-13, -10, 13, 0], r: 18 });
      for (let k = 0; k < 7; k++) { sc.place('fence_h', 516 + k * 14, 194, { block: [-7, -6, 7, 0] }); sc.place('fence_h', 516 + k * 14, 252, { block: [-7, -6, 7, 0] }); }
      for (let k = 0; k < 4; k++) sc.place('fence_v', 612, 206 + k * 14, { block: [-3, -12, 3, 0] });
      for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) sc.place(r % 2 ? 'crop_p' : 'crop_c', 528 + c * 12, 206 + r * 8, {});
      sc.objs.push([560, 220, 60], [220, 220, 30]);
      [['bush0', 100, 196], ['bush1', 258, 204], ['bush2', 184, 160], ['bush0', 250, 150]].forEach(([b, bx, by]) => sc.place(b, bx, by, { block: [-9, -6, 9, 0], r: 12 }));
      [['tree_g0', 60, 120], ['tree_a1', 590, 120], ['tree_g2', 400, 120]].forEach(([t, x, y]) => sc.place(t, x, y, { block: [-5, -6, 5, 1], r: 16, sway: true }));
    },
  },
  // ---------- Màn 2: Rừng Xanh ----------
  {
    trees: ['tree_g0', 'tree_g1', 'tree_g2', 'tree_o0', 'tree_o1', 'pine0'],
    open: [[0, 90, 470, 190], [370, 140, 470, 490], [370, 390, 770, 490], [670, 150, 770, 490], [670, 150, 1024, 250], [470, 190, 600, 330], [770, 300, 900, 420]],
    ground: {
      seed: 21,
      roads: [{ pts: [[0, 140], [420, 140], [420, 440], [720, 440], [720, 200], [1024, 200]], w: 11 }],
      dirtRects: [[910, 182, 990, 218, 8]],
      pondRects: [[500, 205, 560, 250]],
      patches: [[180, 95, 280, 126], [375, 250, 465, 360], [480, 270, 590, 325], [520, 454, 620, 488], [780, 310, 890, 410], [780, 214, 860, 248]],
    },
    start: [20, 140],
    npcs: [['teacher', 80, 112]],
    wild: ['slime', 'mushroom', 'bat'],
    boss: { kind: 'mushroom', x: 950, y: 200, en: 'Mushroom King', vi: 'Vua Nấm', lv: 4 },
    exit: [1000, 150, 1024, 250],
    decor: ['bush0', 'bush1', 'bush2', 'rock0', 'tree_g0', 'tree_o1'],
  },
  // ---------- Màn 3: Hồ Gương ----------
  {
    trees: ['tree_g1', 'tree_g2', 'pine0', 'pine1', 'tree_o0'],
    open: [[0, 560, 620, 690], [200, 150, 820, 560], [440, 60, 1024, 180]],
    ground: {
      seed: 37,
      roads: [{ pts: [[0, 620], [510, 620], [510, 535]], w: 11 }, { pts: [[510, 175], [510, 120], [1024, 120]], w: 11 }],
      pondRects: [[240, 190, 780, 520]],
      bridges: [[490, 180, 530, 530]],
      dirtRects: [[910, 102, 990, 138, 8]],
      patches: [[60, 575, 180, 680], [300, 634, 380, 686], [205, 300, 238, 480], [785, 250, 818, 450], [700, 70, 780, 106], [850, 134, 940, 176]],
    },
    start: [20, 620],
    npcs: [['teacher', 36, 586]],
    wild: ['slime', 'bat', 'ghost'],
    boss: { kind: 'ghost', x: 950, y: 120, en: 'Ghost King', vi: 'Vua Ma', lv: 6 },
    exit: [1000, 60, 1024, 180],
    decor: ['bush0', 'bush2', 'rock0', 'rock1'],
  },
  // ---------- Màn 4: Núi Đá ----------
  {
    base: 'rock', dry: true,
    trees: ['pine0', 'pine1', 'pine0', 'pine1', 'boulder0', 'boulder1'],
    hedge: ['rock0', 'rock1', 'boulder0'],
    open: [[0, 320, 360, 440], [240, 70, 360, 440], [240, 70, 710, 180], [590, 70, 710, 700], [590, 580, 1024, 700], [360, 200, 480, 320], [710, 300, 850, 450]],
    ground: {
      seed: 53, base: 'rock', dry: true,
      roads: [{ pts: [[0, 380], [300, 380], [300, 120], [650, 120], [650, 640], [1024, 640]], w: 11 }],
      dirtRects: [[910, 622, 990, 658, 8]],
      patches: [[120, 325, 200, 366], [250, 200, 350, 300], [380, 210, 470, 310], [450, 75, 540, 106], [600, 350, 638, 450], [720, 310, 840, 440], [760, 654, 840, 696]],
    },
    start: [20, 380],
    npcs: [['teacher', 60, 346]],
    wild: ['golem', 'bat', 'ghost'],
    boss: { kind: 'golem', x: 950, y: 640, en: 'Golem King', vi: 'Vua Người Đá', lv: 8 },
    exit: [1000, 580, 1024, 700],
    decor: ['boulder0', 'boulder1', 'rock0', 'rock1', 'pine1'],
  },
  // ---------- Màn 5: Lâu Đài Bóng Tối (boss lớn) ----------
  {
    base: 'castle',
    trees: ['tree_d0', 'tree_d1', 'tree_d2'],
    hedge: ['bush_d'],
    open: [[0, 330, 300, 440], [300, 128, 724, 520]],
    ground: {
      seed: 71, base: 'castle', floorPal: 'castle',
      floors: [[0, 330, 300, 440], [300, 120, 724, 520]],
      carpets: [[0, 374, 524, 396], [500, 226, 524, 396]],
    },
    start: [20, 385],
    npcs: [['teacher', 44, 350]],
    wild: [],
    boss: { kind: 'king', x: 512, y: 226, en: 'Skeleton King', vi: 'Vua Bộ Xương', lv: 8 },
    exit: null,
    decor: [],
    build(sc) {
      sc.place('wall', 512, 130, {});
      for (const x of [360, 440, 590, 670]) for (const y of [300, 470]) sc.place('pillar', x, y, { block: [-7, -5, 7, 0], r: 12 });
      for (const [x, y] of [[470, 222], [554, 222], [120, 336], [220, 336], [330, 520], [694, 520]]) sc.torch(x, y);
    },
  },
];

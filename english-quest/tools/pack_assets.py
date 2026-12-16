#!/usr/bin/env python3
"""Gói mọi PNG trong assets/ thành assets.js (data URI) để mở index.html bằng nhấp đúp,
không cần web server. Chạy lại mỗi khi thêm/sửa hình:  python3 tools/pack_assets.py"""
import base64, json, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
out = {}
for p in sorted((root / 'assets').rglob('*.png')):
    key = p.relative_to(root / 'assets').with_suffix('').as_posix()   # vd: chars/player
    out[key] = 'data:image/png;base64,' + base64.b64encode(p.read_bytes()).decode()
(root / 'assets.js').write_text('// Tự sinh bởi tools/pack_assets.py — đừng sửa tay.\nconst ASSETS = ' + json.dumps(out, indent=0) + ';\n')
print(f'{len(out)} hình -> assets.js')

#!/usr/bin/env python3
"""Tạo icon 512x512 bằng pixel-art tự vẽ trên lưới 32x32, phóng to x16.
Chỉ dùng thư viện chuẩn (zlib/struct) — xuất PNG RGB không nén phụ thuộc."""
import struct, zlib, os

S = 32
grid = [[(127, 212, 255)] * S for _ in range(S)]

def rect(x0, y0, x1, y1, c):
    for y in range(max(0, y0), min(S, y1)):
        for x in range(max(0, x0), min(S, x1)):
            grid[y][x] = c

def circle(cx, cy, r, c):
    for y in range(S):
        for x in range(S):
            if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                grid[y][x] = c

SKY = (127, 212, 255); SUN = (255, 201, 60); CLOUD = (255, 255, 255)
GREEN = (93, 162, 68); GREEN_D = (62, 122, 44); SOIL = (138, 90, 51)
WALL = (247, 232, 195); ROOF = (192, 57, 43); DOOR = (110, 69, 29)
WATER = (61, 155, 233); TRUNK = (110, 69, 29); LEAF = (46, 110, 29)

# Mặt trời + mây
circle(26, 5, 3, SUN); circle(26, 5, 2, (255, 217, 77))
rect(2, 3, 9, 5, CLOUD); rect(4, 2, 7, 4, CLOUD); rect(15, 6, 21, 8, CLOUD)
# Đồi + đồng cỏ
rect(0, 20, 32, 32, GREEN)
for x in range(32):
    if x % 4 == 0:
        rect(x, 21, x + 2, 32, GREEN_D)
# Ao nước góc phải dưới
circle(28, 29, 5, WATER); circle(27, 28, 3, (125, 212, 255))
# Ruộng đất nâu hàng dưới
rect(0, 27, 14, 32, SOIL)
for x in (2, 5, 8, 11):
    rect(x, 28, x + 1, 31, (125, 212, 255) if False else (255, 140, 30))  # cà rốt cam
    rect(x - 1, 27, x + 2, 28, GREEN_D)
# Nhà
rect(11, 15, 22, 24, WALL)
for i, w in enumerate((14, 12, 10, 8, 6)):
    rect(16 - w // 2, 11 + i, 16 + (w + 1) // 2, 12 + i, ROOF)
rect(16, 20, 19, 24, DOOR)
rect(12, 17, 14, 19, (159, 220, 255)); rect(19, 17, 21, 19, (159, 220, 255))
# Cây táo bên trái
rect(5, 16, 6, 21, TRUNK)
circle(5, 12, 4, LEAF); circle(4, 11, 2, (87, 181, 62))
for (ax, ay) in ((3, 11), (6, 13), (5, 9)):
    rect(ax, ay, ax + 1, ay + 1, (255, 46, 46))
# Gà nhỏ
rect(24, 22, 27, 24, (255, 255, 255)); rect(26, 21, 28, 22, (255, 255, 255))
rect(27, 20, 28, 21, (232, 68, 46)); rect(25, 24, 27, 25, (255, 170, 0))

SCALE = 512 // S
rows = []
for y in range(S):
    row = b''
    for x in range(S):
        row += bytes(grid[y][x]) * SCALE
    for _ in range(SCALE):
        rows.append(b'\x00' + row)
raw = b''.join(rows)

def chunk(tag, data):
    c = struct.pack('>I', len(data)) + tag + data
    return c + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)

png = b'\x89PNG\r\n\x1a\n'
png += chunk(b'IHDR', struct.pack('>IIBBBBB', 512, 512, 8, 2, 0, 0, 0))
png += chunk(b'IDAT', zlib.compress(raw, 9))
png += chunk(b'IEND', b'')

out = os.path.join(os.path.dirname(__file__), '..', 'www', 'icon-512.png')
with open(out, 'wb') as f:
    f.write(png)
print('Đã tạo', out, len(png), 'bytes')

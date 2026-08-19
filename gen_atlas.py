#!/usr/bin/env python3
"""Generate a simple RPG character parts texture atlas as PNG (fast version)."""
import struct, zlib, os

WIDTH, HEIGHT = 256, 256
OFFX, OFFY = 0, 0

def make_png(w, h, raw_rgba):
    def chunk(ctype, data):
        c = ctype + data
        return struct.pack('>I', len(data)) + c + struct.pack('>I', zlib.crc32(c) & 0xffffffff)
    raw = bytearray()
    row_size = w * 4
    for y in range(h):
        raw.append(0)  # filter none
        raw.extend(raw_rgba[y * row_size:(y + 1) * row_size])
    sig = b'\x89PNG\r\n\x1a\n'
    ihdr = chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0))
    idat = chunk(b'IDAT', zlib.compress(bytes(raw), 6))
    iend = chunk(b'IEND', b'')
    return sig + ihdr + idat + iend

buf = bytearray(WIDTH * HEIGHT * 4)

# Fill entire canvas with white background first
for i in range(0, len(buf), 4):
    buf[i] = 255     # R
    buf[i+1] = 255   # G
    buf[i+2] = 255   # B
    buf[i+3] = 255   # A

def set_px(x, y, r, g, b, a=255):
    x += OFFX
    y += OFFY
    if 0 <= x < WIDTH and 0 <= y < HEIGHT:
        i = (y * WIDTH + x) * 4
        buf[i:i+4] = bytes([r, g, b, a])

def rect(x, y, w, h, r, g, b, a=255):
    for dy in range(h):
        for dx in range(w):
            set_px(x+dx, y+dy, r, g, b, a)

def circle(cx, cy, rad, r, g, b, a=255):
    for dy in range(-rad, rad+1):
        for dx in range(-rad, rad+1):
            if dx*dx + dy*dy <= rad*rad:
                set_px(cx+dx, cy+dy, r, g, b, a)

# === HEAD (64x64 at 0,0) ===
OFFX, OFFY = 0, 0
circle(32, 28, 20, 80, 50, 30)     # hair
circle(32, 34, 18, 230, 190, 150)  # face
rect(22, 28, 5, 5, 40, 40, 60)     # left eye
rect(37, 28, 5, 5, 40, 40, 60)     # right eye
rect(23, 29, 3, 3, 255, 255, 255)  # left pupil
rect(38, 29, 3, 3, 255, 255, 255)  # right pupil
rect(28, 40, 8, 3, 180, 100, 80)   # mouth
rect(28, 50, 8, 10, 230, 190, 150) # neck

# === BODY (64x80 at 64,0) ===
OFFX, OFFY = 64, 0
rect(8, 4, 48, 52, 50, 80, 160)    # tunic
rect(0, 8, 12, 36, 230, 190, 150)  # left arm
rect(52, 8, 12, 36, 230, 190, 150) # right arm
rect(4, 48, 8, 8, 230, 190, 150)   # left hand
rect(52, 48, 8, 8, 230, 190, 150)  # right hand
rect(6, 42, 52, 8, 120, 80, 40)    # belt
rect(28, 40, 8, 10, 180, 150, 50)  # buckle
rect(28, 0, 8, 8, 230, 190, 150)   # neck

# === LEGS (48x64 at 128,0) ===
OFFX, OFFY = 128, 0
rect(4, 0, 16, 44, 50, 70, 120)    # left leg
rect(28, 0, 16, 44, 50, 70, 120)   # right leg
rect(2, 40, 18, 24, 100, 70, 40)   # left boot
rect(26, 40, 18, 24, 100, 70, 40)  # right boot

# === SWORD (64x16 at 0,80) ===
OFFX, OFFY = 0, 80
rect(28, 0, 4, 12, 200, 200, 210)  # blade
rect(20, 10, 16, 4, 160, 130, 40)  # guard
rect(26, 14, 6, 8, 100, 60, 30)    # handle

# === HELMET (64x64 at 192,0) ===
OFFX, OFFY = 192, 0
circle(32, 32, 28, 140, 140, 150)  # dome
rect(4, 30, 56, 8, 120, 120, 130)  # brim
rect(30, 8, 4, 30, 160, 140, 40)   # crest

# === ARMOR BODY (64x80 at 192,64) ===
OFFX, OFFY = 192, 64
rect(8, 4, 48, 52, 140, 140, 150)  # plate
rect(0, 8, 12, 36, 140, 140, 150)  # left shoulder
rect(52, 8, 12, 36, 140, 140, 150) # right shoulder
rect(6, 42, 52, 8, 100, 80, 40)    # belt
rect(28, 0, 8, 8, 230, 190, 150)   # neck

# === HOOD (64x64 at 64,192) ===
OFFX, OFFY = 64, 192
circle(32, 28, 24, 60, 80, 50)     # hood
circle(32, 34, 18, 230, 190, 150)  # face
rect(22, 28, 5, 5, 40, 40, 60)     # eye
rect(28, 40, 8, 3, 180, 100, 80)   # mouth

# === ROBE BODY (64x80 at 128,192) ===
OFFX, OFFY = 128, 192
rect(4, 4, 56, 60, 80, 40, 140)    # robe
rect(0, 8, 8, 40, 80, 40, 140)     # left sleeve
rect(56, 8, 8, 40, 80, 40, 140)    # right sleeve
circle(32, 6, 4, 200, 180, 50)     # clasp
rect(28, 0, 8, 8, 230, 190, 150)   # neck

# === PLATE LEGS (48x64 at 0,192) ===
OFFX, OFFY = 0, 192
rect(4, 0, 16, 44, 140, 140, 150)  # left plate leg
rect(28, 0, 16, 44, 140, 140, 150) # right plate leg
rect(2, 40, 18, 24, 130, 130, 140) # left boot
rect(26, 40, 18, 24, 130, 130, 140)# right boot

# Save
out_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'public', 'spine', 'char.png')
os.makedirs(os.path.dirname(out_path), exist_ok=True)
data = make_png(WIDTH, HEIGHT, buf)
with open(out_path, 'wb') as f:
    f.write(data)
print(f'OK: {out_path} ({len(data)} bytes)')

"""찍은 장들을 한 장에 모아 본다. 사용: python3 .claude/tools/sheet.py <폴더> <결과.png> [열 수=3]"""
import sys, glob
from PIL import Image
d, out = sys.argv[1], sys.argv[2]
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 3
fs = sorted(glob.glob(d + '/*.png'))
im0 = Image.open(fs[0]); w = 640; h = int(im0.height * w / im0.width)
S = Image.new('RGB', (cols * w, ((len(fs) + cols - 1) // cols) * h), 'white')
for i, f in enumerate(fs):
    S.paste(Image.open(f).resize((w, h)), ((i % cols) * w, (i // cols) * h))
S.save(out)

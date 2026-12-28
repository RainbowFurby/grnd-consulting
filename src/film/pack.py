"""Turns rendered PNG frames into the WebP files the site loads: python pack.py FROM TO"""
import glob, os, sys
from PIL import Image

src, dst = sys.argv[1:3]
os.makedirs(dst, exist_ok=True)
for path in sorted(glob.glob(src + '/*.png')):
    name = '%02d.webp' % int(os.path.basename(path)[:-4])
    Image.open(path).convert('RGB').save(os.path.join(dst, name), quality=68, method=6)

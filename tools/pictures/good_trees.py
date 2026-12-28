"""Makes the website copies of Good Trees. Reads a folder with one JPEG per scan, writes a/trees/*.webp and prints the sizes for js/trees.js.
usage: python3 tools/pictures/good_trees.py FOLDER_WITH_33_PICTURES path/to/site"""
import glob, io, os, re, sys
from PIL import Image, ImageCms, ImageOps
Image.MAX_IMAGE_PIXELS = None
ORDER = '212 309 839 308 293 311 626 394 375 119 304 49 79 240 244 300 74 841 369 362 63 65 73 101 77 78 298 76 830 822 388 651 60'.split()
src, site = sys.argv[1:3]; out = os.path.join(site, 'a/trees'); os.makedirs(out, exist_ok=True)
found = {}
for f in glob.glob(os.path.join(src, '*')):
    m = re.search(r'(?:GDD[-_])?0*(\d+)', os.path.basename(f))
    if m and re.search(r'\.(jpe?g|png|tiff?)$', f, re.I):
        assert m[1] not in found, ('two files for scan', m[1]); found[m[1]] = f
assert set(found) == set(ORDER), ('missing', set(ORDER) - set(found), 'extra', set(found) - set(ORDER))
srgb = ImageCms.createProfile('sRGB'); sheets = [(48, Image.new('RGB', (6 * 50, 6 * 50), 'white')), (160, Image.new('RGB', (6 * 162, 6 * 162), 'white')), (400, Image.new('RGB', (6 * 402, 6 * 402), 'white'))]
sizes = []
for k, n in enumerate(ORDER):
    im = Image.open(found[n]); prof = im.info.get('icc_profile'); im.draft(im.mode, (2400, 2400)); im = ImageOps.exif_transpose(im)
    im.thumbnail((1600, 1600), Image.LANCZOS)
    if prof: im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(prof)), srgb, outputMode='RGB')
    im = im.convert('RGB'); im.save(f'{out}/{n}.webp', quality=86, method=5); w, h = im.size; sizes.append(f'{w}x{h}')
    for s, sheet in sheets:
        a, b = (s, max(1, int(s * h / w + .5))) if w >= h else (max(1, int(s * w / h + .5)), s)          # rounded as in js/trees.js
        sheet.paste(im.resize((a, b), Image.LANCZOS), (k % 6 * (s + 2) + 1, k // 6 * (s + 2) + 1))
for (s, sheet), name in zip(sheets, ('small', 'medium', 'mid')): sheet.save(f'{out}/{name}.webp', quality=84, method=5)
print(' '.join(sizes))

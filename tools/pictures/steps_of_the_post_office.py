# Makes the picture files for Steps of the Post Office: two small sheets and one file per scan. Whole pictures, only resized.
# usage: python3 tools/pictures/steps_of_the_post_office.py FOLDER_WITH_85_JPGS path/to/site/a/steps
# The 85 pictures are already whole frames, square, 1000 by 1000. How they were made from the film scans is not in this repository.
import sys, os
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
keys = sorted((f[:-4] for f in os.listdir(src) if f.endswith('.jpg')), key=int)
assert len(keys) == 85, len(keys)
ims = [Image.open(os.path.join(src, k + '.jpg')).convert('RGB') for k in keys]
assert all(i.size == (1000, 1000) for i in ims)
for name, s, g in (('small', 48, 50), ('medium', 160, 162)):
    sh = Image.new('RGB', (g * 10, g * 9), 'white')
    for n, im in enumerate(ims):
        t = im.resize((s, s), Image.LANCZOS); x, y = n % 10 * g, n // 10 * g
        sh.paste(t.resize((g, g)), (x, y)); sh.paste(t, (x + 1, y + 1))
    sh.save(f'{out}/{name}.webp', quality=86, method=6)
for k, im in zip(keys, ims): im.save(f'{out}/{k}.webp', quality=82, method=5)

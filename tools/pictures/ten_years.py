"""Adds pictures to 10 Years: makes every size the site needs, and updates the dates and the counts.

usage: python3 tools/pictures/ten_years.py FOLDER path/to/site

FOLDER holds only the new pictures, one per day, each named for its date, such as 2026-12-23.jpg. They are read, never changed.
Needs Python 3.9 or newer with Pillow, and pillow-heif for .heic files. Work on a branch: the files in site/ change at once.

site/a/ten/day/ has one picture per day, 720 by 960. All smaller sizes are made from those, so nothing loses quality from month to
month. Where each picture stands in the sheets is fixed by days['ten-years'] in site/js/tiles.js; keep the two in step.
"""
import datetime, io, math, os, re, shlex, sys
from concurrent.futures import ThreadPoolExecutor
from zoneinfo import ZoneInfo
from PIL import Image, ImageCms, ImageOps

# Greg took these days out. They never come back.
OUT = set('2016-11-02 2017-08-10 2021-09-30 2024-06-07 2025-03-16 2025-03-21 2025-03-26 2025-03-31 2025-06-23 2025-06-29 2026-04-24 2026-06-07 2026-08-28'.split())
W, H, ACROSS, PER = 720, 960, 11, 121
SHEETS = (('small', 64, 17, 22), ('medium', 56, 38, 50))      # name, pictures across, width and height of a place; the picture itself is 2 smaller each way


def stop(why):
    sys.exit(f'Nothing was changed. {why}')


def new_pictures(folder, have):
    """The files to add, by date. Stops at anything that doesn't fit the rules."""
    found = {}
    for name in sorted(os.listdir(folder)):
        if name.startswith('.'):
            continue
        m = re.fullmatch(r'(\d{4}-\d\d-\d\d)\.(jpe?g|png|webp|tiff?|heic)', name, re.I)
        if not m:
            stop(f'{name} is not a picture named for its date, like 2026-12-23.jpg.')
        try:
            day = datetime.date.fromisoformat(m[1])
        except ValueError:
            stop(f'{name}: there is no such date.')
        if day > datetime.datetime.now(ZoneInfo('America/New_York')).date():
            stop(f'{name} is in the future.')
        if m[1] in OUT:
            stop(f'Greg took {m[1]} out of 10 Years. It stays out.')
        if m[1] in have or m[1] in found:
            stop(f'There is already a picture for {m[1]}. Greg chooses which one stays.')
        found[m[1]] = os.path.join(folder, name)
    return found or stop('There is no new picture in that folder.')


def prepare(path):
    """One picture, upright, whole, in sRGB, at 720 by 960. Never cropped: another shape stands on white."""
    if path.lower().endswith('.heic'):
        try:
            import pillow_heif
        except ImportError:
            stop('.heic files need pillow-heif. Ask for the pictures as JPEG instead.')
        pillow_heif.register_heif_opener()
    im = Image.open(path)
    profile = im.info.get('icc_profile')
    im = ImageOps.exif_transpose(im).convert('RGB')
    if im.width < W and im.height < H:
        stop(f'{os.path.basename(path)} is only {im.width} by {im.height}. It may be a small copy; ask Greg for the original.')
    k = min(W / im.width, H / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    if profile:
        im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(profile)), ImageCms.createProfile('sRGB'), outputMode='RGB')
    if im.size == (W, H):
        return im
    print(f'  {os.path.basename(path)} is not 3 by 4. It is shown whole, on white. Tell Greg.')
    page = Image.new('RGB', (W, H), 'white')
    page.paste(im, ((W - im.width) // 2, (H - im.height) // 2))
    return page


def day(site, date):
    return Image.open(f'{site}/a/ten/day/{date}.webp').convert('RGB')


def make_grid(site, g, dates):
    """The two larger kinds of sheet for one grid of 121 days: mid, the whole grid, and near, three rows to a file."""
    some = dates[g * PER:(g + 1) * PER]
    mid = Image.new('RGB', (ACROSS * 98 - 2, ACROSS * 130 - 2), 'white')
    for first in range(0, len(some), 3 * ACROSS):
        part = some[first:first + 3 * ACROSS]
        near = Image.new('RGB', (min(ACROSS, len(part)) * 270, math.ceil(len(part) / ACROSS) * 360), 'white')
        for i, date in enumerate(part):
            im, n = day(site, date), first + i
            near.paste(im.resize((270, 360), Image.LANCZOS), (i % ACROSS * 270, i // ACROSS * 360))
            mid.paste(im.resize((96, 128), Image.LANCZOS), (n % ACROSS * 98, n // ACROSS * 130))
        near.save(f'{site}/a/ten/near/g{g + 1:02d}-{first // (3 * ACROSS) + 1}.webp', quality=85, method=6)
    mid.save(f'{site}/a/ten/mid/g{g + 1:02d}.jpg', quality=82, optimize=True)


def make_small(site, dates):
    """The two sheets that hold every day. Each picture's own edge fills the white line round it, so no light line shows on the wall."""
    def sizes(date):
        im = day(site, date)
        return [im.resize((w - 2, h - 2), Image.LANCZOS) for _, _, w, h in SHEETS]
    with ThreadPoolExecutor() as pool:
        small = list(pool.map(sizes, dates))
    for k, (name, a, w, h) in enumerate(SHEETS):
        page = Image.new('RGB', (a * w, math.ceil(len(dates) / a) * h), 'white')
        for i, all_sizes in enumerate(small):
            im, x, y = all_sizes[k], i % a * w, i // a * h
            page.paste(im.resize((w, h)), (x, y))
            page.paste(im, (x + 1, y + 1))
        page.save(f'{site}/a/ten/{name}.webp', quality=82, method=6)


def long_date(d):
    d = datetime.date.fromisoformat(d)
    return f'{d:%B} {d.day}, {d.year}'


DATES = re.compile(r"(export const dates = \(\n)(.*?)(\n\)\.split\(' '\);)", re.S)


def read_dates(js):
    return re.findall(r'\d{4}-\d\d-\d\d', DATES.search(js)[2])


def write_dates(js, dates):
    lines = [' '.join(dates[i:i + 10]) for i in range(0, len(dates), 10)]
    return DATES.sub(lambda m: m[1] + "\n".join(f"  '{t} ' +" for t in lines[:-1]) + f"\n  '{lines[-1]}'" + m[3], js)


def write_page(html, old, dates):
    """The counts and the list of grids in index.html, which browsers without scripts and screen readers use."""
    def once(pattern, new, text):
        text, n = re.subn(pattern, lambda m: new, text)
        return text if n else stop(f'index.html has changed: {pattern} is not there any more.')
    total = int(re.search(r'wall-name">([\d,]+) pictures', html)[1].replace(',', ''))
    html = once(rf'(?<![\d,]){total:,} pictures', f'{total + len(dates) - old:,} pictures', html)
    html = once(rf'the grid of {old:,} pictures', f'the grid of {len(dates):,} pictures', html)
    html = once(rf'<a href="#ten-years">10 Years</a> <span>{old:,}</span>', f'<a href="#ten-years">10 Years</a> <span>{len(dates):,}</span>', html)
    grids = [dates[i:i + PER] for i in range(0, len(dates), PER)]
    items = '\n'.join(f'<li><a href="a/ten/mid/g{g + 1:02d}.jpg">{long_date(d[0])} to {long_date(d[-1])}</a></li>' for g, d in enumerate(grids))
    return once(r'<li><a href="a/ten/mid/g01\.jpg">(?:.|\n)*?(?=\n *</ul>)', items, html)


def main(folder, site):
    data, page = f'{site}/js/data.js', f'{site}/index.html'
    js, html = open(data, encoding='utf-8').read(), open(page, encoding='utf-8').read()
    old = read_dates(js)
    found = new_pictures(folder, set(old))
    dates = sorted(old + list(found))
    js, html = write_dates(js, dates), write_page(html, len(old), dates)
    ready = {d: prepare(p) for d, p in found.items()}      # everything is checked before the first file is written
    for d, im in ready.items():
        im.save(f'{site}/a/ten/day/{d}.webp', quality=80, method=4)
    for g in range(dates.index(min(found)) // PER, math.ceil(len(dates) / PER)):
        make_grid(site, g, dates)
    make_small(site, dates)
    open(data, 'w', encoding='utf-8', newline='\n').write(js)
    open(page, 'w', encoding='utf-8', newline='\n').write(html)
    print(f'{len(found)} added: {", ".join(sorted(found))}.\n10 Years now has {len(dates):,} pictures, {long_date(dates[0])} to {long_date(dates[-1])}.')
    print(f'Next: node tools/check.mjs {shlex.quote(site)}\nThen look at the new days in a browser, show Greg, and put the new counts in docs/STATUS.md.')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(*sys.argv[1:])

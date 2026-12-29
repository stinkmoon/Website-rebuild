"""Finds new days for 10 Years in Greg's shared Drive folder and adds them to the site. The job in .github/workflows/ten-years.yml runs it.

usage: TEN_YEARS_FOLDER=link python3 tools/pictures/ten_years_drive.py REPORT_FOLDER [--look]
       TEN_YEARS_FOLDER=link python3 tools/pictures/ten_years_drive.py --seen DATE [DATE ...]

--look only reports: nothing in this repository changes.
--seen says that Greg has decided about these days, so that they are not reported again. See "10 Years by itself" in docs/HOW-IT-RUNS.md.

The link to the folder is private: it stays in a GitHub secret, never in a file here. Drive is only read.
Only a new day with a sound picture goes on the site. Everything else is written down for Greg and left alone.
REPORT_FOLDER gets message.txt (the words for the commit, only when days were added), greg.md (what waits for Greg; empty if nothing) and dates.txt.
"""
import datetime, hashlib, html, json, os, re, sys, tempfile, urllib.request
from zoneinfo import ZoneInfo
from PIL import Image, ImageOps
import ten_years

HERE = os.path.dirname(os.path.abspath(__file__))
TOP = os.path.dirname(os.path.dirname(HERE))
SITE, STATUS, SEEN = f'{TOP}/site', f'{TOP}/docs/STATUS.md', f'{HERE}/ten-years-seen.json'
MOST = 31      # more new days than this at once is not a normal week: Greg looks first
TODAY = datetime.datetime.now(ZoneInfo('America/New_York')).date()


def fetch(url):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=90) as r:
            return r.read()
    except Exception as e:      # the address holds the private link, so it is not repeated here
        raise RuntimeError(f'Drive did not answer: {type(e).__name__} {getattr(e, "code", "")}') from None


def changed_on(text):
    """The day in Drive's own words: a time for today, "Dec 23" for this year, "12/23/25" for earlier ones. None if it says something else."""
    text = text.strip()
    if re.fullmatch(r'\d{1,2}:\d\d\s*[ap]m', text, re.I):
        return TODAY
    for form in ('%b %d %Y', '%m/%d/%y', '%m/%d/%Y', '%b %d, %Y'):
        try:
            d = datetime.datetime.strptime(f'{text} {TODAY.year}' if form == '%b %d %Y' else text, form).date()
            return d.replace(year=d.year - 1) if d > TODAY + datetime.timedelta(1) else d
        except ValueError:
            pass


def listing():
    """Every file in the folder: (name, id, day it was last changed)."""
    link = os.environ.get('TEN_YEARS_FOLDER', '').strip()
    m = re.search(r'(?:folders/|[?&]id=|^)([\w-]{20,})', link)
    if not m:
        sys.exit('The secret TEN_YEARS_FOLDER is missing or is not a link to a Drive folder.')
    page = fetch(f'https://drive.google.com/embeddedfolderview?id={m[1]}#list').decode('utf-8', 'replace')
    ids = re.findall(r'id="entry-([\w-]+)"', page)
    names = [html.unescape(n).strip() for n in re.findall(r'flip-entry-title">([^<]*)<', page)]
    days = [changed_on(html.unescape(t)) for t in re.findall(r'flip-entry-last-modified"><div>([^<]*)<', page)]
    if not ids or not len(ids) == len(names) == len(days):
        sys.exit(f'Drive\'s list looks different now ({len(ids)} files, {len(names)} names, {len(days)} days). Nothing was changed.')
    return list(zip(names, ids, days))


def mark(file_id):
    return hashlib.sha256(file_id.encode()).hexdigest()[:16]      # tells whether it is the same file, without giving the file away


def sort_out(files, have, seen):
    """What is new, and what Greg should know about."""
    by_day, new, notes, odd = {}, {}, [], 0
    for name, file_id, when in files:
        m = re.fullmatch(r'(\d{4}-\d\d-\d\d)\.(\w+)', name)
        try:
            datetime.date.fromisoformat(m[1])
        except (TypeError, ValueError):
            odd += 1
            continue
        by_day.setdefault(m[1], []).append((m[2].lower(), file_id, when))
    if odd:
        notes.append(f'{odd} file(s) in the folder are not named for a day, like 2026-12-23.jpg. They were left alone.')      # no names: this ends up on a public page
    for day in sorted(by_day):
        found = by_day[day]
        ext, file_id, when = found[0]
        old = seen.get(day)
        if day in ten_years.OUT:
            continue
        if len(found) > 1:
            notes.append(f'**{day}**: there are {len(found)} pictures for this day in Drive. Which one should it be?')
        elif day in have:
            if old and (old[0] != mark(file_id) or when and old[1] and (when - datetime.date.fromisoformat(old[1])).days > 1):
                notes.append(f'**{day}**: the picture in Drive was swapped or changed. The site still shows the earlier one.')
        elif old and old[0] == mark(file_id):
            continue      # Greg said to leave this one off
        elif datetime.date.fromisoformat(day) > TODAY:
            notes.append(f'**{day}**: this day is still to come. The picture waits.')
        else:
            new[day] = found[0]
    for day in sorted(have - set(by_day)):
        if seen.get(day) != 'gone':
            notes.append(f'**{day}**: the picture is no longer in Drive. The site still shows it.')
    return new, notes


def trouble(path):
    """Why a picture should wait for Greg, or None."""
    try:
        if path.endswith('.heic'):
            import pillow_heif
            pillow_heif.register_heif_opener()
        with Image.open(path) as im:
            im.load()
            w, h = ImageOps.exif_transpose(im).size
    except Exception:
        return 'the file could not be opened'
    if w > h:
        return f'it lies on its side ({w:,} by {h:,})'
    if w < ten_years.W or h < ten_years.H:
        return f'it is very small ({w:,} by {h:,})'
    if abs(w / h - .75) > .004:
        return f'it is not 3 by 4 ({w:,} by {h:,})'


def record(files, days, seen):
    here = {name[:10]: [mark(i), when and when.isoformat()] for name, i, when in files if re.match(r'\d{4}-\d\d-\d\d\.', name)}
    for day in days:
        seen[day] = here.get(day, 'gone')
    lines = ',\n'.join(f'{json.dumps(k)}: {json.dumps(v)}' for k, v in sorted(seen.items()))
    with open(SEEN, 'w', encoding='utf-8', newline='\n') as f:
        f.write('{\n' + lines + '\n}\n')


def write_status(old, dates):
    """The three places in docs/STATUS.md that count 10 Years."""
    text = open(STATUS, encoding='utf-8').read()

    def once(pattern, new):
        nonlocal text
        text, n = re.subn(pattern, new, text)
        if n != 1:
            raise RuntimeError(f'docs/STATUS.md has changed: {pattern} is there {n} times.')
    once(rf'\| 10 Years \| {old:,} \|', f'| 10 Years | {len(dates):,} |')
    total = int(re.search(r'^([\d,]+) pictures, counting', text, re.M)[1].replace(',', ''))
    once(rf'(?m)^{total:,} pictures, counting', f'{total + len(dates) - old:,} pictures, counting')
    once(r'10 Years runs from \w+ \d+, \d{4} to \w+ \d+, \d{4}\.', f'10 Years runs from {ten_years.long_date(dates[0])} to {ten_years.long_date(dates[-1])}.')
    open(STATUS, 'w', encoding='utf-8', newline='\n').write(text)


def main(out, look):
    seen = json.load(open(SEEN, encoding='utf-8'))
    old = ten_years.read_dates(open(f'{SITE}/js/data.js', encoding='utf-8').read())
    files = listing()
    print(f'{len(files):,} files in Drive, {len(old):,} days on the site.')
    if len(files) < .95 * len(old):
        sys.exit('Drive\'s list is far too short, so it is not to be trusted. Nothing was changed.')
    new, notes = sort_out(files, set(old), seen)
    if len(new) > MOST:
        notes.insert(0, f'**{len(new)} new days at once**, from {min(new)} to {max(new)}. That is unusual, so none of them was added.')
        new = {}
    with tempfile.TemporaryDirectory() as folder:
        for day, (ext, file_id, _) in list(new.items()):
            if ext not in ('jpg', 'jpeg', 'png', 'webp', 'tif', 'tiff', 'heic'):
                why = f'a .{ext} file can\'t go on the site as it is'
            else:
                path = f'{folder}/{day}.{ext}'
                with open(path, 'wb') as f:
                    f.write(fetch(f'https://drive.usercontent.google.com/download?id={file_id}&export=download&confirm=t'))
                why = trouble(path)
                if why:
                    os.remove(path)
            if why:
                notes.append(f'**{day}**: the new picture waits, because {why}.')
                del new[day]
        if new and not look:
            ten_years.main(folder, SITE)
            dates = ten_years.read_dates(open(f'{SITE}/js/data.js', encoding='utf-8').read())
            write_status(len(old), dates)
            record(files, new, seen)
    os.makedirs(out, exist_ok=True)
    added = sorted(new)
    open(f'{out}/dates.txt', 'w').write('\n'.join(added))
    open(f'{out}/greg.md', 'w', encoding='utf-8').write('\n'.join(f'- {n}' for n in notes))
    if added and not look:
        some = ', '.join(added) if len(added) < 6 else f'{len(added)} days from {added[0]} to {added[-1]}'
        open(f'{out}/message.txt', 'w', encoding='utf-8').write(f'10 Years: add {some}\n\nAdded by the daily job, from the pictures Greg picked. 10 Years now has {len(dates):,} pictures.\n')
    print(('Would add: ' if look else 'Added: ') + (', '.join(added) or 'nothing'))
    print('Waiting for Greg:\n' + '\n'.join(notes) if notes else 'Nothing waits for Greg.')


if __name__ == '__main__':
    a = sys.argv[1:]
    if len(a) > 1 and a[0] == '--seen' and all(re.fullmatch(r'\d{4}-\d\d-\d\d', d) for d in a[1:]):
        record(listing(), a[1:], json.load(open(SEEN, encoding='utf-8')))
    elif a and not a[0].startswith('-') and a[1:] in ([], ['--look']):
        main(a[0], bool(a[1:]))
    else:
        sys.exit(__doc__)

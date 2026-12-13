"""Build the static gallery index and WebP previews, without touching originals."""
from hashlib import sha256
import json
import re
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:
    raise SystemExit('Pillow is required. Run: python -m pip install Pillow')

ROOT = Path(__file__).resolve().parent
PHOTOS = ROOT / 'photos'
THUMBS = ROOT / 'thumbs'
FORMATS = {'.jpg', '.jpeg', '.png', '.gif', '.webp', '.avif'}
SIZE = (600, 900)
QUALITY = 78


def make_preview(source, destination):
    with Image.open(source) as image:
        # Read the first frame only; the full animated file stays available in the viewer.
        if image.getexif().get(274) in (5, 6, 7, 8):
            image.thumbnail(SIZE[::-1], Image.Resampling.LANCZOS)
        else:
            image.thumbnail(SIZE, Image.Resampling.LANCZOS)
        image = ImageOps.exif_transpose(image)
        image = image.convert('RGBA' if image.has_transparency_data else 'RGB')
        tmp = destination.with_suffix('.tmp')
        image.save(tmp, 'WEBP', quality=QUALITY)
        tmp.replace(destination)
        return image.size


def find_covers():
    # A custom format takes priority over the bundled WebP; keep the latter as a backup.
    choices = [p for p in (ROOT / 'assets').iterdir() if p.is_file()
               and p.stem.lower() == 'dream' and p.suffix.lower() in FORMATS]
    if not choices:
        return {}
    chosen = max(choices, key=lambda p: (p.suffix.lower() != '.webp', p.stat().st_mtime_ns))
    return {'dream': chosen.name}


def clean_thumbnails(entries):
    active = {entry['thumb'] for entry in entries}
    removed = 0
    for file in THUMBS.iterdir():
        if file.name in active or not re.fullmatch(r'[0-9a-f]{24}\.webp', file.name):
            continue
        if file.is_file() and not file.is_symlink():
            file.unlink()
            removed += 1
    return removed


def main():
    PHOTOS.mkdir(exist_ok=True)
    THUMBS.mkdir(exist_ok=True)
    entries = []
    failed = created = 0
    for source in sorted(PHOTOS.iterdir()):
        if source.suffix.lower() not in FORMATS or not source.is_file():
            continue
        path = source.name
        try:
            stat = source.stat()
            key = f'{path}|{stat.st_size}|{stat.st_mtime_ns}|{SIZE}|{QUALITY}'
            name = sha256(key.encode()).hexdigest()[:24] + '.webp'
            dest = THUMBS / name
            if dest.exists():
                with Image.open(dest) as thumb:
                    width, height = thumb.size
            else:
                width, height = make_preview(source, dest)
                created += 1
            entries.append(dict(path=path, thumb=name, width=width, height=height))
        except (OSError, ValueError, Image.DecompressionBombError) as error:
            print(f'Skipping {path}: {error}')
            failed += 1

    tmp = PHOTOS / 'list.js.tmp'
    photos = json.dumps(entries, ensure_ascii=False, separators=(',', ':'))
    covers = json.dumps(find_covers())
    tmp.write_text(f'window.photos = {photos};\nwindow.covers = {covers};\n', encoding='utf-8')
    tmp.replace(PHOTOS / 'list.js')
    # Only prune after the complete index has been written successfully.
    removed = clean_thumbnails(entries) if not failed else 0
    print(f'Photos: {len(entries)} | New thumbnails: {created} | Removed: {removed} | Failed: {failed}')
    if failed:
        raise SystemExit(1)


if __name__ == '__main__':
    main()

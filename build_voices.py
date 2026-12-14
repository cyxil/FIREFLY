"""Pair UTF-8 transcripts and WAV clips for the static voice archive."""
from array import array
import json
from operator import mul
from pathlib import Path
import sys
import wave

ROOT = Path(__file__).resolve().parent / 'audio'
CHARACTERS = {'firefly': '流萤', 'moguang': '流萤·末光'}


def analyze(path):
    with wave.open(str(path), 'rb') as clip:
        frames = clip.getnframes()
        if not frames or clip.getsampwidth() != 2:
            raise ValueError('Expected non-empty 16-bit PCM WAV')
        duration = frames / clip.getframerate()
        samples = array('h', clip.readframes(frames))
        if len(samples) != frames * clip.getnchannels():
            raise ValueError('Incomplete WAV file')
    if sys.byteorder != 'little':
        samples.byteswap()
    # Store a compact envelope so the browser can draw the wave before playback.
    peaks = []
    bars = 112
    for i in range(bars):
        window = samples[i * len(samples) // bars:(i + 1) * len(samples) // bars]
        rms = (sum(map(mul, window, window)) / max(1, len(window))) ** .5
        peaks.append(rms)
    maximum = max(peaks) or 1
    return round(duration, 2), ''.join(f'{round(15 * (p / maximum) ** .7):x}' for p in peaks)


def main():
    archive = {}
    errors = []
    for key, name in CHARACTERS.items():
        folder = ROOT / name
        folder.mkdir(parents=True, exist_ok=True)
        files = [p for p in folder.iterdir() if p.is_file()]
        texts = {p.stem: p for p in files if p.suffix.lower() == '.lab'}
        clips = {p.stem: p for p in files if p.suffix.lower() == '.wav'}
        entries = []
        for stem in sorted(texts.keys() | clips.keys()):
            if stem not in texts or stem not in clips:
                errors.append(f'{name}/{stem}: 缺少同名 .lab 或 .wav 文件')
                continue
            try:
                text = texts[stem].read_text(encoding='utf-8-sig').strip()
                if not text:
                    raise ValueError('空白台词')
                duration, peaks = analyze(clips[stem])
                entries.append(dict(file=clips[stem].name, text=text, duration=duration, peaks=peaks))
            except (OSError, ValueError, EOFError, wave.Error) as error:
                errors.append(f'{name}/{stem}: {error}')
        archive[key] = dict(folder=name, entries=entries)
        print(f'{name}: {len(entries)} 段语音')
    if errors:
        print(*errors, sep='\n')
        raise SystemExit('请修复后重新运行。原清单未覆盖。')
    tmp = ROOT / 'list.js.tmp'
    data = json.dumps(archive, ensure_ascii=False, separators=(',', ':'))
    tmp.write_text(f'window.voiceData = {data};\n', encoding='utf-8')
    tmp.replace(ROOT / 'list.js')


if __name__ == '__main__':
    main()

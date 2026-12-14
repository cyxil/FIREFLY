"""Preview the two site manifests offline; opt in to a non-deleting R2 copy."""
import argparse
import json
import os
import re
from pathlib import Path
import shutil
import subprocess
import tempfile

from build_voices import AUDIO_FORMATS, preferred_clips

ROOT = Path(__file__).resolve().parent
DEST = 'r2:liuyingwiki'
IMAGES = {'.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif'}


def read_index(folder, variable):
    path = ROOT / folder / 'list.js'
    data = path.read_text(encoding='utf-8-sig')
    prefix = f'window.{variable} = '
    if not data.startswith(prefix):
        raise ValueError(f'清单格式不正确：{path}')
    # photos/list.js includes a second assignment for the homepage cover.
    value, end = json.JSONDecoder().raw_decode(data, len(prefix))
    if not data[end:].startswith(';'):
        raise ValueError(f'清单不完整：{path}')
    return value


def plan():
    photos = read_index('photos', 'photos')
    voices = read_index('audio', 'voiceData')
    groups = [
        ('photos', 'image', [row['path'] for row in photos], IMAGES),
        ('thumbs', 'image/thumbs', [row['thumb'] for row in photos], {'.webp'}),
    ]
    for key, folder, target in [('firefly', '流萤', 'liuying'), ('moguang', '流萤·末光', 'moguang')]:
        names = [row['file'] for row in voices[key]['entries']]
        groups.append((f'audio/{folder}', f'audio/{target}', names, AUDIO_FORMATS))

    for local, remote, names, extensions in groups:
        folder = ROOT / local
        if folder.resolve() != folder:
            raise ValueError(f'请勿使用链接目录：{local}')
        if len(names) != len(set(names)):
            raise ValueError(f'清单中有重复文件：{local}')
        for name in names:
            if (not name or any(c in name for c in '/\\:\n\r\0')
                    or Path(name).suffix.lower() not in extensions):
                raise ValueError(f'清单中的文件名不合法：{name!r}')
            path = folder / name
            if path.is_symlink() or not path.is_file() or not path.stat().st_size:
                raise ValueError(f'文件不存在、为空或为链接：{path}')
        if local != 'thumbs':
            files = [p for p in folder.iterdir() if p.is_file() and p.suffix.lower() in extensions]
            if local.startswith('audio/'):
                files = preferred_clips(files).values()
            actual = {p.name for p in files}
            if actual != set(names):
                raise ValueError(f'{local} 与清单不一致，请先更新照片墙或角色语音。')
        yield folder, f'{DEST}/{remote}', names


def rclone_exe():
    if os.name == 'nt':
        installed = Path(os.environ['LOCALAPPDATA']) / 'Microsoft/WinGet/Links/rclone.exe'
        if installed.is_file():
            return str(installed)
    exe = shutil.which('rclone')
    if not exe or Path(exe).resolve().is_relative_to(ROOT):
        raise SystemExit('请先安装 rclone（不要放入项目目录）。')
    return exe


def settings_path():
    return Path(os.environ['LOCALAPPDATA']) / 'FireflyWiki' / 'liuyingwiki.dpapi'


def r2_env(endpoint, access, secret):
    endpoint = endpoint.lower().rstrip('/')
    if not re.fullmatch(r'https://[a-f0-9]{32}(?:\.(?:eu|fedramp))?\.r2\.cloudflarestorage\.com', endpoint):
        raise ValueError('请填写 R2 概述中的 S3 API 地址，包含 https://，不含桶名。不要填 CDN 域名。')
    if not access or not secret or any(c.isspace() for c in access + secret):
        raise ValueError('请填写访问密钥 ID 和机密访问密钥，不能包含空格。')
    # A dedicated child environment, not command-line arguments or a plaintext config.
    env = {k: v for k, v in os.environ.items() if not k.upper().startswith('RCLONE_')}
    env.update(RCLONE_CONFIG='NUL', RCLONE_CONFIG_R2_TYPE='s3',
               RCLONE_CONFIG_R2_PROVIDER='Cloudflare', RCLONE_CONFIG_R2_ENDPOINT=endpoint,
               RCLONE_CONFIG_R2_ACCESS_KEY_ID=access, RCLONE_CONFIG_R2_SECRET_ACCESS_KEY=secret,
               RCLONE_CONFIG_R2_REGION='auto', RCLONE_CONFIG_R2_NO_CHECK_BUCKET='true')
    return env


def test_access(exe, env):
    result = subprocess.run([exe, 'lsf', DEST, '--max-depth', '1', '--retries', '1',
                             '--low-level-retries', '1', '--s3-no-check-bucket'],
                            env=env, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, timeout=25)
    if result.returncode:
        if b'403' in result.stderr or b'AccessDenied' in result.stderr:
            raise ValueError('R2 拒绝访问。请检查密钥以及 liuyingwiki 的对象读写权限。')
        raise ValueError('无法列出 liuyingwiki。请检查网络、S3 地址、桶名和密钥。')


def configure(exe):
    import tkinter as tk
    from tkinter import messagebox, ttk
    import win32crypt
    window = tk.Tk()
    window.title('流萤 · 配置 R2 同步')
    frame = ttk.Frame(window, padding=20)
    frame.pack(fill='both', expand=True)
    frame.columnconfigure(0, weight=1)
    ttk.Label(frame, text='liuyingwiki  ·  测试只读取目录，不会上传或删除文件。').grid(sticky='w')
    fields = []
    for label in ('S3 API 地址（https://…r2.cloudflarestorage.com）', '访问密钥 ID（Access Key ID）',
                  '机密访问密钥（Secret Access Key，不是令牌值）'):
        ttk.Label(frame, text=label).grid(sticky='w', pady=(14, 4))
        field = ttk.Entry(frame, width=64, show='*' if fields else '')
        field.grid(sticky='ew')
        fields.append(field)
    fields[0].focus_set()
    ttk.Label(frame, text='验证通过后，凭证将使用当前 Windows 用户加密，保存在项目目录之外。').grid(sticky='w', pady=14)

    def save():
        button.configure(state='disabled', text='正在验证，请稍候…')
        window.update_idletasks()
        try:
            data = [entry.get().strip() for entry in fields]
            test_access(exe, r2_env(*data))
            protected = win32crypt.CryptProtectData(json.dumps(data).encode(), None, None, None, None, 1)
            path = settings_path()
            path.parent.mkdir(exist_ok=True)
            tmp = path.with_suffix('.tmp')
            tmp.write_bytes(protected)
            tmp.replace(path)
        except ValueError as e:
            messagebox.showerror('未保存', str(e))
        except subprocess.TimeoutExpired:
            messagebox.showerror('未保存', '连接 R2 超时，请检查网络并重试。')
        except Exception:
            messagebox.showerror('未保存', '请检查 rclone 安装及 Windows 本地配置目录写入权限。')
        else:
            messagebox.showinfo('验证通过', '已连接 liuyingwiki，配置已加密保存。尚未上传任何文件。')
            window.destroy()
            return
        button.configure(state='normal', text='测试连接并保存')

    button = ttk.Button(frame, text='测试连接并保存', command=save)
    button.grid(sticky='ew')
    window.mainloop()


def upload_env():
    if os.name != 'nt':
        return None  # Use the system rclone remote on non-Windows hosts.
    import win32crypt
    try:
        blob = settings_path().read_bytes()
        data = win32crypt.CryptUnprotectData(blob, None, None, None, 1)[1]
        return r2_env(*json.loads(data))
    except Exception:
        raise SystemExit('请先双击「配置云端同步.cmd」完成本机配置。') from None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    action = parser.add_mutually_exclusive_group()
    action.add_argument('--configure', action='store_true', help='在 Windows 上配置并测试 R2 连接')
    action.add_argument('--upload', action='store_true', help='确认后增量上传至 R2')
    args = parser.parse_args()
    if args.configure:
        return configure(rclone_exe())
    jobs = list(plan())  # Validate every group before contacting R2.
    total = count = 0
    for folder, target, names in jobs:
        size = sum((folder / name).stat().st_size for name in names)
        total += size
        count += len(names)
        print(f'{folder.relative_to(ROOT)} -> {target}/  {len(names)} 个，{size / 1e6:.2f} MB')
    print(f'本地清单共 {count} 个文件，{total / 1e6:.2f} MB。')
    if not args.upload or not count:
        print('仅检查本地文件，未连接 R2。')
        return
    exe = rclone_exe()
    env = upload_env()
    if input('将上传新增文件并覆盖同名变更，不删除云端文件。确认请输入 YES：').strip() != 'YES':
        print('已取消。')
        return
    with tempfile.TemporaryDirectory() as tmp:
        listing = Path(tmp) / 'files.txt'
        for folder, target, names in jobs:
            if not names:
                continue
            listing.write_text('\n'.join(names) + '\n', encoding='utf-8', newline='\n')
            subprocess.run([exe, 'copy', str(folder), target, '--files-from-raw', str(listing),
                            '--s3-no-check-bucket', '--checksum', '--progress'], check=True, env=env)
    print('复制完成。未删除云端文件，未修改网站和 Git。')


if __name__ == '__main__':
    try:
        main()
    except (ValueError, KeyError, TypeError, OSError, subprocess.CalledProcessError) as error:
        raise SystemExit(f'操作中止：{error}')

#!/usr/bin/env python3
"""Build Ulist for Chrome (dist/chrome + zip). No dependencies."""
import base64, hashlib, json, os, shutil, struct, subprocess, sys, zipfile, zlib

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
DIST = os.path.join(ROOT, 'dist')
VERSION = '1.1.0'
NOTES = 'Self-update from GitHub, more robust Google Drive sign-in.'

CONTENT_JS = ['api.js', 'store.js', 'styles.js', 'lyricview.js', 'core.js', 'panel.js', 'popover.js', 'lyricui.js', 'main.js']
HOSTS = ['https://www.youtube.com/*', 'https://lrclib.net/*', 'https://music.163.com/*',
         'https://api.lyrics.ovh/*', 'https://www.googleapis.com/*', 'https://raw.githubusercontent.com/*']


def key_b64():
    """Stable public key so the extension ID (and the OAuth redirect URI) never changes."""
    p = os.path.join(ROOT, 'key.pub.b64')
    if not os.path.exists(p):
        pem = subprocess.check_output(['openssl', 'genrsa', '2048'], stderr=subprocess.DEVNULL)
        der = subprocess.check_output(['openssl', 'rsa', '-pubout', '-outform', 'DER'], input=pem, stderr=subprocess.DEVNULL)
        open(p, 'w').write(base64.b64encode(der).decode())
    return open(p).read().strip()


def chrome_client_id():
    import re
    m = re.search(r"chromeClientId:\s*'([^']*)'", open(os.path.join(SRC, 'config.js')).read())
    return m.group(1) if m else ''


def ext_id(b64):
    h = hashlib.sha256(base64.b64decode(b64)).hexdigest()[:32]
    return ''.join(chr(ord('a') + int(c, 16)) for c in h)


def png(size):
    """Red square with a white geometric U, hard edges, 4x supersampled."""
    ss = 4
    def px(x, y):
        u, v = x / (size * ss), y / (size * ss)
        in_u = (0.26 <= u <= 0.38 or 0.62 <= u <= 0.74) and 0.22 <= v <= 0.70 or (0.26 <= u <= 0.74 and 0.58 <= v <= 0.72)
        return in_u
    raw = bytearray()
    for y in range(size):
        raw.append(0)
        for x in range(size):
            c = sum(px(x * ss + i, y * ss + j) for i in range(ss) for j in range(ss)) / (ss * ss)
            r = round(230 + (255 - 230) * c); g = round(0 + 255 * c); b = round(35 + (255 - 35) * c)
            raw += bytes((r, g, b, 255))
    def chunk(t, d):
        c = struct.pack('>I', len(d)) + t + d
        return c + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 6, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(bytes(raw), 9)) + chunk(b'IEND', b'')


def manifest():
    m = {
        'manifest_version': 3,
        'name': 'Ulist',
        'version': VERSION,
        'description': 'Playlists, channels, lyrics and Google Drive sync inside YouTube.',
        'key': key_b64(),
        'minimum_chrome_version': '116',  # Document Picture-in-Picture for the floating lyric window
        'icons': {str(s): f'icons/{s}.png' for s in (16, 32, 48, 128)},
        'permissions': ['storage', 'unlimitedStorage', 'identity', 'alarms'],
        'host_permissions': HOSTS,
        'background': {'service_worker': 'background.js'},
        'action': {'default_title': 'Ulist'},
        'content_scripts': [{'matches': ['https://www.youtube.com/*'], 'js': CONTENT_JS, 'run_at': 'document_idle'}],
        'web_accessible_resources': [{'resources': ['page.js'], 'matches': ['https://www.youtube.com/*']}],
    }
    cid = chrome_client_id()
    if cid:  # sign in with the Google account already in Chrome
        m['oauth2'] = {'client_id': cid, 'scopes': ['https://www.googleapis.com/auth/drive.file']}
    return m


def build():
    out = os.path.join(DIST, 'chrome')
    shutil.rmtree(out, ignore_errors=True)
    os.makedirs(os.path.join(out, 'icons'))
    for f in os.listdir(SRC):
        p = os.path.join(SRC, f)
        if os.path.isfile(p):
            shutil.copy(p, out)
    for s in (16, 32, 48, 128):
        open(os.path.join(out, 'icons', f'{s}.png'), 'wb').write(png(s))
    json.dump(manifest(), open(os.path.join(out, 'manifest.json'), 'w'), indent=2, ensure_ascii=False)
    zp = os.path.join(DIST, f'ulist-chrome-{VERSION}.zip')
    with zipfile.ZipFile(zp, 'w', zipfile.ZIP_DEFLATED) as z:
        for d, _, files in os.walk(out):
            for f in files:
                full = os.path.join(d, f)
                z.write(full, os.path.relpath(full, out))
    return zp


def publish(zp):
    """Copy the zip to releases/ and point update.json (read by installed copies) at it."""
    rel = os.path.join(ROOT, 'releases')
    os.makedirs(rel, exist_ok=True)
    name = os.path.basename(zp)
    shutil.copy(zp, os.path.join(rel, name))
    json.dump({'version': VERSION, 'zip': 'releases/' + name, 'notes': NOTES}, open(os.path.join(ROOT, 'update.json'), 'w'), indent=2)
    open(os.path.join(ROOT, 'update.json'), 'a').write('\n')


if __name__ == '__main__':
    os.makedirs(DIST, exist_ok=True)
    shutil.rmtree(os.path.join(DIST, 'firefox'), ignore_errors=True)
    zp = build()
    print('built', zp)
    if '--no-publish' not in sys.argv:
        publish(zp)
        print('wrote update.json + releases/' + os.path.basename(zp))
    print('Chrome extension ID:', ext_id(key_b64()))
    print('oauth2 client:', chrome_client_id() or '(not set: optional, see src/config.js)')

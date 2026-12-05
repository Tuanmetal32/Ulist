#!/usr/bin/env python3
"""Build Ulist for Chrome (dist/chrome + zip). No dependencies."""
import base64, hashlib, json, os, shutil, subprocess, sys, zipfile

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
DIST = os.path.join(ROOT, 'dist')
VERSION = '1.1.1'
NOTES = 'New Ulist wordmark icon; GitHub Releases are created automatically.'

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
    shutil.copytree(os.path.join(SRC, 'icons'), os.path.join(out, 'icons'))  # red "Ulist" wordmark, see assets/logo.png
    for f in os.listdir(SRC):
        p = os.path.join(SRC, f)
        if os.path.isfile(p):
            shutil.copy(p, out)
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

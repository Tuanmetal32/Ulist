#!/usr/bin/env python3
"""Publish a new Ulist version in one command.

    python3 release.py patch            # 1.1.1 -> 1.1.2   (also: minor, major, or an exact X.Y.Z)
    python3 release.py minor -m "Notes shown in the update banner and the release"
    python3 release.py patch --dry-run  # show what would happen, change nothing

What it does: bump VERSION in build.py, build, write update.json + releases/ulist-chrome-<v>.zip,
commit, tag v<v>, push the branch and the tag. Installed copies then see the new version through
update.json. The GitHub Release is created either by the release workflow (once the file
.github/workflows/release.yml exists, see docs/release-workflow.yml) or, if no workflow is present,
through the API when GITHUB_TOKEN (or GH_TOKEN) is set in the environment.
"""
import json, os, re, subprocess, sys, urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
os.chdir(ROOT)
BUILD = os.path.join(ROOT, 'build.py')
AUTHOR = ['-c', 'user.name=Tuanmetal32', '-c', 'user.email=tuanmetal32@users.noreply.github.com']
TRAILER = 'Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>'


def sh(*a, check=True):
    r = subprocess.run(a, capture_output=True, text=True)
    if check and r.returncode:
        sys.exit(f'$ {" ".join(a)}\n{r.stdout}{r.stderr}')
    return r.stdout.strip()


def current():
    return re.search(r"^VERSION = '([\d.]+)'", open(BUILD).read(), re.M).group(1)


def bump(v, how):
    if re.fullmatch(r'\d+\.\d+\.\d+', how):
        return how
    a, b, c = map(int, v.split('.'))
    return {'major': f'{a + 1}.0.0', 'minor': f'{a}.{b + 1}.0', 'patch': f'{a}.{b}.{c + 1}'}[how]


def auto_notes(prev_tag):
    rng = f'{prev_tag}..HEAD' if prev_tag else 'HEAD'
    subj = [s for s in sh('git', 'log', rng, '--format=%s', '--no-merges').splitlines() if s and not s.startswith('Release v')]
    return '; '.join(subj) or 'Maintenance release.'


def repo_slug():
    url = sh('git', 'remote', 'get-url', 'origin')
    m = re.search(r'github\.com[:/]([^/]+/[^/.]+)', url)
    return m.group(1) if m else ''


def api(method, url, token, data=None, ctype='application/json'):
    req = urllib.request.Request(url, data=data, method=method, headers={
        'Authorization': 'Bearer ' + token, 'Accept': 'application/vnd.github+json', 'Content-Type': ctype, 'User-Agent': 'ulist-release'})
    with urllib.request.urlopen(req) as r:
        return json.load(r)


def main():
    args = sys.argv[1:]
    dry = '--dry-run' in args
    notes = ''
    if '-m' in args:
        notes = args[args.index('-m') + 1]
    how = next((a for a in args if a in ('patch', 'minor', 'major') or re.fullmatch(r'\d+\.\d+\.\d+', a)), 'patch')

    if sh('git', 'status', '--porcelain'):
        sys.exit('Working tree is not clean. Commit (or stash) your changes first; the release commit must only contain the version bump.')
    if sh('git', 'rev-parse', '--abbrev-ref', 'HEAD') != 'main':
        sys.exit('Release from the main branch.')
    sh('git', 'pull', '--rebase', '-q', check=False)

    old = current()
    new = bump(old, how)
    tags = sh('git', 'tag', '--list', 'v*', '--sort=-v:refname').splitlines()
    notes = (notes or auto_notes(tags[0] if tags else ''))[:380]
    tag = 'v' + new
    if tag in tags:
        sys.exit(f'Tag {tag} already exists.')
    print(f'{old} -> {new}\nnotes: {notes}')
    if dry:
        print('(dry run, nothing changed)')
        return

    src = open(BUILD).read()
    src = re.sub(r"^VERSION = '[\d.]+'", f"VERSION = '{new}'", src, flags=re.M)
    src = re.sub(r"^NOTES = .*$", "NOTES = " + repr(notes), src, flags=re.M)
    open(BUILD, 'w').write(src)
    print(sh(sys.executable, 'build.py'))

    sh('git', 'add', '-A')
    sh('git', *AUTHOR, 'commit', '-q', '-m', f'Release {tag}\n\n{notes}\n\n{TRAILER}')
    sh('git', *AUTHOR, 'tag', '-a', tag, '-m', f'Ulist {new}')
    print(sh('git', 'push', 'origin', 'main', tag))

    zip_path = f'releases/ulist-chrome-{new}.zip'
    token = os.environ.get('GITHUB_TOKEN') or os.environ.get('GH_TOKEN')
    if os.path.exists('.github/workflows/release.yml'):
        print(f'\nTag {tag} pushed: the Release workflow will publish the Release (see the Actions tab).')
    elif token and repo_slug():
        slug = repo_slug()
        rel = api('POST', f'https://api.github.com/repos/{slug}/releases', token, json.dumps({
            'tag_name': tag, 'name': f'Ulist {new}', 'body': notes, 'draft': False, 'prerelease': False}).encode())
        up = rel['upload_url'].split('{')[0] + '?name=' + os.path.basename(zip_path)
        api('POST', up, token, open(zip_path, 'rb').read(), 'application/zip')
        print('\nRelease published:', rel['html_url'])
    else:
        print(f'\nTag {tag} pushed, but no Release was created (no workflow file and no GITHUB_TOKEN).\n'
              f'Create it once on https://github.com/{repo_slug()}/releases/new : choose tag {tag}, attach {zip_path}.\n'
              'To automate this, see "Automatic releases" in README.md.')


if __name__ == '__main__':
    main()

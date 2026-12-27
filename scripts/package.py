"""Bundle a built local checkout and its sources. No credentials or test output."""
from hashlib import sha256
import json
from pathlib import Path
import re
import sys
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
if Path.cwd() != root or len(sys.argv) != 2:
    raise SystemExit('Run python3 scripts/package.py <target.zip> from the project root')
dest = Path(sys.argv[1]).resolve()
if dest.suffix != '.zip' or dest.exists():
    raise SystemExit('Choose a new .zip path')
dest.parent.mkdir(parents=True, exist_ok=True)
if (Path('public/revision.txt').read_text().strip() != 'v25-online' or
    Path('dist/revision.txt').read_text().strip() != 'v25-online' or
    'http://localhost:' not in Path('dist/_headers').read_text()):
    raise SystemExit('Expected a v25 development build')
files = set(map(Path, '''
.gitignore .env.example .dockerignore .railwayignore Dockerfile railway.toml
README.md HUONG-DAN.txt Choi-game.cmd Choi-game.py ASSET-AUDIT.md package.json package-lock.json tsconfig.json index.html
vite.config.js eslint.config.js server/tsconfig.json server/.env.example
supabase/config.jsonc supabase/.gitignore supabase/README.md
collisions.mjs smoke.mjs audio-decode.mjs fleet-fixture.mjs
dist/index.html dist/_redirects dist/_headers dist/revision.txt server-dist/index.mjs
docs/architecture.md docs/migration.md docs/recovery.md docs/deployment.md docs/testing.md
'''.split()))
for pattern in ('.github/workflows/*.yml', 'server/*.ts', 'supabase/migrations/*.sql', 'supabase/functions/garage-archive/index.ts',
                '*-rules.mjs', '*-test.mjs', 'scripts/*.mjs', 'scripts/*.sh', 'scripts/*.sql',
                'scripts/package.py', 'tools/*.mjs', 'tools/*.cpp', 'tools/export-v23/*.js',
                'tools/export-v23/*.html', 'tests/**/*.mjs', 'docs/*.md', 'docs/load-development.json', 'docs/load-mixed.json'):
    files.update(Path('.').glob(pattern))
for folder, suffixes in [
    ('src', '.ts .tsx .css'), ('public', '.webp .wav .ogg .jpg .txt'),
    ('dist', '.webp .wav .ogg .jpg .txt .js .css .woff .woff2'),
]:
    files.update(p for p in Path(folder).rglob('*') if p.suffix in suffixes.split())
files.add(Path('public/_redirects'))

# Only compare byte strings. Never emit credentials or their values in exceptions.
private = []
for path in [Path('server/.env.local'), Path('.env.local')]:
    if path.is_file():
        for line in path.read_bytes().splitlines():
            k, _, v = line.partition(b'=')
            if any(name in k for name in [b'SECRET', b'PASSWORD', b'DATABASE_URL', b'SERVICE_ROLE']) and len(v)>12:
                private.append(v.strip(b'"\x27 '))
unsafe = re.compile(rb'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|sb_secret_[\w-]{20,}|gh[pousr]_[a-zA-Z0-9]{30,}')
def check(data, p):
    if unsafe.search(data) or any(s in data for s in private):
        raise ValueError('Check sensitive content in ' + str(p))

notices = ['Third-party notices for dependencies installed for this build. See package-lock.json for versions and integrity.\n']
dependencies = json.loads(Path('package-lock.json').read_text())['packages']
for name, meta in sorted(dependencies.items()):
    top = Path(name)
    if not name or meta.get('dev') or not top.is_dir():
        continue
    if not name.startswith('node_modules/') or not top.resolve().is_relative_to(root / 'node_modules'):
        raise ValueError('Unsafe dependency directory')
    notices.append('\n' + name.removeprefix('node_modules/') + ' ' + meta['version'] + '  ' + str(meta.get('license', '')) + '\n')
    for f in sorted(top.iterdir()):
        if f.is_file() and not f.is_symlink() and re.match(r'^(LICENSE|COPYING|NOTICE)(\..*)?$', f.name, re.I):
            notices.append(f.read_text(errors='replace') + '\n')
license_text = ''.join(notices).encode()
check(license_text, 'notices')
prefix = 'build-an-ai-v25/'
temporary = dest.with_suffix('.zip.partial')
if temporary.exists() or temporary.is_symlink() or dest.is_symlink() or dest.with_suffix('.zip.sha256').exists():
    raise SystemExit('Choose a path without existing partials or checksums')
try:
    with ZipFile(temporary, 'x', compression=ZIP_DEFLATED, compresslevel=6) as out:
        for p in sorted(files):
            if p.is_symlink() or not p.is_file() or p.resolve() != root/p:
                raise ValueError('Unsafe or missing ' + str(p))
            data = p.read_bytes()
            check(data, p)
            out.writestr(prefix + p.as_posix(), data)
        out.writestr(prefix + 'THIRD-PARTY-NOTICES.txt', license_text)
    with ZipFile(temporary) as archive:
        names = {p.removeprefix(prefix) for p in archive.namelist() if p.startswith(prefix)}
        if archive.testzip() or len(names) != len(files)+1:
            raise ValueError('Archive verification failed')
        for src in [s for s in names if s == 'README.md' or s.startswith('docs/') and s.endswith('.md')]:
            for link in re.findall(r'\]\(([^ )]+)', archive.read(prefix + src).decode()):
                if '://' not in link and not link.startswith('#'):
                    target = (root / Path(src).parent / link.split('#')[0]).resolve().relative_to(root).as_posix()
                    if target not in names:
                        raise ValueError('Unresolved link ' + target)
    temporary.rename(dest)
    digest = sha256(dest.read_bytes()).hexdigest()
    dest.with_suffix('.zip.sha256').write_text(digest + '  ' + dest.name + '\n')
    print(len(names), 'files', dest.stat().st_size, 'bytes', digest)
except Exception:
    if temporary.is_file():
        temporary.unlink()
    raise


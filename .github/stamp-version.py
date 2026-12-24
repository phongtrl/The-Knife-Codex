"""Stamp the deployed copy with its build id so the in-app refresh button can
tell when a newer version is live. Runs in the deploy workflow only; the files
in the repository keep the value "dev".

Usage: python3 .github/stamp-version.py <commit-sha>
"""
import json
import re
import sys
from datetime import datetime, timezone

build = sys.argv[1][:7]
built_at = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')

with open('version.json', encoding='utf-8') as f:
    info = json.load(f)
info['build'] = build
info['builtAt'] = built_at
with open('version.json', 'w', encoding='utf-8') as f:
    json.dump(info, f, ensure_ascii=False, indent=2)

with open('index.html', encoding='utf-8') as f:
    html = f.read()
for name, value in (('app-build', build), ('app-built-at', built_at),
                    ('app-version', info['history'][0]['version'])):
    html, n = re.subn(rf'(<meta name="{name}" content=")[^"]*', rf'\g<1>{value}', html)
    if n != 1:
        sys.exit(f'index.html must contain exactly one <meta name="{name}">')
# Give local CSS/JS a new address per build so browsers never mix old and new files.
html = re.sub(r'((?:src|href)="(?!https?:)[\w./-]+\.(?:js|css))"', rf'\g<1>?v={build}"', html)
with open('index.html', 'w', encoding='utf-8') as f:
    f.write(html)
print(f'Stamped build {build} ({built_at})')

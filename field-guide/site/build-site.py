#!/usr/bin/env python3
"""Wrap the built field guide (an artifact page fragment) into a full HTML document for static hosting,
next to the XRP Ledger tab's own page (build/ledger-anatomy.html) and its data (build/data/*.json).
Usage: build-site.py            -> writes site/out/index.html + robots.txt
       build-site.py --deploy   -> also copies them into DEPLOY_DIR, the web server's document root
                                   (set FIELD_GUIDE_DEPLOY_DIR to use another directory)"""
import os, sys, shutil
DEPLOY_DIR = os.environ.get('FIELD_GUIDE_DEPLOY_DIR', '/var/www/hobbies')
here = os.path.dirname(os.path.abspath(__file__))
src = os.path.join(here, '..', 'build', 't7-field-guide.html')
out = os.path.join(here, 'out'); os.makedirs(out, exist_ok=True)
body = open(src, encoding='utf-8').read()
assert body.lstrip().startswith('<title>'), 'expected the artifact fragment (starts with <title>)'
icon = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E"
        "%3Ccircle cx='16' cy='16' r='13' fill='none' stroke='%23ffb44c' stroke-width='4'/%3E"
        "%3Ccircle cx='16' cy='16' r='5' fill='%23ffb44c'/%3E%3C/svg%3E")
head = ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
        '<meta name="robots" content="noindex,nofollow">'
        '<meta name="description" content="A field guide to a Canon Rebel T7 and a DJI Mini 5 Pro: the inside of each in 3D, an Atlanta photo path, drone shots flown for you, the why behind exposure, lenses, focus, motion and the night sky, and one real XRP Ledger page followed from 0% to 100%.">'
        f'<link rel="icon" href="{icon}">'
        '<style>html,body{margin:0}</style></head><body>')
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(head + body + '</body></html>\n')
open(os.path.join(out, 'robots.txt'), 'w').write('User-agent: *\nDisallow: /\n')
# the XRP Ledger tab loads its own page, which fetches its two captured ledgers from data/
built = os.path.join(here, '..', 'build')
extra = ['ledger-anatomy.html', 'data/quiet.json', 'data/busy.json']
os.makedirs(os.path.join(out, 'data'), exist_ok=True)
for f in extra:
    shutil.copy(os.path.join(built, f), os.path.join(out, f))
print('built', os.path.getsize(os.path.join(out, 'index.html')), 'bytes, plus', ', '.join(extra))
if '--deploy' in sys.argv:
    os.makedirs(os.path.join(DEPLOY_DIR, 'data'), exist_ok=True)
    for f in ['index.html', 'robots.txt'] + extra:
        shutil.copy(os.path.join(out, f), os.path.join(DEPLOY_DIR, f))
        os.chmod(os.path.join(DEPLOY_DIR, f), 0o644)
    print('deployed to', DEPLOY_DIR)

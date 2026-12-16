#!/usr/bin/env python3
"""Static SEO checks: title/description/canonical/h1/JSON-LD/internal links."""
import os, re, json, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOMAIN = 'https://studiobibita.loc.cc'
errors, pages = [], []
for dp, dn, fn in os.walk(ROOT):
    if '.github' in dp or 'scripts' in dp:
        continue
    if 'index.html' in fn:
        rel = os.path.relpath(dp, ROOT)
        url = '/' if rel == '.' else '/' + rel.replace(os.sep, '/') + '/'
        pages.append((url, os.path.join(dp, 'index.html')))
titles = {}
for url, path in sorted(pages):
    s = open(path, encoding='utf-8').read()
    t = re.search(r'<title>(.*?)</title>', s, re.S)
    if not t or not t.group(1).strip():
        errors.append(f'{url}: missing title')
    elif t.group(1) in titles:
        errors.append(f'{url}: duplicate title with {titles[t.group(1)]}')
    else:
        titles[t.group(1)] = url
    if not re.search(r'<meta name="description" content="[^"]{30,}"', s):
        errors.append(f'{url}: missing/short meta description')
    if f'rel="canonical" href="{DOMAIN}{url}"' not in s:
        errors.append(f'{url}: canonical mismatch')
    if s.count('<h1') != 1:
        errors.append(f'{url}: h1 count = {s.count("<h1")}')
    for m in re.findall(r'application/ld\+json">\s*(.*?)\s*</script>', s, re.S):
        try:
            json.loads(m)
        except Exception as e:
            errors.append(f'{url}: invalid JSON-LD ({e})')
    for href in re.findall(r'href="(/[^"#]*)"', s):
        target = ROOT + href
        if not (os.path.exists(target) or os.path.exists(target.rstrip('/') + '/index.html')):
            errors.append(f'{url}: broken internal link {href}')
sm = open(os.path.join(ROOT, 'sitemap.xml'), encoding='utf-8').read()
for url, _ in pages:
    if f'<loc>{DOMAIN}{url}</loc>' not in sm:
        errors.append(f'sitemap missing {url}')
print(f'checked {len(pages)} pages')
if errors:
    print('\n'.join(errors)); sys.exit(1)
print('SEO check OK')

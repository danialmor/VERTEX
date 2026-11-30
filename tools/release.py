#!/usr/bin/env python3
"""VERTEX version center — the only way to release.
Bumps one platform AND the VERTEX ecosystem together in shared/releases.json, adds the changelog entry to both,
optionally registers a feature code, updates the dashboard service-worker cache name and the control-panel i18n cache tag.

  python3 tools/release.py <platform-slug|ecosystem> <patch|minor|major> "<Persian title>" "<item 1>" ["<item 2>" ...]
         [--date 1405/09/09] [--feature VX-029 "<feature name>"] [--en "<English title>" "<English item 1>" ...]

Rule: a platform change always moves the ecosystem version too (patch→patch, minor→minor, major→minor)."""
import json, re, sys, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
def bump(v, kind):
    a = [int(x) for x in (v.split('.') + ['0', '0'])[:3]]
    if kind == 'major': a = [a[0] + 1, 0, 0]
    elif kind == 'minor': a = [a[0], a[1] + 1, 0]
    else: a[2] += 1
    return '.'.join(map(str, a))
def main(argv):
    if len(argv) < 4: print(__doc__); sys.exit(1)
    slug, kind, title = argv[0], argv[1], argv[2]; rest = argv[3:]
    date, feat, en = '', None, []
    items = []
    i = 0
    while i < len(rest):
        if rest[i] == '--date': date = rest[i + 1]; i += 2
        elif rest[i] == '--feature': feat = (rest[i + 1], rest[i + 2]); i += 3
        elif rest[i] == '--en': en = rest[i + 1:]; break
        else: items.append(rest[i]); i += 1
    f = R / 'shared/releases.json'; d = json.loads(f.read_text())
    eco_kind = 'minor' if kind == 'major' else kind
    ev = bump(d['ecosystem']['version'], eco_kind); d['ecosystem']['version'] = ev
    d['ecosystem']['changelog'].insert(0, {'v': ev, 'date': date, 'title': title, 'items': items})
    pv = ev
    if slug != 'ecosystem':
        p = d['platforms'][slug]; pv = bump(p['version'], kind); p['version'] = pv
        p.setdefault('changelog', []).insert(0, {'v': pv, 'date': date, 'title': title, 'items': items})
    if feat:
        d['features'].append({'code': feat[0], 'name': feat[1], 'platform': slug, 'since': pv, 'status': 'live', 'desc': ' '.join(items), 'files': [], 'links': [], 'check': []})
    f.write_text(json.dumps(d, ensure_ascii=False, indent=2))
    sw = R / 'msp-bi/sw.js'; sw.write_text(re.sub(r"dash-v[0-9.a]+'", "dash-v" + ev + "'", sw.read_text()))
    if en:
        g = R / 'admin/i18n-en.js'; s = g.read_text(); pairs = {title: en[0]}
        for a, b in zip(items, en[1:]): pairs[a] = b
        s = s.replace('var D = Object.assign(', 'var D = Object.assign(' + json.dumps(pairs, ensure_ascii=False) + ', ', 1); g.write_text(s)
        ix = R / 'admin/index.html'; t = ix.read_text(); t = re.sub(r'i18n-en\.js\?v=(\d+)', lambda m: 'i18n-en.js?v=' + str(int(m.group(1)) + 1), t); ix.write_text(t)
    print('VERTEX', ev, '·', slug, pv)
if __name__ == '__main__': main(sys.argv[1:])

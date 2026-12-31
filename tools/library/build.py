#!/usr/bin/env python3
"""Builds Piotr's library page (lore, art, mechanics) from the repo.

Run from the repo root:  python3 tools/library/build.py [out_dir]
Reads GAME_DESIGN.md, src/data/*.json and src/assets/manifest.json, writes
out_dir/data.json and out_dir/img/<number>.webp, and copies the page files.
Picture numbers live in tools/library/art-numbers.json: a key keeps its
number forever, new keys get the next free one. Commit that file after a run.
Piotr's own edits, ideas and notes are NOT here: they live in the artifact's
database, so rebuilding the page never touches them.
"""
import json, os, re, shutil, sys
from PIL import Image

ROOT = os.getcwd()
HERE = os.path.join(ROOT, 'tools', 'library')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'library-dist')
DATA = os.path.join(ROOT, 'src', 'data')

def load(name):
    with open(os.path.join(DATA, name), encoding='utf-8') as f:
        return json.load(f)

manifest = load('../assets/manifest.json')['images']
ART = {k: v for k, v in manifest.items() if v.get('file')}

# ---------- picture numbers ----------
CATS = [  # (category id, label, test)
    ('ekrany', 'Ekrany i sceny', lambda k: k.startswith(('title_', 'scene_'))),
    ('wydarzenia', 'Sceny wydarzeń', lambda k: k.startswith('event_')),
    ('kodeks', 'Strony kodeksu', lambda k: k.startswith('codex_')),
    ('odkrycia', 'Karty odkryć krain', lambda k: k.startswith('discovery_')),
    ('portrety', 'Portrety', lambda k: k.startswith(('dialogue_', 'portrait_'))),
    ('miejsca', 'Mapa: miejsca', lambda k: k.startswith(('map_landmark', 'map_place', 'map_threshold', 'map_settlement', 'map_castle', 'map_lair', 'map_shrine', 'map_stairs'))),
    ('sceneria', 'Mapa: sceneria', lambda k: k.startswith(('map_clump', 'map_deco', 'map_props', 'map_patches', 'map_tree'))),
    ('postacie', 'Mapa: postacie i rzeczy', lambda k: k.startswith('map_')),
    ('tekstury', 'Tekstury terenu', lambda k: k.startswith('texture_')),
    ('bitwa', 'Bitwa', lambda k: k.startswith('battle_')),
    ('talenty', 'Talenty', lambda k: k.startswith('talent')),
    ('interfejs', 'Interfejs', lambda k: True),
]
def cat_of(k):
    for cid, _, test in CATS:
        if test(k):
            return cid

num_path = os.path.join(HERE, 'art-numbers.json')
numbers = json.load(open(num_path, encoding='utf-8')) if os.path.exists(num_path) else {}
by_key = {v: int(n) for n, v in numbers.items() if not n.startswith('/')}
order = sorted(ART, key=lambda k: ([c[0] for c in CATS].index(cat_of(k)), k))
nxt = max(by_key.values(), default=0) + 1
for k in order:
    if k not in by_key:
        by_key[k] = nxt; numbers[str(nxt)] = k; nxt += 1
numbers['//'] = 'Picture numbers of the library page: number -> manifest key. Never renumber; a removed key keeps its number unused.'
with open(num_path, 'w', encoding='utf-8') as f:
    json.dump(dict(sorted(numbers.items(), key=lambda x: (x[0] != '//', int(x[0]) if x[0].isdigit() else 0))), f, ensure_ascii=False, indent=1)

# ---------- entries ----------
entries = []
uses = {}  # key -> [entry ids]
def pic_refs(eid, keys):
    out = []
    for k in keys:
        base = k.split(':')[0]
        if base in ART and by_key[base] not in [p['n'] for p in out]:
            p = {'n': by_key[base]}
            if ':' in k: p['frame'] = k.split(':')[1]
            out.append(p); uses.setdefault(base, []).append(eid)
    return out

def add(tab, section, eid, title, text, pics=(), kind='data', source=''):
    eid = re.sub(r'\s+', '_', eid)
    entries.append({'id': eid, 'tab': tab, 'section': section, 'title': title, 'text': text.strip(),
                    'pics': pic_refs(eid, pics), 'kind': kind, 'source': source})

NAMEKEYS = ('displayName', 'name', 'title', 'words')
SKIP = {'//', 'color', 'colors', 'colour', 'id', 'scenery', 'ground', 'decorations', 'conditions', 'effects', 'weight', 'priority', 'rings', 'patchBiomes'}
def prose(s):
    return isinstance(s, str) and not s.startswith('#') and (' ' in s.strip())

def render(o, stats=False, depth=0, skip_title=None):
    """Readable text of a data object: prose fields (and numbers in mechanics tabs)."""
    pad = '  ' * depth; lines = []
    if isinstance(o, dict):
        if set(o) >= {'speaker', 'text'} and isinstance(o['text'], str):
            return [pad + f"{o['speaker']}: {o['text']}"]
        for k, v in o.items():
            if k in SKIP or k == skip_title: continue
            if isinstance(v, str):
                if prose(v) or k in NAMEKEYS or k in ('rename', 'speaker'):
                    lines.append(pad + (v if k == 'text' else f'{k}: {v}'))
                elif stats:
                    lines.append(pad + f'{k}: {v}')
            elif isinstance(v, (int, float, bool)) and stats:
                lines.append(pad + f'{k}: {v}')
            elif isinstance(v, (dict, list)):
                sub = render(v, stats, depth + 1)
                if sub: lines.append(pad + f'{k}:'); lines += sub
    elif isinstance(o, list):
        for v in o:
            sub = render(v, stats, depth)
            if not sub: continue
            if isinstance(v, (dict, list)):
                lines.append(pad + '- ' + sub[0].strip()); lines += sub[1:]
            elif isinstance(v, str) and (prose(v) or stats):
                lines.append(pad + '- ' + v)
    elif isinstance(o, str) and (prose(o) or stats):
        lines.append(pad + o)
    return lines

def strings(o):
    if isinstance(o, str): yield o
    elif isinstance(o, dict):
        for k, v in o.items():
            if k != '//': yield from strings(v)
    elif isinstance(o, list):
        for v in o: yield from strings(v)

def title_of(i, o):
    for k in NAMEKEYS:
        if isinstance(o, dict) and isinstance(o.get(k), str): return o[k], k
    return i, None

def collection(tab, section, prefix, coll, stats=False, source=''):
    items = coll.items() if isinstance(coll, dict) else [(o.get('id', str(n)), o) for n, o in enumerate(coll)]
    for i, o in items:
        if i == '//' or not isinstance(o, dict): continue
        t, tk = title_of(i, o)
        keys = [s for s in strings(o) if s in ART] + [k for k in ART if k.endswith('_' + str(i))]
        add(tab, section, f'{prefix}:{i}', t, '\n'.join(render(o, stats, skip_title=tk)), keys, source=source)

# GAME_DESIGN.md sections
DOC_TAB = {'1': 'lore', '3': 'lore', '11': 'lore', '13': 'lore', '14': 'lore',
           '6': 'walka', '8': 'walka', '6.9': 'talenty', '12': 'talenty', '12.1': 'talenty'}
def doc_tab(num):
    return DOC_TAB.get(num) or DOC_TAB.get(num.split('.')[0]) or 'inne'
doc = open(os.path.join(ROOT, 'GAME_DESIGN.md'), encoding='utf-8').read()
parts = re.split(r'^(#{2,3}) (.+)$', doc, flags=re.M)
cur_num = '0'
for n in range(1, len(parts), 3):
    level, head, body = parts[n], parts[n + 1].strip(), parts[n + 2]
    m = re.match(r'(\d+(?:\.\d+)?)\.?\s+(.*)', head)
    if level == '##' and m: cur_num = m.group(1)
    num = m.group(1) if m else cur_num + '/' + re.sub(r'\W+', '-', head.lower()).strip('-')
    if not body.strip(): continue
    tab = doc_tab(num.split('/')[0])
    add(tab, 'Dokument projektu (GAME_DESIGN.md)', f'doc:{num}', ('§' + head) if m else f'§{cur_num} · {head}',
        body, [], kind='doc', source='GAME_DESIGN.md')

# Lore from data
codex = load('codex.json')
for i, o in (codex['entries'].items() if isinstance(codex['entries'], dict) else codex['entries']):
    lines = []
    for ln in o.get('lines', []):
        how = 'po obejrzeniu' if ln.get('inspected') else ('wydarzenie ' + ln['event'] if ln.get('event') else ('flaga ' + ln['flag'] if ln.get('flag') else ''))
        if ln.get('fromLevel'): how += f' (od poziomu -{ln["fromLevel"]})'
        lines.append(f'[{how}] ' + (f'(nowa nazwa: {ln["rename"]}) ' if ln.get('rename') else '') + ln['text'])
    if o.get('chorus'): lines.append('Chór głów: ' + ' / '.join(o['chorus']))
    add('lore', 'Kodeks: ' + ('kto jest kim' if o.get('tab') == 'who' else 'rzeczy'), f'codex:{i}', o.get('name', i),
        '\n'.join(lines), [o['picture']] if o.get('picture') else [], source='src/data/codex.json')
biomes = load('biomes.json')['biomes']
for i, o in biomes.items():
    if i == '//': continue
    keys = [k for k in ART if k == f'discovery_{i}' or k.startswith(f'map_landmark_{i}') or k == f'map_props_{i}']
    add('lore', 'Krainy', f'biome:{i}', o.get('displayName', i), o.get('discoveryLine', ''), keys, source='src/data/biomes.json')
depths = load('depths.json')
collection('lore', 'Poziomy głębin', 'level', {str(l['level']): l for l in depths['levels']}, True, source='src/data/depths.json')
world = load('world.json')
collection('lore', 'Miejsca', 'place', world['places'], source='src/data/world.json')
collection('lore', 'Przejścia między pierścieniami', 'threshold', world['thresholds'], source='src/data/world.json')
events = {e['id']: e for e in load('events.json')['events']}
cur = load('curios.json')['curios']
for i, c in (cur.items() if isinstance(cur, dict) else enumerate(cur)):
    if i == '//': continue
    ev = events.get(c.get('event'), {})
    add('lore', 'Ciekawostki na mapie', f'curio:{c.get("event", i)}', ev.get('title', c.get('event', str(i))),
        f'kraina: {c.get("biome")}\n' + '\n'.join(render(ev, skip_title='title')),
        [f'map_props_{c.get("biome")}:{c.get("picture")}'], source='src/data/curios.json')
collection('lore', 'Relikty', 'relic', load('relics.json')['relics'], source='src/data/relics.json')
collection('lore', 'Proroctwa Węża', 'prophecy', load('prophecies.json')['prophecies'], source='src/data/prophecies.json')
collection('lore', 'Wydarzenia', 'event', [e for e in events.values() if not e['id'].startswith('curio')], source='src/data/events.json')
collection('lore', 'Dialogi', 'dialogue', load('dialogues.json')['dialogues'], source='src/data/dialogues.json')

# Combat
heads = load('heads.json')
for i, o in heads['classes'].items():
    if i == '//': continue
    sk = [heads['skills'][s] | {'id': s} for s in o.get('skills', []) + ([o['ultimate']] if o.get('ultimate') else []) if s in heads['skills']]
    text = '\n'.join(render({k: v for k, v in o.items() if k not in ('skills', 'ultimate')}, True, skip_title='displayName'))
    text += '\n' + '\n'.join(f"Umiejętność {s['displayName']}: {s.get('description', '')}" for s in sk)
    add('walka', 'Klasy głów', f'head:{i}', o.get('displayName', i), text,
        [k for k in ART if k.endswith('_' + i) and k.startswith(('dialogue_', 'battle_head_'))], source='src/data/heads.json')
collection('walka', 'Ludzie i wrogowie', 'enemy', load('enemies.json')['types'], True, source='src/data/enemies.json')
collection('walka', 'Statusy i combosy', 'combo', load('combos.json'), True, source='src/data/combos.json')
collection('walka', 'Alert Zakonu', 'order', load('order.json'), True, source='src/data/order.json')

# Talents
tal = load('talents.json')
muts = {m['id']: m for m in load('mutations.json')['mutations']}
for b in tal['flesh']['branches']:
    text = f"{b.get('about', '')}\n" + '\n'.join(
        f'Poziom {n + 1}: ' + ' albo '.join(muts.get(f, {}).get('name', f) for f in tier) for n, tier in enumerate(b['tiers']))
    add('talenty', 'The Flesh: gałęzie', f'flesh:{b["id"]}', b['name'], text, [f'talent_branch_{b["id"]}'], source='src/data/talents.json')
collection('talenty', 'The Flesh: formy (mutacje)', 'mutation', muts, True, source='src/data/mutations.json')
for s in tal['song']['strands'] + [tal['song']['dissonance'] | {'id': 'dissonance'}]:
    add('talenty', 'The Song: nici', f'strand:{s["id"]}', s['name'], s.get('about', ''), [f'talent_branch_{s["id"]}'], source='src/data/talents.json')
    collection('talenty', 'The Song: wersety', 'verse', s['verses'], True, source='src/data/talents.json')

# Other mechanics
mad = load('madness.json')
collection('inne', 'Szaleństwo: obsesje', 'obsession', mad['obsessions'], True, source='src/data/madness.json')

# ---------- images ----------
import base64
FILE_PICTURES = 480  # pictures 1..480 are files img/<n>.webp; later ones are inlined (artifact file limit 512)
os.makedirs(os.path.join(OUT, 'img'), exist_ok=True)
art = []
for k in order:
    n = by_key[k]; v = ART[k]
    src = os.path.join(ROOT, 'public', v['file'])
    if not os.path.exists(src): continue
    dst = os.path.join(OUT, 'img', f'{n}.webp')
    im = Image.open(src); w, h = im.size
    if not os.path.exists(dst) or os.path.getmtime(dst) < os.path.getmtime(src):
        im = im.convert('RGBA')
        big = max(w, h)
        if big > 1000:
            im = im.resize((round(w * 1000 / big), round(h * 1000 / big)), Image.LANCZOS)
        im.save(dst, 'WEBP', quality=82, method=4, lossless=big <= 200)
    entry = {'n': n, 'key': k, 'cat': cat_of(k), 'w': w, 'h': h, 'frames': v.get('frames'), 'uses': uses.get(k, [])}
    # An artifact version holds at most 512 files, so pictures past FILE_PICTURES ride inside data.json.
    if n > FILE_PICTURES:
        with open(dst, 'rb') as f:
            entry['src'] = 'data:image/webp;base64,' + base64.b64encode(f.read()).decode('ascii')
    art.append(entry)

# ---------- the game's own UI pictures, for the page's look ----------
UI = {'seal_lore': 'ui_seal_meditate', 'seal_grafiki': 'ui_seal_zoomIn', 'seal_walka': 'ui_seal_find', 'seal_talenty': 'ui_seal_talents',
      'seal_inne': 'ui_seal_menu', 'seal_pomysly': 'ui_seal_wait', 'seal_dziennik': 'ui_seal_lair', 'band': 'ui_band_greca', 'ring': 'ui_ring',
      # Header pictures: wide ones (about 3:1), so the whole picture fits the strip. Lore keeps the key art.
      'hero_lore': 'title_illustration', 'hero_grafiki': 'event_firstHushedCity', 'hero_walka': 'talent_branch_maw',
      'hero_talenty': 'talent_branch_stillness', 'hero_inne': 'event_visitMotherCap', 'hero_pomysly': 'scene_generationEnd',
      'hero_dziennik': 'event_hushedCarving'}
os.makedirs(os.path.join(OUT, 'ui'), exist_ok=True)
for name, key in UI.items():
    if key not in ART: continue
    im = Image.open(os.path.join(ROOT, 'public', ART[key]['file'])).convert('RGBA')
    if name == 'band':  # its last column is empty and would show as a gap when the band repeats
        im = im.crop((0, 0, im.size[0] - 1, im.size[1]))
    if name.startswith('hero_'):  # small pixel art grows by a whole number first, so its pixels stay even
        w, h = im.size; k = max(1, 1300 // w)
        im = im.resize((w * k, h * k), Image.NEAREST) if w <= 1600 else im.resize((1600, round(h * 1600 / w)), Image.LANCZOS)
    im.save(os.path.join(OUT, 'ui', name + '.webp'), 'WEBP', quality=88, method=4, lossless=max(im.size) <= 240)

out = {'built': __import__('datetime').datetime.now(__import__('datetime').timezone.utc).strftime('%Y-%m-%d %H:%M UTC'),
       'cats': [{'id': c, 'label': l} for c, l, _ in CATS],
       'tabs': [{'id': 'lore', 'label': 'Lore'}, {'id': 'walka', 'label': 'Walka'}, {'id': 'talenty', 'label': 'Talenty'},
                {'id': 'inne', 'label': 'Inne mechaniki'}],
       'entries': entries, 'art': art}
with open(os.path.join(OUT, 'data.json'), 'w', encoding='utf-8') as f:
    json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
for name in ('index.html', 'app.js', 'style.css'):
    if os.path.exists(os.path.join(HERE, name)):
        shutil.copy(os.path.join(HERE, name), os.path.join(OUT, name))
print(f'{len(entries)} entries, {len(art)} pictures -> {OUT}')

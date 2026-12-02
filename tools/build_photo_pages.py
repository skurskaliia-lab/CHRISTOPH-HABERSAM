"""Builds photo-01.html … photo-NN.html from photo-01.html (the template) and tools/photos.py.
Run from the repo root:  python3 tools/build_photo_pages.py"""
import re, json, sys, html
sys.path.insert(0, sys.argv[1] if len(sys.argv) > 1 else "tools"); from photos import P
T = open('photo-01.html').read()
TERM = {'Colour':('Colour','Farbe'),'BW':('B&amp;W','S/W'),'Stilllife':('Still life','Stillleben'),
        'Portrait':('Portrait','Porträt'),'Landscape':('Landscape','Landschaft'),'Street':('Street','Street')}
def sub1(s, pat, rep, flags=0):
    s2, n = re.subn(pat, rep, s, count=1, flags=flags); assert n == 1, pat; return s2
def set_key(s, key, text):
    # replace inner text of the element carrying data-i18n="key"
    return sub1(s, r'(data-i18n="%s"[^>]*>)(.*?)(</)' % re.escape(key), lambda m: m.group(1) + text + m.group(3), re.S)
N = len(P)
for i, p in enumerate(P):
    no = f'{i+1:02d}'; nxt = P[(i+1) % N]; nno = f'{(i+1) % N + 1:02d}'
    c1, c2 = p['cat']
    cat_en = f"{TERM[c1][0]} · {TERM[c2][0]}"; cat_de = f"{TERM[c1][1]} · {TERM[c2][1]}"
    en = {'pd.lead': p['lead'][0], 'pd.story1': p['s1'][0], 'pd.story2': p['s2'][0],
          'pd.category.v': cat_en, 'pd.series.v': p['series'][0]}
    de = {'pd.lead': p['lead'][1], 'pd.story1': p['s1'][1], 'pd.story2': p['s2'][1],
          'pd.category.v': cat_de, 'pd.series.v': p['series'][1]}
    for k, (pos, z, ce, cd) in enumerate(p['crops'], 1):
        en[f'pd.crop{k}'] = ce; de[f'pd.crop{k}'] = cd
    s = T
    s = sub1(s, r'<title>.*?</title>', f'<title>{p["t"]} — Christoph Habersam</title>')
    s = sub1(s, r'<meta name="description" content=".*?">', f'<meta name="description" content="{html.escape(p["t"])} — a photograph by Christoph Habersam ({html.escape(cat_en.replace("&amp;","&"))}). Signed, numbered fine art print in four formats.">')
    # per-page texts (after the shared dictionary)
    s = re.sub(r'\n  <script>\n    /\* page texts \*/.*?</script>', '', s, flags=re.S)
    s = sub1(s, r'(<script src="assets/js/i18n\.js(?:\?v=\d+)?"></script>)', lambda m: m.group(1) + '\n  <script>\n    /* page texts */\n    Object.assign(CH_I18N.en, ' + json.dumps(en, ensure_ascii=False) + ');\n    Object.assign(CH_I18N.de, ' + json.dumps(de, ensure_ascii=False) + ');\n  </script>')
    s = sub1(s, r'<main class="pd"[^>]*>', f'<main class="pd" id="top" data-price="{p["price"]}">')
    s = sub1(s, r'<div class="pd-frame" style="--ratio: [\d.]+">', f'<div class="pd-frame" style="--ratio: {p["ratio"]}">')
    s = sub1(s, r'(<img class="pd-frame__img js-hero" src=")[^"]+(" alt=")[^"]*(")', lambda m: f'{m.group(1)}assets/img/photo-{no}.webp{m.group(2)}{html.escape(p["alt"])}, photograph by Christoph Habersam{m.group(3)}')
    s = sub1(s, r'<div class="work__meta pd-in" style="--d:0">.*?</div>',
             f'<div class="work__meta pd-in" style="--d:0"><span><span data-i18n="work.no">No.</span> {no}</span><span data-i18n="term.{c1}">{TERM[c1][0]}</span><span data-i18n="term.{c2}">{TERM[c2][0]}</span></div>')
    s = sub1(s, r'(<h1 class="pd-title"><span class="mask"><span>).*?(</span>)', lambda m: m.group(1) + p['t'] + m.group(2))
    for k, v in en.items(): s = set_key(s, k, v)
    crops = iter(p['crops'])
    def crop(m):
        pos, z, ce, cd = next(crops)
        return f'<figure class="pd-crop pd-sv" style="--pos: {pos}; --zoom: {z}">\n          <div class="pd-crop__frame"><img src="assets/img/photo-{no}.webp"'
    s, n = re.subn(r'<figure class="pd-crop pd-sv" style="[^"]*">\n          <div class="pd-crop__frame"><img src="[^"]+"', crop, s); assert n == 3
    s = sub1(s, r'<a class="pd-next__link" href="[^"]+"', f'<a class="pd-next__link" href="photo-{nno}.html"')
    s = sub1(s, r'<span class="pd-next__num">\d+</span><span class="pd-next__name">.*?</span>', f'<span class="pd-next__num">{nno}</span><span class="pd-next__name">{nxt["t"]}</span>')
    s = sub1(s, r'(<span class="pd-next__img"><img src=")[^"]+', lambda m: m.group(1) + f'assets/img/photo-{nno}.webp')
    open(f'photo-{no}.html', 'w').write(s)
    print('photo-' + no, p['t'])

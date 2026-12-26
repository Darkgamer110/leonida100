#!/usr/bin/env python3
"""Monta o site próprio (GitHub Pages + Supabase) a partir dos arquivos do mapa.
Uso: python3 monta_site.py <pasta do mapa> <pasta web_extra> <pasta das fontes npm> <saída>"""
import sys, os, re, json, hashlib, shutil
site, extra, npm, sai = sys.argv[1:5]
guarda = os.path.join(sai, '.git'); 
for n in os.listdir(sai) if os.path.isdir(sai) else []:
    if n == '.git': continue
    p = os.path.join(sai, n); shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
os.makedirs(sai, exist_ok=True)
for n in os.listdir(site):
    if n in ('manutencao', '__pycache__'): continue
    a, b = os.path.join(site, n), os.path.join(sai, n); shutil.copytree(a, b) if os.path.isdir(a) else shutil.copy(a, b)
for n in os.listdir(extra):
    if n == 'fonte': continue
    a, b = os.path.join(extra, n), os.path.join(sai, n); shutil.copytree(a, b) if os.path.isdir(a) else shutil.copy(a, b)
# fontes no próprio site: abre sem internet e não pede nada ao Google
os.makedirs(sai + '/letras', exist_ok=True); css = ''
for fam, pac, ps in (('Barlow', 'barlow', ('400-normal', '500-normal', '600-normal', '700-normal')), ('Barlow Condensed', 'barlow-condensed', ('500-normal', '600-normal', '700-normal', '500-italic'))):
    for p in ps:
        f = f'{pac}-latin-{p}.woff2'; shutil.copy(f'{npm}/@fontsource/{pac}/files/{f}', f'{sai}/letras/{f}'); w, e = p.split('-')
        css += f"@font-face{{font-family:'{fam}';font-weight:{w};font-style:{e};font-display:swap;src:url(letras/{f}) format('woff2')}}\n"
open(sai + '/letras.css', 'w').write(css)
cfg = open(sai + '/config.js').read(); url = re.search(r"url: '([^']*)'", cfg)[1].rstrip('/')
h = open(sai + '/index.html').read()
def troca(a, b, rx=False):
    global h
    n = len(re.findall(a, h)) if rx else h.count(a); assert n == 1, (n, a[:60]); h = re.sub(a, lambda m: b, h) if rx else h.replace(a, b)
troca(r'<meta name="claude:search"[^>]*>\n', '', True); troca(r'<link rel="preconnect"[^>]*>\n', '', True)
troca(r'<link rel="stylesheet" href="https://fonts[^>]*>', '<link rel="stylesheet" href="letras.css">', True)
troca('<meta name="viewport" content="width=device-width,initial-scale=1">', f'''<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'self';script-src 'self' blob:;worker-src 'self' blob:;style-src 'self' 'unsafe-inline';img-src 'self' data: blob:;connect-src 'self' {url};object-src 'none';base-uri 'none'">
<meta name="robots" content="noindex">
<meta name="description" content="Mapa interativo de Leonida feito por fã, com o que falta para a platina.">
<meta name="theme-color" content="#1c1236">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Leonida 100%">
<link rel="manifest" href="app.webmanifest"><link rel="icon" href="icone-192.png"><link rel="apple-touch-icon" href="icone-180.png">''')
troca('<script src="guarda.js">', '<script src="config.js"></script>\n<script src="conta-lib.js"></script>\n<script src="guarda.js">')
troca('<script src="mod-trofeus.js">', '<script src="nuvem.js"></script>\n<script src="mod-conta.js"></script>\n<script src="mod-trofeus.js">')
troca('<script src="app.js"></script>', '<script src="app.js"></script>\n<script src="inicio.js"></script>')
open(sai + '/index.html', 'w').write(h)
s = open(sai + '/app.js').read(); assert s.count('<claude-share></claude-share>') == 1; open(sai + '/app.js', 'w').write(s.replace('<claude-share></claude-share>', ''))
v = re.search(r'id="versao">v([\d.]+)', h)[1]
json.dump({'name': 'Leonida 100%', 'short_name': 'Leonida', 'lang': 'pt-BR', 'start_url': './', 'scope': './', 'display': 'standalone', 'background_color': '#17133f', 'theme_color': '#1c1236', 'description': 'Mapa interativo de Leonida feito por fã.', 'icons': [{'src': 'icone-192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': 'icone-512.png', 'sizes': '512x512', 'type': 'image/png'}, {'src': 'icone-cheio.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}, open(sai + '/app.webmanifest', 'w'), ensure_ascii=False, indent=1)
lista = sorted(n for n in os.listdir(sai) if os.path.isfile(f'{sai}/{n}') and n not in ('sw.js', 'README.md', '.nojekyll')) + sorted('letras/' + n for n in os.listdir(sai + '/letras'))
hs = hashlib.sha256(b''.join(open(f'{sai}/{n}', 'rb').read() for n in lista)).hexdigest()[:10]
sw = open(sai + '/sw.js').read().replace("'leonida-@VERSAO@'", f"'leonida-{v}-{hs}'").replace('= @LISTA@', '= ' + json.dumps(lista)); open(sai + '/sw.js', 'w').write(sw)
open(sai + '/.nojekyll', 'w').close(); print('site', v, hs, len(lista), 'arquivos no modo sem internet,', round(sum(os.path.getsize(f'{sai}/{n}') for n in lista) / 1e6, 1), 'MB')

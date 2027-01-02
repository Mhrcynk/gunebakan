"""Uygulama simgelerinin resimlerini assets/logo.svg ve public/<uygulama>/logo.svg'den üretir.
Logo değişince çalıştırılır: python3 araclar/simgeler-resim.py (playwright ister)"""
import re
from pathlib import Path
from playwright.sync_api import sync_playwright

KOK = Path(__file__).resolve().parent.parent
renk = dict(re.findall(r"(\w+): '(#[0-9A-F]{6})'", (KOK / 'ortak/renk.js').read_text().split('export const KAGIT')[0]))
ic = lambda f: re.search(r'<svg[^>]*>(.*)</svg>', (KOK / f).read_text(), re.S)[1]
logo = ic('assets/logo.svg')
isik = f'<radialGradient id="i"><stop offset="0" stop-color="{renk["dolgu"]}" stop-opacity=".5"/><stop offset=".55" stop-color="{renk["dolgu"]}" stop-opacity=".16"/><stop offset="1" stop-color="{renk["dolgu"]}" stop-opacity="0"/></radialGradient>'


def ana(oran, zemin=True, parla=False):
    k = 512 * oran / 432
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>{isik}</defs>{f'<rect width="512" height="512" fill="{renk["white"]}"/>' if zemin else ''}{f'<circle cx="256" cy="256" r="{330 * oran + 60}" fill="url(#i)"/>' if parla else ''}<g transform="translate(256 256) scale({k}) translate(-256 -256)">{logo}</g></svg>'''


def yan(ad):
    """Yan uygulamanın simgesi: kendi renginde zemin, ortasında çizgi simge"""
    s = (KOK / f'public/{ad}/logo.svg').read_text()
    kutu = [float(x) for x in re.search(r'viewBox="([^"]+)"', s)[1].split()]
    w = kutu[2]
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {w}"><rect width="{w}" height="{w}" fill="{renk[ad + "Boya"]}"/>{ic(f"public/{ad}/logo.svg")}</svg>'


ISLER = [
    ('assets/icon.png', 1024, ana(0.6)), ('assets/splash.png', 1024, ana(0.72, zemin=False)), ('assets/android-icon-foreground.png', 1024, ana(0.5, zemin=False, parla=False)),
    ('assets/favicon.png', 64, ana(0.92, zemin=False, parla=False)),
    ('public/icon-180.png', 180, ana(0.6)), ('public/icon-192.png', 192, ana(0.56)), ('public/icon-512.png', 512, ana(0.56)),
    *[(f'public/{a}/icon-192.png', 192, yan(a)) for a in ('gecer', 'ingilizce', 'kitap', 'spor')],
]
with sync_playwright() as p:
    b = p.chromium.launch()
    for yer, boy, svg in ISLER:
        s = b.new_page(viewport={'width': boy, 'height': boy})
        s.set_content(f'<style>*{{margin:0}}svg{{display:block;width:{boy}px;height:{boy}px}}</style>{svg}')
        s.screenshot(path=str(KOK / yer), omit_background=True)
        s.close()
    b.close()
print(f'{len(ISLER)} resim yazıldı')

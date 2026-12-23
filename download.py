from pathlib import Path
import time,threading,requests,re,xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
BASE="https://www.bofrost.de/"
cache=Path("cache")
local=threading.local()
def get(url):
    assert url.startswith(BASE)
    if not hasattr(local,'session'):
        local.session=requests.Session()
        local.session.headers['User-Agent']='Frosti-Katalog/4.0 (bofrost Sortiment DE)'
    for n in range(3):
        try:
            r=local.session.get(url,timeout=22,allow_redirects=False)
            if r.status_code==429:
                time.sleep(60);continue
            if r.status_code in (404,410): return b''
            if r.status_code!=200: raise ValueError(r.status_code)
            return r.content
        except (requests.RequestException,ValueError):
            if n==2:raise
            time.sleep(2**n)
    raise RuntimeError("Abruf pausiert")
def locs(data):return [el.text for el in ET.fromstring(data).findall('./*/{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
def targets():
    return {m[1]:url for url in locs((cache/'products').read_bytes()) if (m:=re.search(r'_(\d{5})\.html$',url)) and url.startswith(BASE+'shop/')}
def download(row):
    id,url=row
    f=cache/(id+'.html')
    if f.exists() or re.search(r'/(bofrost-plus|wein-spirituosen|kuechenutensilien)_',url):return
    try:
        body=get(url)
        if body:f.write_bytes(body)
    except Exception as ex:print('Fehler',id,type(ex).__name__,flush=True)
    time.sleep(.65)
if __name__=='__main__':
    cache.mkdir(exist_ok=True)
    if not (cache/'products').exists():
        url=next(u for u in locs(get(BASE+'sitemap.xml')) if '/PRODUCT-de-EUR' in u)
        (cache/'products').write_bytes(get(url))
    try:(cache/'new').write_bytes(get(BASE+'shop/neuheiten_42701?categoryCode=5565'))
    except Exception:print('Neuheiten nicht verfügbar')
    print(len(targets()),'Produktseiten',flush=True)
    with ThreadPoolExecutor(3) as pool:list(pool.map(download,targets().items()))

/* Identische Auswertung beim zentralen und lokalen Abruf. Keine Kundendaten. */
const Shop=(()=>{
const root='https://www.bofrost.de/',sitemap=root+'sitemap.xml'
const news=root+'shop/neuheiten_42701?categoryCode=5565'
const newIds=html=>new Set([...html.matchAll(/data-product-code="(\d{5})"/g)].map(m=>m[1]))
const skip=/\/(?:wein-spirituosen|kuechenutensilien|bofrost-plus)_/
const allowed=s=>typeof s==='string'&&/^https:\/\/www\.bofrost\.de\/(shop|medias)\/[^\s"<>]+$/.test(s)
const links=xml=>Array.from(xml.matchAll(/<loc>\s*([^<>]+?)\s*<\/loc>/g),m=>m[1].replace(/&amp;/g,'&')).filter(allowed)
const index=xml=>links(xml).find(s=>s.includes('/medias/PRODUCT-de-EUR-'))
function pages(xml){
 const rows=new Map()
 for(const link of links(xml)){
  const id=link.match(/_(\d{5})\.html$/)?.[1]
  if(id&&link.startsWith(root+'shop/')&&!skip.test(link))rows.set(id,link)
 }
 if(rows.size<300||rows.size>2500)throw Error('Unvollständiges Verzeichnis')
 return Array.from(rows)
}
function cents(s){
 const m=/^(\d+)(?:[.,](\d{1,2})0*)?$/.exec(String(s))
 if(!m)throw Error('Preisformat')
 return Number(m[1])*100+Number((m[2]||'').padEnd(2,'0'))
}
function parse(html,id,link,dom){
 if(!allowed(link)||!link.endsWith('_'+id+'.html')||skip.test(link))throw Error('Artikeladresse')
 // A detached document must never request the embedded media or run the shop scripts.
 const doc=dom(html.replace(/<script\b(?![^>]*ld\+json)[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<(?:iframe|link|source|object|video|audio|embed)\b[^>]*>/gi,'').replace(/<img\b[^>]*>/gi,s=>s.replace(/\s(src|srcset)=/gi,' data-disabled-$1=')))
 const txt=e=>(e?.textContent||'').replace(/\s+/g,' ').trim()
 const all=q=>[...doc.querySelectorAll(q)],get=q=>txt(doc.querySelector(q))
 let item
 for(const el of all('script[type="application/ld+json"]')){
  try{const p=JSON.parse(el.textContent);if(p['@type']==='Product')item=p}catch{}
 }
 if(!item||String(item.mpn).padStart(5,'0')!==id||!item.offers?.availability)throw Error('Produktdaten fehlen')
 const o=item.offers
 if(!/\/InStock$/.test(o.availability))return null
 const price=cents(o.price)
 if(!price||price>6500||o.priceCurrency!=='EUR')return null
 const cat=all('.breadcrumb li').map(txt).filter(c=>c&&c!=='Produkte').join('/')
 const pack=get('.product-weight')
 if(!item.name||!pack||!cat)throw Error('Pflichtfeld fehlt')
 if(/^(Wein & Spirituosen|Küchenutensilien|bofrost\*plus)/i.test(cat))return null
 const tabs={}
 for(const label of all('.tabs-inner .tab-label'))tabs[txt(label)]=txt(label.nextElementSibling)
 const ing=tabs.Zutaten||'',prep=tabs.Zubereitung||'',nutrition=tabs.Nährwerte||''
 const nutri=doc.querySelector('img[alt*="Nutri-Score "]')?.getAttribute('alt')?.match(/Score ([A-E])/i)?.[1]||''
 const images=[item.image].flat().filter(allowed)
 const small=html.match(new RegExp('https://www[.]bofrost[.]de/medias/'+id+'[^"<>\\s]{1,160}?pic1[^"<>\\s]{0,20}W400[^"<>\\s]{1,42}context=[A-Za-z0-9_=-]+'))?.[0]
 const img=small||images.at(-1)||''
 const stars=Number(item.aggregateRating?.ratingValue),reviews=Number(item.aggregateRating?.ratingCount)
 const marks=[...new Set(all('.product-ingredient-icons .product-ingredient-tooltip').map(txt).filter(t=>t&&t.length<52))]
 const labels=all('.product-label, .product-badge, .product-flag, .product-sticker, [class*="product-banderole"]').map(txt).join(' ')
 const recipe=doc.querySelector('a[href^="/rezeptwelt/rezepte/"][href*=".html?recipeCode="][aria-label]')
 const recipeURL=recipe?.getAttribute('href')?.split('?')[0]
 return {id,name:item.name,desc:item.description||'',cat,pack,cents:price,ing,prep,nutri,link,img,base:get('.product-base-price-text'),nutrition,marks,
  offer:'InStock',fresh:/\bneu\b/i.test(labels),seasonal:/saison|kurze zeit/i.test(labels),
  ...(recipeURL?{recipe:root.slice(0,-1)+recipeURL,recipeName:recipe.getAttribute('aria-label').replace(/^zum Rezept /i,'')}:{}),
  ...(stars>0&&stars<=5&&Number.isInteger(reviews)&&reviews>0?{stars:Math.round(stars*10)/10,reviews}:{})}
}
function verify(data,oldCount=0){
 if(data?.schema!==4||!/^\d{4}-\d\d-\d\d$/.test(data.date)||!Number.isFinite(Date.parse(data.date))||Date.parse(data.date)>Date.now()+86400000||!Array.isArray(data.items))throw Error('Falsches Format')
 const rows=data.items,seen=new Set()
 if(rows.length<Math.max(300,oldCount*.78)||rows.length>2200||rows.filter(p=>p.ing?.length>20).length<rows.length*.70)throw Error('Unvollständiges Sortiment')
 for(const p of rows){
  if(!/^\d{5}$/.test(p.id)||seen.has(p.id)||!Number.isInteger(p.cents)||p.cents<=0||p.cents>6500||p.offer!=='InStock'||!allowed(p.link)||skip.test(p.link)||!p.link.endsWith('_'+p.id+'.html')||(p.img&&!allowed(p.img))||!p.name||!p.cat||!p.pack||['name','cat','pack','desc','ing','prep','nutri','img','nutrition','base'].some(k=>typeof p[k]!=='string')||!Array.isArray(p.marks))throw Error('Ungültiger Artikel')
  seen.add(p.id)
 }
 return data
}
return {sitemap,news,newIds,index,pages,parse,verify,cents}
})()
if(typeof module!=='undefined')module.exports=Shop

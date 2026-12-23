const Shop=require('./shop.js'),fs=require('fs'),{parseHTML}=require('linkedom')
const dom=html=>parseHTML(html).document
const news=Shop.newIds(fs.existsSync('cache/new')?fs.readFileSync('cache/new','utf8'):'')
const pages=Shop.pages(fs.readFileSync('cache/products','utf8')),items=[],bad=[]
for(const [id,url] of pages){
 if(!fs.existsSync('cache/'+id+'.html')){bad.push(id);continue}
 try{
 const p=Shop.parse(fs.readFileSync('cache/'+id+'.html','utf8'),id,url,dom)
 if(p){p.fresh||=news.has(id);items.push(p)}
 }catch(e){bad.push(id);console.warn(id,e.message)}
}
console.log(pages.length,items.length,'fehlend',bad.length, 'mit Bild',items.filter(p=>p.img).length,'Zutaten',items.filter(p=>p.ing).length)
const data={schema:4,date:new Date().toISOString().slice(0,10),items}
if(process.argv.includes('--preview')){fs.writeFileSync('/tmp/preview.json',JSON.stringify(data));process.exit()}
if(bad.length>pages.length*.035)throw Error('Zu viele fehlende Seiten')
const old=fs.existsSync('sortiment.json')?JSON.parse(fs.readFileSync('sortiment.json')):null
Shop.verify(data,old?.items?.length)
fs.writeFileSync('sortiment.json',JSON.stringify(data)+'\n')

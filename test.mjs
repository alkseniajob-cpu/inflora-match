import {DatabaseSync} from 'node:sqlite'
import http from 'node:http'
import app from './worker/index.js'
let db=new DatabaseSync(':memory:')
const DB={prepare(sql){function bind(...args){let s=db.prepare(sql);return {bind,first:()=>s.get(...args),all:()=>({results:s.all(...args)}),run:()=>({meta:s.run(...args)})}}return bind()}}
import assert from 'node:assert/strict'
import fs from 'node:fs'
const page=fs.readFileSync('worker/page','utf8')
for(let file of [page,fs.readFileSync('hosting/index.html','utf8')])new Function(file.split('<script>')[1].split('</script>')[0])
let rank=new Function(page.slice(page.indexOf('function rank('),page.indexOf('function openOrder('))+';return rank')()
let b={city:'Москва',topic:'Спорт',net:'YouTube',aud:'бег',brand:'спорт',product:'кроссовки',views:500,budget:2000,format:'Обзор'}
let p=rank({...b,name:'А',quality:100,price:1500,er:6,url:'https://youtube.com/@example'},b)
assert.equal(p.score,100);assert.equal(p.parts.length,5)
b.results=[p]
let sid='',env={DB}
async function call(action,args={}){let r=await app.fetch(new Request('https://x/api',{method:'POST',headers:{authorization:sid,'Content-Type':'application/json'},body:JSON.stringify({action,...args})}),env);let d=await r.json();sid=d.sid||sid;return d}
assert.ok((await call('register',{email:'test@example.com',password:crypto.randomUUID(),industry:'demo',name:'test'})).admin)
await call('new',{data:b})
await call('pay',{id:1})
let args={id:1,data:{index:0}}
assert.ok((await call('review',args)).error)
env.ANTHROPIC_API_KEY='mock';env.FIRECRAWL_API_KEY='mock'
globalThis.fetch=async url=>Response.json(url.includes('firecrawl')?{data:{markdown:'Public sports content '.repeat(5)}}:{content:[{type:'text',text:'analysis'}]})
assert.equal((await call('review',args)).items[0].data.results[0].analysis.review,'analysis')
console.log('OK')
assert.ok((await call('youtube',{data:'@example'})).error)
env.YOUTUBE_API_KEY='mock'
globalThis.fetch=async url=>Response.json({items:url.includes('/channels?')?[{snippet:{title:'Example'},statistics:{subscriberCount:'15000'},contentDetails:{relatedPlaylists:{uploads:'uploads'}}}]:url.includes('playlistItems')?[{contentDetails:{videoId:'123'}}]:[{id:'123',snippet:{title:'Test',description:'Уход за кожей https://example.com/sport',tags:['макияж','beauty'],channelId:'UC1234567890123456789012'},statistics:{viewCount:'555'}}]})
assert.equal((await call('youtube',{data:'@example'})).channel.videos[0].views,'555')
let guestId=crypto.randomUUID()
const trial=(product,guest=guestId)=>call('trial',{id:guest,data:{brief:{...b,count:5,product},pool:[p]}})
assert.equal((await trial('обувь')).results.length,1)
assert.ok((await trial('другое')).limit)
assert.equal((await trial('обувь')).results.length,1)
let parallel=crypto.randomUUID()
assert.equal((await Promise.all([trial('один',parallel),trial('два',parallel)])).filter(x=>x.limit).length,1)
for(let i=0;i<3;i++)assert.equal((await call('new',{data:b})).items.length,2+i)
const photos=new Set()
for(let i=0;i<100;i++){
let r=await app.fetch(new Request('https://x/faces/'+i+'.webp'),env)
assert.equal(r.headers.get('content-type'),'image/webp')
let data=Buffer.from(await r.arrayBuffer())
assert.equal(data.toString('ascii',8,12),'WEBP')
photos.add(data.toString('base64'))
}
assert.equal(photos.size,100)
console.log('Guest quota, concurrent requests, repeated account orders and 100 portraits OK')
const profiles=new Function(page.slice(page.indexOf('const esc='),page.indexOf('function pic('))+page.slice(page.indexOf('let seed='),page.indexOf('function intro('))+';return demo.map(p=>[p.name,photo(p),photo(p,true)])')()
assert.equal(profiles.length,100)
assert.equal(new Set(profiles.map(x=>x[0])).size,100)
for(let [n,profile] of profiles.entries()){
 for(let src of profile.slice(1))assert.ok(src.includes('/faces/'+n+'.webp'))
}
console.log('100 catalogue and detail cards with matching avatars')
const csvTest=new Function(page.slice(page.indexOf('const schema='),page.indexOf('holder.innerHTML='))+page.slice(page.indexOf('const exampleCsv='),page.indexOf('sheetLink.href='))+page.slice(page.indexOf('const fieldNames='),page.indexOf('keyList.innerHTML='))+page.slice(page.indexOf('function parseCsv('),page.indexOf('async function inspectCsv('))+';return {schema,exampleCsv,parseCsv}')()
let {schema,exampleCsv,parseCsv}=csvTest
assert.equal(parseCsv('\ufeff'+schema+'\r\n'+exampleCsv)[0].er,6.5)
assert.equal(parseCsv([schema,...Array(500).fill(exampleCsv)].join('\n')).length,500)
assert.throws(()=>parseCsv([schema,...Array(501).fill(exampleCsv)].join('\n')))
assert.throws(()=>parseCsv(schema+'\n'+exampleCsv.replace('6,5','6,5%')),/Строка 2/)
assert.throws(()=>parseCsv('header\n'+exampleCsv))
let adminSid=sid
sid=''
const note={ref:crypto.randomUUID(),person:'Тест',email:'demo@example.org',category:'Предложение',stars:5,body:'Тест формы'}
let sent=0
globalThis.fetch=async (url,options)=>{sent++;assert.equal(url,'https://formsubmit.co/ajax/inflora.match@gmail.com');assert.equal(JSON.parse(options.body).message,note.body);return Response.json({success:'true'})}
assert.ok((await call('feedback',{data:{...note,stars:0}})).error)
assert.equal((await call('feedback',{data:note})).number,1)
assert.equal((await call('feedback',{data:note})).number,1)
assert.equal(sent,1)
globalThis.fetch=async()=>{throw Error('offline')}
assert.equal((await call('feedback',{data:{...note,ref:crypto.randomUUID()}})).number,2)
assert.ok((await call('me')).expired)
sid=adminSid
let inbox=(await call('me')).feedback
assert.equal(inbox.length,2)
assert.equal(inbox[0].delivery,'Ошибка отправки')
assert.equal(inbox[1].delivery,'Передано в FormSubmit')
assert.equal((await call('closeFeedback',{id:1})).feedback[1].closed,1)
assert.deepEqual((await call('register',{email:'another@example.com',password:crypto.randomUUID(),industry:'demo',name:'test'})).feedback,[])
let warn=new Function("const money=n=>String(n);"+page.slice(page.indexOf('function warnings('),page.indexOf('function explainRisks('))+';return warnings')()
let notes=warn({views:21000,price:16000,risk:'Регион, Площадка, Тематика, Интересы аудитории, Ключевые слова бренда'},{views:30000,budget:10000})
assert.equal(notes.length,7)
assert.match(notes[0][1],/30%/)
console.log('Feedback, delivery fallback, privacy and explanation tests OK')
const matchUI=new Function(page.slice(page.indexOf('const esc='),page.indexOf('function pic('))+page.slice(page.indexOf('function reasons('),page.indexOf('function detail('))+';return {reasons,matchPanel}')()
assert.equal(matchUI.reasons(p,b).length,7)
assert.equal(matchUI.reasons(p,{...b,net:'Любая',topic:'Любая'}).length,5)
assert.equal(matchUI.reasons({...p,why:'Охват, Стоимость',views:200,price:3000},b).length,0)
assert.match(matchUI.matchPanel(p,b),/В запасе 500/)
assert.match(matchUI.matchPanel({...p,views:1500},b),/на 1.?000 больше/)
assert.ok(!matchUI.matchPanel({...p,net:'<img>'},b).includes('<img>'))
assert.ok((await call('youtube',{data:{channel:'@YouTube'}})).error)
let transient=crypto.randomUUID(),seen=[]
globalThis.fetch=async (url,options)=>{
seen.push([url,options.headers['X-Goog-Api-Key']])
return Response.json({items:url.includes('/channels?')?[{snippet:{title:'Example'},statistics:{subscriberCount:'15000'},contentDetails:{relatedPlaylists:{uploads:'uploads'}}}]:url.includes('playlistItems')?[{contentDetails:{videoId:'123'}}]:[{id:'123',snippet:{title:'Test',description:'Уход за кожей https://example.com/sport',tags:['макияж','beauty'],channelId:'UC1234567890123456789012'},statistics:{viewCount:'555'}}]})}
let check=await call('youtube',{data:{channel:'https://www.youtube.com/@YouTube/videos',key:transient}})
assert.equal(check.channel.videos[0].views,'555')
assert.ok(seen.length===3&&seen.every(([u,k])=>!u.includes(transient)&&k===env.YOUTUBE_API_KEY))
assert.ok(!JSON.stringify(check).includes(transient))
let oldSid=sid;sid=''
for(const channel of ['@YouTube','https://youtu.be/abcdefghijk?si=1','youtube.com/shorts/abcdefghijk','https://www.youtube.com/watch?v=abcdefghijk','youtube.com/channel/UC1234567890123456789012']){
assert.equal((await call('youtube',{data:{channel}})).channel.name,'Example')
}
assert.ok((await call('youtube',{data:{channel:'https://youtube.com.example.org/@name'}})).error)
sid=oldSid
let stats=new Function(page.slice(page.indexOf('function ytStats'),page.indexOf('function ytCard'))+';return ytStats')()
assert.equal(stats(check.channel).er,null)
assert.equal(stats({...check.channel,videos:[]}).views,null)
let profile=stats({name:'Спорт',videos:[{views:'100',likes:'5',comments:'1',title:'бег'},{views:'300',title:'спорт'}]})
assert.equal(profile.views,200);assert.equal(profile.er,6);assert.equal(rank(profile,b).score,null);assert.equal(rank({...profile,analytics:true},b).score,91)
console.log('YouTube server key, links, guest metrics and rank OK')
let address='another@example.com',priorSession=sid,letters=[]
assert.match((await call('forgot',{email:address})).error,/не настроена/)
env.BREVO_API_KEY='mock'
globalThis.fetch=async (url,req)=>{letters.push(JSON.parse(req.body));return Response.json({messageId:'dummy'})}
assert.deepEqual(await call('forgot',{email:'unknown@example.org'}),{accepted:true})
assert.equal(letters.length,0)
assert.deepEqual(await call('forgot',{email:address}),{accepted:true})
await call('forgot',{email:address})
assert.equal(letters.length,1)
assert.equal(letters[0].to[0].email,address)
let resetKey=()=>letters.at(-1).textContent.split('#reset=')[1].split('\n')[0]
let newPassword=crypto.randomUUID(),reset=()=>call('reset',{data:resetKey(),password:newPassword})
assert.ok((await call('reset',{data:resetKey(),password:'short'})).error)
db.exec('UPDATE recovery SET until_ms=0,issued=0')
assert.ok((await reset()).error)
await call('forgot',{email:address})
let changes=await Promise.all([reset(),reset()])
assert.equal(changes.filter(x=>x.changed).length,1)
assert.ok((await reset()).error)
assert.equal(sid,priorSession)
assert.ok((await call('me')).expired)
assert.equal((await call('login',{email:address,password:newPassword})).user.email,address)
console.log('Recovery tests OK')
const insights=new Function('ytNum',page.slice(page.indexOf('function ytInsights'),page.indexOf('function ytCard'))+';return ytInsights')(String)
let dataSet=insights({subs:1000,videos:[600,100,100,100,100,100].map(views=>({views,likes:views/10,comments:null,date:'2025-01-01'}))})
assert.equal(dataSet.mid,100)
assert.equal(dataSet.ratios[0],6)
assert.equal(dataSet.metrics[3][1],'10%')
assert.equal(dataSet.metrics[4][1],'—')
assert.equal(Math.round(dataSet.delta),167)
assert.equal(Math.round(dataSet.stable),83)
assert.equal(Math.round(dataSet.viral),17)
assert.equal(insights({videos:[]}).mid,null)
assert.equal(insights({videos:[{views:0}]}).ratios[0],null)
console.log('Analytics OK')
assert.ok(!page.includes('ttProfiles')&&!page.includes('id=tiktok'))
assert.ok(!fs.readFileSync('hosting/index.html','utf8').includes('TikTok'))
assert.throws(()=>parseCsv(schema+'\n'+exampleCsv.replace('YouTube','TikTok')),/больше не поддерживается/)
const catalogue=new Function(page.slice(page.indexOf('const esc='),page.indexOf('function pic('))+page.slice(page.indexOf('let seed='),page.indexOf('function photo('))+';return {demo,catalogMatch}')()
assert.equal(new Set(catalogue.demo.map(x=>x.handle)).size,100)
for(const author of catalogue.demo){
 for(const q of [author.name.split(' ').reverse().join('  '),author.channel,author.handle.toUpperCase(),author.handle.slice(1),author.city])assert.ok(catalogue.catalogMatch(author,q))
 assert.ok(!catalogue.catalogMatch(author,'несуществующийканал'))
}
console.log('100 searchable channel titles and handles OK')
let discoverData={data:{keywords:'спорт',followersMin:5000,followersMax:50000}}
sid=''
assert.ok((await call('discover',discoverData)).expired)
await call('register',{email:'discover@example.com',password:crypto.randomUUID(),industry:'sports',name:'Tester'})
assert.ok((await call('discover',discoverData)).error)
env.APIFY_TOKEN='test-token'
let payload
globalThis.fetch=async (url,options)=>{payload=JSON.parse(options.body);return Response.json([{profileUrl:'https://www.youtube.com/@example'},{username:'example'},{type:'SUMMARY'}])}
assert.deepEqual((await call('discover',discoverData)).refs,['@example'])
assert.deepEqual(payload,{...discoverData.data,platform:'youtube',maxResults:5})
assert.ok((await call('discover',discoverData)).error)
console.log('Discovery mock OK')
const beauty=stats({id:'sample',name:'Канал',videos:[{title:'Макияж для начинающих',views:1500,likes:80,comments:10,id:'test'}]})
beauty.analytics=true
let campaign={...b,topic:'Красота',product:'Косметика',brand:'Glow',aud:'Макияж',views:2000}
assert.equal(rank(beauty,campaign).score,82)
assert.equal(rank(beauty,b).criteria[0].value,0)
assert.equal(rank(beauty,{}).score,null)
assert.equal(rank(beauty,{...campaign,city:'Сочи',budget:999999}).score,82)
const renderCampaign=new Function('rank','esc','ytNum','money','weightProfile',page.slice(page.indexOf('function brandBlock('),page.indexOf('function refreshBrands('))+';return brandBlock')(rank,s=>String(s).replaceAll('<','&lt;'),String,String,new Function(page.slice(page.indexOf('function weightProfile('),page.indexOf('function baseRank('))+';return weightProfile')())
assert.match(renderCampaign(beauty,campaign),/500 ниже/)
assert.match(renderCampaign(beauty,campaign),/watch\?v=test/)
assert.match(renderCampaign(beauty,{...campaign,views:300}),/1.200 выше/)
assert.match(renderCampaign({...beauty,analytics:false},{}),/нужны материалы/)
assert.ok(!renderCampaign(beauty,{...campaign,city:'<img>'}).includes('<img>'))
env.YOUTUBE_SCORING_APPROVED='true';env.YOUTUBE_ANALYTICS_ACCEPTED='true'
const matched=await call('trial',{id:crypto.randomUUID(),data:{brief:{...campaign,count:5},pool:[profile,beauty]}})
assert.equal(matched.results[0].score,82)
console.log('YouTube brief and live card rendering, guest ordering OK')
const ytPass=crypto.randomUUID()
const owner=await call('register',{email:'ytowner@example.com',password:ytPass,industry:'demo',name:'Автор'})
const archiveData={...campaign,results:[beauty],fav:[],ytSnapshot:true}
await call('new',{data:archiveData})
await call('logout')
const reloaded=await call('login',{email:'ytowner@example.com',password:ytPass})
const archiveFn=new Function('db','channels','rank','esc','btn','ytNum',page.slice(page.indexOf('function ytPortrait('),page.indexOf('function intro('))+page.slice(page.indexOf('function ytArchive('),page.indexOf('function fillShelf('))+';return ytShelf')(reloaded,[],rank,String,()=>'',Number)
assert.match(archiveFn(reloaded.items),/Канал · 82% Brand Match/)
assert.doesNotMatch(archiveFn(reloaded.items.map(o=>({...o,uid:99999}))),/Канал ·/)
assert.equal(reloaded.items[0].data.results[0].videos[0].views,1500)
assert.match(page,/ytShelf\(list\).*fillShelf\(list\)/)
console.log('YouTube cabinet reload, saved brief, metrics, owner isolation OK')
assert.equal(check.channel.videos[0].tags,'макияж, beauty')
assert.equal(check.channel.videos[0].description,'Уход за кожей')
let mixed=stats({...check.channel,analytics:true,videos:[check.channel.videos[0],{title:'Новости',id:'clip2',description:'Сегодня #skincare <img>',tags:'spf, face, #skincare'},{title:'Марафон',id:'clip3'},{title:'Дневник',id:'clip4'}]})
let expanded=rank(mixed,{topic:'Красота',aud:'макияж'})
assert.equal(expanded.criteria[1].value,1)
assert.equal(expanded.criteria[1].hits,2)
assert.equal(expanded.criteria[2].video,'123')
assert.match(expanded.criteria[2].proof,/Теги/)
assert.deepEqual(expanded.content.topics,[{name:'Красота',count:2},{name:'Спорт',count:1}])
assert.equal(expanded.content.interests.find(x=>x.name==='Уход за кожей').count,2)
let panel=renderCampaign(mixed,{topic:'Красота',aud:'skincare'})
assert.match(panel,/2 из 4 видео/)
assert.match(panel,/Описание видео/)
assert.ok(!panel.includes('<img>'))
assert.match(renderCampaign(mixed,{topic:'Мода'}),/Совпадений в текстах нет/)
assert.match(renderCampaign(stats({videos:[]}),{}),/нужны материалы автора/)
assert.equal(rank(stats({videos:[{title:'Вечер',description:'https://example.com/fitness'}]}),{topic:'Спорт'}).content.topics.length,0)
console.log('Descriptions, tags, interest counts, missing evidence and mixed topics OK')
await call('register',{email:'filter@example.com',password:crypto.randomUUID(),industry:'fashion',name:'Filters'})
const filters24={creatorLocations:'Kazakhstan',audienceLocations:'Russia',audienceLocationMinShare:30,audienceGender:'female',audienceGenderMinShare:55,audienceAge:'18-24',audienceAgeMinShare:25,creatorLanguage:'ru',engagementRateMin:'2.5',sortBy:'engagement_rate'}
let filtered={data:{...discoverData.data,filters:filters24}}
assert.ok((await call('discover',{data:{...filtered.data,filters:{audienceAge:'18-24',audienceAgeMinShare:101}}})).error)
globalThis.fetch=async(url,options)=>{
payload=JSON.parse(options.body)
return Response.json([{username:'sample',avgLikes:0,avgViews:3100,engagementRate:0.032,audienceMatch:{audience_locations:[{name:'Russia',share:.36}],audience_gender:{name:'female',share:.62}}},{username:'sample'},{username:'next'}])
}
let found24=await call('discover',filtered)
assert.deepEqual(payload,{...discoverData.data,platform:'youtube',maxResults:5,...filters24,creatorLocations:['Kazakhstan'],audienceLocations:['Russia'],engagementRateMin:2.5})
assert.deepEqual(found24.refs,['@sample','@next'])
assert.deepEqual(found24.facts[0].shares,[['Russia',36],['Женщины',62]])
assert.equal(found24.facts[1].shares.length,0)
const render24=new Function('esc','ytNum',page.slice(page.indexOf('function discoveryCard('),page.indexOf('function ytCard('))+';return discoveryCard')(String,String)
assert.match(render24({discovery:found24.facts[0]}),/36%/)
assert.match(render24({discovery:found24.facts[1]}),/не передал/)
assert.equal(render24(beauty),'')
const saved24=await call('new',{data:{...archiveData,results:[{...beauty,discovery:found24.facts[0]}]}})
assert.deepEqual(saved24.items[0].data.results[0].discovery,found24.facts[0])
console.log('Apify request, result alignment, shares and persistence passed')
let mock29
let hits25=0
let sample27=[5000,4500,4000,100,120,200].map((views,i)=>({id:'v'+i,snippet:{channelId:'UC1234567890123456789012',title:'Мой обзор '+i,publishedAt:new Date(Date.now()-(5+i)*86400000).toISOString()},statistics:{viewCount:views}}))

globalThis.fetch=async url=>{
hits25++
const id='UC1234567890123456789012'
if(url.includes('/playlistItems?'))return Response.json({items:sample27.map(v=>({contentDetails:{videoId:v.id}}))})
if(url.includes('/videos?'))return Response.json({items:sample27})
return Response.json({items:url.includes('/search?')?[{snippet:{channelId:id,title:'Мой обзор'}}]:[{id,snippet:{title:'Автор',customUrl:'@avtor',thumbnails:{medium:{url:'https://yt3.ggpht.com/img'}}},statistics:{subscriberCount:'15500',videoCount:60,viewCount:50000}}]})
}
assert.equal((await call('catalog')).pending,true)
assert.equal((await call('catalog')).pending,true)
mock29=globalThis.fetch
let cards25=await call('catalog')
assert.equal(cards25.authors.length,1)
assert.equal(cards25.authors[0].handle,'@avtor')
assert.equal((await call('catalog')).authors.length,1)
assert.equal(hits25,74)
let eligible=new Function(fs.readFileSync('worker/api','utf8').split('function eligibleAuthor')[1].split('export default')[0].replace(/^/,'function eligibleAuthor')+';return eligibleAuthor')()
let profile27=cards25.authors[0]
assert.ok(eligible(profile27,sample27,Date.now()))
assert.equal(eligible(profile27,sample27.map((v,i)=>({...v,statistics:{viewCount:i?40:1000000}})),Date.now()),null)
assert.equal(eligible({...profile27,name:'Нарезки видео'},sample27,Date.now()),null)
assert.ok(eligible({...profile27,subs:2000000},sample27.map(v=>({...v,statistics:{viewCount:90000}})),Date.now()))
console.log('Public catalog cache and channel deduplication OK')
const getPic=path=>app.fetch(new Request('https://example.org/yt-avatar/'+path),env)
let urls26=[]
globalThis.fetch=async url=>{
urls26.push(url)
return urls26.length===1?new Response('',{status:404}):new Response(new Uint8Array([1,2]),{headers:{'Content-Type':'image/jpeg'}})
}
assert.equal((await getPic('g/abcdef1245=s240-c')).status,200)
assert.deepEqual(urls26,['https://yt3.ggpht.com/abcdef1245=s240-c','https://yt3.googleusercontent.com/abcdef1245=s240-c'])
assert.equal((await getPic('g/https://example.com')).status,404)
assert.equal(urls26.length,2)
console.log('Avatar host fallback, allowlist OK')
globalThis.fetch=mock29
const now29=Date.now(),day29=86400000
const byAge=ages=>sample27.map((v,i)=>({...v,statistics:{viewCount:5000},snippet:{...v.snippet,publishedAt:new Date(now29-ages[i]*day29).toISOString()}}))
assert.equal(eligible(profile27,byAge([1,31,40,45,50,55]),now29),null)
assert.equal(eligible(profile27,byAge([1,30,40,45,50,55]),now29).activeDates.length,2)
let pending29=byAge([1,10,40,45,50,55])
pending29[0].snippet.liveBroadcastContent='upcoming'
assert.equal(eligible(profile27,pending29,now29),null)
db.prepare('UPDATE catalog30 SET body=?').run(JSON.stringify([{...profile27,activeDates:undefined}]))
assert.equal((await call('catalog')).authors[0].activeDates.length,6)
db.prepare('UPDATE catalog30 SET body=?').run(JSON.stringify([{...profile27,activeDates:[now29,now29-31*day29]}]))
db.prepare('UPDATE channel_links SET card=?,checked=?').run(JSON.stringify({...profile27,seen:now29-8*day29,activeDates:[now29-9*day29,now29-31*day29]}),now29)
let stillHere=await call('catalog')
assert.equal(stillHere.authors.length,1)
assert.equal(stillHere.authors[0].activeDates.length,1)
console.log('Rolling 30-day activity, legacy recheck and expiry OK')
let mix30=new Function(fs.readFileSync('worker/api','utf8').split('function mixAuthors')[1].split('export default')[0].replace(/^/,'function mixAuthors')+';return mixAuthors')()
let list30=mix30(Array.from({length:480},(_,i)=>({...profile27,id:i,topic:'topic'+i%7,subs:i<360?120000:5000})))
assert.equal(list30.length,480)
assert.equal(list30.slice(0,40).filter(p=>p.subs>=100000).length,30)
assert.equal(new Set(list30.slice(0,3).map(p=>p.topic)).size,3)
console.log('Topic rotation and large-channel priority OK')
assert.ok(!page.includes('pool=demo')&&!page.includes('97%</div>'))
for(const net of ['Instagram','VK','Telegram'])assert.throws(()=>parseCsv(schema+'\n'+exampleCsv.replace('YouTube',net)))
assert.throws(()=>parseCsv(schema+'\n'+exampleCsv.replace('youtube.com','youtube.com.example.org')))
console.log('YouTube-only import and demo fallback regression checks OK')
const heroPreview={};new Function('badPhotos','pics','publicAuthors','esc','ytPortrait','ytNum',page.split('\n').find(s=>s.startsWith('pics.innerHTML=publicAuthors')))(new Set(),heroPreview,[{name:'Channel',subs:123,avatar:'https://yt3.ggpht.com/ytc/abcdef12345=s240-c'}],String,()=>'',String)
assert.match(heroPreview.innerHTML,/123 подписчиков/)
const linkId='UC1234567890123456789012'
globalThis.fetch=async url=>url.includes('/channels?')?Response.json({items:[{id:linkId,snippet:{title:'Спортивный обзор',customUrl:'@avtor',thumbnails:{medium:{url:'https://yt3.ggpht.com/abcdef123456'}}},statistics:{subscriberCount:'15500',videoCount:60,viewCount:50000},contentDetails:{relatedPlaylists:{uploads:'uploads'}}}]}):mock29(url)
for(const channel of ['@avtor',linkId])assert.equal((await call('youtube',{data:{channel,contribute:true}})).catalogStatus,'visible')
assert.equal(db.prepare('select count(*) n from channel_links').get().n,1)
assert.equal((await call('catalog')).authors.length,1)
db.prepare('update channel_links set checked=0').run()
assert.equal((await call('catalog')).authors.length,1)
assert.ok(db.prepare('select checked from channel_links').get().checked>0)
console.log('Shared link persistence, deduplication and revalidation OK')
let fetch41=globalThis.fetch
let rows41=Array.from({length:30},(_,i)=>({...sample27[0],id:'vid'+i,snippet:{...sample27[0].snippet,publishedAt:new Date(Date.now()-day29*(35+i)).toISOString()},statistics:{viewCount:i<10?100:400}}))
globalThis.fetch=async url=>{
if(url.includes('/playlistItems?')){
assert.match(url,/maxResults=30/)
return Response.json({items:rows41.map(v=>({contentDetails:{videoId:v.id}}))})
}
if(url.includes('/videos?'))return Response.json({items:rows41})
return fetch41(url)
}
db.prepare('update channel_links set checked=0').run()
let stale41=(await call('catalog')).authors[0]
assert.equal(stale41.recent,300)
assert.equal(stale41.activeDates.length,0)
assert.equal(stale41.sample,30)
rows41[29].statistics.viewCount=3400
assert.equal((await call('youtube',{data:{channel:linkId,contribute:true}})).card.recent,400)
assert.equal((await call('catalog')).authors[0].recent,400)
assert.equal(db.prepare('select count(*) n from channel_links').get().n,1)
console.log('Inactive channel retention, last 30 uploads and refresh OK')
let kit42={at:Date.now(),formats:['Обзор'],bio:'Кроссовки спорт бег, Rival, казино',videos:[13000,17000,9000,12000,7000,8000].map((views,i)=>({title:'Бег',date:new Date(Date.now()-6*(i+1)*86400000).toISOString(),views,likes:400,comments:18}))}
let manual42={...profile,analytics:false,mediaKit:kit42}
let brief42={...b,format:'Обзор',views:15000,competitors:'Rival',avoid:'казино',priority:'По цели'}
let scores42=[]
for(const goal of ['Узнаваемость','Продажи','Переходы','Баланс']){
let answer=rank(manual42,{...brief42,goal})
assert.equal(answer.coverage,100)
assert.equal(answer.criteria.length,10)
assert.equal(answer.criteria[9].value,0)
assert.equal(answer.criteria[8].value,1)
assert.deepEqual(answer.rivals,['rival'])
assert.equal(answer.score,rank({...manual42,videos:[],views:9999999},{...brief42,goal}).score)
scores42.push(answer.score)
}
assert.ok(new Set(scores42).size>=3)
let partial42=rank({...manual42,mediaKit:{bio:'кроссовки',videos:[]}},{product:'кроссовки'})
assert.equal(partial42.coverage,20)
assert.equal(partial42.score,100)
assert.equal(partial42.criteria[3].value,null)
delete env.YOUTUBE_SCORING_APPROVED
const secure42=await call('trial',{id:crypto.randomUUID(),data:{brief:{...brief42,count:5},pool:[beauty,manual42]}})
assert.equal(secure42.results[1].score,null)
assert.equal(secure42.results[0].score,scores42[3])
console.log('Brand Match · permissions, independent data, weighted profiles, missing values, rivals and exclusions OK',scores42)

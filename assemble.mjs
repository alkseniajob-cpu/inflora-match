import fs from 'node:fs'
let read=f=>fs.readFileSync('worker/'+f,'utf8')
let css=''
for(let weight of [500,700])for(let set of ['latin','cyrillic']){
let data=fs.readFileSync('fonts/montserrat-'+set+'-'+weight+'-normal.woff2').toString('base64')
css+='@font-face{font-family:Montserrat;font-weight:'+weight+';font-display:swap;src:url(data:font/woff2;base64,'+data+') format("woff2");unicode-range:'+(set==='latin'?'U+0000-03FF,U+2000-2FFF':'U+0400-052F,U+20BD')+'}'
}
const format=s=>s.replace('<style>','<style>'+css)
fs.writeFileSync('worker/index.js',read('api')+'\nconst html='+JSON.stringify(format(read('page').replace('/photo.png',JSON.parse(read('photos'))))))
fs.appendFileSync('worker/index.js',';const prepare='+JSON.stringify(format(fs.readFileSync('hosting/index.html','utf8'))))
const page=read('page')
fs.appendFileSync('worker/index.js','\n'+page.slice(page.indexOf('function rank('),page.indexOf('function openOrder('))+'\nconst faces='+JSON.stringify(Array.from({length:100},(_,i)=>fs.readFileSync('worker/faces/'+i+'.webp').toString('base64'))))

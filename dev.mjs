import {DatabaseSync} from 'node:sqlite'
import http from 'node:http'
import app from './worker/index.js'
let db=new DatabaseSync(':memory:')
const DB={prepare(sql){function bind(...args){let s=db.prepare(sql);return {bind,first:()=>s.get(...args),all:()=>({results:s.all(...args)}),run:()=>({meta:s.run(...args)})}}return bind()}}
http.createServer(async(req,res)=>{try{if(req.url=='/mobile'){res.setHeader('content-type','text/html');return res.end('<iframe width=390 height=840 src="/"></iframe>')}let r=await app.fetch(new Request('http://localhost'+req.url,{method:req.method,headers:req.headers,...(req.method=='POST'?{body:req,duplex:'half'}:{})}),{DB,YOUTUBE_API_KEY:process.env.YOUTUBE_API_KEY});res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))}catch(e){res.end(String(e))}}).listen(Number(process.env.PORT||3000),'127.0.0.1')

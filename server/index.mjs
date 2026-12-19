import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve, extname, sep} from 'node:path';
import {POST} from './game.ts';
const port=Number(process.env.PORT || 3000);
const root=resolve('dist');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||'/', 'http://localhost');
    res.setHeader('X-Content-Type-Options','nosniff');
    if(url.pathname==='/health'){res.writeHead(200,{'Content-Type':'text/plain'});return res.end('ok')}
    if(url.pathname==='/api/game'&&req.method==='POST'){
      let size=0;const chunks=[];
      for await(const chunk of req){size+=chunk.length;if(size>32768){res.writeHead(413);return res.end('Request too large')}chunks.push(chunk)}
      const reply=await POST(new Request('http://localhost/api/game',{method:'POST',headers:{'Content-Type':'application/json'},body:Buffer.concat(chunks)}));
      res.writeHead(reply.status,Object.fromEntries(reply.headers));return res.end(Buffer.from(await reply.arrayBuffer()));
    }
    if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);return res.end('Method not allowed')}
    const path=resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
    if(!path.startsWith(root+sep)){res.writeHead(403);return res.end('Forbidden')}
    const body=await readFile(path);
    res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':url.pathname.startsWith('/assets/')?'public, max-age=31536000, immutable':'no-cache'});
    res.end(req.method==='HEAD'?undefined:body);
  }catch(e){if(!res.headersSent)res.writeHead(e?.code==='ENOENT'?404:500);res.end(e?.code==='ENOENT'?'Not found':'Server error');}
});
server.listen(port,'0.0.0.0',()=>console.log(`Word Vomit listening on port ${port}`));

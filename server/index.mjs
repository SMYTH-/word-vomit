import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve, extname, sep} from 'node:path';
import {gzipSync} from 'node:zlib';
import {POST} from './game.ts';
const port=Number(process.env.PORT || 3000);
const root=resolve('dist');
const adsEnabled=process.env.ADS_ENABLED==='true';
const analyticsEnabled=process.env.ANALYTICS_ENABLED==='true';
const adsMode=process.env.ADS_TEST_MODE==='mock'?'mock':process.env.ADS_TEST_MODE==='google'?'google':'live';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8','.xml':'application/xml; charset=utf-8'};
const acceptsGzip=(header='')=>{
  const encodings=new Map(header.toLowerCase().split(',').map(entry=>{const [name,...params]=entry.trim().split(';');const q=params.find(p=>p.trim().startsWith('q='));return [name,q?Number(q.trim().slice(2)):1]}));
  return (encodings.get('gzip')??encodings.get('*')??0)>0;
};
const server=createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||'/', 'http://localhost');
    res.setHeader('X-Content-Type-Options','nosniff');
    if(String(req.headers.host||'').split(':')[0].toLowerCase()==='www.wordvomit.co.uk'){res.writeHead(301,{'Location':'https://wordvomit.co.uk'+url.pathname+url.search});return res.end()}
    if(url.pathname==='/health'){res.writeHead(200,{'Content-Type':'text/plain'});return res.end('ok')}
    if(url.pathname==='/api/game'&&req.method==='POST'){
      let size=0;const chunks=[];
      for await(const chunk of req){size+=chunk.length;if(size>32768){res.writeHead(413);return res.end('Request too large')}chunks.push(chunk)}
      const reply=await POST(new Request('http://localhost/api/game',{method:'POST',headers:{'Content-Type':'application/json'},body:Buffer.concat(chunks)}));
      res.writeHead(reply.status,Object.fromEntries(reply.headers));return res.end(Buffer.from(await reply.arrayBuffer()));
    }
    if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);return res.end('Method not allowed')}
    const requested=url.pathname==='/'?'/index.html':url.pathname==='/how-to-play'?'/how-to-play.html':url.pathname==='/faq'?'/faq.html':url.pathname==='/llm.txt'?'/llms.txt':url.pathname;
    const path=resolve(root,'.'+decodeURIComponent(requested));
    if(!path.startsWith(root+sep)){res.writeHead(403);return res.end('Forbidden')}
    let body=await readFile(path);
    const type=mime[extname(path)]||'application/octet-stream';
    // Analytics is independent of advertising; never inject on invite/TV URLs.
    if(analyticsEnabled&&extname(path)==='.html'&&!url.searchParams.has('room')&&!url.searchParams.has('screen')){
      body=Buffer.from(body.toString().replace('</head>',
        '<link rel="stylesheet" href="/analytics.css"><script src="/analytics-runtime.js"></script></head>'));
    }
    // Runtime flag avoids a rebuild and applies equally to the React app and public pages.
    if(adsEnabled&&extname(path)==='.html'&&url.searchParams.get('screen')!=='tv'){
      body=Buffer.from(body.toString().replace('</head>',
        '<link rel="stylesheet" href="/ads.css"><script src="/ads-runtime.js" data-mode="'+adsMode+'"></script></head>'));
    }
    const headers={'Content-Type':type,'Cache-Control':url.pathname.startsWith('/assets/')?'public, max-age=31536000, immutable':'no-cache'};
    // Individual invite and TV URLs are not search landing pages. Allow crawling so bots can read noindex.
    if(extname(path)==='.html'&&(url.searchParams.has('room')||url.searchParams.has('screen')))headers['X-Robots-Tag']='noindex';
    if(/^(text\/|application\/xml|image\/svg\+xml)/.test(type)){
      headers.Vary='Accept-Encoding';
      if(acceptsGzip(req.headers['accept-encoding'])){body=gzipSync(body);headers['Content-Encoding']='gzip'}
    }
    headers['Content-Length']=body.length;
    res.writeHead(200,headers);
    res.end(req.method==='HEAD'?undefined:body);
  }catch(e){if(!res.headersSent)res.writeHead(e?.code==='ENOENT'?404:500);res.end(e?.code==='ENOENT'?'Not found':'Server error');}
});
server.listen(port,'0.0.0.0',()=>console.log(`Word Vomit listening on port ${port}`));

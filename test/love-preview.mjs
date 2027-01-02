// Local review of the compiled site. Never forward credentials, checkout or model requests.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';

const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript',
  '.json':'application/json','.woff2':'font/woff2','.webp':'image/webp','.avif':'image/avif',
  '.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.webmanifest':'application/manifest+json'};
const server = createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; form-action 'none'; frame-ancestors 'none'");
  const {pathname} = new URL(req.url,'http://localhost');
  if (pathname.startsWith('/api/')) {
    const mock = { '/api/stripe/status':{sales:false}, '/api/stripe/auth/me':{email:null} }[pathname];
    res.writeHead(mock ? 200 : 403, {'Content-Type':'application/json'});
    return res.end(JSON.stringify(mock ?? {error:'closed'}));
  }
  if (req.method!=='GET' && req.method!=='HEAD' || !/^\/[a-zA-Z0-9_./-]*$/.test(pathname) || pathname.includes('..')){
    res.writeHead(404);return res.end();
  }
  const file = pathname==='/'?'/index.html':extname(pathname)?pathname:pathname+'.html';
  try {
    const mime = types[extname(file)];
    if(!mime)throw Error('Unknown file');
    const body = await readFile('dist'+file);
    res.writeHead(200,{'Content-Type':mime});
    res.end(body);
  }catch{res.writeHead(404);res.end()}
});
server.listen(4403,'127.0.0.1',()=>console.log('Local only http://127.0.0.1:4403/love-tarot'));

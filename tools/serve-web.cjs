// 本地预览网页版：node tools/serve-web.cjs [目录] [端口]
const http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..','src','web'));const port=+process.argv[3]||8765;
const T={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.ico':'image/x-icon'};
http.createServer((q,s)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';let f=path.join(root,p);if(!f.startsWith(root)){s.writeHead(403);return s.end()}
if(!fs.existsSync(f)&&p==='/index.html')f=path.join(root,'overlay.html');
fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);return s.end('404')}s.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});s.end(d)})}).listen(port,()=>console.log('http://localhost:'+port,root));

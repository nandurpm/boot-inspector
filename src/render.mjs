import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { collectDemo } from './adapters.mjs';
import { summarizeBoots,recommendations } from './normalize.mjs';
import { bootDashboardHtml } from './dashboard.mjs';

const fixture=fileURLToPath(new URL('../fixtures/demo-boot.json',import.meta.url));
const fullViewportCss='<style id="render-full-viewport">html,body{width:100%;min-height:100%;margin:0}body{min-height:100vh}main,.wrap,.app,.container{max-width:none;box-sizing:border-box}@media(max-width:640px){body{min-width:0;overflow-x:hidden}}</style>';

// The hosted report is generated exclusively from the checked-in synthetic fixture.
// It neither discovers nor serves files from the user's local reports directory.
export async function createDemoServer() {
  const boot=await collectDemo(fixture);
  const history=[{id:1,observed_at:boot.observedAt,booted_at:boot.bootedAt,duration_seconds:boot.durationSeconds,source:boot.source}];
  const contributors=boot.contributors.map(item=>({...item,observed_at:boot.observedAt}));
  const summary=summarizeBoots(history);
  const html=bootDashboardHtml({history,summary,contributors,recommendations:recommendations(summary,contributors)}).replace('</head>',`${fullViewportCss}</head>`);
  return createServer((request,response)=>{
    if(!['GET','HEAD'].includes(request.method)) {response.writeHead(405,{'Allow':'GET, HEAD'});response.end();return;}
    let pathname;
    try{pathname=new URL(request.url||'/','http://localhost').pathname;}catch{response.writeHead(400);response.end('Invalid request URL');return;}
    if(pathname!=='/') {response.writeHead(404,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});response.end(request.method==='HEAD'?undefined:'Report not found');return;}
    response.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Length':Buffer.byteLength(html)});
    response.end(request.method==='HEAD'?undefined:html);
  });
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const port=Number(process.env.PORT??4080);
  if(!Number.isInteger(port)||port<0||port>65535)throw new Error('Invalid PORT value.');
  const host=process.env.RENDER==='true'?'0.0.0.0':'127.0.0.1';
  const server=await createDemoServer();
  server.listen(port,host,()=>console.log(JSON.stringify({port:server.address().port,host,mode:'synthetic-demo-report-host'})));
}

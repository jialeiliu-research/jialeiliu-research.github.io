import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const output = path.join(site, 'assets', 'pdf');
const sources = ['index.html','image-sources.html','app.js','design.css','research-content.js','assets/jialei-liu.png','assets/selfos-preview.png','assets/agent-team-preview.png','assets/inbox-butler-preview.png','assets/project-previews.json','assets/sap-dcom-ai-speaker-20260611.png'];
const hashes = {};
for (const file of sources) hashes[file] = createHash('sha256').update(await fs.readFile(path.join(site,file))).digest('hex');
await fs.mkdir(output,{recursive:true});
const server = http.createServer(async (request,response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url,'http://local.test').pathname);
    const file = path.resolve(site, pathname==='/'?'index.html':pathname.slice(1));
    if (!file.startsWith(site+path.sep)) { response.writeHead(403); response.end(); return; }
    const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.pdf':'application/pdf'};
    const bytes = await fs.readFile(file);
    response.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});
    response.end(bytes);
  } catch { response.writeHead(404); response.end(); }
});
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
let browser;
try {
  browser = await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
  const pdfs = [];
  for (const [language,suffix] of [['zh','CN'],['en','EN']]) {
    const page = await browser.newPage({viewport:{width:1440,height:1000}});
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    const address = new URL('/index.html','http://local.test');
    address.hostname = '127.0.0.1'; address.port = String(server.address().port);
    address.searchParams.set('lang',language);
    await page.goto(address.href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(expected=>document.documentElement.lang===expected,language==='en'?'en':'zh-CN');
    await page.locator('img').evaluateAll(images=>images.forEach(image=>image.loading='eager'));
    await page.waitForFunction(()=>[...document.images].every(image=>image.complete&&image.naturalWidth>0));
    await page.locator('details').evaluateAll(details=>details.forEach(detail=>detail.open=true));
    await page.evaluate(base=>{for(const link of document.querySelectorAll('a[href]')) {const href=link.getAttribute('href');if(!href)continue;const target=new URL(href,location.href);if(target.origin===location.origin)link.href=new URL(target.pathname+target.search+target.hash,base).href;}},'https://jialeiliu-research.github.io/');
    await page.evaluate(()=>document.fonts.ready);
    assert.equal(await page.locator('html').getAttribute('lang'), language==='en'?'en':'zh-CN');
    assert.deepEqual(errors,[]);
    await page.emulateMedia({media:'print'});
    const file = 'Jialei-Liu-Website-'+suffix+'.pdf';
    await page.evaluate(title=>document.title=title,file.replace('.pdf',''));
    const bytes = await page.pdf({format:'A4',preferCSSPageSize:true,printBackground:true,displayHeaderFooter:false,margin:{top:'12mm',bottom:'12mm',left:'12mm',right:'12mm'}});
    assert(bytes.subarray(0,5).equals(Buffer.from('%PDF-')));
    await fs.writeFile(path.join(output,file),bytes);
    pdfs.push({language,file,sha256:createHash('sha256').update(bytes).digest('hex')});
    await page.close();
  }
  await fs.writeFile(path.join(output,'manifest.json'),JSON.stringify({version:1,sourceSha256:hashes,pdfs},null,2));
  console.log('Generated Chinese and English full-website PDFs with all details expanded.');
} finally {
  if(browser) await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

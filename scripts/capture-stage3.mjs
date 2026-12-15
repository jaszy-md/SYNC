// Capture the running game renderer in Chrome, without third-party dependencies.
import { spawn } from 'node:child_process';
import { mkdir, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const [name, room = 'exterior'] = process.argv.slice(2);
if (!name || !/^[\w-]+$/.test(name)) throw new Error('Provide a screenshot filename (without extension)');
const profile = await mkdtemp(join(tmpdir(), 'sync-stage3-'));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=9333', '--remote-allow-origins=*', `--user-data-dir=${profile}`, 'about:blank',
], { windowsHide: true, stdio: 'ignore' });
let socket;
try {
  let tabs;
  for (let i=0;i<80;i++) {
    try { tabs = await (await fetch('http://127.0.0.1:9333/json')).json(); break; } catch { await new Promise(r=>setTimeout(r,100)); }
  }
  if (!tabs) throw new Error('Chrome did not start');
  socket = new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise(r=>socket.addEventListener('open',r,{once:true}));
  let id=0; const pending=new Map();
  socket.addEventListener('message',e=>{const m=JSON.parse(e.data); if(m.id) {const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result)}});
  const cdp=(method,params={})=>new Promise((resolve,reject)=>{pending.set(++id,{resolve,reject});socket.send(JSON.stringify({id,method,params}))});
  socket.addEventListener('message', e => { const m = JSON.parse(e.data); if(m.method === 'Runtime.exceptionThrown') console.error(JSON.stringify(m.params.exceptionDetails)); });
  await cdp('Runtime.enable');
  await cdp('Emulation.setDeviceMetricsOverride',{width:1200,height:660,deviceScaleFactor:1,mobile:false});
  await cdp('Page.navigate',{url:`http://127.0.0.1:5175/test-support/stage3-preview.html?room=${room}`});
  let ready=false;
  for(let i=0;i<100;i++) {
    const r=await cdp('Runtime.evaluate',{expression:'window.previewReady === true'});
    if(r.result.value) { ready=true; break; }
    await new Promise(r=>setTimeout(r,100));
  }
  if(!ready) { console.error(await cdp('Runtime.evaluate',{expression:'document.body.innerText'})); throw new Error('Game preview failed to load'); }
  await new Promise(r=>setTimeout(r,600));
  const shot=await cdp('Page.captureScreenshot',{format:'png'});
  await mkdir('docs/stage3/screenshots',{recursive:true});
  await writeFile(`docs/stage3/screenshots/${name}.png`,Buffer.from(shot.data,'base64'));
  console.log(`Captured ${name}.png (${room})`);
} finally {
  socket?.close(); chrome.kill();
  await new Promise(r=>setTimeout(r,300));
  await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}

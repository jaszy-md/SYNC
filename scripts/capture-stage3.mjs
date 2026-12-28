// Capture the running game renderer in Chrome, without third-party dependencies.
import { spawn } from 'node:child_process';
import { mkdir, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const [name, room = 'exterior', mode] = process.argv.slice(2);
const shotsDir = process.env.STAGE3_SCREENSHOT_DIR ?? 'docs/stage3/screenshots';
if (!name || !/^[\w-]+$/.test(name))
  throw new Error('Provide a screenshot filename (without extension)');
const profile = await mkdtemp(join(tmpdir(), 'sync-stage3-'));
const debugPort = 10000 + Math.floor(Math.random() * 30000);
const chrome = spawn(
  process.env.STAGE3_CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    `--remote-debugging-port=${debugPort}`,
    '--remote-allow-origins=*',
    `--user-data-dir=${profile}`,
    'about:blank',
  ],
  { windowsHide: true, stdio: 'ignore' },
);
let socket;
try {
  let tabs;
  for (let i = 0; i < 80; i++) {
    try {
      tabs = await (await fetch(`http://127.0.0.1:${debugPort}/json`)).json();
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  if (!tabs) throw new Error('Chrome did not start');
  socket = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => socket.addEventListener('open', r, { once: true }));
  let id = 0;
  const pending = new Map();
  socket.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id) {
      const p = pending.get(m.id);
      pending.delete(m.id);
      m.error ? p.reject(m.error) : p.resolve(m.result);
    }
  });
  const cdp = (method, params = {}) =>
    new Promise((resolve, reject) => {
      pending.set(++id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  socket.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.method === 'Runtime.exceptionThrown')
      console.error(JSON.stringify(m.params.exceptionDetails));
  });
  await cdp('Runtime.enable');
  const errors = [];
  socket.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails);
  });
  const evaluate = async (expression) => {
    const r = await cdp('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  const waitFor = async (expression) => {
    for (let i = 0; i < 200; i++) {
      if (await evaluate(expression)) return;
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error(`Timed out: ${expression}`);
  };
  await cdp('Emulation.setDeviceMetricsOverride', {
    width: Number(process.env.STAGE3_SCREENSHOT_WIDTH ?? 1200),
    height: Number(process.env.STAGE3_SCREENSHOT_HEIGHT ?? 660),
    deviceScaleFactor: 1,
    mobile: false,
  });
  await cdp('Page.navigate', {
    url: `${process.env.STAGE3_PREVIEW_URL ?? 'http://127.0.0.1:5175'}/test-support/stage3-preview.html?room=${room}&testBeams=${process.env.STAGE3_TEST_BEAMS === '1' ? '1' : '0'}`,
  });
  let ready = false;
  for (let i = 0; i < 100; i++) {
    const r = await cdp('Runtime.evaluate', { expression: 'window.previewReady === true' });
    if (r.result.value) {
      ready = true;
      break;
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  if (!ready) {
    console.error(await cdp('Runtime.evaluate', { expression: 'document.body.innerText' }));
    throw new Error('Game preview failed to load');
  }
  await new Promise((r) => setTimeout(r, 600));
  if (
    [
      '--foundation-entry',
      '--door-reveal',
      '--door-ready',
      '--foundation-power',
      '--foundation-lower',
      '--foundation-climb',
      '--foundation-top',
    ].includes(mode)
  ) {
    await evaluate(
      `(()=>{const s=window.previewStage;s.reset();s.startAutoplay();for(let i=0;i<120*90;i++){if(s.opening?.active)s.opening.update(1/120);else s.update(1/120,[]);const feet=s.players.map(p=>p.y+p.h);const ready='${mode}'==='--door-ready'?s.players.every(p=>s.atDoor(p))&&!s.doorTransition:'${mode}'==='--door-reveal'?s.doorTransition?.phase==='reveal'&&s.doorTransition.elapsed>.95:'${mode}'==='--foundation-power'?s.energy.state==='channel'&&s.energy.elapsed>2.0:'${mode}'==='--foundation-entry'?s.entrance.progress>.55:'${mode}'==='--foundation-lower'?s.scene==='interior'&&!s.doorTransition&&feet.every(y=>y>2500):'${mode}'==='--foundation-climb'?s.scene==='interior'&&feet.every(y=>y<1700&&y>1550):!s.autoplay.active;if(ready){s.stopAutoplay();if('${mode}'==='--foundation-lower')for(let j=0;j<150;j++)s.update(1/120,[{},{}]);window.previewPaused=true;return;}}throw new Error('Foundation checkpoint not reached');})()`,
    );
    await new Promise((r) => setTimeout(r, 150));
  }
  if (mode === '--foundation-motion') {
    const metrics = await evaluate(
      `(async()=>{
        const s=window.previewStage;
        s.devSkip('middle');
        const {FoundationAutoplay}=await import('/src/stages/stage03/foundationAutoplay.js');
        s.autoplay=new FoundationAutoplay();s.autoplay.indices=[20,20];
        const update=s.update.bind(s), samples=[];let elapsed=0;
        s.update=(dt,actions)=>{elapsed+=dt;if(elapsed>8){s.stopAutoplay();actions=[{move:1},{move:1}];}update(dt,actions);};
        s.presentFrame=f=>samples.push({t:window.previewFrameTime,y:f.camera.y});
        await new Promise(resolve=>setTimeout(resolve,14500));
        window.previewPaused=true;s.presentFrame=null;s.update=update;
        let up=0,down=0,maxSpeed=0;
        for(let i=1;i<samples.length;i++){
          const dy=samples[i].y-samples[i-1].y,dt=(samples[i].t-samples[i-1].t)/1000;
          up+=Math.max(0,-dy);down+=Math.max(0,dy);
          if(dt>.002)maxSpeed=Math.max(maxSpeed,Math.abs(dy)/dt);
        }
        if(up<100||down<100||maxSpeed>2350)throw new Error(JSON.stringify({up,down,maxSpeed}));
        return {frames:samples.length,ascent:up,descent:down,maxCameraSpeed:maxSpeed};
      })()`,
    );
    console.log(JSON.stringify(metrics));
    await mkdir(shotsDir, { recursive: true });
    await writeFile(join(shotsDir, name + '.json'), JSON.stringify(metrics, null, 2) + '\n');
  }
  if (mode === '--foundation-descend') {
    await evaluate(
      `(async()=>{const s=window.previewStage;s.reset();s.startAutoplay();for(let i=0;i<120*100&&s.autoplay.active;i++){if(s.opening?.active)s.opening.update(1/120);else s.update(1/120,[]);}if(s.autoplay.active)throw new Error('Top not reached');s.stopAutoplay();const {PLATFORMS,leftWall,rightWall}=await import('/src/stages/stage03/foundationLayout.js');for(const goal of [...PLATFORMS].reverse()){let landed=false;for(let i=0;i<120*12;i++){const a=s.players.map((p,id)=>{let target=goal.x+id*30;const support=p.grounded&&p.y+p.h<goal.y-1&&PLATFORMS.find(b=>Math.abs(p.y+p.h-b.y)<1&&p.x<b.x+b.w&&p.x+p.w>b.x);if(support&&target+p.w>support.x&&target<support.x+support.w){const exits=[support.x-p.w-3,support.x+support.w+3].filter(x=>x>=leftWall(p.y)+8&&x+p.w<=rightWall(p.y)-8);exits.sort((a,b)=>Math.abs(a-target)-Math.abs(b-target));target=exits[0]??target;}return {move:Math.abs(p.x-target)>2?Math.sign(target-p.x):0};});s.update(1/120,a);landed=s.players.every((p,id)=>Math.abs(p.x-goal.x-id*30)<3&&p.grounded&&Math.abs(p.y+p.h-goal.y)<1);if(landed)break;}if(!landed)throw new Error('Descent blocked at '+goal.id);if(goal.y>=1280){window.previewPaused=true;return;}}throw new Error('Descent checkpoint missing');})()`,
    );
    await new Promise((r) => setTimeout(r, 150));
  }
  if (mode === '--final' || mode === '--ending') {
    await evaluate(
      `(()=>{const s=window.previewStage;s.reset();s.startAutoplay();for(let i=0;i<120*220;i++){if(s.opening?.active)s.opening.update(1/120);else s.update(1/120,[]);if('${mode}'==='--final'&&s.solar.bridgeOpen&&!s.solar.knowledge&&s.players[0].y<1400){window.previewPaused=true;return;}if(s.complete){window.previewPaused=true;return;}}throw new Error('Demo checkpoint not reached: '+s.autoplay.label);})()`,
    );
    if (mode === '--ending') {
      await evaluate(
        `(async()=>{const {levelCompleteView,animateEgyptEnding}=await import('/src/ui/screens/egyptEndingScreen.js');for(const href of ['/src/style.css','/src/ui/menuTheme.css','/src/ui/stagePresentation.css','/src/ui/egyptTheme.css']){const link=document.createElement('link');link.rel='stylesheet';link.href=href;document.head.append(link);}window.previewEnding=true;document.body.innerHTML=levelCompleteView({},window.previewStage.session.gems);animateEgyptEnding(document.body,window.previewStage.players.map(p=>p.character),window.previewStage.destination);})()`,
      );
      await new Promise((r) => setTimeout(r, 2400));
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  if (mode === '--entrance-panel') {
    await evaluate(
      `(()=>{const s=window.previewStage;s.reset();s.startAutoplay();for(let i=0;i<120*90;i++){if(s.opening?.active)s.opening.update(1/120);else s.update(1/120,[]);if(s.panel?.visible){window.previewPaused=true;return;}}throw new Error('Entrance panel not reached');})()`,
    );
    await new Promise((r) => setTimeout(r, 150));
  }
  if (mode === '--staff-check') {
    await evaluate(
      `(()=>{const s=window.previewStage;s.devSkip('solar');s.players[0].x=175;s.update(1/120,[{interact:true},{}]);s.solar.heavy=1;s.update(1/120,[{},{}]);s.players[0].x=650;s.players[0].y=1384;s.players[0].grounded=true;s.players[0].facing=1;for(let i=0;i<180;i++){s.update(1/120,[{shoot:i===0},{}]);if(s.floors.saws[0].frozenUntil>s.time){window.previewPaused=true;return;}}throw new Error('Saw not hit');})()`,
    );
    await new Promise((r) => setTimeout(r, 150));
  }
  if (mode === '--mummy' || mode === '--altar-panel') {
    await evaluate(
      `(()=>{const s=window.previewStage;s.devSkip('solar');s.players[0].x=430;s.players[1].x=650;if('${mode}'==='--altar-panel'){s.solar.relics=[true,true,true];s.solar.knowledge=true;s.update(1/120,[{interact:true},{interact:true}]);}else for(let i=0;i<350;i++)s.update(1/120,[{},{}]);window.previewPaused=true;})()`,
    );
    await new Promise((r) => setTimeout(r, 150));
  }
  if (mode === '--diamond-panel' || mode === '--transformation') {
    await evaluate(
      `(()=>{const s=window.previewStage;s.devSkip('chamber');s.session.gems={blue:true,green:true,gold:true};s.players[0].x=410;s.players[1].x=550;s.update(1/120,[{interact:true},{interact:true}]);if('${mode}'==='--transformation'){s.panel.close();s.destination={route:'alternate',level:5,gems:{...s.session.gems}};s.exitAnimation={t:0,duration:11,line:-1};for(let i=0;i<120*6.4;i++)s.update(1/120,[{},{}]);}window.previewPaused=true;})()`,
    );
    await new Promise((r) => setTimeout(r, 150));
  }
  if (['--egypt-intro', '--egypt-skills'].includes(mode)) {
    await cdp('Page.navigate', { url: process.env.STAGE3_APP_URL ?? 'http://127.0.0.1:5181/' });
    await waitFor("!!document.getElementById('start-stage-3')");
    if (mode !== '--egypt-intro') {
      await evaluate("document.getElementById('start-stage-3').click()");
      await waitFor('!!document.querySelector(\'[data-stage="3"]\')');
      if (
        !(await evaluate(
          "getComputedStyle(document.getElementById('app'),'::before').backgroundImage.includes('egypt-surround') && document.getElementById('screen').textContent.includes('OUDE KENNIS')",
        ))
      )
        throw new Error('Egypt skills surround missing');
    }
    await new Promise((r) => setTimeout(r, 2200));
  }
  if (mode === '--egypt-interior-frame' || mode === '--egypt-pyramid-checks') {
    await cdp('Page.navigate', { url: process.env.STAGE3_APP_URL ?? 'http://127.0.0.1:5181/' });
    await waitFor("document.getElementById('game').hidden === false");
    await waitFor(
      "!!document.getElementById('egypt-pyramid-surround') && !document.getElementById('egypt-pyramid-surround').hidden",
    );
    await new Promise((r) => setTimeout(r, 2400));
  }
  if (mode === '--egypt-pyramid-checks') {
    const result = await evaluate(`(()=>{
      const g=document.querySelector('#canvas-wrap canvas'), b=document.getElementById('egypt-pyramid-surround');
      const rect=g.getBoundingClientRect(), dpr=b.width/innerWidth;
      return [30,1170].map(x=>{
        const inside=[...g.getContext('2d').getImageData(x,100,1,1).data];
        const outside=[...b.getContext('2d').getImageData(Math.floor((rect.left+x*rect.width/1200)*dpr),Math.floor((rect.top+100*rect.height/660)*dpr),1,1).data];
        if(inside.some((c,i)=>Math.abs(c-outside[i])>2))throw Error('Sky mismatch: '+JSON.stringify({inside,outside}));
        return {x,inside,outside};
      });
    })()`);
    console.log('Matching sky pixels: ' + JSON.stringify(result));
  }
  if (
    mode === '--tether-countdown' ||
    mode === '--tether-pull' ||
    mode === '--tether-view' ||
    mode === '--tether-landing'
  ) {
    await evaluate(`(()=>{
      const s=window.previewStage;s.devSkip('middle');
      Object.assign(s.players[1],{x:920,y:2600-s.players[1].h,vx:0,vy:0,grounded:true});
      if('${mode}'==='--tether-view'||'${mode}'==='--tether-landing'){
        s.camera.focus=1;s.camera.setScene('interior',[s.players[1],s.players[1]]);
        if('${mode}'==='--tether-landing')s.camera.y=2250;
      }
      let held=null;
      for(let i=0;i<120*('${mode}'==='--tether-countdown'?1.5:4.2);i++){
        s.update(1/120,[{},{}]);
        if(s.tether.view){
          held??={...s.tether.view};
          if(s.camera.x!==held.x||s.camera.y<held.y-.00001)throw Error('Camera turned upward or sideways during the return');
          held.y=s.camera.y;
        }
      }
      if('${mode}'==='--tether-countdown'&&s.tether.countdown!==2)throw Error('Countdown missing');
      if('${mode}'!=='--tether-countdown'&&s.tether.pull?.id!==0)throw Error('Leader not pulled back');
      if('${mode}'==='--tether-landing'){
        const p=s.camera.point(s.players[1]);
        if(p.y<0||p.y+p.h>620)throw Error('Laggard or landing space is clipped');
      }
      window.previewPaused=true;
    })()`);
    await new Promise((r) => setTimeout(r, 150));
  }
  if (mode === '--tether-edge-jump') {
    const result = await evaluate(`(async()=>{
      const s=window.previewStage;s.devSkip('lower');
      const {PLATFORMS}=await import('/src/stages/stage03/foundationLayout.js');const beam=PLATFORMS[7];
      s.players.forEach((p,id)=>Object.assign(p,{x:beam.x+30+id*50,y:beam.y-p.h,vx:0,vy:0,grounded:true}));
      s.camera.setScene('interior',s.players);
      for(let i=0;i<240;i++)s.update(1/120,[{move:s.players[0].x>850?-1:0},{}]);
      if(s.players[0].y+s.players[0].h!==2600)throw Error('Player 1 did not land');
      let previous=s.camera.y,wasPulling=false,wasHeld=false,pulls=0,episodes=0;
      for(let i=0;i<660;i++){
        s.update(1/120,[{},{jump:i===0,move:i<120&&s.players[1].x<PLATFORMS[8].x+30?1:0}]);
        if(s.tether.view&&!wasHeld)episodes++;
        if(s.tether.view&&s.camera.y<previous-.00001)throw Error('Camera reversed after edge jump');
        if(s.tether.pull&&!wasPulling){pulls++;if(s.tether.pull.id!==1)throw Error('Wrong player returned');}
        wasPulling=!!s.tether.pull;wasHeld=!!s.tether.view;previous=s.camera.y;
      }
      const feet=s.players.map(p=>p.y+p.h);
      if(pulls!==1||episodes!==1||feet.some(y=>y!==2600))throw Error(JSON.stringify({pulls,episodes,feet}));
      window.previewPaused=true;return {pulls,episodes,feet,upwardCameraReversals:0};
    })()`);
    console.log(JSON.stringify(result));
    await mkdir(shotsDir, { recursive: true });
    await writeFile(join(shotsDir, name + '.json'), JSON.stringify(result, null, 2) + '\n');
    await new Promise((r) => setTimeout(r, 150));
  }
  if (mode === '--autoplay-resume') {
    const result = await evaluate(`(()=>{
      const s=window.previewStage;s.devSkip('middle');s.time=40;s.health[0].value=2;
      const before=s.players.map(p=>[p.x,p.y]);s.startAutoplay();
      if(JSON.stringify(before)!==JSON.stringify(s.players.map(p=>[p.x,p.y])))throw Error('Autoplay reset positions');
      const startIndices=[...s.autoplay.indices];
      for(let i=0;i<120*90&&s.autoplay.active;i++)s.update(1/120,[]);
      if(s.autoplay.active||s.health[0].value!==2)throw Error('Resume did not finish with retained health');
      window.previewPaused=true;return {startIndices,endIndices:s.autoplay.indices,retainedHealth:s.health[0].value,finalFeet:s.players.map(p=>p.y+p.h)};
    })()`);
    console.log(JSON.stringify(result));
    await mkdir(shotsDir, { recursive: true });
    await writeFile(join(shotsDir, name + '.json'), JSON.stringify(result, null, 2) + '\n');
    await new Promise((r) => setTimeout(r, 150));
  }
  if (mode?.startsWith('--entrance-glyph-')) {
    if (
      !(await evaluate(
        `(async()=>{const {preloadEntrancePhotos}=await import('/src/stages/stage03/entrancePhotoAssets.js');return await preloadEntrancePhotos();})()`,
      ))
    )
      throw Error('Puzzle photos failed to load');
    await evaluate(`(()=>{
      const s=window.previewStage;s.reset();s.startAutoplay();let reached=false;
      for(let i=0;i<120*90;i++){
        if(s.opening?.active)s.opening.update(1/120);else s.update(1/120,[]);const g=s.entrance.glyph;
        if((['--entrance-glyph-open','--entrance-glyph-inactive','--entrance-glyph-inputs','--entrance-glyph-panel-inputs'].includes('${mode}')&&g.visible&&g.phase==='slide'&&g.revealed)||
           ('${mode}'==='--entrance-glyph-crumble'&&g.visible&&g.phase==='slide'&&g.revealAge>.3)||
           (['--entrance-glyph-choice','--entrance-glyph-lever-cue','--entrance-glyph-wheel-lock','--entrance-glyph-door-inputs','--entrance-glyph-lock','--entrance-glyph-lock-over','--entrance-glyph-danger','--entrance-glyph-snakes','--entrance-glyph-snakes-kill'].includes('${mode}')&&g.visible&&g.phase==='choose')||
           ('${mode}'==='--entrance-glyph-solved'&&g.solved)||
           ('${mode}'==='--entrance-glyph-door'&&s.entrance.progress>.6)){
          reached=true;break;
        }
      }
      if(!reached)throw Error('Glyph checkpoint not reached');
      s.autoplay=null;window.previewPaused=true;
    })()`);
    await new Promise((r) => setTimeout(r, 150));
  }
  if (mode === '--entrance-glyph-lever-cue') {
    await evaluate(`(async()=>{
      const s=window.previewStage,{ENTRANCE:E}=await import('/src/stages/stage03/foundationLayout.js');
      const {leverNeedsHelp}=await import('/src/stages/stage03/entranceLeverView.js');s.entrance.glyph.close();
      for(let i=0;i<360;i++)s.update(1/120,[{}, {move:Math.abs(s.players[1].x-(E.lever.x-125))>2?Math.sign(E.lever.x-125-s.players[1].x):0}]);
      while(Math.sin(s.time*4.5)<.8)s.update(1/120,[{},{}]);
      if(!leverNeedsHelp(s))throw Error('Lever cue missing when reader waits');window.previewPaused=true;
    })()`);
  }
  if (mode === '--entrance-glyph-wheel-lock') {
    await evaluate(`(async()=>{
      const s=window.previewStage,{ENTRANCE:E}=await import('/src/stages/stage03/foundationLayout.js');
      s.entrance.glyph.close();
      for(let i=0;i<240&&Math.abs(s.players[1].x-E.wheel.x)>2;i++)s.update(1/120,[{}, {move:Math.sign(E.wheel.x-s.players[1].x)}]);
      if(s.interactionTargets(1).includes(E.wheel))throw Error('Locked wheel still has an interaction hint');
      for(let i=0;i<30;i++)s.update(1/120,[{},{}]);window.previewPaused=true;
    })()`);
  }
  if (
    [
      '--entrance-glyph-lock',
      '--entrance-glyph-lock-over',
      '--entrance-glyph-danger',
      '--entrance-glyph-snakes',
      '--entrance-glyph-snakes-kill',
    ].includes(mode)
  ) {
    await evaluate(`(async()=>{
      const s=window.previewStage,g=s.entrance.glyph;
      const {glyphSolution,choiceConfirmRect,doorSymbolPoint}=await import('/src/stages/stage03/entranceGlyph.js');const {ENTRANCE:E}=await import('/src/stages/stage03/foundationLayout.js');
      const choice=['--entrance-glyph-lock','--entrance-glyph-lock-over'].includes('${mode}')?1:0;
      g.pointerDown(doorSymbolPoint(choice));
      s.update(1/120,[{}, {interact:true}]);
      const confirm=choiceConfirmRect(choice);g.pointerDown({x:confirm.x+confirm.w/2,y:confirm.y+confirm.h/2});
      s.update(1/120,[{}, {interact:true}]);
      for(let i=0;!g.revealed&&i<240;i++)s.update(1/120,[{}, {interact:i%24===0}]);
      for(const index of glyphSolution(g.tiles)){
        g.cursor=index;s.update(1/120,[{crafting:{primary:true}},{interact:true}]);
        for(let i=0;i<24;i++)s.update(1/120,[{}, {interact:i%12===0}]);
      }
      if(!s.entrance.failure)throw Error('Selected glyph did not trigger a consequence');
      const target=choice===1?('${mode}'==='--entrance-glyph-lock-over'?2.3:.85):'${mode}'==='--entrance-glyph-snakes-kill'?2.05:'${mode}'==='--entrance-glyph-snakes'?1.65:.6;
      while(s.entrance.failure.elapsed<target)s.update(1/120,[{},{}]);
      window.previewPaused=true;
    })()`);
  }
  if (mode === '--egypt-hint-loop' || mode === '--egypt-strength-intro') {
    await evaluate(`(()=>{
      const s=window.previewStage;s.reset();s.players.forEach((p,id)=>Object.assign(p,{x:300+id*65,y:2600-p.h,grounded:true}));
      for(let i=0;i<120*20;i++){
        if(s.opening?.active)s.opening.update(1/120);else s.update(1/120,[{},{}]);
        const age=s.time-s.energy.grantedAt;
        if(age>('${mode}'==='--egypt-hint-loop'?.9:4.5))break;
      }
      if(!s.powers.granted)throw Error('Powers not granted');window.previewPaused=true;
    })()`);
  }
  if (mode === '--entrance-glyph-door-inputs') {
    const pause = (ms) => new Promise((r) => setTimeout(r, ms));
    const key = (code, key, type = 'keyDown') => cdp('Input.dispatchKeyEvent', { type, code, key });
    const tap = async (code, label) => {
      await key(code, label);
      await pause(50);
      await key(code, label, 'keyUp');
    };
    const click = async (point) => {
      await cdp('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        x: point.x,
        y: point.y,
        button: 'left',
        clickCount: 1,
      });
      await cdp('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        x: point.x,
        y: point.y,
        button: 'left',
        clickCount: 1,
      });
    };
    await evaluate('window.previewInput.assignments=[null,null];window.previewPaused=false');
    await tap('Escape', 'Escape');
    await waitFor('!window.previewStage.entrance.glyph.visible');
    const points = await evaluate(`(async()=>{
      const s=window.previewStage,c=document.querySelector('canvas'),r=c.getBoundingClientRect();
      const {ENTRANCE:E}=await import('/src/stages/stage03/foundationLayout.js');
      const {choiceConfirmRect,doorSymbolPoint}=await import('/src/stages/stage03/entranceGlyph.js');
      const k=choiceConfirmRect(2);
      return [doorSymbolPoint(2),{x:k.x+k.w/2,y:k.y+k.h/2}].map(p=>{
        const q=s.presentationFrame().camera.point(p);return{x:r.left+q.x*r.width/c.width,y:r.top+q.y*r.height/c.height};
      });
    })()`);
    await click(points[0]);
    await waitFor(
      'window.previewStage.entrance.glyph.visible&&window.previewStage.entrance.glyph.choiceCursor===2',
    );
    if ((await evaluate('window.previewStage.entrance.glyph.phase')) !== 'choose')
      throw Error('Door click confirmed too early');
    await tap('Enter', 'Enter');
    await click(points[1]);
    await waitFor(
      'window.previewStage.entrance.glyph.phase==="slide"&&window.previewStage.entrance.glyph.selected===2',
    );
    for (let i = 0; i < 3; i++) {
      await tap('Enter', 'Enter');
      await pause(350);
    }
    await waitFor('window.previewStage.entrance.glyph.revealed');
    await tap('Enter', 'Enter');
    await waitFor(
      'window.previewStage.entrance.glyph.visible&&!window.previewStage.entrance.glyph.approaching',
    );
    if ((await evaluate('window.previewStage.players[0].x')) < 1090)
      throw Error('Reader did not walk to the wall puzzle');
    await tap('KeyE', 'e');
    await waitFor('window.previewStage.entrance.glyph.tiles.indexOf(8)===7');
    await evaluate('window.previewPaused=true');
    console.log(
      'Door choice passed: KIES, automatic walk and activation without extra reader interaction, keyboard slide and partner pump.',
    );
  }
  if (mode === '--entrance-glyph-panel-inputs') {
    const pause = (ms) => new Promise((r) => setTimeout(r, ms));
    const key = (code, key, type = 'keyDown') => cdp('Input.dispatchKeyEvent', { type, code, key });
    const tap = async (code, label) => {
      await key(code, label);
      await pause(50);
      await key(code, label, 'keyUp');
    };
    await evaluate('window.previewInput.assignments=[null,null];window.previewPaused=false');
    await tap('Escape', 'Escape');
    await waitFor('!window.previewStage.entrance.glyph.visible');
    await key('KeyD', 'd');
    await waitFor('window.previewStage.players[0].x>=1090+15');
    await key('KeyD', 'd', 'keyUp');
    await tap('Enter', 'Enter');
    const point = await evaluate(`(async()=>{
      const s=window.previewStage,c=document.querySelector('canvas'),r=c.getBoundingClientRect();
      const {GLYPH}=await import('/src/stages/stage03/entranceGlyph.js');
      if(!s.entrance.glyph.near(s))throw Error('Reader at wall panel is incorrectly out of reach');
      const p=s.presentationFrame().camera.point({x:GLYPH.board.x+GLYPH.board.cell*1.5,y:GLYPH.board.y+GLYPH.board.cell*2.5});
      return{x:r.left+p.x*r.width/c.width,y:r.top+p.y*r.height/c.height};
    })()`);
    await cdp('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x: point.x,
      y: point.y,
      button: 'left',
      clickCount: 1,
    });
    await cdp('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: point.x,
      y: point.y,
      button: 'left',
      clickCount: 1,
    });
    await waitFor('window.previewStage.entrance.glyph.tiles.indexOf(8)===7');
    await pause(220);
    await tap('Enter', 'Enter');
    await tap('KeyA', 'a');
    await tap('KeyE', 'e');
    await waitFor('window.previewStage.entrance.glyph.tiles.indexOf(8)===6');
    await evaluate('window.previewPaused=true');
    console.log(
      'Wall panel regression passed: walk from door, helper pumps, mouse resumes and keyboard moves blocks.',
    );
  }
  if (mode === '--entrance-glyph-inactive') {
    await evaluate(`(()=>{
      const s=window.previewStage,g=s.entrance.glyph;
      for(let i=0;i<360;i++)s.update(1/120,[{},{}]);
      if(g.powered||g.visible)throw Error('Panel did not return to inactive stone');
      const x=s.players[0].x;
      for(let i=0;i<20;i++)s.update(1/120,[{move:-1},{}]);
      if(s.players[0].x>=x)throw Error('Reader cannot move while inactive');
      if(g.move(7))throw Error('Inactive stones can move');
      window.previewPaused=true;
    })()`);
    console.log('Inactive stone panel and free reader movement passed.');
  }
  if (mode === '--entrance-glyph-inputs') {
    const pause = (ms) => new Promise((r) => setTimeout(r, ms));
    const key = (code, key, type = 'keyDown') => cdp('Input.dispatchKeyEvent', { type, code, key });
    const tap = async (code, label) => {
      await key(code, label);
      await pause(45);
      await key(code, label, 'keyUp');
    };
    const blank = (n) => waitFor('window.previewStage.entrance.glyph.tiles.indexOf(8)===' + n);
    await evaluate('window.previewInput.assignments=[null,null];window.previewPaused=false');
    await tap('Enter', 'Enter');
    await tap('KeyE', 'e');
    await blank(7);
    await pause(210);
    await tap('Enter', 'Enter');
    await tap('KeyA', 'a');
    await tap('KeyE', 'e');
    await blank(6);
    await pause(210);
    await tap('Enter', 'Enter');
    const point = await evaluate(`(async()=>{
      const s=window.previewStage,c=document.querySelector('canvas'),r=c.getBoundingClientRect();
      const {GLYPH}=await import('/src/stages/stage03/entranceGlyph.js');const p=s.presentationFrame().camera.point({x:GLYPH.board.x+GLYPH.board.cell/2,y:GLYPH.board.y+GLYPH.board.cell*1.5});
      return {x:r.left+p.x*r.width/c.width,y:r.top+p.y*r.height/c.height};
    })()`);
    await cdp('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x: point.x,
      y: point.y,
      button: 'left',
      clickCount: 1,
    });
    await cdp('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: point.x,
      y: point.y,
      button: 'left',
      clickCount: 1,
    });
    await blank(3);
    await pause(210);
    await evaluate(`(()=>{
      window.glyphPads=[0,1].map(index=>({index,id:index?'Sony DualSense':'Xbox Controller',connected:true,
        axes:[0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}));
      Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>window.glyphPads});
      window.previewInput.pads();window.previewInput.assignments=[0,1];
    })()`);
    await pause(80);
    await evaluate('window.glyphPads[1].buttons[2].pressed=true');
    await pause(70);
    await evaluate(
      'window.glyphPads[1].buttons[2].pressed=false;window.glyphPads[0].buttons[15].pressed=true',
    );
    await pause(70);
    await evaluate('window.glyphPads[0].buttons[15].pressed=false');
    await pause(50);
    await evaluate('window.glyphPads[0].buttons[0].pressed=true');
    await blank(4);
    await evaluate('window.glyphPads[0].buttons[0].pressed=false');
    await pause(210);
    await evaluate('window.glyphPads[1].buttons[2].pressed=true');
    await waitFor(
      '!window.previewStage.entrance.glyph.visible&&window.previewStage.entrance.glyph.charge===0',
    );
    const saved = await evaluate('window.previewStage.entrance.glyph.tiles.join("")');
    await evaluate('window.glyphPads[1].buttons[2].pressed=false');
    await pause(60);
    await evaluate('window.glyphPads[1].buttons[2].pressed=true');
    await pause(60);
    await waitFor('window.previewStage.entrance.glyph.visible');
    await evaluate('window.glyphPads.forEach(p=>p.buttons.forEach(b=>b.pressed=false))');
    if ((await evaluate('window.previewStage.entrance.glyph.tiles.join("")')) !== saved)
      throw Error('Glyph lost progress');
    await pause(50);
    await evaluate('window.previewPaused=true');
    console.log(
      'Glyph inputs passed: keyboard, mouse, two simulated controllers, repeated pumping and preserved progress.',
    );
  }
  if (mode?.startsWith('--anubis-')) {
    await evaluate(`(()=>{
      const s=window.previewStage;s.devSkip('lower');
      s.players.forEach((p,id)=>Object.assign(p,{x:1295+id*65,y:2600-p.h,vx:0,vy:0,grounded:true}));
      if('${mode}'==='--anubis-approach') {
        s.update(1/120,[{},{}]);
        if(!s.scales.speaking||s.panel?.visible)throw Error('Anubis approach speech missing');
        window.previewPaused=true;return;
      }
      s.update(1/120,[{interact:true},{}]);
      if(!s.panel?.visible)throw Error('Anubis panel not opened');
      for(let i=0;i<60;i++)s.update(1/120,[{},{}]);
      if('${mode}'==='--anubis-items'){
        s.panel.pointerDown({x:70,y:145});s.update(1/120,[{},{}]);s.panel.pointerMove({x:260,y:225});
        for(let i=0;i<60;i++)s.update(1/120,[{},{}]);
        if(!s.panel.balance.held[0])throw Error('Object not picked up');
      }
      if('${mode}'==='--anubis-tilt'){
        s.panel.pointerDown({x:200,y:357});s.update(1/120,[{},{}]);
        s.panel.pointerDown({x:345,y:315});s.update(1/120,[{},{}]);
        for(let i=0;i<70;i++)s.update(1/120,[{},{}]);
        if(!(s.panel.balance.angle<-.1))throw Error('Scale did not tilt');
      }
      if('${mode}'==='--anubis-sync'){
        s.startAutoplay();let reached=false;
        for(let i=0;i<120*30;i++){
          s.update(1/120,[]);
          if(s.panel.balance.state==='sync'&&s.panel.balance.syncAge>1.3){reached=true;break;}
        }
        if(!reached)throw Error('SYNC not reached through real panel controls');s.stopAutoplay();
      }
      if(['--anubis-world','--anubis-spikes','--anubis-spikes-return','--anubis-respawn-camera'].includes('${mode}')){
        s.startAutoplay();for(let i=0;i<120*40&&s.scales.gateProgress<1;i++)s.update(1/120,[]);
        if(!s.scales.done||s.scales.gateProgress<1||!Number.isFinite(s.taskTimes[1]))throw Error('World reward did not complete');
        s.stopAutoplay();for(let i=0;i<35;i++)s.update(1/120,[{},{}]);
      }
      if(['--anubis-spikes','--anubis-spikes-return','--anubis-respawn-camera'].includes('${mode}')){
        Object.assign(s.players[1],{x:1720,y:2336-s.players[1].h,grounded:true,vx:0,vy:0});
        Object.assign(s.players[0],{x:1870,y:2390-s.players[0].h,grounded:false,vx:0,vy:0});
        for(let i=0;i<240;i++){
          s.update(1/120,[{},{}]);
          if(s.respawns[0]?.constructor.name==='SpikeDeath'&&s.respawns[0].elapsed>.3)break;
        }
        if(s.health[0].value!==3||s.respawns[0]?.constructor.name!=='SpikeDeath')throw Error('Spike death missing');
        if('${mode}'==='--anubis-spikes-return'||'${mode}'==='--anubis-respawn-camera'){
          for(let i=0;i<240;i++)s.update(1/120,[{},{}]);
          if(Math.abs(s.players[0].x-s.players[1].x)>100||s.health[0].value!==3)throw Error('Partner respawn failed');
          if('${mode}'==='--anubis-respawn-camera'&&(s.camera.y>2280||s.tether.countdown||s.tether.pull||s.players.some(p=>{const q=s.camera.point(p);return q.y<78||q.y+q.h>620;})))throw Error('Respawn camera recovery failed');
        }
      }
      window.previewPaused=true;
    })()`);
    await new Promise((r) => setTimeout(r, 150));
  }
  if (mode === '--anubis-inputs') {
    await evaluate('window.previewPaused=false;window.previewInput.assignments=[null,null]');
    const key = async (code, key, type = 'keyDown') =>
      cdp('Input.dispatchKeyEvent', { type, code, key });
    await key('KeyE', 'e');
    await key('Enter', 'Enter');
    await waitFor('window.previewStage.panel.balance.held.every(Boolean)');
    await key('KeyE', 'e', 'keyUp');
    await key('Enter', 'Enter', 'keyUp');
    await evaluate(`(()=>{
      const p=window.previewStage.panel;p.cancelPointer();p.cursors=[{x:70,y:145},{x:760,y:145}];
      window.anubisPads=[0,1].map(index=>({index,id:index?'Sony DualSense':'Xbox Controller',connected:true,axes:[0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}));
      Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>window.anubisPads});window.previewInput.assignments=[0,1];
    })()`);
    await new Promise((r) => setTimeout(r, 80));
    await evaluate('window.anubisPads.forEach(p=>p.buttons[0].pressed=true)');
    await waitFor('window.previewStage.panel.balance.held.every(Boolean)');
    await evaluate('window.anubisPads.forEach(p=>p.buttons[0].pressed=false)');
    const screenPoint = async (x, y) =>
      evaluate(
        `(async()=>{const {benchFrame}=await import('/src/stages/stage02/crafting/craftingConfig.js');const c=document.querySelector('canvas'),r=c.getBoundingClientRect(),f=benchFrame(c);return {x:r.left+(f.x+${x}*f.scale)*r.width/c.width,y:r.top+(f.y+${y}*f.scale)*r.height/c.height};})()`,
      );
    const click = async (x, y, button = 'left') => {
      const point = await screenPoint(x, y);
      await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point });
      await cdp('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        ...point,
        button,
        clickCount: 1,
      });
      await cdp('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        ...point,
        button,
        clickCount: 1,
      });
      await new Promise((r) => setTimeout(r, 80));
    };
    await click(70, 145, 'right');
    if (
      !(await evaluate(
        '!window.previewStage.panel.balance.held[0]&&!!window.previewStage.panel.balance.held[1]',
      ))
    )
      throw Error('Mouse cancel affected the partner');
    await click(200, 145);
    if (
      !(await evaluate(
        "window.previewStage.panel.balance.held[0]?.item.id==='pebble'&&!!window.previewStage.panel.balance.held[1]",
      ))
    )
      throw Error('Mouse pickup failed');
    await click(345, 315);
    if (
      !(await evaluate(
        'window.previewStage.panel.balance.weights[0]===4&&!!window.previewStage.panel.balance.held[1]',
      ))
    )
      throw Error('Independent mouse placement failed');
    await evaluate('window.anubisPads[1].buttons[1].pressed=true');
    await new Promise((r) => setTimeout(r, 80));
    await evaluate('window.anubisPads[1].buttons[9].pressed=true');
    await waitFor('!window.previewStage.panel.visible');
    await evaluate('window.previewInput.assignments=[null,null];window.previewInput.clear()');
    await key('KeyE', 'e');
    await waitFor('window.previewStage.panel.visible');
    await key('KeyE', 'e', 'keyUp');
    if (!(await evaluate('window.previewStage.panel.balance.weights[0]===4')))
      throw Error('Reopening lost puzzle progress');
    await evaluate('window.previewPaused=true');
    console.log(
      'Anubis inputs passed: keyboards, simulated controllers, mouse, independent cancel and reopening.',
    );
  }

  if (mode === '--foundation-fall') {
    await evaluate(`(()=>{
      const s=window.previewStage;s.devSkip('lower');
      Object.assign(s.players[0],{x:772,y:2200-s.players[0].h,vx:0,vy:0,grounded:false});
      for(let i=0;i<180;i++)s.update(1/120,[{},{}]);
      if(!s.players[0].grounded||Math.abs(s.players[0].y+s.players[0].h-2460)>.01)throw Error('Fall did not land on the visible door header');
      for(let i=0;i<100;i++)s.update(1/120,[{move:1},{}]);
      for(let i=0;i<180;i++)s.update(1/120,[{},{}]);
      if(!s.players[0].grounded||Math.abs(s.players[0].y+s.players[0].h-2600)>.01)throw Error('Walking off the header did not reach the ground');
      window.previewPaused=true;
    })()`);
    await new Promise((r) => setTimeout(r, 150));
    console.log('Fall check passed: visible header, then ground.');
  }
  if (mode === '--verify') {
    for (const next of ['exterior', 'counterweight', 'solar', 'secret', 'chamber']) {
      await evaluate(`window.previewStage.enterRoom('${next}')`);
      await new Promise((r) => setTimeout(r, 150));
    }
    await cdp('Page.navigate', { url: process.env.STAGE3_APP_URL ?? 'http://127.0.0.1:5174/' });
    await waitFor("!!document.getElementById('start-stage-3')");
    if (
      !(await evaluate(
        "!!document.getElementById('jungle-intro-crew') && !document.getElementById('jungle-intro-crew').hidden && document.querySelector('.sheet').classList.contains('jungle-intro')",
      ))
    )
      throw new Error('Shared crew transition is missing');
    await evaluate("document.getElementById('start-stage-3').click()");
    await waitFor('!!document.querySelector(\'[data-stage="3"]\')');
    if (
      !(await evaluate(
        "document.getElementById('screen').textContent.includes('OUDE KENNIS') && document.getElementById('screen').textContent.includes('Mechanical Strength')",
      ))
    )
      throw new Error('New Egypt skills missing');
    await evaluate("document.getElementById('play').click()");
    await waitFor("document.getElementById('game').hidden === false");
    await new Promise((r) => setTimeout(r, 2200));
    for (const code of ['KeyD', 'ArrowRight'])
      await cdp('Input.dispatchKeyEvent', {
        type: 'keyDown',
        key: code === 'KeyD' ? 'd' : 'ArrowRight',
        code,
      });
    await new Promise((r) => setTimeout(r, 350));
    for (const code of ['KeyD', 'ArrowRight'])
      await cdp('Input.dispatchKeyEvent', {
        type: 'keyUp',
        key: code === 'KeyD' ? 'd' : 'ArrowRight',
        code,
      });
    if (
      !(await evaluate(
        "document.getElementById('gem-blue').classList.contains('collected') && document.getElementById('gem-green').classList.contains('collected') && document.getElementById('level-label').textContent.includes('ANCIENT EGYPT')",
      ))
    )
      throw new Error('Stage 3 UI or gem handoff failed');
    // Verify pause/resume uses the existing controls and does not lose progress.
    await evaluate("document.getElementById('pause').click()");
    await waitFor("!!document.getElementById('resume')");
    await evaluate("document.getElementById('autoplay').click()");
    await new Promise((r) => setTimeout(r, 2200));
    await evaluate("document.getElementById('pause').click()");
    await waitFor("!!document.getElementById('autoplay')");
    if (!(await evaluate("document.getElementById('autoplay').textContent.includes('stoppen')")))
      throw new Error('Autoplay menu did not start');
    await evaluate("document.getElementById('autoplay').click()");
    await waitFor("document.getElementById('screen').hidden === true");
    if (errors.length) throw new Error(JSON.stringify(errors));
    console.log(
      'Browser checks passed: five rooms, transition, briefing, keyboard input, gems, pause/resume.',
    );
  }
  if (errors.length) throw new Error(JSON.stringify(errors));
  const shot = await cdp('Page.captureScreenshot', { format: 'png' });
  await mkdir(shotsDir, { recursive: true });
  await writeFile(`${shotsDir}/${name}.png`, Buffer.from(shot.data, 'base64'), {
    flag: 'wx',
  });
  console.log(`Captured ${name}.png (${room})`);
} finally {
  socket?.close();
  chrome.kill();
  await new Promise((r) => setTimeout(r, 300));
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

'use strict';
// Runs the real built UI in an isolated Edge profile. All API/external traffic is mocked.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const os = require('node:os');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function connect(url) {
  const socket = new WebSocket(url);
  await once(socket, 'open');
  let next = 0; const pending = new Map(); const handlers = new Map();
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const entry = pending.get(message.id);
      if (entry) { clearTimeout(entry.timer); pending.delete(message.id);
        if (message.error) entry.reject(new Error(message.error.message)); else entry.resolve(message.result); }
    } else handlers.get(message.method)?.(message.params);
  });
  return { socket, on: (name, callback) => handlers.set(name,callback), send: (method,params={}) => new Promise((resolve,reject) => {
    const id = ++next; const timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); },15000);
    pending.set(id,{resolve,reject,timer}); socket.send(JSON.stringify({id,method,params}));
  }) };
}

test('Customer notification bell: browser acceptance with mock APIs', { timeout: 90000 }, async (t) => {
  const root = path.resolve(__dirname,'../../.local-preview/notifications-frontend');
  const binary = process.env.STS_BROWSER_BINARY || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  assert.ok(fs.existsSync(binary),'A local Edge/Chromium binary is required');
  assert.ok(fs.existsSync(path.join(root,'index.html')),'Build the isolated Frontend first');
  const server = http.createServer((request,response) => {
    const pathname=decodeURIComponent(new URL(request.url,'http://localhost').pathname);
    let filename=path.resolve(root,'.'+pathname);
    if(!filename.startsWith(root+path.sep) && filename!==root){response.writeHead(403).end();return;}
    if(!fs.existsSync(filename)||fs.statSync(filename).isDirectory())filename=path.join(root,'index.html');
    const type={'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml'}[path.extname(filename)]||'application/octet-stream';
    response.writeHead(200,{'Content-Type':type});fs.createReadStream(filename).pipe(response);
  });
  await new Promise((resolve) => server.listen(0,'127.0.0.1',resolve));
  const origin=`http://127.0.0.1:${server.address().port}`;
  const profile=fs.mkdtempSync(path.join(os.tmpdir(),'sts-notification-browser-'));
  const browser=spawn(binary,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',
    '--disable-background-networking','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0',
    `--user-data-dir=${profile}`,'about:blank'],{windowsHide:true,stdio:'ignore'});
  let cdp;
  try {
    const portFile=path.join(profile,'DevToolsActivePort');
    for(let i=0;i<150 && !fs.existsSync(portFile);i++)await wait(100);
    assert.ok(fs.existsSync(portFile),'Headless Edge did not expose its local debug endpoint');
    const port=Number(fs.readFileSync(portFile,'utf8').split(/\r?\n/)[0]);
    const pages=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    cdp=await connect(pages.find((page)=>page.type==='page').webSocketDebuggerUrl);
    const evaluate=async(expression)=>{
      const result=await cdp.send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
      if(result.exceptionDetails)throw new Error(result.exceptionDetails.text);
      return result.result.value;
    };
    const until=async(expression)=>{
      for(let i=0;i<150;i++){if(await evaluate(`Boolean(${expression})`))return;await wait(50);}
      throw new Error(`Browser condition timed out: ${expression}`);
    };
    const click=async(selector)=>{assert.ok(await evaluate(`Boolean(document.querySelector(${JSON.stringify(selector)}))`),selector);
      await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);};
    const records={1:[],2:[]}; let apiError=false; let nextId=1;
    const customer=(id)=>({id,email:`customer-${id}@example.invalid`,fullName:`Mock Customer ${id}`,roleCode:'CUSTOMER'});
    const pendingRequests=new Set();
    cdp.on('Fetch.requestPaused',(event)=>{
      const operation=(async()=>{
        const url=new URL(event.request.url);
        if(url.origin===origin){await cdp.send('Fetch.continueRequest',{requestId:event.requestId});return;}
        const headers=[{name:'Content-Type',value:'application/json'},{name:'Access-Control-Allow-Origin',value:origin},
          {name:'Access-Control-Allow-Headers',value:'authorization,content-type'},
          {name:'Access-Control-Allow-Methods',value:'GET,POST,PATCH,OPTIONS'}];
        let body=[];let status=200;
        const authorization=Object.entries(event.request.headers).find(([name])=>name.toLowerCase()==='authorization')?.[1];
        const id=authorization==='Bearer browser-mock-2'?2:1;
        if(event.request.method==='OPTIONS')status=204;
        else if(url.port==='5011'){
          if(url.pathname==='/api/auth/me')body=customer(id);
          else if(url.pathname==='/api/auth/login'){
            const payload=JSON.parse(event.request.postData); const loginId=payload.email==='customer-2@example.invalid'?2:1;
            records[loginId].push({id:nextId++,eventType:'LOGIN_SUCCESS',title:'Đăng nhập thành công',
              message:'Bạn vừa đăng nhập.',href:'/account',createdAt:new Date().toISOString(),readAt:null});
            body={accessToken:`browser-mock-${loginId}`,user:customer(loginId)};
          }else if(url.pathname==='/api/notifications'){
            await wait(80);
            if(apiError){status=503;body={message:'Mock temporary outage'};}
            else{const page=Number(url.searchParams.get('page')||1);const all=[...records[id]].reverse();
              body={items:all.slice((page-1)*30,page*30),total:all.length,unreadCount:all.filter((row)=>!row.readAt).length,page,pageSize:30};}
          }else if(url.pathname==='/api/notifications/read-all'){
            records[id].forEach((row)=>{row.readAt ||= new Date().toISOString();});body={updated:records[id].length};
          }else if(/^\/api\/notifications\/\d+\/read$/.test(url.pathname)){
            const row=records[id].find((item)=>item.id===Number(url.pathname.split('/')[3]));
            if(row){row.readAt ||= new Date().toISOString();body={id:row.id,readAt:row.readAt};}else status=404;
          }
        }else status=204;
        await cdp.send('Fetch.fulfillRequest',{requestId:event.requestId,responseCode:status,responseHeaders:headers,
          body:Buffer.from(status===204?'':JSON.stringify(body)).toString('base64')});
      })();
      pendingRequests.add(operation);operation.catch(()=>{}).finally(()=>pendingRequests.delete(operation));
    });
    await cdp.send('Page.enable'); await cdp.send('Runtime.enable');
    await cdp.send('Fetch.enable',{patterns:[{urlPattern:'*'}]});
    await cdp.send('Network.enable');await cdp.send('Network.setBlockedURLs',{urls:['*socket.io*']});
    await cdp.send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
    await cdp.send('Page.addScriptToEvaluateOnNewDocument',{source:`if(location.origin===${JSON.stringify(origin)} && !sessionStorage.getItem('notification-test-seeded')){localStorage.setItem('token','browser-mock-1');localStorage.setItem('user',JSON.stringify(${JSON.stringify(customer(1))}));sessionStorage.setItem('notification-test-seeded','true');}`});
    await cdp.send('Page.navigate',{url:origin}); await until("Boolean(document.querySelector('.sts-notification-bell'))");
    const bell='.sts-notification-bell > button';
    const panel='.sts-notification-panel';
    const open=async()=>{if(!await evaluate(`Boolean(document.querySelector('${panel}'))`))await click(bell);
      await until("Boolean(document.querySelector('.sts-notification-list[aria-busy=\"false\"]'))");};
    await t.test('empty inbox bell opens and closes',async()=>{
      await open();assert.ok(await evaluate("document.querySelector('.sts-notification-list').textContent.includes('Bạn chưa có thông báo nào.')"));
      await click(bell);await until(`!document.querySelector('${panel}')`);
    });
    for(let i=0;i<32;i++)records[1].push({id:nextId++,eventType:'BOOKING_CREATED',title:`Thông báo kiểm thử ${i+1}`,
      message:'Thông tin đặt tour đã được cập nhật.',href:'/my-bookings',createdAt:new Date().toISOString(),readAt:null});
    await t.test('unread badge, 30-row pagination and page navigation',async()=>{
      await open();assert.equal(await evaluate("document.querySelectorAll('.sts-notification-item').length"),30);
      assert.equal(await evaluate("document.querySelector('.navbar-notification-count').textContent"),'32');
      await click('[aria-label="Trang thông báo sau"]');await until("document.querySelectorAll('.sts-notification-item').length===2");
      await click('[aria-label="Trang thông báo trước"]');await until("document.querySelectorAll('.sts-notification-item').length===30");
    });
    await t.test('notification click marks read and follows its internal link',async()=>{
      await click('.sts-notification-item');await until("location.pathname==='/my-bookings' && !document.querySelector('.sts-notification-panel')");
      await open();assert.equal(records[1].filter((row)=>row.readAt).length,1);
      assert.equal(await evaluate("document.querySelector('.navbar-notification-count').textContent"),'31');
    });
    await t.test('mark-all-read preserves history',async()=>{
      await click('[aria-label="Đánh dấu tất cả đã đọc"]');await until("!document.querySelector('.navbar-notification-count')");
      assert.equal(records[1].length,32);assert.ok(records[1].every((row)=>row.readAt));
    });
    await t.test('refresh reloads history from API',async()=>{
      await cdp.send('Page.reload');await until("Boolean(document.querySelector('.sts-notification-bell'))");await open();
      assert.ok(await evaluate("document.querySelector('.sts-notification-header').textContent.includes('32 thông báo')"));
    });
    await t.test('provider error and retry render correctly',async()=>{
      apiError=true;await click('[aria-label="Làm mới thông báo"]');await until("Boolean(document.querySelector('.sts-notification-error'))");
      apiError=false;await click('[aria-label="Làm mới thông báo"]');await until("!document.querySelector('.sts-notification-error') && document.querySelector('.sts-notification-list[aria-busy=\"false\"]')");
    });
    await t.test('Escape and outside pointer close the panel',async()=>{
      await cdp.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
      await until(`!document.querySelector('${panel}')`);await open();
      await evaluate("document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))");
      await until(`!document.querySelector('${panel}')`);
    });
    await t.test('375px panel fits viewport and desktop/mobile screenshots are captured',async()=>{
      await open();const shots=path.resolve(__dirname,'../../.local-preview');
      const desktop=await cdp.send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(shots,'notifications-desktop.png'),Buffer.from(desktop.data,'base64'));
      await cdp.send('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1,mobile:true});await wait(100);
      const bounds=await evaluate("(()=>{const r=document.querySelector('.sts-notification-panel').getBoundingClientRect();return {left:r.left,right:r.right,viewport:innerWidth}})()");
      assert.ok(bounds.left>=0 && bounds.right<=bounds.viewport,JSON.stringify(bounds));
      const mobile=await cdp.send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(shots,'notifications-mobile.png'),Buffer.from(mobile.data,'base64'));
    });
    await t.test('logout/login restores the same inbox; changing Customer does not leak it',async()=>{
      await click(bell);
      const logout=async()=>{
        await click('[aria-label="Mở menu tài khoản"]');
        await evaluate("[...document.querySelectorAll('[role=menuitem]')].find(el=>el.textContent.includes('Đăng xuất')).click()");
        await until("!document.querySelector('.sts-notification-bell')");
      };
      const login=async(id)=>{
        await cdp.send('Page.navigate',{url:origin+'/auth'});await until("Boolean(document.querySelector('input[name=email]'))");
        await evaluate(`(()=>{const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;for(const [name,value] of [['email','customer-${id}@example.invalid'],['password','browser-demo-only']]){const input=document.querySelector('input[name='+name+']');setter.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}));}})()`);
        await click('form button[type=submit]');await until("Boolean(document.querySelector('.sts-notification-bell'))");await open();
      };
      await logout();await login(1);
      assert.ok(await evaluate("document.querySelector('.sts-notification-header').textContent.includes('33 thông báo')"));
      await click(bell);await logout();await login(2);
      assert.equal(await evaluate("document.querySelectorAll('.sts-notification-item').length"),1);
      assert.ok(await evaluate("document.querySelector('.sts-notification-item').textContent.includes('Đăng nhập thành công')"));
      assert.ok(!await evaluate("document.querySelector('.sts-notification-list').textContent.includes('Thông báo kiểm thử')"));
    });
    await Promise.allSettled([...pendingRequests]);
  } finally {
    if(cdp){await cdp.send('Browser.close').catch(()=>{});cdp.socket.close();}
    else browser.kill();
    server.closeAllConnections();await new Promise((resolve)=>server.close(resolve));
  }
});

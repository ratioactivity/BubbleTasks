// Isolated fixture: every HTTP request is fulfilled by context.route; POST/PATCH only change the in-memory remote variable. No request is continued to the network.
const {navigate:nav}=require('./navigation.cjs');
const {chromium}=require('/opt/codex/cua_node/lib/node_modules/playwright'),fs=require('fs'),assert=require('assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']}),context=await browser.newContext({serviceWorkers:'block',timezoneId:'America/Chicago',viewport:{width:1440,height:1000}}),errors=[];
 const user={id:'11111111-1111-1111-1111-111111111111',email:'owner@example.test'},session={access_token:'test-access',refresh_token:'test-refresh',user,expires_at:Math.floor(Date.now()/1000)+86400};let remote=null,patches=0;
 await context.addInitScript(({user,session})=>{if(localStorage.getItem('bubbletasks_plain_v1'))return;localStorage.setItem('bubbletasks_plain_v1',JSON.stringify({tasks:[],archived:[],bored:[],completions:[],agenda:{},storyDetails:{},layout:'columns',activeTab:'Work',migratedV2Tasks:true,personalFeatures:{version:1,enabled:true,accountId:user.id},_workspace:{mode:'account',id:user.id}}));localStorage.setItem('bubbletasks_workspace_v1',JSON.stringify({mode:'account',id:user.id}));localStorage.setItem('bubbletasks_cloud_session_v1',JSON.stringify(session));localStorage.setItem('bubbletasks_cloud_owner_v1',JSON.stringify(user.id));},{user,session});
 await context.route('**/*',r=>{const u=new URL(r.request().url()),method=r.request().method();if(u.hostname.endsWith('.supabase.co')){if(u.pathname==='/auth/v1/user')return r.fulfill({json:user});if(u.pathname.startsWith('/auth/v1/token'))return r.fulfill({json:session});if(u.pathname.includes('/functions/v1/'))return r.fulfill({json:{connected:false}});if(method==='GET')return r.fulfill({json:remote?[remote]:[]});const body=r.request().postDataJSON();if(method==='POST'){remote={data:body.data,revision:1};return r.fulfill({status:201,json:[remote]});}if(method==='PATCH'){patches++;if(u.searchParams.get('revision')!=='eq.'+remote.revision)return r.fulfill({json:[]});remote={data:body.data,revision:remote.revision+1};return r.fulfill({json:[remote]});}}
 if(u.hostname!=='bubble.test')return r.fulfill({json:{}});const file=__dirname+'/..'+(u.pathname==='/'?'/index.html':u.pathname);try{return r.fulfill({body:fs.readFileSync(file),contentType:file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.html')?'text/html':'application/octet-stream'});}catch{return r.fulfill({status:404,body:''});}});
 async function tab(){const p=await context.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.clock.install({time:new Date('2026-12-02T12:00:00-06:00')});await p.goto('https://bubble.test',{waitUntil:'domcontentloaded'});await p.locator('.page-navigation').waitFor();return p;}








 await context.addInitScript(()=>{if(localStorage.getItem('layout-fixture'))return;const key='bubbletasks_plain_v1',d=JSON.parse(localStorage.getItem(key));d.dailyTracker={version:1,days:{'2026-11-30':{notes:'Saved source'}}};localStorage.setItem(key,JSON.stringify(d));localStorage.setItem('layout-fixture','true');});
 const a=await tab();await a.evaluate(()=>window.BubbleTasksDaily.openDate('2026-12-01'));await a.locator('#dailyTrackerView').getByRole('button',{name:'Copy from another day',exact:true}).click();const dialog=a.getByRole('dialog',{name:'Copy a daily log',exact:true});
 for(const viewport of [{width:1440,height:900},{width:390,height:700},{width:320,height:568},{width:844,height:390}]){await a.setViewportSize(viewport);await a.waitForTimeout(100);for(const name of ['Copy day','Close']){const button=dialog.getByRole('button',{name,exact:true}),r=await button.boundingBox();assert(r&&r.x>=0&&r.y>=0&&r.x+r.width<=viewport.width+1&&r.y+r.height<=viewport.height+1,name+' stays in viewport '+JSON.stringify(viewport));assert(await button.evaluate(n=>{const r=n.getBoundingClientRect();return n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),name+' is unobstructed');}}
 await dialog.getByRole('button',{name:'Close',exact:true}).click();assert.deepEqual(errors,[]);await browser.close();console.log('PASS: Copy day and Close remain visible on desktop, mobile, small phone and landscape. All HTTP locally mocked.');
})().catch(e=>{console.error(e);process.exit(1);});

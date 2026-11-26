// Feature fixture uses an account workspace; real guest isolation is tested in details-history-workspaces.cjs.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'/opt/codex/cua_node/lib/node_modules/playwright');const fs=require('fs');const assert=require('assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 let remote=null,offline=false,writeCount=0,forceRace=false,notionCalls=0;const errors=[];
 const user={id:'11111111-1111-1111-1111-111111111111',email:'owner@example.test'};
 const session=()=>({access_token:'test-access',refresh_token:'test-refresh',expires_in:3600,user});
 async function device(initial){const c=await browser.newContext({acceptDownloads:true});if(initial)await c.addInitScript((data)=>{if(!sessionStorage.getItem('seeded')){for(const [k,v] of Object.entries(data))localStorage.setItem(k,JSON.stringify(v));sessionStorage.setItem('seeded','yes')}},initial);const p=await c.newPage();p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
 await p.route('**/*',async r=>{const u=new URL(r.request().url()),method=r.request().method();if(u.hostname.endsWith('.supabase.co')){
  if(offline)return r.abort();
  if(u.pathname==='/auth/v1/user')return r.fulfill({json:user});
  if(u.pathname.startsWith('/auth/v1/token'))return r.fulfill({json:session()});
  if(u.pathname==='/auth/v1/logout')return r.fulfill({json:{}});
  if(u.pathname.startsWith('/auth/v1/otp'))return r.fulfill({json:{}});
  if(u.pathname.includes('/functions/v1/daily-tracker-sync')){notionCalls++;if(r.request().postDataJSON().action==='artists')return r.fulfill({json:{artists:[{name:'Imported Artist',genres:['Dream Pop']},{name:'Heart',genres:['Other Genre']}]}});const d=r.request().postDataJSON().date;return r.fulfill({json:{revision:remote.data.dailyTracker.days[d].revision,url:'https://www.notion.so/test-day'}})}if(u.pathname.includes('/functions/v1/'))return r.fulfill({json:{connected:false}});assert.equal(u.pathname,'/rest/v1/bubbletasks_saves');assert.equal(r.request().headers().authorization,'Bearer test-access');
  if(method==='GET')return r.fulfill({json:remote?[remote]:[]});
  const body=r.request().postDataJSON();
  if(method==='POST'){if(remote)return r.fulfill({status:409,json:{}});remote={data:body.data,revision:1};writeCount++;return r.fulfill({status:201,json:[remote]})}
  if(method==='PATCH'){
   if(forceRace){forceRace=false;remote={data:{...remote.data,tasks:[...remote.data.tasks,{id:'race',title:'Race task',category:'Work',priority:3,status:'Not Started',createdAt:new Date().toISOString()}]},revision:remote.revision+1}}
   if(u.searchParams.get('revision')!=='eq.'+remote.revision)return r.fulfill({json:[]});
   remote={data:body.data,revision:remote.revision+1};writeCount++;return r.fulfill({json:[remote]})
  }
 }
 if(u.hostname==='api.open-meteo.com')return r.fulfill({json:{current:{temperature_2m:70,apparent_temperature:70}}});
 const f=require('node:path').join(__dirname,'..')+(u.pathname==='/'?'/index.html':u.pathname);try{return r.fulfill({body:fs.readFileSync(f),contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.html')?'text/html':'application/octet-stream'})}catch{return r.fulfill({status:404,body:''})}
 });await p.route('**/personal-features.js*',r=>r.fulfill({contentType:'text/javascript',body:'window.BubbleTasksPersonal={isEnabled:()=>true};'}));await p.route('**/workspaces.js*',r=>r.fulfill({contentType:'text/javascript',body:'window.BubbleTasksWorkspace={isGuest:()=>false,canOpen:()=>true,restoreAccount:()=>false,enterGuest:()=>{}};'}));await p.goto('https://bubble.test');await p.locator('#cloudSyncPanel').waitFor();return p;}
 async function login(p){await p.locator('[data-cloud-login]').click();await p.locator('#cloudAuthForm [name="email"]').fill(user.email);await p.locator('#cloudAuthForm [name="password"]').fill('sample-password');await p.locator('#cloudAuthForm button[value="login"]').click();await p.locator('[data-cloud-upload]').waitFor({state:'visible'});await p.waitForFunction(()=>!document.querySelector('[data-cloud-upload]').disabled)}
 async function task(p,title){await p.locator('#taskTitleInput').fill(title);await p.locator('#addTaskButton').click();}
 async function upload(p){await p.locator('[data-cloud-upload]').click();await p.waitForFunction(()=>document.querySelector('[data-sync-status]').textContent.startsWith('Synced'));}


 const a=await device();await a.locator('.page-navigation [data-page=daily]').click();await a.locator('#dailyTrackerView').waitFor();
 assert.deepEqual(await a.locator('.page-navigation button').allTextContents(),['Calendar','Schedule','Tracker','Columns','Tabbed','Notes','Watchlist','Bubblemarks','Quick Links','Details']);
 for(const [key,selector] of [['columns','.board.columns'],['tabs','.board.tabs'],['day','.board.calendar'],['notes','#notesView'],['daily','#dailyTrackerView'],['day','.board.calendar'],['columns','.board.columns'],['daily','#dailyTrackerView']]){
   await a.locator('.page-navigation [data-page='+key+']').click();assert(await a.locator(selector).isVisible());
   assert.equal(await a.locator('.page-navigation [aria-current=page]').getAttribute('data-page'),key);
 }
 await a.getByLabel('Choose log date').fill('2026-10-31');
 assert.deepEqual(await a.locator('.day-grid > .day-widget > h3').allTextContents(),["Song of the Day","Mood","Pain","Sleep","Reproductive Health","Symptoms","Meals","What did you do today?","What are you watching?","What did you learn today?","Hyperfixations","Inventory","Anything else?"]);
 assert(!(await a.locator('#dailyTrackerView').innerText()).includes('Update daily tasks'));
 assert(!(await a.locator('#dailyTrackerView').innerText()).includes('Track previous day'));
 const widget=(p,name)=>p.locator('.day-widget').filter({has:p.getByRole('heading',{name,exact:true})});
 async function saveEntry(p){await p.locator('#dailyEntryDialog').getByRole('button',{name:'Save entry',exact:true}).click();}
 await widget(a,'Song of the Day').getByLabel('Song title').fill('Dreamboat Annie');await widget(a,'Song of the Day').getByRole('button',{name:'Save',exact:true}).click();
 assert.equal(await a.locator('.day-heading h2').innerText(),'Dreamboat Annie');
 await a.getByLabel('Add artist',{exact:true}).fill('Heart');await a.getByLabel('Add artist',{exact:true}).press('Enter');
 await a.getByRole('button',{name:'Edit genres for Heart',exact:true}).click();await a.getByLabel('Genre',{exact:true}).fill('Rock');await a.getByLabel('Genre',{exact:true}).press('Enter');await saveEntry(a);
 assert.match(await widget(a,'Song of the Day').innerText(),/Rock/);
 await a.getByLabel('Bed time',{exact:true}).fill('2026-10-31T08:00');await a.getByLabel('Wake time',{exact:true}).fill('2026-10-31T14:30');await widget(a,'Sleep').getByRole('button',{name:'Save',exact:true}).click();assert.match(await widget(a,'Sleep').innerText(),/6.5 hours/);
 for(const n of [8,4]){await a.getByRole('button',{name:'Log mood '+n,exact:true}).click();await saveEntry(a);}
 await a.getByRole('button',{name:'Log pain 6',exact:true}).click();await saveEntry(a);
 assert.match(await widget(a,'Mood').innerText(),/Average: 6.0/);assert.match(await widget(a,'Pain').innerText(),/Peak: 6/);
 const symptomWidget=widget(a,'Symptoms');await symptomWidget.getByText('Browse saved symptoms',{exact:true}).click();assert.match(await symptomWidget.innerText(),/No saved symptoms yet/);
 await a.getByRole('button',{name:'+ Log symptom',exact:true}).click();await a.getByLabel('Symptom',{exact:true}).fill('Bladder cramps');await a.getByLabel('Body area',{exact:true}).selectOption('Pelvic');await a.getByLabel('Rating',{exact:true}).fill('7');await saveEntry(a);
 await a.getByRole('button',{name:'+ Log symptom',exact:true}).click();await a.getByLabel('Symptom',{exact:true}).fill('bladder cr');await a.getByLabel('Symptom',{exact:true}).press('Tab');assert.equal(await a.getByLabel('Symptom',{exact:true}).inputValue(),'Bladder cramps');assert.equal(await a.getByLabel('Body area',{exact:true}).inputValue(),'Pelvic');await saveEntry(a);
 // Browse previously saved symptoms by area, then create another reading without replacing earlier logs.
 await a.getByRole('button',{name:'+ Log symptom',exact:true}).click();await a.getByLabel('Symptom',{exact:true}).fill('Skin rash');await a.getByLabel('Body area',{exact:true}).selectOption('Immune');await saveEntry(a);
 const library=symptomWidget.locator('.day-symptom-library');assert(await library.getAttribute('open')!==null);assert(await library.getByRole('region',{name:'Pelvic symptoms',exact:true}).isVisible());assert(await library.getByRole('region',{name:'Immune symptoms',exact:true}).isVisible());
 await a.getByLabel('Search saved symptoms').fill('not found symptom');assert.match(await library.innerText(),/No saved symptoms match/);await a.getByLabel('Search saved symptoms').fill('immune');assert.equal(await library.locator('.day-symptom-choice').count(),1);await library.getByRole('button',{name:'Log Skin rash',exact:true}).click();assert.equal(await a.getByLabel('Symptom',{exact:true}).inputValue(),'Skin rash');assert.equal(await a.getByLabel('Body area',{exact:true}).inputValue(),'Immune');await a.getByLabel('Rating',{exact:true}).fill('3');await saveEntry(a);assert(await library.getAttribute('open')!==null);assert.equal(await a.getByLabel('Search saved symptoms').inputValue(),'immune');
 let symptomData=await a.evaluate(()=>JSON.parse(localStorage.getItem('bubbletasks_plain_v1')).dailyTracker.days['2026-10-31'].symptoms);assert.equal(symptomData.length,4);assert.equal(symptomData.filter(e=>e.name==='Bladder cramps').length,2);
 for(let i=0;i<2;i++){await symptomWidget.locator('.day-entry').last().click();await a.locator('#dailyEntryDialog').getByRole('button',{name:'Delete entry',exact:true}).click();}
 await a.getByLabel('Search saved symptoms').fill('');assert(await library.getByRole('button',{name:'Log Skin rash',exact:true}).isVisible());
 await a.getByRole('button',{name:'Menstrual cycle',exact:true}).click();
 await a.getByLabel('Menstruating?',{exact:true}).selectOption('yes');await a.getByLabel('Flow',{exact:true}).selectOption('Spotting');await widget(a,'Reproductive Health').getByRole('button',{name:'Save',exact:true}).click();

 await a.getByRole('button',{name:'Log sex',exact:true}).click();
 await a.getByLabel('Precautions / preparation',{exact:true}).fill('Preparation note');
 await a.getByLabel('Aftercare',{exact:true}).fill('Aftercare note');
 await a.getByLabel('Pain?',{exact:true}).selectOption('yes');await a.getByLabel('Pain level (1–10; 10 = highest pain)',{exact:true}).fill('10');
 await a.getByLabel('Orgasm?',{exact:true}).selectOption('yes');await a.getByLabel('Pleasure level (1–10; 10 = highest pleasure)',{exact:true}).fill('9');
 await a.locator('#dailyEntryDialog').getByLabel('Notes',{exact:true}).fill('Entry details');await saveEntry(a);
 await a.getByRole('button',{name:'Log self-pleasure',exact:true}).click();
 await a.getByLabel('Pain?',{exact:true}).selectOption('no');await a.getByLabel('Orgasm?',{exact:true}).selectOption('no');
 assert(!(await a.getByLabel('Pain level (1–10; 10 = highest pain)',{exact:true}).isVisible()));await saveEntry(a);
 let reproduction=await a.evaluate(()=>JSON.parse(localStorage.getItem('bubbletasks_plain_v1')).dailyTracker.days['2026-10-31'].reproduction);
 assert.equal(reproduction.length,2);assert.equal(reproduction[0].painLevel,10);assert.equal(reproduction[1].pleasureLevel,null);
 assert(!(await widget(a,'Reproductive Health').innerText()).includes('Entry details'));
 await a.getByRole('button',{name:/^Edit sex entry at/}).click();assert.equal(await a.getByLabel('Aftercare',{exact:true}).inputValue(),'Aftercare note');await a.getByLabel('Aftercare',{exact:true}).fill('Updated aftercare');await saveEntry(a);
 await a.getByLabel('Add activity',{exact:true}).fill('Went out with parents');await a.getByLabel('Add activity',{exact:true}).press('Enter');
 await a.getByLabel('Story, game, or interest').fill('Cove');await a.getByLabel('Story, game, or interest').press('Enter');
 await a.getByLabel('On my mind',{exact:true}).check();await a.getByLabel('Worked on',{exact:true}).check();await a.getByLabel('Progress / note',{exact:true}).fill('Worked on chapter 31');await saveEntry(a);
 assert.equal(await widget(a,'Hyperfixations').getByRole('button',{name:'History',exact:true}).count(),0);
 await a.locator('[data-page=tabs]').click();await a.getByRole('button',{name:'Writing',exact:true}).click();await a.getByRole('button',{name:'Daily work history for Ruse',exact:true}).click();await a.locator('#dailyEntryDialog').getByRole('button',{name:'Close',exact:true}).click();await a.locator('[data-page=daily]').click();
 const notionHome=a.getByRole('link',{name:'Notion Home (opens in a new tab)',exact:true});assert.equal(await notionHome.getAttribute('href'),'https://app.notion.com/p/Home-ff42302797964ca0aa31c9d81ab26979');assert.equal(await notionHome.getAttribute('target'),'_blank');
 await a.getByLabel('Show or movie').fill('The Empress');await a.getByLabel('Show or movie').press('Enter');await saveEntry(a);
 for(const name of ['Meals','What did you learn today?']){await widget(a,name).getByRole('button',{name:'+ Add entry',exact:true}).click();await a.getByLabel(name==='Meals'?'What did you eat?':'What did you learn?',{exact:true}).fill(name==='Meals'?'Garlic noodles':'A new Russian word');await saveEntry(a);}
 await a.getByLabel('Daily notes',{exact:true}).fill('<script>safe plain text</script>');await widget(a,'Anything else?').getByRole('button',{name:'Save',exact:true}).click();
 let data=await a.evaluate(()=>JSON.parse(localStorage.getItem('bubbletasks_plain_v1')).dailyTracker);assert.equal(data.days['2026-10-31'].mood.length,2);assert.equal(data.days['2026-10-31'].symptoms.length,2);assert.equal(data.days['2026-10-31'].focus[0].worked,true);assert.equal(data.days['2026-10-31'].cycle.flow,'Spotting');
 await a.getByLabel('Choose log date').fill('2026-10-30');assert.match(await widget(a,'Mood').innerText(),/Not recorded/);await a.getByLabel('Choose log date').fill('2026-10-31');await a.reload();await a.locator('#dailyTrackerView').waitFor();assert.equal(await a.locator('.day-heading h2').innerText(),'Dreamboat Annie');
 await a.locator('.page-navigation [data-page=notes]').click();await a.locator('#notesView').waitFor();await a.locator('.page-navigation [data-page=daily]').click();await a.locator('#dailyTrackerView').waitFor();assert(!(await a.locator('#notesView').isVisible()));
 await a.getByLabel('Daily notes').fill('Keep this draft');a.removeAllListeners('dialog');a.once('dialog',d=>d.dismiss());
 await a.locator('.page-navigation [data-page=columns]').click();
 assert.equal(await a.locator('.page-navigation [aria-current=page]').getAttribute('data-page'),'daily');
 assert.equal(await a.getByLabel('Daily notes').inputValue(),'Keep this draft');a.on('dialog',d=>d.accept());
await a.getByRole('button',{name:'Log mood 7',exact:true}).click();await saveEntry(a);assert.equal(await a.getByLabel('Daily notes').inputValue(),'Keep this draft');await widget(a,'Anything else?').getByRole('button',{name:'Save',exact:true}).click();
 const dl=a.waitForEvent('download');await a.locator('#backupTasksButton').click();const backup=JSON.parse(fs.readFileSync(await (await dl).path()));assert.equal(backup.dailyTracker.days['2026-10-31'].mood.length,3);assert.equal(backup.dailyTracker.days['2026-10-31'].reproduction.length,2);

 await a.locator('.day-activity-presets summary').click();
 assert.deepEqual(await a.locator('.day-activity-presets button').allTextContents(),["Stayed Home","Worked","On Vacation","Procedure","Doctor's Appointment","Dentist Appointment","Hair Appointment","Therapy Appointment","Family Gathering","Friend Gathering","Went Out with Jacob","Went Out with Parents","Went to See Parents","Saw a Movie","Went on a Hike","Played with the Dogs","Ran Errands","Grocery Shopping","Tea Shopping","Antique Shopping","Clothes Shopping","Drug Shopping","Did Chores","Worked on Writing","3D Printed","Made Art","Cooked at Home","Got Takeout","Ordered Delivery","Ate Out","Smoked","Drank Alcohol"]);
 await a.locator('.day-activity-presets').getByRole('button',{name:'Worked',exact:true}).click();
 await a.getByLabel('Add activity',{exact:true}).fill('Grocery Sh');await a.getByLabel('Add activity',{exact:true}).press('Tab');
 assert.equal(await a.getByLabel('Add activity',{exact:true}).inputValue(),'Grocery Shopping');await a.getByLabel('Add activity',{exact:true}).press('Enter');
 const choices=await a.evaluate(()=>JSON.parse(localStorage.getItem('bubbletasks_plain_v1')).dailyTracker.days['2026-10-31'].activities);
 assert(choices.includes('Worked'));assert(choices.includes('Grocery Shopping'));assert(!choices.includes('Smoked'));
 // Saved activity browsing and Quick Activities membership are independent of today's log.
 await a.getByLabel('Add activity',{exact:true}).fill('Read a book');await a.getByLabel('Add activity',{exact:true}).press('Enter');
 const activityLibrary=a.locator('.day-activity-library');await activityLibrary.locator('summary').click();await a.getByLabel('Search saved activities').fill('not found zqx');assert.match(await activityLibrary.innerText(),/No saved activities match/);await a.getByLabel('Search saved activities').fill('read a book');
 const beforePin=await a.evaluate(()=>JSON.parse(localStorage.getItem('bubbletasks_plain_v1')).dailyTracker.days);await activityLibrary.getByRole('button',{name:'Add Read a book to Quick Activities',exact:true}).click();assert.deepEqual(await a.evaluate(()=>JSON.parse(localStorage.getItem('bubbletasks_plain_v1')).dailyTracker.days),beforePin);assert(await a.locator('.day-activity-presets').getByRole('button',{name:'Read a book',exact:true}).isVisible());
 await activityLibrary.getByRole('button',{name:'Read a book',exact:true}).click();assert(await activityLibrary.getAttribute('open')!==null);assert.equal(await a.getByLabel('Search saved activities').inputValue(),'read a book');assert.equal(await activityLibrary.getByRole('button',{name:'Read a book',exact:true}).getAttribute('aria-pressed'),'false');
 await a.locator('.day-activity-presets').getByRole('button',{name:'Read a book',exact:true}).click();assert(await a.locator('.day-activity-presets').getAttribute('open')!==null);
 await activityLibrary.getByRole('button',{name:'Remove Read a book from Quick Activities',exact:true}).click();assert.equal(await a.locator('.day-activity-presets').getByRole('button',{name:'Read a book',exact:true}).count(),0);assert((await a.evaluate(()=>JSON.parse(localStorage.getItem('bubbletasks_plain_v1')).dailyTracker.days['2026-10-31'].activities)).includes('Read a book'));await activityLibrary.getByRole('button',{name:'Add Read a book to Quick Activities',exact:true}).click();
 await a.getByLabel('Search saved activities').fill('smoked');await activityLibrary.getByRole('button',{name:'Remove Smoked from Quick Activities',exact:true}).click();assert.equal(await a.locator('.day-activity-presets').getByRole('button',{name:'Smoked',exact:true}).count(),0);await a.getByLabel('Search saved activities').fill('');
 const activityDownload=a.waitForEvent('download');await a.locator('#backupTasksButton').click();const activityBackup=JSON.parse(fs.readFileSync(await(await activityDownload).path()));assert(activityBackup.dailyTracker.quickActivities.includes('Read a book'));assert(!activityBackup.dailyTracker.quickActivities.includes('Smoked'));
 await a.reload({waitUntil:'domcontentloaded'});await a.locator('#dailyTrackerView').waitFor();await a.locator('.day-activity-presets summary').click();assert(await a.locator('.day-activity-presets').getByRole('button',{name:'Read a book',exact:true}).isVisible());assert.equal(await a.locator('.day-activity-presets').getByRole('button',{name:'Smoked',exact:true}).count(),0);await a.locator('.day-activity-library summary').click();
 assert((await a.getByRole('button',{name:'Log mood 1',exact:true}).boundingBox()).height>=64);
 assert.equal(await a.getByRole('button',{name:'Log pain 1',exact:true}).evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(255, 250, 250)');
 assert.equal(await a.getByRole('button',{name:'Log pain 10',exact:true}).evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(184, 36, 56)');
 await a.locator('.day-summary > summary').click();
 assert.equal(await a.locator('.day-summary pre').count(),0);
 assert(await a.locator('.day-summary-section').count()>5);
 assert(!(await a.locator('.day-summary-body').innerText()).includes('2026-10-31T08:00'));
 assert((await a.locator('.day-summary-body').innerText()).includes('6.5 hours'));
 assert(!(await a.locator('.day-summary-body').innerText()).includes('Updated aftercare'));
 await a.locator('.day-summary-private > summary').first().click();assert((await a.locator('.day-summary-body').innerText()).includes('Updated aftercare'));
 await a.locator('.day-summary-private > summary').first().click();
 await a.screenshot({path:'/tmp/bubbletasks-day-desktop.png',fullPage:true});
 await a.waitForTimeout(300);
 assert.equal(await a.locator('.day-grid').evaluate(n=>getComputedStyle(n).gap),'10px');
 await a.setViewportSize({width:1920,height:1080});await a.waitForTimeout(300);
 await a.screenshot({path:'/tmp/bubbletasks-day-wide.png',fullPage:true});
 const layout=await a.locator('.day-grid > .day-widget').evaluateAll(cards=>cards.map(c=>({x:c.offsetLeft,y:c.offsetTop,height:c.getBoundingClientRect().height})));
 assert(layout.slice(0,4).every(v=>Math.abs(v.y-layout[0].y)<1 && Math.abs(v.height-layout[0].height)<1));
await a.setViewportSize({width:390,height:844});assert.equal(await a.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await a.screenshot({path:'/tmp/bubbletasks-day-mobile.png',fullPage:true});await a.setViewportSize({width:1280,height:900});
 await a.evaluate(()=>window.BubbleTasksBookmarks.setItem('bubblemarks.bookmarks.v1',JSON.stringify([{name:'Synced bookmark',url:'https://example.test',category:'Stories'}])));
 await login(a);await upload(a);assert.equal(remote.data.bubblemarks['bubblemarks.bookmarks.v1'][0].name,'Synced bookmark');assert.equal(remote.data.dailyTracker.days['2026-10-31'].mood.length,3);assert(remote.data.dailyTracker.quickActivities.includes('Read a book'));assert(!remote.data.dailyTracker.quickActivities.includes('Smoked'));
 await a.getByLabel('Automatically upload saved days to Notion').check();await a.waitForFunction(()=>document.querySelector('[data-day-sync-status]').textContent.startsWith('Uploaded'));assert(notionCalls>=1);
 await widget(a,'Song of the Day').locator('.day-music-options > summary').click();await a.getByRole('button',{name:'Refresh Artists from Notion',exact:true}).click();
 await a.waitForFunction(()=>JSON.parse(localStorage.getItem('bubbletasks_plain_v1')).dailyTracker.artists.some(a=>a.name==='Imported Artist'));
 await a.getByLabel('Song title',{exact:true}).fill('Unsaved song draft');
 await a.getByLabel('Add artist',{exact:true}).fill('Imported Ar');await widget(a,'Song of the Day').getByRole('button',{name:'Add Imported Artist',exact:true}).click();
 assert.equal(await a.getByLabel('Add artist',{exact:true}).inputValue(),'');
 assert.equal(await a.getByLabel('Song title',{exact:true}).inputValue(),'Unsaved song draft');
 assert((await a.locator('.day-music-artists').innerText()).includes('Dream Pop'));
 await a.getByLabel('Song title',{exact:true}).fill('Dreamboat Annie');await widget(a,'Song of the Day').getByRole('button',{name:'Save',exact:true}).click();
 const savedArtists=await a.evaluate(()=>JSON.parse(localStorage.getItem('bubbletasks_plain_v1')).dailyTracker.artists);
 assert.deepEqual(savedArtists.find(a=>a.name==='Heart').genres,['Rock']);
 assert.deepEqual(savedArtists.find(a=>a.name==='Imported Artist').genres,['Dream Pop']);
 await a.waitForFunction(()=>document.querySelector('[data-sync-status]').textContent.startsWith('Synced'));
 const b=await device();await login(b);await b.locator('[data-cloud-download]').click();await b.waitForFunction(()=>JSON.parse(localStorage.getItem('bubbletasks_plain_v1')).dailyTracker?.days?.['2026-10-31']?.mood.length===3);
 assert((await b.evaluate(()=>JSON.parse(localStorage.getItem('bubbletasks_plain_v1')).dailyTracker.quickActivities)).includes('Read a book'));
 assert.equal(await b.evaluate(()=>JSON.parse(localStorage.getItem('bubbletasks_plain_v1')).bubblemarks['bubblemarks.bookmarks.v1'][0].name),'Synced bookmark');
 await b.locator('.page-navigation [data-page=daily]').click();await b.getByLabel('Choose log date').fill('2026-10-31');assert.equal(await b.locator('.day-heading h2').innerText(),'Dreamboat Annie');assert.equal(await b.evaluate(()=>JSON.parse(localStorage.getItem('bubbletasks_plain_v1')).dailyTracker.days['2026-10-31'].reproduction[0].aftercare),'Updated aftercare');
 await b.getByLabel('Daily notes').fill('Updated on second device');await widget(b,'Anything else?').getByRole('button',{name:'Save',exact:true}).click();await b.waitForFunction(()=>document.querySelector('[data-sync-status]').textContent.startsWith('Synced'));
 await a.locator('[data-sync-now]').click();await a.waitForFunction(()=>JSON.parse(localStorage.getItem('bubbletasks_plain_v1')).dailyTracker.days['2026-10-31'].notes==='Updated on second device');await a.locator('#dailyTrackerView').waitFor();assert.equal(await a.getByLabel('Daily notes').inputValue(),'Updated on second device');
 assert.deepEqual(errors,[]);await browser.close();console.log('PASS: all Day widgets, average mood, symptom completion/group recall, focus history, sleep duration, notes/Day navigation, draft preservation, backups, reload, mobile sizing, two-device sync, and revision-aware Notion upload. Simulated services.');
})().catch(e=>{console.error(e);process.exit(1)});






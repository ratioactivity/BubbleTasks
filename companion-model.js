/* Deterministic suggestions only: no generated facts, network calls, or inferred health entries. */
(() => {
  const M=globalThis.BubbleTasksDailyModel;
  const shift=(date,n)=>{const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+n);return M.dateKey(d);};
  const fields=['music','sleep','mood','pain','activities','watching','focus','meals','learned'];
  const labels={music:'Song of the Day',sleep:'Sleep',mood:'Mood',pain:'Pain',activities:'Activities',watching:'Watching',focus:'Hyperfixations',meals:'Meals',learned:'Learned'};
  const filled=(d,key)=>key==='music'?!!(d.music.title.trim()||d.music.artists.length||d.music.genres?.length):key==='sleep'?!!(d.sleep.bed||d.sleep.wake):d[key].length>0;
  function presets(value){return (Array.isArray(value)?value:[]).slice(0,50).filter(p=>p&&typeof p.id==='string'&&typeof p.name==='string'&&p.name.trim()).map(p=>({id:p.id.slice(0,100),name:p.name.trim().slice(0,80),values:Object.fromEntries(fields.filter(f=>Object.hasOwn(p.values||{},f)).map(f=>[f,M.day(p.values)[f]]))}));}
  const clean=value=>String(value||'').trim();
  function suggestions({date,data={},userId,source,sourceLabel='Nearby day',remembered={}}){
    if(!M.validDate(date))return [];
    const rows=[],at=new Date(date+'T12:00:00').toISOString();
    const add=(field,value,label,estimated,origin,checked=true)=>rows.push({id:'suggestion-'+rows.length,field,value,label,estimated,origin,checked});
    if(source){const d=M.day(source);for(const f of fields)if(Object.hasOwn(source,f)&&filled(d,f)){
      if((['mood','pain'].includes(f)&&M.rating(Number(remembered[f]))!==null)||(f==='meals'&&clean(remembered.meals)))continue;
      let value=structuredClone(d[f]);
      if(f==='sleep'){const bed=d.sleep.bed,wake=d.sleep.wake,reference=wake.slice(0,10)||bed.slice(0,10);const redate=s=>{if(!s)return '';const offset=Math.round((new Date(s.slice(0,10)+'T12:00:00')-new Date(reference+'T12:00:00'))/86400000);return shift(date,offset)+s.slice(10);};value={bed:redate(bed),wake:redate(wake),bedAt:'',wakeAt:''};value.bedAt=value.bed?new Date(value.bed).toISOString():'';value.wakeAt=value.wake?new Date(value.wake).toISOString():'';}
      if(f==='mood'||f==='pain')value=[{id:'',time:at,timeMode:'allDay',rating:Math.round(M.mean(d[f])),note:'Estimated from '+sourceLabel}];
      if(['meals','learned'].includes(f))value=value.map(e=>({...e,id:'',time:at,...(f==='meals'?{label:'Estimated · time not recalled'+(e.label?' · '+e.label:'')}:{text:'[Estimated · time not recalled] '+e.text})}));
      if(['watching','focus'].includes(f))value=value.map(e=>({...e,id:''}));
      const detail=f==='music'?value.title:f==='sleep'?(value.bed.slice(11)+' → '+value.wake.slice(11)):['mood','pain'].includes(f)?value[0].rating+'/10':f==='activities'?value.join(', '):value.map(e=>e.name||e.text).join(', ');
      add(f,value,labels[f]+': '+detail,true,sourceLabel,false);
    }}
    for(const f of ['mood','pain'])if(M.rating(Number(remembered[f]))!==null)add(f,[{id:'',time:at,timeMode:'allDay',rating:Number(remembered[f]),note:'Recalled later; approximate daily rating'}],labels[f]+': '+remembered[f]+'/10',true,'Quick recollection',true);
    if(clean(remembered.activities))add('activities',M.tags(clean(remembered.activities).split(/[,\n]/)), 'Activities: '+remembered.activities,false,'Quick recollection');
    if(clean(remembered.meals))add('meals',[{id:'',time:at,label:'Time not recalled',text:clean(remembered.meals)}],'Meals: '+remembered.meals,false,'Quick recollection');
    if(clean(remembered.notes))add('notes',clean(remembered.notes),'Recollection: '+remembered.notes,false,'Quick recollection');
    const unique=new Set();
    function evidence(title,origin){title=clean(title);const key=title.toLowerCase();if(!title||unique.has(key))return;unique.add(key);add('activities',[title],title,false,origin);}
    for(const event of data.calendarEvents||[])if(event?.date===date&&!/^pay\s*day\b/i.test(clean(event.title)))evidence(event.title,'Calendar · planned, confirm it happened');
    const start=+new Date(date+'T00:00:00'),end=+new Date(shift(date,1)+'T00:00:00');
    if(userId)for(const e of data.googleEventImports||[]){if(e?.userId!==userId||/^pay\s*day\b/i.test(clean(e.title)))continue;const overlaps=e.start?.date?e.start.date<=date&&e.end?.date>date:Date.parse(e.start?.dateTime)<end&&Date.parse(e.end?.dateTime)>start;if(overlaps)evidence(e.title,'Google Calendar · planned, confirm it happened');}
    const dueSeen=new Set();for(const t of [...(data.tasks||[]),...(data.archived||[])])if(t?.dueDate===date&&!t.completedAt&&!dueSeen.has(t.id)){dueSeen.add(t.id);evidence('Task due: '+t.title,'Due task · planned, confirm it happened');}
    const seenTasks=new Set();for(const t of [...(data.tasks||[]),...(data.archived||[])]){if(t?.status!=='Complete'||!t.completedAt||!Number.isFinite(Date.parse(t.completedAt))||M.dateKey(new Date(t.completedAt))!==date||seenTasks.has(t.id))continue;seenTasks.add(t.id);evidence('Completed: '+t.title,'Completed task');}
    return rows.map(row=>({...row,checked:(row.origin.includes('Calendar')||row.origin.startsWith('Due task'))?false:row.checked}));
  }
  function apply(value,rows,chosen,now=new Date(),makeId=()=>crypto.randomUUID()){
    const d=M.day(value),applied=[],skipped=[],selected=new Set(chosen);let activitySet=new Set(d.activities.map(a=>a.toLowerCase()));
    for(const row of rows){if(!selected.has(row.id))continue;const f=row.field;if(![...fields,'notes'].includes(f))continue;
      if(f==='activities'){const fresh=M.tags(row.value).filter(v=>!activitySet.has(v.toLowerCase()));if(!fresh.length){skipped.push(row.label);continue;}if(d.activities.length+fresh.length>100)throw Error('This day already has too many activities. Remove one before adding more.');d.activities.push(...fresh);fresh.forEach(a=>activitySet.add(a.toLowerCase()));}
      else if(f==='notes'){if(d.notes.includes(row.value)){skipped.push(row.label);continue;}d.notes=[d.notes,row.value].filter(Boolean).join('\n\n');}
      else {if(filled(d,f)){skipped.push(row.label);continue;}d[f]=structuredClone(row.value);if(Array.isArray(d[f])&&f!=='activities')d[f]=d[f].map(e=>({...e,id:makeId()}));}
      applied.push(row);
    }
    if(applied.length){const audit='Catch-up ('+M.dateKey(now)+'):\n'+applied.map(r=>(r.estimated?'Estimated':'Retrospective')+' · '+r.label+' ['+r.origin+']').join('\n');if(d.notes.length+audit.length+2>10000)throw Error('There is not enough room in Anything Else for the catch-up labels. Shorten that note before applying.');d.notes=[d.notes,audit].filter(Boolean).join('\n\n');}
    return {day:M.day(d),applied,skipped};
  }
  function messages(data,personal,now=new Date()){
    const today=M.dateKey(now),tasks=(data.tasks||[]).filter(t=>t.status!=='Complete'),rows=[];
    const add=(id,title,body,extra={})=>rows.push({id:today+':'+id,title,body,...extra});
    const overdue=tasks.filter(t=>M.validDate(t.dueDate)&&t.dueDate<today),soon=tasks.filter(t=>M.validDate(t.dueDate)&&t.dueDate>=today&&t.dueDate<=shift(today,3));
    if(overdue.length)add('overdue','A little nudge',overdue.length+' overdue '+(overdue.length===1?'task is':'tasks are')+' waiting. One small step counts.',{tasks:overdue});
    if(soon.length)add('soon','Coming up',soon.length+' '+(soon.length===1?'task is':'tasks are')+' due in the next three days.',{tasks:soon});
    const dates=(data.completions||[]).filter(t=>Number.isFinite(Date.parse(t))).map(t=>M.dateKey(new Date(t))),count=dates.filter(d=>d>=shift(today,-6)&&d<=today).length;
    if(count)add('wins','Look what you did ✨',count+' '+(count===1?'task completed':'tasks completed')+' in the past seven days. That effort counts.');
    if(personal){const days=data.dailyTracker?.days||{},missing=globalThis.BubbleTasksTrackerCompletion?.recent(days,now)||[];
      if(missing.length)add('catchup','A few pages to catch up',missing.length+' of the last seven days are under halfway filled. Start with what you remember.',{date:missing[missing.length-1].date,catchup:true});
      const latest=days[today]?.mood?.length?today:shift(today,-1),means=[0,1,2].map(n=>{const d=M.day(days[shift(latest,-n)]);return d.mood.length&&d.mood.every(e=>!/^Estimated|^Recalled later/i.test(e.note))?M.mean(d.mood):null;});
      if(means.every(m=>m!==null&&m<=4))add('gentle','A gentler day is allowed', 'You’ve logged a few difficult days in a row. You don’t need to earn a little rest.',{date:latest});
      if(means.every(m=>m!==null&&m>=7))add('sunrise','The sun is rising ☀️','You’ve logged three good mood days in a row. There’s room to enjoy this stretch.',{date:latest});
    }
    if(!rows.length)add('quiet','A little breathing room','Nothing urgent to flag here. Pick one small thing, or enjoy a pause.');return rows;
  }
  const api={fields,labels,shift,presets,suggestions,apply,messages};globalThis.BubbleTasksCompanionModel=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();

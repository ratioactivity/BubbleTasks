/* Deterministic suggestions only: no generated facts, network calls, or inferred health entries. */
(() => {
  const M=globalThis.BubbleTasksDailyModel;
  const shift=(date,n)=>{const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+n);return M.dateKey(d);};
  function copyDay(value,from,to,makeId=()=>crypto.randomUUID()){
    if(!M.validDate(from)||!M.validDate(to)||from===to)throw Error('Choose a different saved date.');
    const d=M.day(value),offset=date=>Math.round((new Date(date+'T12:00:00')-new Date(from+'T12:00:00'))/86400000);
    const moveLocal=s=>s?shift(to,offset(s.slice(0,10)))+s.slice(10):'';
    const moveTime=s=>{if(!s)return '';const time=new Date(s);let local;
      try{const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:d.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(time).map(p=>[p.type,p.value]));local=parts.year+'-'+parts.month+'-'+parts.day+'T'+parts.hour+':'+parts.minute+':'+parts.second;}catch{local=M.dateKey(time)+'T'+String(time.getHours()).padStart(2,'0')+':'+String(time.getMinutes()).padStart(2,'0')+':'+String(time.getSeconds()).padStart(2,'0');}
      return new Date(moveLocal(local)).toISOString();};
    for(const type of ['mood','pain','symptoms','reproduction','meals','learned'])d[type]=d[type].map(e=>({...e,id:makeId(),time:moveTime(e.time)}));
    for(const type of ['focus','watching'])d[type]=d[type].map(e=>({...e,id:makeId()}));
    d.sleep.bed=moveLocal(d.sleep.bed);d.sleep.wake=moveLocal(d.sleep.wake);d.sleep.bedAt=d.sleep.bed?new Date(d.sleep.bed).toISOString():'';d.sleep.wakeAt=d.sleep.wake?new Date(d.sleep.wake).toISOString():'';
    d.revision='';d.updatedAt='';d.timezone=Intl.DateTimeFormat().resolvedOptions().timeZone;d.approximate=true;d.copiedFrom=from;
    const notes=M.accuracyNotes(d.notes,true);if(notes.length>10000)throw Error('The source note is too long to include the accuracy label. Shorten it slightly before copying.');d.notes=notes;
    return d;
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
      const latest=days[today]?.mood?.length?today:shift(today,-1),means=[0,1,2].map(n=>{const d=M.day(days[shift(latest,-n)]);return !d.approximate&&d.mood.length&&d.mood.every(e=>!/^Estimated|^Recalled later/i.test(e.note))?M.mean(d.mood):null;});
      if(means.every(m=>m!==null&&m<=4))add('gentle','A gentler day is allowed', 'You’ve logged a few difficult days in a row. You don’t need to earn a little rest.',{date:latest});
      if(means.every(m=>m!==null&&m>=7))add('sunrise','The sun is rising ☀️','You’ve logged three good mood days in a row. There’s room to enjoy this stretch.',{date:latest});
    }
    if(!rows.length)add('quiet','A little breathing room','Nothing urgent to flag here. Pick one small thing, or enjoy a pause.');return rows;
  }
  const api={copyDay,shift,messages};globalThis.BubbleTasksCompanionModel=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();

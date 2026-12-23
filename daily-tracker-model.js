/* Shared pure helpers for the Day dashboard and the bundled Notion function. */
(() => {
  const AREAS=['Gastrointestinal','Immune','Neurological','Musculoskeletal','Pelvic','Urinary','Cardiovascular','Respiratory','Energy & Sleep','Dermatological','Mental & Emotional','Misc.'];
  const COLORS=['#c9b7e8','#bdc9ef','#aed1ec','#addddc','#bce1c7','#e4e6b7','#eee0ae','#efc9ad','#eebcba','#ecb1cd'];
  const text=(v,max=2000)=>typeof v==='string'?v.slice(0,max):'';
  const tags=v=>[...new Map((Array.isArray(v)?v:[]).slice(0,100).map(x=>text(x,100).trim().replace(/^#+/,'')).filter(Boolean).map(x=>[x.toLowerCase(),x])).values()];
  const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  const validDate=s=>{if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T12:00:00');return Number.isFinite(+d)&&dateKey(d)===s;};
  const localTime=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s)&&validDate(s.slice(0,10))&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s.slice(11));
  const iso=s=>typeof s==='string'&&Number.isFinite(Date.parse(s))?new Date(s).toISOString():'';
  const rating=v=>Number.isInteger(v)&&v>=1&&v<=10?v:null;
  const mean=a=>a.length?a.reduce((s,x)=>s+x.rating,0)/a.length:null;
  const sleepHours=day=>{const a=day.sleep?.bed,b=day.sleep?.wake;if(!localTime(a)||!localTime(b))return null;const hours=((day.sleep.bedAt&&day.sleep.wakeAt)?(new Date(day.sleep.wakeAt)-new Date(day.sleep.bedAt)):(new Date(b)-new Date(a)))/3600000;return hours>=0&&hours<=48?hours:null;};
  const moodColor=day=>{const avg=mean(day.mood);return avg===null?'#eee8f7':COLORS[Math.max(0,Math.min(9,Math.round(avg)-1))];};
  const moodBand=day=>{const m=mean(day.mood);return m===null?null:m<2.5?'Purple':m<4.5?'Blue':m<6.5?'Mint':m<7.5?'Yellow':m<9.5?'Peach':'Pink';};
  const ACCURACY='Log accuracy: Incomplete / approximate. This day may be missing details or contain estimates.';
  const stripAccuracy=value=>text(value,10000).split('\n').filter(line=>line!==ACCURACY).join('\n').replace(/^\n+/, '');
  const accuracyNotes=(value,approximate)=>{const body=stripAccuracy(value);return approximate?ACCURACY+'\n\n'+body:body;};
  function emptyDay(){return {revision:'',updatedAt:'',timezone:'',approximate:false,copiedFrom:'',work:{minutes:null,input:'',overnight:false},sleep:{bed:'',wake:'',bedAt:'',wakeAt:''},music:{title:'',artists:[],genres:null},mood:[],pain:[],symptoms:[],cycle:{menstruating:null,flow:'',note:''},reproduction:[],activities:[],focus:[],watching:[],meals:[],learned:[],notes:''};}
  function day(value){
    const v=value&&typeof value==='object'?value:{}, d=emptyDay();
    d.revision=text(v.revision,100);d.updatedAt=iso(v.updatedAt);d.timezone=text(v.timezone,100);d.approximate=typeof v.approximate==='boolean'?v.approximate:text(v.notes,10000).split('\n').includes(ACCURACY);d.copiedFrom=validDate(v.copiedFrom)?v.copiedFrom:'';
    d.sleep={bed:localTime(v.sleep?.bed)?v.sleep.bed:'',wake:localTime(v.sleep?.wake)?v.sleep.wake:'',bedAt:iso(v.sleep?.bedAt),wakeAt:iso(v.sleep?.wakeAt)};
    d.work={minutes:Number.isInteger(v.work?.minutes)&&v.work.minutes>=0&&v.work.minutes<=1440?v.work.minutes:null,input:text(v.work?.input,100),overnight:v.work?.overnight===true};
    d.music={title:text(v.music?.title,200),artists:tags(v.music?.artists),genres:v.music?.genres===null||v.music?.genres===undefined?null:tags(v.music.genres)};
    for(const type of ['mood','pain'])d[type]=(Array.isArray(v[type])?v[type]:[]).slice(0,300).filter(e=>e&&text(e.id,100)&&iso(e.time)&&rating(e.rating)!==null).map(e=>({id:text(e.id,100),time:iso(e.time),timeMode:['allDay','sporadic'].includes(e.timeMode)?e.timeMode:'specific',rating:rating(e.rating),note:text(e.note)}));
    d.symptoms=(Array.isArray(v.symptoms)?v.symptoms:[]).slice(0,300).filter(e=>e&&text(e.id,100)&&text(e.name,100)&&iso(e.time)).map(e=>({id:text(e.id,100),time:iso(e.time),timeMode:['allDay','sporadic'].includes(e.timeMode)?e.timeMode:'specific',name:text(e.name,100),area:AREAS.includes(e.area)?e.area:'Misc.',rating:rating(e.rating),note:text(e.note)}));
    d.cycle={menstruating:typeof v.cycle?.menstruating==='boolean'?v.cycle.menstruating:null,flow:['Spotting','Light','Medium','Heavy'].includes(v.cycle?.flow)?v.cycle.flow:'',note:text(v.cycle?.note)};
    d.reproduction=(Array.isArray(v.reproduction)?v.reproduction:[]).slice(0,300).filter(e=>e&&text(e.id,100)&&iso(e.time)&&['sex','selfPleasure'].includes(e.kind)).map(e=>({
      id:text(e.id,100),time:iso(e.time),kind:e.kind,preparation:text(e.preparation),aftercare:text(e.aftercare),
      pain:typeof e.pain==='boolean'?e.pain:null,painLevel:e.pain===true?rating(e.painLevel):null,
      orgasm:typeof e.orgasm==='boolean'?e.orgasm:null,pleasureLevel:e.orgasm===true?rating(e.pleasureLevel):null,note:text(e.note)
    }));
    d.activities=tags(v.activities);
    for(const type of ['focus','watching'])d[type]=(Array.isArray(v[type])?v[type]:[]).slice(0,100).filter(e=>e&&text(e.id,100)&&text(e.name,100)).map(e=>({id:text(e.id,100),name:text(e.name,100),note:text(e.note),...(type==='focus'?{onMind:e.onMind===true,worked:e.worked===true}:{})}));
    for(const type of ['meals','learned'])d[type]=(Array.isArray(v[type])?v[type]:[]).slice(0,100).filter(e=>e&&text(e.id,100)&&text(e.text,4000)&&iso(e.time)).map(e=>({id:text(e.id,100),time:iso(e.time),text:text(e.text,4000),...(type==='meals'?{label:text(e.label,30)}:{})}));
    d.notes=text(v.notes,10000);return d;
  }
  const inventoryKey=(type,brand,flavor)=>JSON.stringify([type,brand.trim().toLowerCase(),flavor.trim().toLowerCase()]);
  const optionalNumber=(v,max)=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max?Number(v):null;
  function inventory(value){
    const v=value&&typeof value==='object'?value:{};
    return {entries:(Array.isArray(v.entries)?v.entries:[]).filter(e=>e&&text(e.id,100)&&['W','N'].includes(e.type)&&iso(e.opened)&&text(e.brand,100).trim()&&text(e.flavor,100).trim()).map(e=>({id:text(e.id,100),type:e.type,opened:iso(e.opened),brand:text(e.brand,100).trim(),flavor:text(e.flavor,100).trim(),grams:optionalNumber(e.grams,100000),concentration:optionalNumber(e.concentration,100),productNote:text(e.productNote),hadBrand:e.hadBrand===true,hadFlavor:e.hadFlavor===true,starting:optionalNumber(e.starting,100)??100,resumedFrom:text(e.resumedFrom,100),remaining:optionalNumber(e.remaining,100),note:text(e.note)})),
      catalog:(Array.isArray(v.catalog)?v.catalog:[]).filter(e=>e&&['W','N'].includes(e.type)&&text(e.brand,100).trim()&&text(e.flavor,100).trim()).map(e=>({type:e.type,brand:text(e.brand,100).trim(),flavor:text(e.flavor,100).trim(),rating:rating(e.rating),review:text(e.review),favorite:e.favorite===true,banned:e.banned===true}))};
  }
  function inventoryIntervals(value,type){
    const entries=inventory(value).entries.filter(e=>e.type===type).sort((a,b)=>Date.parse(a.opened)-Date.parse(b.opened));
    const intervals=entries.slice(1).map((e,i)=>Date.parse(e.opened)-Date.parse(entries[i].opened));
    let elapsed=0,grams=0,measuredCount=0,assumedCount=0;
    intervals.forEach((duration,i)=>{const e=entries[i],size=e.grams>0?e.grams:type==='W'?1:null;if(size===null)return;const consumed=size*((e.starting-(e.remaining??0))/100);if(consumed<=0)return;elapsed+=duration;grams+=consumed;measuredCount++;if(!(e.grams>0))assumedCount++;});
    return {count:intervals.length,rawAverage:intervals.length?intervals.reduce((a,b)=>a+b,0)/intervals.length:null,average:grams?elapsed/grams:null,grams,measuredCount,assumedCount,excludedCount:intervals.length-measuredCount};
  }
  function songArtists(title,tracker,excludeDate){const needle=text(title,200).trim().replace(/\s+/g,' ').toLowerCase(),seen=new Set(),matches=[];if(!needle)return matches;for(const [date,d]of Object.entries(tracker.days||{}).sort(([a],[b])=>b.localeCompare(a))){if(date===excludeDate||text(d.music?.title,200).trim().replace(/\s+/g,' ').toLowerCase()!==needle)continue;const artists=tags(d.music?.artists),key=artists.map(a=>a.toLowerCase()).sort().join('|');if(artists.length&&!seen.has(key)){seen.add(key);matches.push(artists);}}return matches;}
  function normalize(v){
    if(v!==undefined&&(!v||typeof v!=='object'||Array.isArray(v)))throw Error('Invalid daily tracker data');
    if(v?.version!==undefined&&v.version!==1)throw Error('This daily tracker version needs a newer BubbleTasks app.');
    const result={version:1,days:{},symptoms:[],artists:[],inventory:inventory(v?.inventory),quickActivities:Array.isArray(v?.quickActivities)?tags(v.quickActivities):null,catchUpPresets:(Array.isArray(v?.catchUpPresets)?v.catchUpPresets:[]).slice(0,50).filter(p=>p&&text(p.id,100)&&text(p.name,80).trim()).map(p=>({id:text(p.id,100),name:text(p.name,80).trim(),values:Object.fromEntries(['music','sleep','mood','pain','activities','watching','focus','meals','learned'].filter(f=>Object.hasOwn(p.values||{},f)).map(f=>[f,day(p.values)[f]]))}))};
    for(const [key,value] of Object.entries(v?.days||{})){if(validDate(key))result.days[key]=day(value);}
    result.symptoms=(Array.isArray(v?.symptoms)?v.symptoms:[]).slice(0,2000).filter(s=>s&&text(s.name,100)).map(s=>({name:text(s.name,100),area:AREAS.includes(s.area)?s.area:'Misc.'}));
    result.artists=(Array.isArray(v?.artists)?v.artists:[]).slice(0,2000).filter(a=>a&&text(a.name,100)).map(a=>({name:text(a.name,100),genres:tags(a.genres),genresUpdatedAt:iso(a.genresUpdatedAt)}));
    return result;
  }
  function mergeArtistLibrary(existing,incoming){
    const merged=(existing||[]).map(a=>({...a,genres:[...a.genres]}));
    for(const source of incoming||[]){
      if(!source||typeof source.name!=='string'||!source.name.trim())continue;
      const name=text(source.name,100).trim(),old=merged.find(a=>a.name.toLowerCase()===name.toLowerCase());
      if(old){if(!old.genresUpdatedAt)old.genres=tags([...tags(source.genres),...old.genres]);}
      else merged.push({name,genres:tags(source.genres),genresUpdatedAt:''});
    }
    return merged;
  }
  const genres=(d,t)=>d.music.genres===null?tags(d.music.artists.flatMap(name=>t.artists.find(a=>a.name.toLowerCase()===name.toLowerCase())?.genres||[])):d.music.genres;
  function summary(date,d,t,formatTime){
    const time=formatTime||((s)=>s), readingTime=e=>e.timeMode==='allDay'?'All day':e.timeMode==='sporadic'?'Sporadic':time(e.time), lines=[d.music.title||date,'Date: '+date];
    const add=(label,value)=>{if(value!==null&&value!==undefined&&value!=='')lines.push(label+': '+value);};
    if(d.approximate)add('Log accuracy','Incomplete / approximate · details may be missing or estimated');
    if(d.copiedFrom)add('Copied from',d.copiedFrom);
    add('Artist(s)',d.music.artists.join(', '));add('Song genres',genres(d,t).join(', '));
    add('Bed time',d.sleep.bed);add('Wake time',d.sleep.wake);const hours=sleepHours(d);add('Hours slept',hours===null?null:Math.round(hours*100)/100);
    add('Average mood',mean(d.mood)?.toFixed(1));add('Average pain',mean(d.pain)?.toFixed(1));add('Peak pain',d.pain.length?Math.max(...d.pain.map(e=>e.rating)):null);
    if(d.work?.minutes!==null&&d.work?.minutes!==undefined)add('Work hours',Math.floor(d.work.minutes/60)+'h '+d.work.minutes%60+'m (actual)');
    for(const kind of ['mood','pain'])for(const e of d[kind])add(kind==='mood'?'Mood reading':'Pain reading',readingTime(e)+' · '+e.rating+'/10'+(e.note?' · '+e.note:''));
    for(const e of d.symptoms)add('Symptom',readingTime(e)+' · '+e.area+' · '+e.name+(e.rating?' · '+e.rating+'/10':'')+(e.note?' · '+e.note:''));
    add('Menstruating',d.cycle.menstruating===null?null:d.cycle.menstruating?'Yes':'No');
    if(d.cycle.menstruating===true)add('Flow',d.cycle.flow);add('Cycle notes',d.cycle.note);
    for(const e of d.reproduction){
      add(e.kind==='sex'?'Sex':'Self-pleasure',time(e.time));
      add('Precautions / preparation',e.preparation);add('Aftercare',e.aftercare);
      add('Pain',e.pain===null?null:e.pain?'Yes'+(e.painLevel?' · '+e.painLevel+'/10':''):'No');
      add('Orgasm',e.orgasm===null?null:e.orgasm?'Yes'+(e.pleasureLevel?' · '+e.pleasureLevel+'/10 pleasure':''):'No');add('Entry notes',e.note);
    }
    add('Activities',d.activities.join(', '));
    for(const e of d.focus)add('Hyperfixation',e.name+' · '+[e.onMind?'On my mind':'',e.worked?'Worked on':'',e.note].filter(Boolean).join(' · '));
    for(const e of d.watching)add('Watching',e.name+(e.note?' · '+e.note:''));
    for(const e of d.meals)add('Meal',time(e.time)+' · '+(e.label?e.label+' · ':'')+e.text);
    for(const e of d.learned)add('Learned',time(e.time)+' · '+e.text);
    add('Notes',d.notes);return lines.join('\n\n');
  }
  const api={ACCURACY,stripAccuracy,accuracyNotes,AREAS,COLORS,text,tags,dateKey,validDate,localTime,iso,rating,mean,sleepHours,moodColor,moodBand,emptyDay,day,normalize,inventory,inventoryKey,inventoryIntervals,songArtists,mergeArtistLibrary,genres,summary};
  globalThis.BubbleTasksDailyModel=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();




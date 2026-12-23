/* Catch-up is based on completed local dates, with one equal vote per main section. */
(() => {
  const M=globalThis.BubbleTasksDailyModel;
  function completion(value){const d=M.day(value),checks=[!!d.music.title.trim(),M.sleepHours(d)!==null,d.mood.length>0,d.pain.length>0,d.symptoms.length>0,d.cycle.menstruating!==null||!!d.cycle.note.trim()||d.reproduction.length>0,d.meals.length>0,d.activities.length>0,d.watching.length>0,d.learned.length>0,d.focus.length>0,!!d.notes.trim()];const filled=checks.filter(Boolean).length;return {filled,total:checks.length,fraction:filled/checks.length};}
  function recent(days,now=new Date()){const result=[];for(let offset=7;offset>=1;offset--){const date=new Date(now);date.setHours(12,0,0,0);date.setDate(date.getDate()-offset);const key=M.dateKey(date),score=completion(days?.[key]);if(!M.day(days?.[key]).approximate&&score.fraction<.5)result.push({date:key,...score});}return result;}
  const api={completion,recent};globalThis.BubbleTasksTrackerCompletion=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();

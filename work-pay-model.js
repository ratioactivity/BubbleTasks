/* Actual daily hours override scheduled Details shifts; calculator scenarios stay separate. */
(() => {
 const C=globalThis.BubbleTasksCalculatorModel;
 const shift=(date,n)=>{const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+n);return C.dateKey(d);};
 const isDetails=e=>String(e?.title||'').trim().toLowerCase()==='details';
 function parse(value,overnight=false){
  const text=String(value).trim(),range=text.split(/\s+to\s+|\s*[–—-]\s*/i);let minutes;
  if(range.length===2)minutes=C.elapsed(range[0],range[1],overnight);
  else if(range.length===1)minutes=C.duration(text);else throw Error('Use 4:34 or 5pm to 8pm.');
  if(minutes>1440)throw Error('Daily work hours cannot exceed 24 hours.');return minutes;
 }
 function week(data,userId,date,includeActual=true){
  const start=C.sunday(date),days=[];let actualMinutes=0,scheduledMinutes=0;
  for(let i=0;i<7;i++){
   const date=shift(start,i),value=data.dailyTracker?.days?.[date]?.work?.minutes,actual=includeActual&&Number.isInteger(value)&&value>=0&&value<=1440?value:null;
   // Attribute overnight shifts to the date they start, just like an actual daily entry.
   const local=(data.calendarEvents||[]).filter(e=>isDetails(e)&&e.date===date),google=(data.googleEventImports||[]).filter(e=>isDetails(e)&&e.start?.dateTime&&Number.isFinite(Date.parse(e.start.dateTime))&&C.dateKey(new Date(e.start.dateTime))===date);
   const scheduled=globalThis.BubbleTasksWorkHours.minutesForWeek(new Date(date+'T00:00:00'),new Date(shift(date,2)+'T00:00:00'),{calendarEvents:local,googleEventImports:google},userId);
   if(actual!==null)actualMinutes+=actual;else scheduledMinutes+=scheduled;
   days.push({date,actual,scheduled,minutes:actual??scheduled,source:actual!==null?'Actual':'Scheduled'});
  }
  const calculator=C.normalize(data.calculators),deductions=calculator.workDeductions[start]||[],savedTax=calculator.settings.tax,tax=savedTax>=0&&savedTax<=100?savedTax:7.65,minutes=actualMinutes+scheduledMinutes;
  return {week:start,end:shift(start,6),payDate:C.payDate(start),minutes,actualMinutes,scheduledMinutes,rate:15,tax,deductions,days,available:deductions.length>0||days.some(d=>d.actual!==null||d.scheduled>0),totals:C.estimate({minutes,rate:15,tax,deductions})};
 }
 const forPayDate=(data,userId,date,includeActual=true)=>{if(!C.validDate(date)||new Date(date+'T12:00:00').getDay()!==3)return null;const result=week(data,userId,shift(date,-10),includeActual);return result.available?result:null;};
 const api={parse,week,forPayDate,isDetails};globalThis.BubbleTasksWorkPayModel=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();

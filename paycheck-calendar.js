/* Live workweek estimates take priority; standalone calculator scenarios stay separate. */
window.addEventListener('DOMContentLoaded',()=>{
 const board=document.getElementById('boardContainer'),C=window.BubbleTasksCalculatorModel,W=window.BubbleTasksWorkPayModel;let scheduled=0;
 const read=()=>{try{return JSON.parse(localStorage.getItem('bubbletasks_plain_v1'))||{};}catch{return {};}};
 const personal=()=>window.BubbleTasksPersonal?.isEnabled()===true,money=cents=>(cents/100).toLocaleString([],{style:'currency',currency:'USD'}),date=s=>new Date(s+'T12:00:00').toLocaleDateString([],{month:'short',day:'numeric',year:'numeric'});
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 function openWeek(day){
  const week=W.week(read(),window.BubbleTasksCloud?.getUserId(),day,personal()),dialog=el('dialog','work-pay-dialog');dialog.setAttribute('aria-labelledby','workPayHeading');const heading=el('h2','','Workweek Estimate');heading.id='workPayHeading';
  dialog.append(heading,el('p','',date(week.week)+' – '+date(week.end)),el('p','work-pay-help','Payday '+date(week.payDate)+' · Actual hours replace scheduled Details hours for each date.'));
  const table=el('table'),head=el('tr');for(const label of ['Day','Hours','Source'])head.append(el('th','',label));const thead=el('thead');thead.append(head);table.append(thead);const body=el('tbody');
  for(const day of week.days){const row=el('tr');row.append(el('td','',new Date(day.date+'T12:00:00').toLocaleDateString([],{weekday:'short',month:'short',day:'numeric'})),el('td','',C.hhmm(day.minutes)),el('td',day.source==='Scheduled'?'work-pay-help':'',day.source==='Scheduled'&&!day.scheduled?'No shift':day.source));body.append(row);}table.append(body);dialog.append(table);
  for(const [label,value]of [['Total hours',C.hhmm(week.minutes)+' ('+(week.minutes/60).toFixed(2)+' hours)'],['Hourly rate',money(week.rate*100)],['Gross pay',money(week.totals.gross)],['Estimated tax ('+week.tax+'%)',money(week.totals.tax)],['Estimated take-home',money(week.totals.net)]]){const row=el('p','work-pay-total');row.append(el('span','',label),el('strong','',value));dialog.append(row);}
  dialog.append(el('p','work-pay-help','Includes '+C.hhmm(week.actualMinutes)+' actual hours and '+C.hhmm(week.scheduledMinutes)+' scheduled hours. Estimate before product deductions or other withholding. The calculator remains separate for hypotheticals.'));
  const close=el('button','','Close');close.type='button';close.addEventListener('click',()=>dialog.close());dialog.append(close);dialog.addEventListener('close',()=>dialog.remove());dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();}});document.body.append(dialog);dialog.showModal();
 }
 window.BubbleTasksWorkPay={openWeek};
 function paint(){scheduled=0;if(!board.classList.contains('calendar')||['logs','weekly'].includes(board.dataset.calendarMode))return;const raw=read(),saved=C.normalize(raw.calculators);
  for(const bubble of board.querySelectorAll('.calendar-event,.google-calendar-event')){
   const title=bubble.querySelector('.calendar-event-title,strong')?.textContent||'',day=bubble.closest('[data-date]')?.dataset.date,payday=/^pay\s*day\b/i.test(title.trim()),automatic=payday?W.forPayDate(raw,window.BubbleTasksCloud?.getUserId(),day,personal()):null,manual=payday?saved.paychecks.find(e=>e.payDate===day):null,match=automatic||manual;let badge=bubble.querySelector('.calendar-pay-estimate');
   if(!match){badge?.remove();continue;}
   if(!badge){badge=el('button','calendar-pay-estimate');badge.type='button';badge.addEventListener('click',()=>{if(badge.dataset.workWeek)openWeek(badge.dataset.workWeek);else window.BubbleTasksCalculators.openEstimate(badge.dataset.estimateId);});bubble.append(badge);}
   badge.dataset.workWeek=automatic?.week||'';badge.dataset.estimateId=manual?.id||'';const value=money(match.totals.net),text='Estimated pay: '+value;if(badge.textContent!==text)badge.textContent=text;badge.setAttribute('aria-label','Open paycheck estimate for week '+match.week+': '+value);badge.title=automatic?'Actual hours plus remaining scheduled Details shifts':'Saved calculator estimate';
  }
 }
 const schedule=()=>{if(!scheduled)scheduled=requestAnimationFrame(paint);};new MutationObserver(schedule).observe(board,{childList:true,subtree:true});for(const event of ['bubbletasks-paychecks-updated','bubbletasks-backup-import','bubbletasks-account-changed','bubbletasks-calendar-updated'])window.addEventListener(event,schedule);paint();
});

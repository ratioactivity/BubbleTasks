/* Rule-based Feed and explicitly reviewed tracker catch-up. All data stays in the existing save. */
(() => {
  const M=window.BubbleTasksDailyModel,C=window.BubbleTasksCompanionModel,SAVE='bubbletasks_plain_v1';
  const read=()=>{try{return JSON.parse(localStorage.getItem(SAVE))||{};}catch{return {};}};
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  const button=(text,action)=>{const n=el('button','',text);n.type='button';n.addEventListener('click',action);return n;};
  const field=(label,input)=>{const n=el('label','companion-field',label);n.append(input);return n;};
  const input=(type,label,value='')=>{const n=el('input');n.type=type;n.setAttribute('aria-label',label);n.value=value;return n;};
  const allowed=()=>window.BubbleTasksPersonal?.isEnabled()===true&&(!window.BubbleTasksWorkspace||window.BubbleTasksWorkspace.canOpen('daily'));
  const owner=()=>window.BubbleTasksCloud?.getUserId()||'guest';
  const dialogs=new Set();
  function modal(title){const dialog=el('dialog','companion-dialog'),h=el('h2','',title);h.id='companion-title-'+crypto.randomUUID();dialog.setAttribute('aria-labelledby',h.id);dialog.append(h);document.body.append(dialog);dialogs.add(dialog);dialog.addEventListener('close',()=>{dialogs.delete(dialog);dialog.remove();});return dialog;}
  window.addEventListener('bubbletasks-account-changed',()=>{for(const dialog of dialogs)dialog.close();});
  function renderFeed(container,data,personal){
    const date=M.dateKey(new Date()),key='bubbletasks_feed_dismissed_v1:'+owner();let dismissed=[];try{dismissed=JSON.parse(localStorage.getItem(key))||[];if(!Array.isArray(dismissed))dismissed=[];}catch{}
    const messages=C.messages(data,personal),visible=messages.filter(m=>!dismissed.includes(m.id));container.replaceChildren(el('h2','','Feed'));
    for(const m of visible.slice(0,5)){
      const card=el('article','companion-message');card.append(el('h3','',m.title),el('p','',m.body));
      const actions=el('div','companion-actions');
      if(m.tasks)actions.append(button('See tasks',()=>{const d=modal(m.title);for(const t of m.tasks){const row=el('p','companion-task');row.append(el('strong','',t.title),el('small','',t.dueDate));d.append(row);}d.append(button('Close',()=>d.close()));d.showModal();}));
      if(m.date)actions.append(button(m.catchup?'Catch up':'Open tracker',()=>{if(!allowed())return;const api=window.BubbleTasksDaily;if(api?.openDate(m.date)&&m.catchup)api.openCatchUp();}));
      const dismiss=button('×',()=>{dismissed=[...dismissed.filter(id=>id.startsWith(date+':')),m.id];try{localStorage.setItem(key,JSON.stringify(dismissed));}catch{}renderFeed(container,data,personal);});dismiss.setAttribute('aria-label','Dismiss '+m.title);actions.append(dismiss);card.append(actions);container.append(card);
    }
    if(!visible.length)container.append(el('p','companion-muted','You’re all caught up with these updates.'));
    if(messages.some(m=>dismissed.includes(m.id)))container.append(button('Show dismissed updates',()=>{try{localStorage.removeItem(key);}catch{}renderFeed(container,data,personal);}));
  }
  function openCatchUp({date,tracker,getDay,commit}){
    if(!allowed()||!M.validDate(date))return;
    const openingOwner=owner(),dialog=modal('Copy a daily log'),form=el('form','companion-form'),error=el('p','day-error');error.setAttribute('role','alert');dialog.classList.add('companion-copy');dialog.append(form);
    form.append(el('p','day-help','Copy every daily tracker field into '+date+', including health entries, work hours, and notes. Times move to this date. Inventory is separate. The copied day is marked incomplete / approximate until you uncheck it.'));
    const source=el('select');source.setAttribute('aria-label','Copy from date');
    source.add(new Option('Choose a saved day…',''));
    for(const key of Object.keys(tracker.days).filter(key=>key!==date&&key<date).sort().reverse())source.add(new Option(key+(tracker.days[key].music.title?' · '+tracker.days[key].music.title:''),key));
    for(const key of Object.keys(tracker.days).filter(key=>key>date).sort())source.add(new Option(key+(tracker.days[key].music.title?' · '+tracker.days[key].music.title:''),key));
    source.required=true;form.append(field('Copy from',source),error);
    const actions=el('div','companion-footer-actions'),copy=button('Copy day',()=>{
      error.textContent='';if(!allowed()||owner()!==openingOwner){dialog.close();return;}if(!form.reportValidity())return;
      const fresh=read().dailyTracker?.days?.[source.value];if(!fresh){error.textContent='That saved day is no longer available.';return;}
      const current=M.day(getDay()),hasEntries=current.updatedAt||current.notes||current.music.title||current.music.artists.length||current.sleep.bed||current.sleep.wake||current.work.minutes!==null||current.cycle.menstruating!==null||current.cycle.note||['mood','pain','symptoms','reproduction','activities','focus','watching','meals','learned'].some(key=>current[key].length);
      if(hasEntries&&!confirm('Replace the daily log for '+date+' with a copy of '+source.value+'?'))return;
      try{if(commit(C.copyDay(fresh,source.value,date))!==false)dialog.close();else error.textContent='Could not save the copied day. Please try again.';}catch(e){error.textContent=e.message;}
    });copy.classList.add('companion-primary');actions.append(copy,button('Close',()=>dialog.close()));dialog.append(actions);form.addEventListener('submit',e=>{e.preventDefault();copy.click();});
    if(source.options.length===1){copy.disabled=true;form.append(el('p','','There are no other saved days to copy yet.'));}
    dialog.showModal();source.focus();
  }
  window.BubbleTasksCompanion={renderFeed,openCatchUp};
})();

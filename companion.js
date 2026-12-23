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
  function openCatchUp({date,tracker,getDay,commit,savePreset,removePreset}){
    if(!allowed()||!M.validDate(date))return;
    const safeClose=()=>{if(appliedOnce||!Object.values(controls).some(n=>n.value.trim())||confirm('Close without applying this recollection?'))dialog.close();};
    const openingOwner=owner(),dialog=modal('Catch up · '+date),form=el('form','companion-form'),error=el('p','day-error');dialog.classList.add('companion-catchup');error.setAttribute('role','alert');dialog.append(form);
    form.append(el('p','day-help','Start with what you remember. Preview each addition before saving. Existing entries stay; blank sections can be filled. Calendar entries and due dates are plans, so confirm they actually happened. Older tasks may not have a recorded completion date.'));
    const source=el('select');source.setAttribute('aria-label','Catch-up source');source.add(new Option('No copying · just recollection and suggestions',''));
    source.add(new Option('Quiet day at home · activities only','builtin-home'));source.add(new Option('Typical workday · activities only','builtin-work'));
    const saved=C.presets(tracker.catchUpPresets);for(const p of saved)source.add(new Option('Preset: '+p.name,'preset:'+p.id));
    const dates=Object.keys(tracker.days).filter(d=>d!==date).sort((a,b)=>Math.abs(new Date(a+'T12:00:00')-new Date(date+'T12:00:00'))-Math.abs(new Date(b+'T12:00:00')-new Date(date+'T12:00:00'))).slice(0,30);
    for(const d of dates)source.add(new Option('Copy selected fields from '+d,'day:'+d));
    form.append(field('Start from',source));
    const quick=el('details','companion-recollection');quick.open=true;quick.append(el('summary','','What do you remember?'));
    const controls={};for(const f of ['mood','pain']){const n=input('number','Recalled '+f);n.min='1';n.max='10';n.step='1';controls[f]=n;quick.append(field(f==='mood'?'General mood (1–10, optional)':'General pain (1–10, optional)',n));}
    for(const [f,label]of [['activities','Activities (comma separated)'],['meals','Meals you remember'],['notes','A brief recollection']]){const n=el('textarea');n.rows=2;n.maxLength=f==='notes'?2000:1000;n.setAttribute('aria-label',label);controls[f]=n;quick.append(field(label,n));}form.append(quick);
    const preview=el('section','companion-preview'),status=el('p');status.setAttribute('role','status');let rows=[],checks=[],reviewSignature='',appliedOnce=false;
    const signature=()=>JSON.stringify([source.value,...Object.values(controls).map(n=>n.value)]);
    const applyButton=button('Apply selected additions',()=>{
      error.textContent='';if(!allowed()||owner()!==openingOwner){dialog.close();return;}if(reviewSignature!==signature()){error.textContent='Your choices changed. Preview them again before applying.';return;}
      const chosen=checks.filter(c=>c.input.checked).map(c=>c.id);if(!chosen.length){error.textContent='Choose at least one addition.';return;}
      try{const result=C.apply(getDay(),rows,chosen);if(!result.applied.length){status.textContent='Nothing changed. These sections already contain entries.';return;}if(commit(result.day)===false){error.textContent='Could not save. Your choices are still here; try again.';return;}appliedOnce=true;status.textContent=result.applied.length+' additions saved'+(result.skipped.length?' · '+result.skipped.length+' already-filled or duplicate suggestions skipped.':'.');applyButton.disabled=true;preview.querySelectorAll('input').forEach(n=>n.disabled=true);}catch(e){error.textContent=e.message;}
    });applyButton.disabled=true;
    const build=()=>{
      error.textContent='';if(!form.reportValidity())return;let value=null,label='';const v=source.value;
      if(v==='builtin-home'){value={activities:['Stayed Home']};label='Quiet day at home preset';}
      else if(v==='builtin-work'){value={activities:['Worked']};label='Typical workday preset';}
      else if(v.startsWith('preset:')){const p=saved.find(p=>p.id===v.slice(7));value=p?.values;label=p?.name||'Preset';}
      else if(v.startsWith('day:')){label=v.slice(4);value=tracker.days[label];}
      rows=C.suggestions({date,data:read(),userId:window.BubbleTasksCloud?.getUserId(),source:value,sourceLabel:label,remembered:Object.fromEntries(Object.entries(controls).map(([key,n])=>[key,n.value]))});
      preview.replaceChildren(el('h3','','Preview additions'));checks=[];const current=getDay();
      for(const row of rows){const box=el('div','companion-suggestion'),check=input('checkbox',row.label);check.checked=row.checked;
        const blocked=!['activities','notes'].includes(row.field)&&(row.field==='music'?!!(current.music.title.trim()||current.music.artists.length||current.music.genres?.length):row.field==='sleep'?!!(current.sleep.bed||current.sleep.wake):current[row.field].length>0);
        check.disabled=blocked;if(blocked)check.checked=false;checks.push({id:row.id,input:check});box.append(field(row.label,check),el('small','', (row.estimated?'Estimated · ':'Retrospective · ')+row.origin+(blocked?' · already filled; will be preserved':'')));preview.append(box);
      }
      if(!rows.length)preview.append(el('p','','No suggestions yet. Add a recollection or choose a source above.'));
      preview.append(el('p','day-help','Copied fields start unchecked, including sleep, mood, and pain. Symptoms, reproductive details, and Inventory are never copied. Estimates will be labeled in Anything Else and the summary sent to Notion.'));
      reviewSignature=signature();applyButton.disabled=!rows.length;status.textContent='';
    };
    form.append(preview);
    const footer=el('footer','companion-footer'),actions=el('div','companion-footer-actions');actions.setAttribute('role','group');actions.setAttribute('aria-label','Catch-up actions');applyButton.classList.add('companion-primary');actions.append(button('Preview additions',build),applyButton,button('Close',safeClose));footer.append(error,status,actions);dialog.append(footer);
    form.addEventListener('input',()=>{applyButton.disabled=true;status.textContent='Preview your updated choices before applying.';});
    // Preview checkboxes change selection, not the proposed data.
    preview.addEventListener('input',e=>e.stopPropagation());
    source.addEventListener('change',()=>{applyButton.disabled=true;});
    const presetsBox=el('details','companion-presets');presetsBox.append(el('summary','','Reusable presets'));
    const presetName=input('text','Preset name');presetName.maxLength=80;presetName.placeholder='My quiet day';presetsBox.append(field('Name a preset from this day',presetName),el('p','day-help','Choose exactly which filled sections to keep. No symptoms, reproductive details, Inventory, or free-form notes are included.'));
    const presetChecks=[];const today=getDay();for(const f of C.fields){const present=f==='music'?!!today.music.title.trim():f==='sleep'?!!(today.sleep.bed||today.sleep.wake):today[f].length>0;if(!present)continue;const n=input('checkbox','Include '+C.labels[f]);presetChecks.push({field:f,input:n});presetsBox.append(field(C.labels[f],n));}
    presetsBox.append(button('Save preset',()=>{if(!allowed()||owner()!==openingOwner)return;const name=presetName.value.trim(),picked=presetChecks.filter(c=>c.input.checked);if(!name||!picked.length){error.textContent='Name the preset and select at least one section.';return;}const d=getDay(),preset={id:crypto.randomUUID(),name,values:Object.fromEntries(picked.map(c=>[c.field,d[c.field]]))};try{if(savePreset(preset)!==false){saved.push(preset);source.add(new Option('Preset: '+name,'preset:'+preset.id));presetName.value='';error.textContent='';status.textContent='Preset saved to your account.';}}catch(e){error.textContent=e.message;}}));
    for(const p of saved){const row=el('div','companion-actions');row.append(el('span','',p.name),button('Remove preset',()=>{if(owner()!==openingOwner||!allowed())return;if(removePreset(p.id)!==false){row.remove();const option=[...source.options].find(o=>o.value==='preset:'+p.id);option?.remove();applyButton.disabled=true;}}));presetsBox.append(row);}
    form.append(presetsBox);form.addEventListener('submit',e=>{e.preventDefault();build();});
    dialog.addEventListener('cancel',e=>{if(!appliedOnce&&Object.values(controls).some(n=>n.value.trim())&&!confirm('Close without applying this recollection?'))e.preventDefault();});
    dialog.showModal();source.focus();build();
  }
  window.BubbleTasksCompanion={renderFeed,openCatchUp};
})();

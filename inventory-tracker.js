/* Inventory stays inside the private, account-synced daily tracker document. */
(() => {
  const M=window.BubbleTasksDailyModel;
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  const button=(text,click,label)=>{const n=el('button','',text);n.type='button';if(label)n.setAttribute('aria-label',label);n.addEventListener('click',click);return n;};
  const field=(label,node)=>{const n=el('label','day-field',label);(node.matches('input,textarea,select')?node:node.querySelector('input,textarea,select')).setAttribute('aria-label',label);n.append(node);return n;};
  const input=(type,value='')=>{const n=el('input');n.type=type;n.value=value;return n;};
  const area=value=>{const n=el('textarea');n.rows=3;n.maxLength=2000;n.value=value||'';return n;};
  const select=(options,value)=>{const n=el('select');options.forEach(([v,t])=>n.add(new Option(t,v)));n.value=value??'';return n;};
  const stamp=s=>new Date(s).toLocaleString([],{dateStyle:'medium',timeStyle:'short'});
  const local=s=>{const d=new Date(s);return M.dateKey(d)+'T'+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');};
  const key=e=>M.inventoryKey(e.type,e.brand,e.flavor);
  const ordered=(data,type)=>data.entries.filter(e=>!type||e.type===type).sort((a,b)=>Date.parse(a.opened)-Date.parse(b.opened));
  const duration=ms=>{const minutes=Math.round(ms/60000),days=Math.floor(minutes/1440),hours=Math.floor(minutes%1440/60);return [days?days+'d':'',hours?hours+'h':'',minutes%60?minutes%60+'m':''].filter(Boolean).join(' ')||'0m';};
  function widget({get,save,selected,openDialog,render}){
    const data=()=>M.inventory(get()),catalog=e=>data().catalog.find(c=>key(c)===key(e));
    const commit=change=>save(change);
    function completion(form,entry){
      const box=el('fieldset','inventory-completion');box.append(el('legend','',entry.type+' · '+entry.brand+' · '+entry.flavor));
      if(entry.productNote)box.append(el('p','day-help',entry.productNote));
      const remaining=input('number',entry.remaining??'');remaining.min='0';remaining.max=String(entry.starting??100);remaining.step='any';remaining.required=true;
      const note=area(entry.note),item=catalog(entry),rating=select([['','Not rated'],...Array.from({length:10},(_,i)=>[String(i+1),String(i+1)+' / 10'])],item?.rating),review=area(item?.review),favorite=input('checkbox'),banned=input('checkbox');favorite.checked=item?.favorite||false;banned.checked=item?.banned||false;
      favorite.addEventListener('change',()=>{if(favorite.checked)banned.checked=false;});banned.addEventListener('change',()=>{if(banned.checked)favorite.checked=false;});
      box.append(field('Product remaining (%)',remaining));
      if(item?.rating)box.append(el('p','day-stat','Saved rating: '+item.rating+' / 10'),el('p','day-help','Your rating is remembered. You can change it in product history.'));
      else box.append(field('Rating (optional)',rating));
      box.append(field('What I liked / disliked',review),field('Favorite',favorite),field('Banned flavor',banned),field('Miscellaneous product notes',note));form.append(box);
      return target=>{const old=target.entries.find(e=>e.id===entry.id);old.remaining=Number(remaining.value);old.note=note.value.trim();const c={type:entry.type,brand:entry.brand,flavor:entry.flavor,rating:item?.rating||Number(rating.value)||null,review:review.value.trim(),favorite:favorite.checked,banned:banned.checked};target.catalog=target.catalog.filter(e=>key(e)!==key(entry));target.catalog.push(c);};
    }
    // Prefix completion works for multiword values and does not replace text while typing.
    function complete(node,values){
      const box=el('div','inventory-complete'),suggestion=button('',()=>accept());box.append(node,suggestion);suggestion.className='day-suggestion';let match='';
      const update=()=>{const prefix=node.value.trim().toLowerCase();match=prefix?values().find(v=>v.toLowerCase().startsWith(prefix)&&v.toLowerCase()!==prefix)||'':'';suggestion.hidden=!match;suggestion.textContent=match?'Complete '+match+' ↹':'';};
      const accept=()=>{node.value=match;node.dispatchEvent(new Event('input',{bubbles:true}));node.dispatchEvent(new Event('change',{bubbles:true}));node.focus();};node.addEventListener('input',update);node.addEventListener('keydown',e=>{if(e.key==='Tab'&&match&&!e.shiftKey){e.preventDefault();accept();}});update();return box;
    }
    function openProduct(entry){
      openDialog(entry?'Edit inventory product':'Open a new product',(form,error)=>{
        const opened=input('datetime-local',entry?local(entry.opened):selected+'T'+local(new Date().toISOString()).slice(11));opened.required=true;
        const type=select([['W','W'],['N','N']],entry?.type||'W');type.disabled=!!entry;
        const brand=input('text',entry?.brand||''),flavor=input('text',entry?.flavor||''),productNote=area(entry?.productNote),grams=input('number',entry?.grams??''),concentration=input('number',entry?.concentration??'');
        brand.required=flavor.required=true;brand.maxLength=flavor.maxLength=100;grams.min='0';grams.max='100000';grams.step='any';concentration.min='0';concentration.max='100';concentration.step='any';
        const starting=input('number',entry?.starting??100);starting.min='0';starting.max='100';starting.step='any';starting.required=true;let resumedFrom=entry?.resumedFrom||'';
        const hadBrand=input('checkbox'),hadFlavor=input('checkbox');hadBrand.checked=entry?.hadBrand||false;hadFlavor.checked=entry?.hadFlavor||false;
        const matches=()=>data().entries.filter(e=>e.type===type.value&&e.id!==entry?.id),names=name=>[...new Map(matches().map(e=>e[name]).filter(Boolean).map(v=>[v.toLowerCase(),v])).values()];
        let brandManual=false,flavorManual=false;hadBrand.addEventListener('change',()=>brandManual=true);hadFlavor.addEventListener('change',()=>flavorManual=true);
        const known=el('p','day-help');
        function recall(){const entries=matches(),b=brand.value.trim().toLowerCase(),f=flavor.value.trim().toLowerCase();if(!brandManual)hadBrand.checked=entries.some(e=>e.brand.toLowerCase()===b);if(!flavorManual)hadFlavor.checked=entries.some(e=>e.flavor.toLowerCase()===f);const c=data().catalog.find(e=>key(e)===M.inventoryKey(type.value,brand.value,flavor.value));known.textContent=c?.banned?'☠️ This brand/flavor is on your banned list.':c?.favorite?'⭐ This brand/flavor is a favorite.':c?.rating?'Saved rating: '+c.rating+' / 10':'';}
        [brand,flavor].forEach(n=>n.addEventListener('input',recall));
        const priorBox=el('div'),priorHelp=el('p','day-help');let finish=null,previous=null;
        function updatePrior(){priorBox.replaceChildren();finish=null;previous=entry?null:ordered(data(),type.value).at(-1);if(previous){priorBox.append(el('h3','','Finish previous '+type.value+' product'),priorHelp);priorHelp.textContent='Finished at the new opening time. Other product types are unaffected.';finish=completion(priorBox,previous);}else if(!entry)priorBox.append(el('p','day-help','First '+type.value+' product: nothing to finish yet.'));recall();}
        const resume=select([['','New product (100%)']],'');
        function refreshResume(){resume.replaceChildren(new Option('New product (100%)',''));const all=ordered(data(),type.value),used=new Set(data().entries.map(e=>e.resumedFrom));all.slice(0,-1).reverse().filter(e=>e.remaining>0&&!used.has(e.id)).forEach(e=>resume.add(new Option(e.brand+' · '+e.flavor+' · '+e.remaining+'% left · '+stamp(e.opened),e.id)));resume.value='';}
        resume.addEventListener('change',()=>{const source=data().entries.find(e=>e.id===resume.value);resumedFrom=source?.id||'';starting.value=source?.remaining??100;if(source){brand.value=source.brand;flavor.value=source.flavor;productNote.value=source.productNote;grams.value=source.grams??'';concentration.value=source.concentration??'';brandManual=flavorManual=false;recall();}});
        type.addEventListener('change',()=>{brandManual=flavorManual=false;resumedFrom='';starting.value=100;refreshResume();updatePrior();});
        if(!entry){refreshResume();form.append(field('Resume an unfinished product (optional)',resume));}
        form.append(field('Date and time opened',opened),field('Type of product',type),field('Brand',complete(brand,()=>names('brand'))),field('Flavor',complete(flavor,()=>names('flavor'))),field('Product notes',complete(productNote,()=>names('productNote'))),field('Starting amount (%)',starting),field('Full product size in grams (optional)',grams),field('Concentration % (optional)',concentration),field('Had this brand before?',hadBrand),field('Had this flavor before?',hadFlavor),known,priorBox);updatePrior();
        return {submit:()=>{
          if(!M.localTime(opened.value)){error.textContent='Choose a valid opening date and time.';return false;}
          const at=new Date(opened.value).toISOString(),others=ordered(data(),type.value).filter(e=>e.id!==entry?.id),old=entry?ordered(data(),type.value):null,index=entry?old.findIndex(e=>e.id===entry.id):-1;
          if(entry?(index>0&&at<=old[index-1].opened||index<old.length-1&&at>=old[index+1].opened):(others.length&&at<=others.at(-1).opened)){error.textContent=entry?'Keep the opening time between the previous and next product of this type.':'The new opening must be after your latest '+type.value+' product. Use History to correct an older entry.';return false;}
          if(entry?.remaining!==null&&entry?.remaining!==undefined&&entry.remaining>Number(starting.value)){error.textContent='Starting amount cannot be less than the recorded remaining amount.';return false;}
          const next={...entry,starting:Number(starting.value),resumedFrom,id:entry?.id||crypto.randomUUID(),type:type.value,opened:at,brand:brand.value.trim(),flavor:flavor.value.trim(),productNote:productNote.value.trim(),grams:grams.value===''?null:Number(grams.value),concentration:concentration.value===''?null:Number(concentration.value),hadBrand:hadBrand.checked,hadFlavor:hadFlavor.checked,remaining:entry?.remaining??null,note:entry?.note||''};
          if(!next.brand||!next.flavor){error.textContent='Enter a brand and flavor.';return false;}
          if(!commit(target=>{if(finish)finish(target);target.entries=target.entries.filter(e=>e.id!==next.id);target.entries.push(next);})){error.textContent='Could not save. Your previous product has not been changed.';return false;}
        }};
      });
    }
    function reviewProduct(entry){
      openDialog('Product review · '+entry.brand+' · '+entry.flavor,(form)=>{
        const update=completion(form,entry),c=catalog(entry);
        // History allows revising a previously saved rating without requiring it for each repeat.
        let score;if(c?.rating){score=select([['','Not rated'],...Array.from({length:10},(_,i)=>[String(i+1),String(i+1)+' / 10'])],c.rating);form.append(field('Change saved rating',score));}
        return {submit:()=>commit(target=>{update(target);if(score)target.catalog.find(e=>key(e)===key(entry)).rating=Number(score.value)||null;})};
      });
    }
    function browse(mode){
      openDialog(mode==='history'?'Inventory history':mode==='favorite'?'Favorite flavors':'Banned flavors',form=>{
        const list=el('div','inventory-history');
        if(mode==='history'){
          const search=input('search');search.placeholder='Search brand or flavor';form.append(field('Search inventory history',search));
          const draw=()=>{list.replaceChildren();ordered(data()).reverse().filter(e=>(e.type+' '+e.brand+' '+e.flavor).toLowerCase().includes(search.value.toLowerCase())).forEach(e=>{const next=ordered(data(),e.type).find(v=>v.opened>e.opened),c=catalog(e),row=el('article','inventory-history-item');row.append(el('strong','',e.type+' · '+e.brand+' · '+e.flavor),el('p','','Opened '+stamp(e.opened)),el('p','',next?'Finished '+stamp(next.opened)+' · '+duration(Date.parse(next.opened)-Date.parse(e.opened)):'Currently open'));
            if(e.grams!==null||e.concentration!==null)row.append(el('p','',[e.grams!==null?e.grams+' g':'',e.concentration!==null?e.concentration+'%':''].filter(Boolean).join(' · ')));
            row.append(el('p','','Starting amount: '+e.starting+'%'));if(e.productNote)row.append(el('p','',e.productNote));if(e.remaining!==null)row.append(el('p','','Remaining: '+e.remaining+'%'));if(c?.rating)row.append(el('p','','Rating: '+c.rating+' / 10'));if(c?.review)row.append(el('p','',c.review));if(e.note)row.append(el('p','',e.note));row.append(button('Edit product',()=>openProduct(e)),button('Edit completion / review',()=>reviewProduct(e)));list.append(row);});if(!list.children.length)list.append(el('p','','No matching products.'));};search.addEventListener('input',draw);draw();
        }else{
          const draw=()=>{list.replaceChildren();data().catalog.filter(c=>c[mode==='favorite'?'favorite':'banned']).forEach(c=>{const row=el('article','inventory-history-item');row.append(el('strong','',c.type+' · '+c.brand+' · '+c.flavor),el('p','',c.rating?c.rating+' / 10':''),el('p','',c.review),button('Remove from '+(mode==='favorite'?'favorites':'bans'),()=>{if(commit(target=>{target.catalog.find(e=>key(e)===key(c))[mode==='favorite'?'favorite':'banned']=false;}))draw();}));list.append(row);});if(!list.children.length)list.append(el('p','','Nothing here yet.'));};draw();
        }
        form.append(list);return {};
      });
    }
    const box=el('section','day-widget inventory-widget');box.append(el('h3','','Inventory'));
    const tools=el('div','inventory-tools');tools.append(button('⭐',()=>browse('favorite'),'View favorite flavors'),button('☠️',()=>browse('banned'),'View banned flavors'),button('◷',()=>openDialog('Time between products',form=>{for(const type of ['W','N']){const s=M.inventoryIntervals(data(),type);form.append(el('h3','',type),el('p','day-stat',s.average===null?'Not enough size information yet':duration(s.average)+' per 1g'),el('p','day-help',s.measuredCount+' size-adjusted interval(s) · grams used are based on starting minus remaining amount.'+(s.assumedCount?' '+s.assumedCount+' W size(s) assumed 1g.':'')+(s.excludedCount?' '+s.excludedCount+' interval(s) without usable consumed grams excluded.':'')),el('p','day-help',s.rawAverage===null?'Not enough history yet':'Between openings: '+duration(s.rawAverage)+' on average ('+s.count+' completed intervals).'));}return {};}),'View average product intervals'));box.append(tools);
    for(const [type,heart] of [['W','💚'],['N','💙']]){
      const entry=ordered(data(),type).at(-1),row=el('div','inventory-current');
      if(entry){const date=new Date(entry.opened).toLocaleDateString([],{month:'short',day:'numeric',year:'numeric'});row.append(button(heart+' '+date,()=>openProduct(entry),'View '+heart+' product details'));}
      else row.append(el('span','day-help',heart+' —'));
      box.append(row);
    }
    const actions=el('div','day-actions');actions.append(button('+ Open product',()=>openProduct()),button('History',()=>browse('history')));box.append(actions);return box;
  }
  window.BubbleTasksInventory={widget};
})();

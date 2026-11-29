/* Direct navigation adapts the existing views without replacing their saved data. */
window.addEventListener('DOMContentLoaded',()=>{
  const layout=document.getElementById('layoutToggleButton'),day=document.getElementById('dayToggleButton'),notes=document.getElementById('notesToggleButton'),toolbar=document.querySelector('.toolbar'),board=document.getElementById('boardContainer');
  const nav=document.createElement('nav');nav.className='page-navigation';nav.setAttribute('aria-label','BubbleTasks pages');toolbar.before(nav);
  const PAGE='bubbletasks_active_page_v1';
  const readLayout=()=>{try{return JSON.parse(sessionStorage.getItem('bubbletasks_task_view_v1'))?.layout||JSON.parse(localStorage.getItem('bubbletasks_plain_v1'))?.layout||'columns';}catch{return 'columns';}};
  const active=()=>window.BubbleTasksCalculators.isActive()?'calculators':window.BubbleTasksQuickLinks.isActive()?'quicklinks':window.BubbleTasksWatchlist.isActive()?'watchlist':window.BubbleTasksDetails.isActive()?'details':window.BubbleTasksSchedule.isActive()?'schedule':window.BubbleTasksBookmarks.isActive()?'bookmarks':day.getAttribute('aria-pressed')==='true'?'daily':notes.getAttribute('aria-pressed')==='true'?'notes':readLayout();
  const views=[['day','Calendar'],['schedule','Schedule'],['daily','Tracker'],['columns','Columns'],['tabs','Tabbed'],['notes','Notes'],['watchlist','Watchlist'],['bookmarks','Bubblemarks'],['quicklinks','Quick Links'],['details','Details'],['calculators','Calculators']];
  const groups=[['planner','Planner',['day','schedule','daily']],['tasks','Tasks',['columns','tabs']],['library','Library',['notes','watchlist','bookmarks','quicklinks']],['work','Work',['details']],['tools','Tools',['calculators']]];
  const LAST='bubbletasks_navigation_groups_v1';let last;try{last=JSON.parse(sessionStorage.getItem(LAST))||{};}catch{last={};}
  const primary=document.createElement('div');primary.className='page-navigation-groups';primary.setAttribute('role','group');primary.setAttribute('aria-label','Page groups');nav.append(primary);
  const secondary=document.createElement('div');secondary.className='page-navigation-pages';nav.append(secondary);
  const buttons=new Map(),groupButtons=new Map(),pageRows=new Map();
  function paint(){const current=active(),group=groups.find(g=>g[2].includes(current))?.[0]||'planner';sessionStorage.setItem(PAGE,current);last[group]=current;sessionStorage.setItem(LAST,JSON.stringify(last));buttons.forEach((button,key)=>{button.setAttribute('aria-pressed',String(key===current));if(key===current)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');});groupButtons.forEach((button,key)=>{button.setAttribute('aria-pressed',String(key===group));pageRows.get(key).hidden=key!==group;});for(const [container,item]of [[primary,groupButtons.get(group)],[pageRows.get(group),buttons.get(current)]]){if(!item)continue;const box=container.getBoundingClientRect(),target=item.getBoundingClientRect();if(target.right>box.right)container.scrollLeft+=target.right-box.right;else if(target.left<box.left)container.scrollLeft-=box.left-target.left;}}
  function navigate(target){
    if(window.BubbleTasksWorkspace&&!window.BubbleTasksWorkspace.canOpen(target))return;
    if(active()===target)return;
    if(!window.BubbleTasksCalculators.hide())return;
    if(!window.BubbleTasksQuickLinks.hide())return;
    if(!window.BubbleTasksWatchlist.hide())return;
    if(!window.BubbleTasksDetails.hide())return;
    if(!window.BubbleTasksSchedule.hide())return;
    if(day.getAttribute('aria-pressed')==='true'){day.click();if(day.getAttribute('aria-pressed')==='true'){paint();return;}}
    if(notes.getAttribute('aria-pressed')==='true')notes.click();
    window.BubbleTasksBookmarks.hide();
    if(target==='calculators')window.BubbleTasksCalculators.show();
    else if(target==='quicklinks')window.BubbleTasksQuickLinks.show();
    else if(target==='watchlist')window.BubbleTasksWatchlist.show();
    else if(target==='details')window.BubbleTasksDetails.show();
    else if(target==='schedule')window.BubbleTasksSchedule.show();
    else if(target==='bookmarks')window.BubbleTasksBookmarks.show();
    else if(target==='daily')day.click();
    else if(target==='notes')notes.click();
    else{
      layout.dataset.directNavigation='true';
      try{for(let n=0;n<3&&readLayout()!==target;n++)layout.click();}
      finally{delete layout.dataset.directNavigation;}
    }
    if(target==='day')window.BubbleTasksCalendar?.refresh();
    paint();
  }
  groups.forEach(([id,label,pages])=>{const group=document.createElement('button');group.type='button';group.textContent=label;group.dataset.group=id;group.addEventListener('click',()=>{const target=pages.includes(last[id])&&(!window.BubbleTasksWorkspace||window.BubbleTasksWorkspace.canOpen(last[id]))?last[id]:pages.find(key=>!window.BubbleTasksWorkspace||window.BubbleTasksWorkspace.canOpen(key));if(target)navigate(target);});primary.append(group);groupButtons.set(id,group);const row=document.createElement('div');row.className='page-navigation-row';row.setAttribute('role','group');row.setAttribute('aria-label',label+' pages');row.hidden=true;secondary.append(row);pageRows.set(id,row);for(const key of pages){const label=views.find(v=>v[0]===key)[1],button=document.createElement('button');button.type='button';button.textContent=label;button.dataset.page=key;button.hidden=window.BubbleTasksWorkspace?!window.BubbleTasksWorkspace.canOpen(key):false;button.addEventListener('click',()=>navigate(key));buttons.set(key,button);row.append(button);}});
  window.BubbleTasksNavigation={navigate};
  const home=document.createElement('a');home.className='page-navigation-home';home.textContent='Notion Home ↗';home.href='https://app.notion.com/p/Home-ff42302797964ca0aa31c9d81ab26979';home.hidden=window.BubbleTasksWorkspace?.isGuest()===true;home.target='_blank';home.rel='noopener noreferrer';home.setAttribute('aria-label','Notion Home (opens in a new tab)');toolbar.append(home);
  const observer=new MutationObserver(paint);observer.observe(layout,{childList:true});observer.observe(day,{attributes:true,attributeFilter:['aria-pressed']});observer.observe(notes,{attributes:true,attributeFilter:['aria-pressed']});observer.observe(board,{attributes:true,attributeFilter:['class']});
  const requested=sessionStorage.getItem(PAGE);
  if(views.some(([key])=>key===requested)&&(!window.BubbleTasksWorkspace||window.BubbleTasksWorkspace.canOpen(requested)))navigate(requested);
  else if(sessionStorage.getItem('bubbletasks_watchlist_view_v1')==='true')navigate('watchlist');
  else if(sessionStorage.getItem('bubbletasks_details_view_v1')==='true')navigate('details');
  else if(sessionStorage.getItem('bubbletasks_schedule_view_v1')==='true')navigate('schedule');
  paint();
});







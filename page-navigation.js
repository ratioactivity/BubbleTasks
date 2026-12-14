/* Direct navigation adapts the existing views without replacing their saved data. */
window.addEventListener('DOMContentLoaded',()=>{
  const layout=document.getElementById('layoutToggleButton'),day=document.getElementById('dayToggleButton'),notes=document.getElementById('notesToggleButton'),toolbar=document.querySelector('.toolbar'),board=document.getElementById('boardContainer');
  const nav=document.createElement('nav');nav.className='page-navigation';nav.setAttribute('aria-label','BubbleTasks pages');toolbar.before(nav);
  const PAGE='bubbletasks_active_page_v1';
  const readLayout=()=>{try{return JSON.parse(sessionStorage.getItem('bubbletasks_task_view_v1'))?.layout||JSON.parse(localStorage.getItem('bubbletasks_plain_v1'))?.layout||'columns';}catch{return 'columns';}};
  const active=()=>window.BubbleTasksCalculators.isActive()?'calculators':window.BubbleTasksQuickLinks.isActive()?'quicklinks':window.BubbleTasksWatchlist.isActive()?'watchlist':window.BubbleTasksDetails.isActive()?'details':window.BubbleTasksSchedule.isActive()?'schedule':window.BubbleTasksBookmarks.isActive()?'bookmarks':day.getAttribute('aria-pressed')==='true'?'daily':notes.getAttribute('aria-pressed')==='true'?'notes':readLayout();
  const views=[['day','Calendar'],['schedule','Schedule'],['daily','Tracker'],['columns','Columns'],['tabs','Tabbed'],['notes','Notes'],['watchlist','Watchlist'],['bookmarks','Bubblemarks'],['quicklinks','Quick Links'],['details','Details'],['calculators','Calculators']];
  const groups=[['planner','Planner',['day','daily']],['tasks','Tasks',['columns','tabs']],['library','Library',['notes','watchlist','bookmarks','quicklinks']],['work','Work',['details']],['tools','Tools',['calculators']]];
  const buttons=new Map(),pageRows=new Map();
  function paint(){const current=active();sessionStorage.setItem(PAGE,current);buttons.forEach((button,key)=>{button.setAttribute('aria-pressed',String(key===(current==='schedule'?'day':current)));if(key===(current==='schedule'?'day':current))button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');});pageRows.forEach(row=>row.hidden=![...row.querySelectorAll('[data-page]')].some(button=>!button.hidden));}
  function navigate(target){
    if(target==='day'&&sessionStorage.getItem('bubbletasks_calendar_content_v1')==='schedule')target='schedule';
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
  groups.forEach(([id,label,pages])=>{const row=document.createElement('div');row.className='page-navigation-category';row.dataset.group=id;row.setAttribute('role','group');row.setAttribute('aria-label',label+' pages');const caption=document.createElement('span');caption.className='page-navigation-label';caption.textContent=label;caption.setAttribute('aria-hidden','true');row.append(caption);const links=document.createElement('div');links.className='page-navigation-row';row.append(links);nav.append(row);pageRows.set(id,row);for(const key of pages){const label=views.find(v=>v[0]===key)[1],button=document.createElement('button');button.type='button';button.textContent=label;button.dataset.page=key;button.hidden=window.BubbleTasksWorkspace?!window.BubbleTasksWorkspace.canOpen(key):false;button.addEventListener('click',()=>{if(key==='notes'&&active()==='notes'){window.BubbleTasksNotes?.toggleAccess();return;}navigate(key);});buttons.set(key,button);links.append(button);}});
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







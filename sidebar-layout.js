/* Device-local layout experiment. Move existing controls so their behavior stays intact. */
window.addEventListener('DOMContentLoaded',()=>{
  const KEY='bubbletasks_sidebar_navigation_v1',root=document.documentElement;
  const header=document.querySelector('.controls'),nav=document.querySelector('.page-navigation'),toolbar=document.querySelector('.toolbar'),clock=document.getElementById('dateTimeCard'),oldLogo=document.querySelector('.floating-logo');
  if(!header||!nav||!toolbar||!clock||!oldLogo)return;
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
  const card=el('section','card sidebar-navigation'),heading=el('h2','','Pages'),extras=el('div','sidebar-navigation-extras');card.append(heading,extras);clock.after(card);
  const home=document.querySelector('.page-navigation-home'),bored=document.getElementById('openBoredButton'),warning=document.getElementById('compactSyncWarning');
  const movable=[nav,home,bored,toolbar,document.getElementById('cloudSyncPanel'),document.getElementById('googleCalendarPanel')].filter(Boolean),anchors=new Map();
  movable.forEach(node=>{const anchor=document.createComment('Original control position');node.before(anchor);anchors.set(node,anchor);});
  // Sync warnings remain visible even when the settings menu is closed.
  if(warning)header.append(warning);
  const logo=el('button','floating-logo');logo.type='button';logo.setAttribute('aria-label','Open settings');logo.title='Settings';logo.setAttribute('aria-haspopup','dialog');logo.setAttribute('aria-controls','appSettingsMenu');logo.setAttribute('aria-expanded','false');logo.append(...oldLogo.childNodes);oldLogo.replaceWith(logo);
  const dialog=el('dialog','app-settings-menu');dialog.id='appSettingsMenu';dialog.setAttribute('aria-labelledby','appSettingsHeading');
  const top=el('div','app-settings-heading'),title=el('h2','','Settings'),close=el('button','','×');title.id='appSettingsHeading';close.type='button';close.setAttribute('aria-label','Close settings');top.append(title,close);
  const label=el('label','app-layout-option'),toggle=el('input');toggle.type='checkbox';toggle.setAttribute('aria-label','Use sidebar navigation');label.append(toggle,el('span','','Use sidebar navigation'));
  const help=el('p','app-settings-help','Turn off to restore the original top-bar layout.'),feedback=el('p','app-settings-feedback'),utilities=el('div','app-settings-utilities');feedback.setAttribute('role','status');dialog.append(top,label,help,feedback,utilities);document.body.append(dialog);
  const enabled=()=>{try{return localStorage.getItem(KEY)!=='false';}catch{return true;}};
  function apply(){const on=enabled();toggle.checked=on;root.classList.toggle('sidebar-navigation-layout',on);card.hidden=!on;
    if(on){heading.after(nav);if(home)extras.append(home);if(bored)extras.append(bored);utilities.append(toolbar);for(const node of movable.slice(4))utilities.append(node);}
    else{for(const node of movable)anchors.get(node).after(node);}
  }
  const openSettings=()=>{if(!dialog.open){dialog.showModal();logo.setAttribute('aria-expanded','true');}};
  logo.addEventListener('click',()=>{if(dialog.open)dialog.close();else openSettings();});
  warning?.addEventListener('click',()=>{if(enabled())openSettings();},true);
  close.addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>{logo.setAttribute('aria-expanded','false');logo.focus();});
  dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();}});
  // Let existing actions open their own dialogs or menus, then dismiss settings.
  utilities.addEventListener('click',e=>{const button=e.target.closest('button');if(button&&button.id!=='compactToggleButton')dialog.close();});
  toggle.addEventListener('change',()=>{try{localStorage.setItem(KEY,String(toggle.checked));feedback.textContent='';apply();dialog.close();}catch{toggle.checked=enabled();feedback.textContent='Could not save the layout preference. Please try again.';}});
  window.addEventListener('storage',e=>{if(e.key===KEY)apply();});apply();
});

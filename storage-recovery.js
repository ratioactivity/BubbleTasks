/* Optional recovery history is trimmed before app modules write their normal saves. */
(() => {
 const KEY='bubbletasks_recovery_v1',LIMIT=256*1024;
 const read=()=>{try{const data=JSON.parse(localStorage.getItem(KEY));return Array.isArray(data)?data:[];}catch{return [];}};
 const release=()=>{try{localStorage.removeItem(KEY);}catch{}};
 function store(backups){const candidates=(Array.isArray(backups)?backups:[]).slice(-2);while(candidates.length){try{const json=JSON.stringify(candidates);if(json.length<=LIMIT){localStorage.setItem(KEY,json);return true;}}catch{}candidates.shift();}release();return false;}
 window.BubbleTasksRecovery={store,release,add(reason,data){try{return store([...read(),{savedAt:new Date().toISOString(),reason,data}]);}catch{return false;}}};
 try{if(localStorage.getItem(KEY)!==null)store(read());}catch{}
})();

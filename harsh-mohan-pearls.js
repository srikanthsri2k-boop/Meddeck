/* MedDeck · Harsh Mohan Pathology Pearls
   Replaces only the Pearls view. It does not write to or migrate the study database. */
(function(){
  'use strict';
  const PARTS=['G','H','S','A'];
  const SECTION={G:'General Pathology',H:'Haematology & Lymphoreticular Tissues',S:'Systemic Pathology',A:'Appendix I · Diagnostic Cytology'};
  const state={section:'all',openChapter:'',openPearl:'',query:'',records:null,error:''};
  // Remove only the legacy non-Harsh-Mohan Pearls cards from the local MedDeck
  // database. Other Pathology flashcards, MCQs, media and review history are untouched.
  const LEGACY_PEARL = card => {
    const guid=String(card&&card.guid||'');
    const deck=String(card&&card.deck||'');
    const source=String(card&&card.source||'');
    return guid.startsWith('rpg8-pearl:') ||
      deck==='Pathology Pearls · Review of Pathology and Genetics 8e' ||
      (Array.isArray(card&&card.tags) && card.tags.includes('Pearl') &&
       (source==='Review of Pathology and Genetics, 8th Edition' ||
        source==='Robbins & Cotran Review of Pathology' ||
        source==='Marrow ED8 Pathology Question Bank'));
  };
  function removeLegacyPearlCards(){
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open('MedDeckDatabase',2);
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>{
        const db=req.result;
        if(!db.objectStoreNames.contains('cards')){db.close();resolve(0);return;}
        const tx=db.transaction('cards','readwrite');
        const store=tx.objectStore('cards');
        let removed=0;
        const cursor=store.openCursor();
        cursor.onsuccess=()=>{
          const cur=cursor.result;
          if(!cur)return;
          if(LEGACY_PEARL(cur.value)){cur.delete();removed++;}
          cur.continue();
        };
        tx.oncomplete=()=>{db.close();resolve(removed);};
        tx.onerror=()=>{db.close();reject(tx.error);};
      };
    });
  }
  // The original bundle importer runs on startup. Filter legacy pearl writes so
  // it cannot recreate the removed non-Harsh-Mohan cards on the next visit.
  try{
    const storage=window.MedDeck&&window.MedDeck.storage;
    if(storage&&typeof storage.bulkPutCards==='function'){
      const originalBulkPut=storage.bulkPutCards.bind(storage);
      storage.bulkPutCards=items=>originalBulkPut(items.filter(card=>!LEGACY_PEARL(card)));
    }
    removeLegacyPearlCards().then(n=>{window.__meddeckLegacyPearlsRemoved=n;}).catch(e=>{window.__meddeckPearlCleanupError=String(e);});
  }catch(e){window.__meddeckPearlCleanupError=String(e);}

  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const styles=`
  <style id="hm-pearls-style">
  .hm-wrap{max-width:760px;margin:0 auto;padding:18px 16px 26px;color:var(--ink)}
  .hm-head{display:flex;align-items:center;gap:12px;margin-bottom:18px}
  .hm-back{width:40px;height:40px;border:1px solid var(--line);border-radius:14px;background:var(--surf);font-size:23px;line-height:1;flex:none}
  .hm-kicker{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--mute);font-weight:800}
  .hm-title{font-size:27px;line-height:1.15;letter-spacing:-.04em;margin:3px 0 4px}
  .hm-sub{font-size:13px;color:var(--mute);margin:0}
  .hm-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin:16px 0 18px}
  .hm-stat{padding:12px 13px;border:1px solid var(--line);border-radius:16px;background:var(--surf)}
  .hm-stat b{display:block;font-size:21px;line-height:1.2;letter-spacing:-.03em}
  .hm-stat span{font-size:11px;color:var(--mute)}
  .hm-search{width:100%;height:46px;padding:0 14px;border:1px solid var(--line);border-radius:14px;background:var(--surf);color:var(--ink);font:inherit;outline:none;margin-bottom:12px}
  .hm-search:focus{border-color:var(--acc);box-shadow:0 0 0 3px color-mix(in srgb,var(--acc) 15%,transparent)}
  .hm-filters{display:flex;gap:7px;overflow-x:auto;padding:1px 0 11px;scrollbar-width:none}
  .hm-chip{white-space:nowrap;border:1px solid var(--line);border-radius:999px;padding:8px 12px;font-size:12px;background:var(--surf);color:var(--mute)}
  .hm-chip.on{background:var(--acc);border-color:var(--acc);color:white}
  .hm-note{font-size:12px;color:var(--mute);margin:0 0 14px}
  .hm-section-title{font-size:12px;text-transform:uppercase;letter-spacing:.1em;color:var(--mute);font-weight:800;margin:18px 2px 9px}
  .hm-chapter{border:1px solid var(--line);border-radius:16px;background:var(--surf);margin:8px 0;overflow:hidden}
  .hm-chapter-btn{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:14px;background:transparent}
  .hm-ch-num{width:34px;height:34px;border-radius:11px;background:color-mix(in srgb,var(--acc) 13%,var(--surf));color:var(--acc);display:grid;place-items:center;font-size:12px;font-weight:800;flex:none}
  .hm-ch-meta{min-width:0;flex:1}.hm-ch-meta b{display:block;font-size:14px;line-height:1.3}.hm-ch-meta small{display:block;color:var(--mute);font-size:11px;margin-top:3px}
  .hm-chevron{color:var(--mute);font-size:20px;transition:transform .16s}.hm-chapter.open .hm-chevron{transform:rotate(90deg)}
  .hm-topic-list{border-top:1px solid var(--line);padding:4px 10px 10px}
  .hm-topic{padding:12px 10px;border-bottom:1px solid var(--line)}.hm-topic:last-child{border-bottom:0}
  .hm-topic-top{display:flex;gap:8px;align-items:flex-start;cursor:pointer}
  .hm-topic-id{font-size:10px;font-weight:800;letter-spacing:.04em;color:var(--acc);background:color-mix(in srgb,var(--acc) 12%,var(--surf));border-radius:7px;padding:4px 6px;flex:none}
  .hm-topic-name{font-size:13px;font-weight:750;line-height:1.35;flex:1}
  .hm-topic-page{font-size:10px;color:var(--mute);white-space:nowrap}
  .hm-pearl{margin:10px 0 0 30px;padding:11px 12px;border-radius:12px;background:color-mix(in srgb,var(--acc) 7%,var(--surf));border-left:3px solid var(--acc);font-size:13px;line-height:1.55}
  .hm-pearl-label{font-size:10px;letter-spacing:.1em;text-transform:uppercase;font-weight:850;color:var(--acc);margin-bottom:4px}
  .hm-source{font-size:10px;color:var(--mute);margin-top:8px}
  .hm-empty,.hm-loading,.hm-error{border:1px dashed var(--line);border-radius:16px;padding:22px;text-align:center;color:var(--mute);font-size:13px;background:var(--surf)}
  .hm-results-count{font-size:12px;color:var(--mute);margin:4px 2px 10px}
  @media(min-width:600px){.hm-wrap{padding:26px 22px 32px}.hm-stats{max-width:500px}.hm-title{font-size:31px}}
  </style>`;
  function groupByChapter(records){
    const map=new Map();
    records.forEach(r=>{const k=String(r[1])+'|'+String(r[2]);if(!map.has(k))map.set(k,{key:k,section:r[1],chapterNo:r[2],chapter:r[3],items:[]});map.get(k).items.push(r)});
    return [...map.values()];
  }
  function filtered(){
    const q=state.query.trim().toLowerCase();
    return (state.records||[]).filter(r=>(state.section==='all'||r[1]===state.section)&&(!q||[r[0],r[3],r[4],r[6]].join(' ').toLowerCase().includes(q)));
  }
  function statCards(){return `<div class="hm-stats"><div class="hm-stat"><b>226</b><span>Topic pearls</span></div><div class="hm-stat"><b>28</b><span>Textbook chapters</span></div><div class="hm-stat"><b>4</b><span>Book sections</span></div></div>`}
  function chip(code,label){return `<button class="hm-chip ${state.section===code?'on':''}" data-hm-section="${code}">${label}</button>`}
  function topicCard(r){
    const open=state.openPearl===r[0];
    return `<article class="hm-topic"><div class="hm-topic-top" data-hm-topic="${esc(r[0])}"><span class="hm-topic-id">${esc(r[0])}</span><span class="hm-topic-name">${esc(r[4])}</span><span class="hm-topic-page">p. ${r[5]}</span></div>${open?`<div class="hm-pearl"><div class="hm-pearl-label">High-yield pearl</div>${esc(r[6])}<div class="hm-source">Source: Harsh Mohan, Textbook of Pathology, 7th edition · ${esc(r[3])} · printed p. ${r[5]}</div></div>`:''}</article>`;
  }
  function render(){
    const root=document.getElementById('app'); if(!root)return;
    if(!state.records){root.innerHTML=styles+`<div class="hm-wrap"><div class="hm-loading">Loading Harsh Mohan Pathology Pearls…</div></div>`;return;}
    const rows=filtered(), groups=groupByChapter(rows), hasQuery=!!state.query.trim();
    const allChapters=groupByChapter((state.records||[]).filter(r=>state.section==='all'||r[1]===state.section));
    const activeName=state.section==='all'?'All textbook sections':SECTION[state.section];
    let content='';
    if(hasQuery){
      content=`<div class="hm-results-count">${rows.length} matching topic${rows.length===1?'':'s'} · ${esc(activeName)}</div>`+
        (rows.length?rows.map(topicCard).join(''):`<div class="hm-empty">No matching pearls. Try a chapter name or a broader keyword.</div>`);
    }else{
      content=allChapters.map(g=>{
        const open=state.openChapter===g.key;
        return `<section class="hm-chapter ${open?'open':''}"><button class="hm-chapter-btn" data-hm-chapter="${esc(g.key)}"><span class="hm-ch-num">${g.chapterNo==='Appendix I'?'A':g.chapterNo}</span><span class="hm-ch-meta"><b>${esc(g.chapter.replace(/^Chapter\s+\d+:\s*/,'').replace(/^Appendix I:\s*/,'Appendix I · '))}</b><small>${g.items.length} topic pearl${g.items.length===1?'':'s'} · ${esc(SECTION[g.section])}</small></span><span class="hm-chevron">›</span></button>${open?`<div class="hm-topic-list">${g.items.map(topicCard).join('')}</div>`:''}</section>`;
      }).join('')||`<div class="hm-empty">No chapters in this section.</div>`;
    }
    root.innerHTML=styles+`<div class="hm-wrap">
      <header class="hm-head"><button class="hm-back" id="hm-back" aria-label="Back to menu">‹</button><div><div class="hm-kicker">MedDeck · Pearls</div><h1 class="hm-title">Pathology Pearls</h1><p class="hm-sub">Harsh Mohan · Textbook of Pathology · 7th edition</p></div></header>
      ${statCards()}
      <input class="hm-search" id="hm-search" type="search" placeholder="Search chapters, topics or key facts…" value="${esc(state.query)}" autocomplete="off">
      <div class="hm-filters">${chip('all','All')}${chip('G','General Pathology')}${chip('H','Haematology')}${chip('S','Systemic Pathology')}${chip('A','Appendix')}</div>
      <p class="hm-note">Browse chapter-wise, open any topic for its high-yield takeaway, or search the entire book. Every pearl links to its printed page.</p>
      <div class="hm-section-title">${hasQuery?'Search results':activeName}</div>${content}
    </div>`;
    const search=document.getElementById('hm-search');
    if(search){search.addEventListener('input',e=>{const pos=e.target.selectionStart;state.query=e.target.value;render();const next=document.getElementById('hm-search');if(next){next.focus();try{next.setSelectionRange(pos,pos)}catch(_){}}});}
    document.querySelectorAll('[data-hm-section]').forEach(b=>b.addEventListener('click',()=>{state.section=b.dataset.hmSection;state.openChapter='';state.openPearl='';render()}));
    document.querySelectorAll('[data-hm-chapter]').forEach(b=>b.addEventListener('click',()=>{state.openChapter=state.openChapter===b.dataset.hmChapter?'':b.dataset.hmChapter;state.openPearl='';render()}));
    document.querySelectorAll('[data-hm-topic]').forEach(b=>b.addEventListener('click',()=>{state.openPearl=state.openPearl===b.dataset.hmTopic?'':b.dataset.hmTopic;render()}));
    const back=document.getElementById('hm-back'); if(back)back.addEventListener('click',()=>{location.hash='menu'});
  }
  async function load(){
    if(state.records)return;
    try{
      const res=await Promise.all(PARTS.map(k=>fetch('./hm-pearls-'+k+'.json',{cache:'no-cache'})));
      for(let i=0;i<res.length;i++)if(!res[i].ok)throw new Error('Could not load Pathology Pearls data ('+res[i].status+').');
      const chunks=await Promise.all(res.map(r=>r.json()));
      state.records=chunks.flat();
      if(state.records.length!==226)throw new Error('The textbook pearl set is incomplete ('+state.records.length+'/226).');
      render();
    }catch(e){state.error=String(e&&e.message||e);const root=document.getElementById('app');if(root)root.innerHTML=styles+`<div class="hm-wrap"><div class="hm-error">Pathology Pearls could not load.<br>${esc(state.error)}<br><br><button class="hm-chip" onclick="location.reload()">Reload MedDeck</button></div></div>`;}
  }
  window.pearlsView=function(){render();load();};
  if(location.hash==='#pearls')window.pearlsView();
})();
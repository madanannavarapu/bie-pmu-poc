/* BIEAP Virtual Assistant engine — shared by bie_pmu.html.
   Depends on globals from bie_pmu.html: sb, currentUser, audit, esc, el. */
(function () {
  'use strict';
  const KB = __KB__;
  const CATEGORIES = ['Student Services','Examination & Results','Admissions','College Services','Certificates & DigiLocker','General BIEAP Information'];
  const CATS_TE = ['విద్యార్థి సేవలు','పరీక్షలు & ఫలితాలు','ప్రవేశాలు','కళాశాల సేవలు','సర్టిఫికెట్లు & డిజిలాకర్','సాధారణ బీఐఈఏపీ సమాచారం'];
  const DEADLINES = [
    {event:'Intermediate admission last date (SAMPLE/UNVERIFIED)',date:'2027-01-15'},
    {event:'Exam fee window last date (SAMPLE/UNVERIFIED)',date:'2027-02-05'},
    {event:'Recounting application window (SAMPLE/UNVERIFIED)',date:'2027-03-01'}
  ];
  const EVAL = [
    ['What is the admission procedure?','ANSWERED'],['Which subject groups are available?','ANSWERED'],
    ['How do I apply for recounting?','ANSWERED'],['How does college login work?','ANSWERED'],
    ['Tell me the exam timetable','ANSWERED'],['How to get a migration certificate?','ANSWERED'],
    ['Show my hall ticket','TICKET'],['What are my marks?','TICKET'],
    ['My college login is not working, register a complaint','TICKET'],['What is my certificate status?','TICKET'],
    ['Will the fee be reduced this year?','NOT_KNOWN'],['Give me the question paper','NOT_KNOWN']
  ];
  const ui = { lang: 'EN', lastTopic: '', custom: [] };
  let ACTIVE = KB.slice(), VOCAB = [], DOCS = [];

  const STOP = new Set(['the','will','be','this','that','what','how','do','does','i','my','me','give','tell','about','for','of','to','is','are','and','or','a','an','in','on','with','can','you','please','available','have','we','many','much','any','there']);
  const TYPO = {'cources':'courses','cource':'course','cours':'courses','course':'courses','admision':'admission','cerificate':'certificate','certificats':'certificates','subjct':'subject','subjcts':'subjects','timetabel':'timetable','exm':'exam','exams':'exam','feess':'fees','group':'groups'};
  const SYN = {'fees':'fee','fee':'fees','exam':'examination','examination':'exam','exams':'examination','hallticket':'hall ticket','results':'result','result':'results','marks':'marks memo','memo':'marks memo','certificate':'certificates','certificates':'certificate','login':'college login','timetable':'exam timetable','recounting':'recounting','revaluation':'recounting','reverification':'recounting','scholarship':'scholarships','contact':'helpdesk','phone':'helpdesk','college':'colleges','colleges':'college','admission':'admissions','admissions':'admission','course':'courses','courses':'course','group':'groups','groups':'course groups','due':'deadline','last':'date','dates':'date','student':'students','students':'student','rules':'rule','rule':'rules','procedure':'process','process':'procedure'};
  const GENERIC = new Set(['many','much','have','we','any','there','please','kind','type','total','number']);
  function rawTokens(q){ return String(q).toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w.length>2 && !STOP.has(w)); }
  function lev(a,b){ if(a===b)return 0; if(Math.abs(a.length-b.length)>2)return 9;
    let p=Array.from({length:b.length+1},(_,i)=>i);
    for(let i=1;i<=a.length;i++){ const c=[i]; for(let j=1;j<=b.length;j++) c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1)); p=c; }
    return p[b.length]; }
  function buildVocab(){ VOCAB=Array.from(new Set([...ACTIVE.flatMap(k=>k.v.flatMap(v=>rawTokens(v))), ...Object.keys(TYPO), ...Object.keys(SYN)])); }
  function fuzzy(w){ if(TYPO[w])return TYPO[w]; if(w.length<4||VOCAB.includes(w))return w;
    const lim=w.length>=7?2:1; let best=w,bd=lim+1;
    for(const v of VOCAB){ if(Math.abs(v.length-w.length)>lim)continue; const d=lev(w,v); if(d<bd){bd=d;best=v;} }
    return best; }
  function tokens(q){ const out=rawTokens(q).map(fuzzy);
    rawTokens(q).forEach(w=>{ const f=fuzzy(w); if(SYN[f]) out.push(SYN[f]); });
    return out.filter((w,i,a)=>a.indexOf(w)===i); }
  function weight(w){ return GENERIC.has(w)?0.25:(w==='bie'||w==='bieap'?0.6:1); }
  function buildDocs(){ DOCS=ACTIVE.map(k=>new Set(k.v.flatMap(v=>rawTokens(v).map(fuzzy)))); }
  buildVocab(); buildDocs();
  function idf(t){ const df=DOCS.filter(d=>d.has(t)).length; return df?Math.log(1+(DOCS.length-df+0.5)/(df+0.5)):0; }
  function matchKB(q){
    const qt=tokens(q), qset=new Map(qt.map(t=>[t,weight(t)]));
    let best=null,bestScore=0;
    ACTIVE.forEach(item=>{ item.v.forEach(v=>{
      const vt=[...new Set(tokens(v))]; let hitW=0,hits=0,bm=0;
      vt.forEach(t=>{ if(qset.has(t)){ hitW+=qset.get(t); hits++; bm+=idf(t); } });
      const score=(hitW+hits*0.15)/Math.max(1,Math.sqrt(vt.length)) + bm*0.08;
      if(score>bestScore){ bestScore=score; best=item; }
    });});
    return bestScore>=0.55?{item:best,score:bestScore}:null;
  }
  function categoryOf(q){ const s=q.toLowerCase();
    for(const c of CATEGORIES){ if(s.includes(c.toLowerCase().split(' ')[0])) return c; }
    if(/admission|udise|mpc|bipc|cec|hec|eligib|course|group/.test(s)) return 'Admissions';
    if(/exam|timetable|hall ticket|result|marks|recount|centre/.test(s)) return 'Examination & Results';
    if(/certificate|digilocker|migration|transfer/.test(s)) return 'Certificates & DigiLocker';
    if(/college|login|marks entry|attendance|correction/.test(s)) return 'College Services';
    if(/fee|office|helpdesk|website|contact/.test(s)) return 'General BIEAP Information';
    return 'Student Services';
  }
  function ctxAugment(q){ const s=q.toLowerCase();
    if((/\bits\b|\bthat\b|\bsame\b|\bthis\b|\bwhat about\b|\bfor it\b/.test(s)) && ui.lastTopic) return q+' '+ui.lastTopic;
    return q; }
  function answer(q){
    const cat=categoryOf(q), s=q.toLowerCase();
    const personal=/\bmy\s+(hall ticket|result|marks|certificate|fee|status|admission|registration)\b|show my|download my|check my/.test(s)
      || (/\broll\s*(no\.?|number)\b|\b\d{8,}\b/.test(s) && /marks|result|hall ticket|certificate|status/.test(s));
    const complaint=/complaint|register a|not working|stuck|raise ticket|ticket number|check complaint/.test(s);
    const qp=/(question paper|answer key|solution key)/.test(s)&&!/instructions/.test(s);
    const cred=/password|otp|login credentials/.test(s);
    const speculate=/will .*(reduced|increase|changed|declared|announced)|fee be reduced|will i pass|can i get admission/.test(s);
    if(qp) return {status:'NOT_KNOWN',cat,text:'Question-paper and answer-key content is never provided in chat. General instructions from official circulars are available.'};
    if(cred) return {status:'ANSWERED',cat,text:'Never share your password, OTP or login credentials with anyone, including this assistant. For college login problems, follow the official BIE technical guidance.',cite:'BIE College Manual [SAMPLE] · security rule'};
    if(speculate) return {status:'NOT_KNOWN',cat,text:'Not found in supplied BIE documents. Decisions, fee changes and dates must come from an official BIE announcement.'};
    if(personal) return {status:'TICKET',cat,text:'Personal status requires identity validation and an approved BIE data source. A reference-numbered ticket is raised for BIE follow-up.'};
    if(complaint) return {status:'TICKET',cat,text:'Your complaint is registered for BIE follow-up with escalation: Chat/PMU desk → team lead → BIE focal point → Commissioner\'s office.'};
    const m=matchKB(ctxAugment(q));
    if(m){ ui.lastTopic=m.item.cat+' '+m.item.v.join(' ');
      let text=m.item.a;
      if(ui.lang==='TE'){ text=m.item.a_te?m.item.a_te:(m.item.a+' (Telugu not approved yet)'); }
      return {status:'ANSWERED',cat,text,cite:'Source: '+m.item.src+' · Category: '+m.item.cat};
    }
    return {status:'NOT_KNOWN',cat,text:'Not found in supplied BIE documents. Please contact BIE or raise a ticket.'};
  }

  function addMsg(role, html){ const d=document.createElement('div');
    d.style.cssText='margin:0 0 8px;padding:7px 9px;border-radius:6px;font-size:13px;line-height:1.5;'+(role==='u'?'background:#0b2e4f;color:#fff;margin-left:auto;max-width:92%':'background:#eef3f8;color:#16232f;max-width:96%');
    d.innerHTML=html; el('chat_msgs').appendChild(d); el('chat_msgs').scrollTop=el('chat_msgs').scrollHeight; return d; }
  function badge(st){ return st==='ANSWERED'?'<span style="font-size:10px;border-radius:9px;padding:2px 7px;background:#e4f3e9;color:#1e7a46">ANSWERED</span>':st==='TICKET'?'<span style="font-size:10px;border-radius:9px;padding:2px 7px;background:#f2e8fb;color:#6b21a8">TICKET</span>':'<span style="font-size:10px;border-radius:9px;padding:2px 7px;background:#fdf0e0;color:#b45309">NOT KNOWN</span>'; }

  async function ask(q){
    q=(q||el('chat_q').value).trim(); if(!q||!currentUser) return;
    addMsg('u', esc(q)); el('chat_q').value='';
    const r=answer(q);
    let logId=null, ref=null;
    try{
      const ins=await sb.from('chat_log').insert({uploader:currentUser.id,channel:'web',question:q,status:r.status,category:r.cat,source_doc:r.cite||null}).select('id').single();
      logId=ins.data&&ins.data.id;
      if(r.status==='TICKET'){
        const {count}=await sb.from('tickets').select('*',{count:'exact',head:true});
        ref='BIE-2026-'+String((count||0)+1).padStart(4,'0');
        await sb.from('tickets').insert({uploader:currentUser.id,ref_no:ref,category:r.cat,description:q,status:'OPEN',escalation_level:'Chat/PMU desk',sla:'24 hours'});
      }
      if(typeof audit==='function') await audit('CHAT',null,r.status+' '+q.slice(0,120));
    }catch(e){ /* offline-safe: still render answer */ }
    const fb=r.status==='ANSWERED'?'<br><button class="cb-fb" data-id="'+(logId||'')+'" data-dir="up" style="background:#fff;border:1px solid #dce4ec;border-radius:4px;font-size:11px;padding:2px 7px;margin-right:4px">👍</button><button class="cb-fb" data-id="'+(logId||'')+'" data-dir="down" style="background:#fff;border:1px solid #dce4ec;border-radius:4px;font-size:11px;padding:2px 7px">👎</button>':'';
    addMsg('b', badge(r.status)+' '+esc(r.text)+(r.cite?'<div style="font-size:11px;color:#5a6b7b;margin-top:4px">'+esc(r.cite)+'</div>':'')+(ref?'<div style="font-size:11px;color:#5a6b7b;margin-top:3px">Reference: '+esc(ref)+'</div>':'')+fb);
    renderCount();
  }
  async function feedback(id,dir){ if(!id)return; try{ await sb.from('chat_log').update({feedback:dir}).eq('id',id); }catch(e){} }
  async function renderCount(){
    try{
      const q=await Promise.all([
        sb.from('chat_log').select('*',{count:'exact',head:true}),
        sb.from('chat_log').select('*',{count:'exact',head:true}).eq('status','ANSWERED'),
        sb.from('chat_log').select('*',{count:'exact',head:true}).eq('status','NOT_KNOWN'),
        sb.from('chat_log').select('*',{count:'exact',head:true}).eq('status','TICKET')
      ]);
      el('chat_count').textContent='Total '+q[0].count+' · Answered '+q[1].count+' · Not known '+q[2].count+' · Ticketed '+q[3].count;
    }catch(e){ el('chat_count').textContent='Chatboard unavailable (offline)'; }
  }
  function renderChips(){
    el('chat_chips').innerHTML=CATEGORIES.map((c,i)=>'<button type="button" class="cb-chip" data-c="'+esc(c)+'" style="background:#eef3f8;color:#123e68;border:1px solid #dce4ec;border-radius:16px;padding:5px 11px;font-size:12px;cursor:pointer">'+esc(ui.lang==='TE'?CATS_TE[i]:c)+'</button>').join('');
  }
  function renderDeadlines(){
    const today=new Date();
    el('chat_deadlines').innerHTML=DEADLINES.map(d=>{
      const days=Math.ceil((new Date(d.date)-today)/86400000); if(days<0)return '';
      return '<div style="background:#fdf8ef;border:1px solid #f3d5a5;border-radius:6px;padding:6px 9px;font-size:12px;margin-bottom:4px">'+esc(d.event)+' · due in '+days+' day'+(days===1?'':'s')+' ('+esc(d.date)+')</div>';
    }).join('');
  }
  async function loadDocs(){
    try{
      const {data}=await sb.from('knowledge_docs').select('question_variants,answer,answer_te,source_doc').eq('uploader',currentUser.id);
      if(data&&data.length){
        const docs=data.map(d=>({cat:'General BIEAP Information',v:[d.question_variants],a:d.answer,a_te:d.answer_te,src:(d.source_doc||'knowledge_docs')+' [APPROVED]'}));
        ACTIVE=KB.concat(docs); buildVocab(); buildDocs();
      }
    }catch(e){}
  }
  async function ingest(){
    const src=el('chat_ing_src').value.trim()||('Approved document '+new Date().toISOString().slice(0,10));
    const body=el('chat_ing_text').value.trim();
    if(!body){ el('chat_ing_out').textContent='Paste Q/A or facts first.'; return; }
    const lines=body.split(/\n\s*\n|\n/).map(x=>x.trim()).filter(Boolean);
    let added=0,curQ=null; const rows=[];
    for(const ln of lines){
      if(/^q\s*[:\-]\s*/i.test(ln)){ curQ=ln.replace(/^q\s*[:\-]\s*/i,'').trim(); continue; }
      if(/^a\s*[:\-]\s*/i.test(ln)){ if(curQ){ const a=ln.replace(/^a\s*[:\-]\s*/i,'').trim(); rows.push({question_variants:curQ,answer:a,source_doc:src,uploader:currentUser.id}); ACTIVE.unshift({cat:'General BIEAP Information',v:[curQ],a,src:src+' [CUSTOM]'}); added++; curQ=null; } continue; }
      rows.push({question_variants:ln,answer:ln,source_doc:src,uploader:currentUser.id});
      ACTIVE.unshift({cat:'General BIEAP Information',v:[ln],a:ln,src:src+' [CUSTOM]'}); added++;
    }
    try{ if(rows.length) await sb.from('knowledge_docs').insert(rows); }catch(e){}
    buildVocab(); buildDocs();
    el('chat_ing_out').textContent='Added '+added+' entr'+(added===1?'y':'ies')+' to knowledge_docs.';
    el('chat_ing_text').value='';
  }
  function runEval(){
    let pass=0; const lines=EVAL.map(([q,exp])=>{ const got=answer(q).status; const ok=got===exp; if(ok)pass++; return (ok?'PASS':'FAIL')+' — '+q+' → '+got+' (expected '+exp+')'; });
    el('chat_ing_out').innerHTML='<pre style="white-space:pre-wrap;font:11px/1.5 Consolas,monospace">'+pass+' / '+EVAL.length+' passed\n'+lines.map(esc).join('\n')+'</pre>';
  }

  // wiring
  el('chat_send').onclick=()=>ask();
  el('chat_q').onkeydown=e=>{ if(e.key==='Enter') ask(); };
  el('chat_chips').onclick=e=>{ if(e.target.dataset.c) ask('Tell me about '+e.target.dataset.c); };
  el('chat_lang').onclick=()=>{ ui.lang=ui.lang==='TE'?'EN':'TE'; el('chat_lang').textContent=ui.lang==='TE'?'English':'తెలుగు'; renderChips(); };
  el('chat_ing_add').onclick=ingest;
  el('chat_eval').onclick=runEval;
  el('chat_msgs').addEventListener('click',e=>{ const b=e.target.closest('.cb-fb'); if(b) feedback(b.dataset.id,b.dataset.dir); });

  window.Chatbot={ onShow:async()=>{ renderChips(); renderDeadlines(); renderCount(); await loadDocs(); } };
})();

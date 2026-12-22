/* ===== 도식화 탭 v2 (2026-10-19) =====
   클로드가 만든 도식화 파일(밑그림 + 설명 자리 도식화.json)을 불러와 FPF 안에서 글만 쓰고,
   화살표 더하기·라벨/상자 옮기기·부품 찍기를 한 뒤 작지(샘플 회차·메인)로 「복사본」을 보내는 탭.
   ⚠️ 새 창 금지(사용자 명시) — switchTab('dosik') 로 앱 안에서 열림.
   저장: 기기 = IndexedDB fpfDosik2/docs  ·  클라우드 = Firestore users/{uid}/data/fpm_dosik2 (메타·묘비)
         + Storage dosik2/{uid}/{id}_base.png · {id}.json · {id}.png
   ⚠️ 옛 도식화(fpfDosik · fpm_dosik · dosik.html)와 저장소를 일부러 나눔 — 옛 화면이 새 기록을 덮어쓰지 않게. 옛 것은 읽기만.
   ⚠️ 작지 칸 쓰기는 dk2SendToTp 한 곳뿐: techpack.images[칸] = 올린 그림 주소 + saveData() (보통 편집과 같은 길).
   배치 규칙(사용자 10-19): 옷 그림 종이 폭 꽉 · 설명은 옷 위/아래 줄 · 화살촉은 글자 쪽 · 기본 13pt · 한 글자 줄바꿈 금지.
   좌표는 전부 「옷 그림 기준 0~1」(an/rn/pn)로 저장 → 글씨 크기가 바뀌어 옷이 작아져도 화살표·라벨이 따라감. */
(function(){
'use strict';
var LAND={w:3300,h:2334}, PORT={w:2334,h:3300}, WIDE={w:3968,h:2334}, PX_PT=3300/841, LEADER_W=2.6, NEW_TEXT='부위) 내용';
var DEF_FS=78;   /* 기본 글씨 20pt (사용자 10-20, 예전 13pt=52) — 3300px=A4 297mm 기준 */
var PAGE_W=3300, PAGE_H=2334;   /* 지금 그리는 도식화의 종이 — pageOf(r) 가 바꿔 끼움 (아루드=세로 지시서) */
function pageOf(r){ var o=function(k){ return (r&&r.doc&&r.doc.orient===k)||(r&&r.orient===k); }, p=o('port')?PORT:o('wide')?WIDE:LAND; PAGE_W=p.w; PAGE_H=p.h; return p; }
/* 12-03 넓은 가로(WIDE 1.7:1) = 가로 지시서 작지 칸(메인 1.76·샘플 1.63)에 꽉 차는 종이. 세로는 A4 와 같아서 글씨·선 굵기(PX_PT) 그대로.
   종이 종류는 불러온 도식화.json 의 page 비율로 정함: 세로>가로 = port · 가로÷세로 ≥ 1.6 = wide · 그 밖 = 그대로(land) */
function orientFromPage(pg,dflt){ if(!pg||!pg[0]||!pg[1])return dflt; if(pg[1]>pg[0])return 'port'; if(pg[0]/pg[1]>=1.6)return 'wide'; return dflt; }
var FONT_STACK='"Pretendard","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
var KIND={label:'라벨',band:'밴드',stitch:'봉제·스티치',tuck:'턱·주름',lining:'안감·안쪽',art:'아트웍',etc:'기타'};
var SIDE={top:'옷 위 줄',bottom:'옷 아래 줄',A:'앞판 옆(위)',B:'뒷판 옆(아래)',C:'아래 가운데',F:'빈 곳',Lf:'앞판 왼쪽',Rf:'앞판 오른쪽',Lb:'뒷판 왼쪽',Rb:'뒷판 오른쪽'};
var NEED=[['main','메인라벨'],['care','케어라벨'],['stitch','봉제'],['band','밴드'],['lining','안감']];
var SLOT_LBL={sewSketch:'메인 지시서',cutSketch:'메인 재단',innSketch:'메인 안사양'};
var PARTS=[
  {k:'btn4',nm:'단추 4구',w:44,h:44,svg:'<circle r="20" fill="#fff" stroke="#231f20" stroke-width="2.6"/><circle r="13" fill="none" stroke="#231f20" stroke-width="1.4"/><circle cx="-4.5" cy="-4.5" r="2.4" fill="#231f20"/><circle cx="4.5" cy="-4.5" r="2.4" fill="#231f20"/><circle cx="-4.5" cy="4.5" r="2.4" fill="#231f20"/><circle cx="4.5" cy="4.5" r="2.4" fill="#231f20"/>'},
  {k:'btn2',nm:'단추 2구',w:44,h:44,svg:'<circle r="20" fill="#fff" stroke="#231f20" stroke-width="2.6"/><circle r="13" fill="none" stroke="#231f20" stroke-width="1.4"/><circle cx="-5" r="2.6" fill="#231f20"/><circle cx="5" r="2.6" fill="#231f20"/>'},
  {k:'snap',nm:'스냅',w:34,h:34,svg:'<circle r="15" fill="#fff" stroke="#231f20" stroke-width="2.6"/><circle r="6" fill="none" stroke="#231f20" stroke-width="2"/>'},
  {k:'prong',nm:'하마구리',w:34,h:34,svg:'<circle r="15" fill="#fff" stroke="#231f20" stroke-width="2.6"/>'+[0,60,120,180,240,300].map(function(a){return '<circle cx="'+(9*Math.cos(a*Math.PI/180)).toFixed(1)+'" cy="'+(9*Math.sin(a*Math.PI/180)).toFixed(1)+'" r="2" fill="#231f20"/>';}).join('')},
  {k:'zip',nm:'지퍼 손잡이',w:30,h:60,svg:'<rect x="-9" y="-28" width="18" height="16" rx="3" fill="#fff" stroke="#231f20" stroke-width="2.4"/><path d="M-7 -12 L-10 26 Q0 32 10 26 L7 -12 Z" fill="#fff" stroke="#231f20" stroke-width="2.4"/><rect x="-3.5" y="6" width="7" height="12" rx="3" fill="none" stroke="#231f20" stroke-width="1.8"/>'},
  {k:'dring',nm:'D링',w:44,h:34,svg:'<path d="M-18 -14 L4 -14 Q20 -14 20 0 Q20 14 4 14 L-18 14 Z" fill="none" stroke="#231f20" stroke-width="3.4"/>'},
  {k:'stopper',nm:'스토퍼',w:30,h:40,svg:'<rect x="-13" y="-18" width="26" height="36" rx="8" fill="#fff" stroke="#231f20" stroke-width="2.6"/><circle r="5" fill="none" stroke="#231f20" stroke-width="2"/>'},
  {k:'eyelet',nm:'아일렛',w:30,h:30,svg:'<circle r="13" fill="#fff" stroke="#231f20" stroke-width="3.6"/><circle r="6.5" fill="#fff" stroke="#231f20" stroke-width="1.6"/>'},
  {k:'main',nm:'메인라벨',w:110,h:36,svg:'<rect x="-55" y="-18" width="110" height="36" fill="#f4b8c8" stroke="#8f8a84" stroke-width="1.6"/>',need:'main'},
  {k:'care',nm:'케어라벨',w:56,h:96,svg:'<rect x="-28" y="-48" width="56" height="96" fill="#f7f3b8" stroke="#8f8a84" stroke-width="1.6"/>',need:'care'},
  {k:'size',nm:'사이즈라벨',w:40,h:40,svg:'<rect x="-20" y="-20" width="40" height="40" fill="#fff" stroke="#8f8a84" stroke-width="1.6"/>'},
  {k:'heart',nm:'하트라벨',w:44,h:40,svg:'<path d="M0 16 C-22 2 -20 -16 -9 -16 C-4 -16 -1 -12 0 -9 C1 -12 4 -16 9 -16 C20 -16 22 2 0 16 Z" fill="#f4b8c8" stroke="#8f8a84" stroke-width="1.6"/>'}
];
function allParts(){ return PARTS.concat((window.DK2_EXTRA_PARTS||[]).filter(function(p){return p&&p.k&&p.svg;})); }
var st={recs:[],old:[],cur:null,brand:'전체',q:'',sel:null,selPart:null,moving:false,adding:false,placing:null,custom:[],zoom:false,view:'detail',loaded:false,listOpen:false,side:false,tab:'dosik',curBy:{}};   /* 12-03h tab = 'dosik'(도식화) | 'emb'(자수 도안) · curBy = 탭마다 보던 것 */
var $=function(id){return document.getElementById(id);};
/* ⚠️ FPF 의 S 는 전역 let 이라 window.S 로는 안 보임 — 이름으로 직접 읽기 */
function SS(){ try{ return (typeof S!=='undefined')?S:null; }catch(e){ return null; } }
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function toast(t,ms){ if(typeof showToast==='function')showToast(t,ms||2600); }
function isPhone(){ return window.matchMedia('(max-width:760px)').matches; }
var _mcx=null;
function measure(s,fs){ if(!_mcx)_mcx=document.createElement('canvas').getContext('2d'); _mcx.font='400 '+fs+'px '+FONT_STACK; return _mcx.measureText(s).width; }
function today(){ var d=new Date(); return (d.getMonth()+1)+'.'+String(d.getDate()).padStart(2,'0'); }
function newId(){ return 'dk2_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function itemOf(r){ return r&&r.itemId&&SS()&&SS().items?SS().items[r.itemId]:null; }
function brandName(id){ var b=((SS()&&SS().brands)||[]).find(function(x){return x.id===id;}); return b?b.name:''; }
function recBrand(r){ if(r.kind==='old')return '옛 도식화'; var it=itemOf(r); return it?(brandName(it.brandId)||'브랜드 없음'):'아이템 미연결'; }
function cur(){ return st.recs.concat(st.old).find(function(r){return r.id===st.cur;})||null; }

/* ---------- 기기 저장(IndexedDB) ---------- */
function idb(){ return new Promise(function(res,rej){ try{ var rq=indexedDB.open('fpfDosik2',1); rq.onupgradeneeded=function(){ var db=rq.result; if(!db.objectStoreNames.contains('docs'))db.createObjectStore('docs',{keyPath:'id'}); }; rq.onsuccess=function(){res(rq.result);}; rq.onerror=function(){rej(rq.error);}; }catch(e){rej(e);} }); }
function idbAll(){ return idb().then(function(db){ return new Promise(function(res,rej){ var out=[],cr=db.transaction('docs','readonly').objectStore('docs').openCursor(); cr.onsuccess=function(){ var c=cr.result; if(c){out.push(c.value);c.continue();} else res(out); }; cr.onerror=function(){rej(cr.error);}; }); }); }
function idbPut(o){ return idb().then(function(db){ return new Promise(function(res,rej){ var tx=db.transaction('docs','readwrite'); tx.objectStore('docs').put(o); tx.oncomplete=function(){res(true);}; tx.onerror=function(){rej(tx.error);}; }); }); }

/* 저장용 모양(화면 계산값은 빼고 저장) */
function clean(r){
  var d=r.doc;
  return {id:r.id,itemId:r.itemId||'',name:r.name||'',code:r.code||'',updated:r.updated||Date.now(),ver:r.ver||0,del:r.del||0,orient:r.orient||(d&&d.orient)||'land',
    base:{url:(r.base&&r.base.url)||'',w:r.base.w,h:r.base.h},
    doc:d?{asp:d.asp,fs:d.fs,orient:d.orient||'land',ar:d.ar||undefined,gs:(d.gs&&d.gs!==1)?d.gs:undefined,
      callouts:d.callouts.map(function(c){ var o={id:c.id,kind:c.kind||'etc',text:c.text,value:c.value||'',an:c.an}; if(c.moved){o.moved=true;o.x=c.x;o.y=c.y;} if(c.free)o.free=true; return o; }),
      marks:d.marks.map(function(m){ var o={type:m.type}; if(m.rn)o.rn=m.rn; if(m.pn)o.pn=m.pn; if(m.sn!=null)o.sn=m.sn; if(m.dir!=null)o.dir=m.dir; return o; }),
      notes:(d.notes||[]).map(function(n){return {text:n.text};})}:null,
    parts:(r.parts||[]).map(function(p){ var o={id:p.id,k:p.k,nm:p.nm,src:p.src||null,pn:p.pn,s:p.s}; if(p.r)o.r=p.r; return o; }),   /* 11-30 r=돌린 각도(45° 단위) */
    tp:{log:(r.tp&&r.tp.log)||[]},pngUrl:r.pngUrl||'',
    kind:r.kind==='emb'?'emb':undefined, memo:r.kind==='emb'?(r.memo||''):undefined,   /* 12-03h 자수 도안(kind:'emb') = 그림(base) + 실제 크기 PDF + 자수 정보 글 */
    pdf:(r.kind==='emb'&&r.pdf)?{url:r.pdf.url||'',name:r.pdf.name||'',size:r.pdf.size||0}:undefined};
}
var _saveT={};
/* 기기 저장 한 줄 = 클라우드 모양 + 밑그림 그림(data) + 미리보기 + 동기화 기준(syncU·snap — 클라우드로는 안 보냄) */
function rowOf(r){ var o=clean(r); o.base.data=(r.base&&r.base.data)||''; if(o.pdf)o.pdf.data=(r.pdf&&r.pdf.data)||''; o.png=r.png||''; o.syncU=r.syncU||0; if(r.snap)o.snap=r.snap; return o; }
function saveLocal(r){ return idbPut(rowOf(r)).catch(function(e){ console.warn('[도식화] 기기 저장 실패',e); }); }
function persist(r,immediateCloud){
  r.updated=Date.now();
  return idbPut(rowOf(r)).catch(function(e){ console.warn('[도식화] 기기 저장 실패',e); toast('기기에 저장하지 못했어요 — 저장 공간을 확인해 주세요'); })
    .then(function(){ clearTimeout(_saveT[r.id]); _saveT[r.id]=setTimeout(function(){ cloudPush(r); },immediateCloud?0:2500); });
}
function touch(r){ r=r||cur(); if(!r||r.kind==='old')return; r.ver=(r.ver||0)+1; persist(r); renderSent(); }

/* ---------- 덮어쓰기 막기 (2026-11-16) ----------
   사고: 열어 둔 화면(옛 판)이 고칠 때마다 통째로 올려서, 다른 기기·클로드가 올린 새 판(새 밑그림·새 글)을 세 번 덮어씀.
   원인: ① 받기는 탭 처음 열 때 한 번뿐 ② 올리기 전에 클라우드가 더 새것인지 안 봄.
   고침: syncU = 이 기기 판이 바탕으로 삼은 클라우드 판(updated), snap = 그때 모양.
   올리기 직전 클라우드가 syncU 보다 새것이면 → 받아서 합침(고르라는 창 없음, 사용자 09-04):
     이 기기에서 snap 이후 바꾼 것(글 상자 하나하나·밑그림·종이 설정·부품…)만 이 기기 것, 나머지는 클라우드 것.
   그리고 열린 동안에도 클라우드 바뀜을 실시간으로 받음(onSnapshot) + 탭 다시 볼 때 받음. */
/* ---------- 클라우드(로그인돼 있을 때만) ---------- */
function cloudOk(){ return !!(window.fbDB&&window.fbUser&&window.fbStorage); }
function cloudDoc(){ return window.fbDB.collection('users').doc(window.fbUser.uid).collection('data').doc('fpm_dosik2'); }
function upload(path,blob){ var ref=window.fbStorage.ref().child(path); return ref.put(blob).then(function(){return ref.getDownloadURL();}); }
/* 12-22a 글 파일 받기 — 막 올린 파일은 몇 초 동안 주소가 오류 답({"error":…})을 줌. 그걸 도식화로 알고 합쳐서 이름이 빈칸이 되던 것 → 이 도식화 파일이 맞는지 보고, 아니면 잠깐 뒤 다시 */
function getRec(url,id,left){
  left=left==null?2:left;
  return fetch(url,{cache:'no-store'}).then(function(x){ if(!x.ok)throw new Error('DK2_NOREC'); return x.json(); })
    .then(function(j){ if(!j||j.id!==id||!j.base)throw new Error('DK2_NOREC'); return j; })
    .catch(function(e){ if(left<=0)throw new Error('DK2_NOREC'); return new Promise(function(ok){ setTimeout(ok,1500); }).then(function(){ return getRec(url,id,left-1); }); });
}
window._dk2GetRec=getRec;   /* 시험용 */
function dataToBlob(u){ var i=u.indexOf(','),head=u.slice(0,i),b=atob(u.slice(i+1)),a=new Uint8Array(b.length); for(var k=0;k<b.length;k++)a[k]=b.charCodeAt(k); return new Blob([a],{type:(head.match(/data:([^;]+)/)||[])[1]||'application/octet-stream'}); }
function jeq(a,b){ return JSON.stringify(a===undefined?null:a)===JSON.stringify(b===undefined?null:b); }
function snapOf(r){ var c=clean(r); return JSON.stringify({name:c.name,itemId:c.itemId,code:c.code,del:c.del,orient:c.orient,kind:c.kind,memo:c.memo,pdf:c.pdf,base:{url:c.base.url,w:c.base.w,h:c.base.h},doc:c.doc,parts:c.parts}); }
function isDirty(r){ return !!r.syncU&&(r.updated||0)>r.syncU; }
function mergeRemote(loc,rem){
  var S=null; try{ S=loc.snap?JSON.parse(loc.snap):null; }catch(e){ S=null; }
  var L=JSON.parse(snapOf(loc)), R=JSON.parse(snapOf(rem));
  /* 이 기기에서 바꿨으면(snap 과 다름) 이 기기 것, 아니면 클라우드 것. snap 이 없으면(옛 기록) 클라우드 것 */
  var mine=function(a,b){ return !!S&&!jeq(a,b); };
  ['name','itemId','code','del','orient','kind','memo'].forEach(function(k){ if(!mine(L[k],S&&S[k])){ if(R[k]===undefined)delete loc[k]; else loc[k]=R[k]; } });
  if(!mine(L.pdf,S&&S.pdf)){ var sp=!!(loc.pdf&&rem.pdf&&loc.pdf.url&&loc.pdf.url===rem.pdf.url);   /* 자수 도안 PDF = 밑그림처럼: 같은 주소면 기기에 둔 파일 그대로 */
    if(rem.pdf)loc.pdf={url:rem.pdf.url||'',name:rem.pdf.name||'',size:rem.pdf.size||0,data:sp?(loc.pdf.data||''):''}; else delete loc.pdf; }
  if(!mine(L.base,S&&S.base)){ var same=(loc.base&&loc.base.url)===rem.base.url; loc.base={url:rem.base.url||'',w:rem.base.w,h:rem.base.h,data:same?((loc.base&&loc.base.data)||''):((rem.base&&rem.base.data)||'')}; }
  var Ld=L.doc||{}, Rd=R.doc||{}, Sd=(S&&S.doc)||{};
  if(loc.doc&&rem.doc){
    ['asp','fs','orient','ar','gs','marks','notes'].forEach(function(k){ if(!mine(Ld[k],Sd[k]))loc.doc[k]=JSON.parse(JSON.stringify(rem.doc[k]===undefined?null:rem.doc[k]))||(k==='marks'||k==='notes'?[]:undefined); });
    if(loc.doc.ar===undefined||loc.doc.ar===null)delete loc.doc.ar;
    if(!loc.doc.gs||loc.doc.gs===1)delete loc.doc.gs;
    var Sc={},Lc={},Rc={},live={};
    (Sd.callouts||[]).forEach(function(c){Sc[c.id]=c;}); (Ld.callouts||[]).forEach(function(c){Lc[c.id]=c;}); (Rd.callouts||[]).forEach(function(c){Rc[c.id]=c;});
    loc.doc.callouts.forEach(function(c){ live[c.id]=c; });
    var take=function(rc){ var o=live[rc.id]; if(!o)return JSON.parse(JSON.stringify(rc));   /* 끌고 있던 상자 참조가 안 끊기게 같은 물건에 덮어씀 */
      ['kind','text','value','an'].forEach(function(k){ o[k]=JSON.parse(JSON.stringify(rc[k]===undefined?null:rc[k])); });
      if(rc.moved){ o.moved=true; o.x=rc.x; o.y=rc.y; } else { delete o.moved; }
      if(rc.free)o.free=true; else delete o.free; return o; };
    var out=[];
    (Rd.callouts||[]).forEach(function(rc){ var lc=Lc[rc.id], sc=Sc[rc.id];
      if(S&&lc&&sc&&!jeq(lc,sc))out.push(live[rc.id]);      /* 이 기기에서 고친 글 상자 */
      else if(S&&!lc&&sc){}                                  /* 이 기기에서 지운 글 상자 */
      else out.push(take(rc)); });                           /* 그 밖 = 클라우드 것 */
    (Ld.callouts||[]).forEach(function(lc){ if(Rc[lc.id])return;
      if(!Sc[lc.id])out.push(live[lc.id]);                   /* 이 기기에서 새로 단 글 상자 */
      else if(!jeq(lc,Sc[lc.id]))out.push(live[lc.id]); });  /* 클라우드에선 지웠지만 이 기기에서 고친 것 → 살림 */
    loc.doc.callouts=out;
  } else if(rem.doc&&!loc.doc){ loc.doc=JSON.parse(JSON.stringify(rem.doc)); }
  if(!mine(L.parts,S&&S.parts))loc.parts=JSON.parse(JSON.stringify(rem.parts||[]));
  var lg=((loc.tp&&loc.tp.log)||[]).slice(), key=function(x){return [x.to,x.lbl,x.at,x.ver].join('|');}, seen={};
  lg.forEach(function(x){seen[key(x)]=1;}); ((rem.tp&&rem.tp.log)||[]).forEach(function(x){ if(!seen[key(x)]){ lg.push(x); seen[key(x)]=1; } });
  loc.tp={log:lg};
  loc.ver=Math.max(loc.ver||0,rem.ver||0)+1;
  loc.pngUrl=rem.pngUrl||loc.pngUrl;
  return loc;
}
window._dk2MergeRemote=mergeRemote; window._dk2SnapOf=snapOf;   /* 시험용 */
/* 화면 다시 그리기 — 글 쓰는 중·끄는 중이면 끝난 뒤에 */
var _ptrDown=false;
function rerender(){ var root=$('dosik2-root'); if(!root)return; var ae=document.activeElement;
  if(_ptrDown||(ae&&root.contains(ae)&&/^(TEXTAREA|INPUT|SELECT)$/.test(ae.tagName))){ clearTimeout(st._rrT); st._rrT=setTimeout(rerender,1200); return; }
  renderAll(); }
function cloudPush(r,_try){
  if(!cloudOk()||!r||r.kind==='old')return Promise.resolve(false);
  var live=st.recs.find(function(x){return x.id===r.id;}); if(live)r=live;
  if(r._pushing){ r._pushAgain=true; return r._pushing; }
  _try=_try||0;
  var uid=window.fbUser.uid, pre='dosik2/'+uid+'/'+r.id, merged=false, base0=0, pdfUp=false;
  var chain=cloudDoc().get().then(function(snap){
    var rem=((snap.exists&&snap.data()&&snap.data().items)||{})[r.id];
    base0=rem?(rem.updated||0):0;
    if(!rem||!rem.jsonUrl||!r.syncU||(rem.updated||0)<=r.syncU||rem.updated===r.updated)return;   /* 기준(syncU) 없는 판 = 예전처럼 그대로 올림 */
    /* 클라우드에 이 기기가 모르는 새 판이 있음 → 받아서 합친 뒤 올림 */
    return getRec(rem.jsonUrl,r.id).catch(function(e){ if(_try<4)throw e; return null; }).then(function(j){
      if(!j)return;   /* 여러 번 해도 글 파일이 없음 = 합칠 게 없음 → 이 기기 것을 올림(영영 못 올리는 일 막기) */
      mergeRemote(r,normalizeRec(j)); r.syncU=rem.updated; r.updated=Math.max(Date.now(),(rem.updated||0)+1); merged=true;
      console.info('[도식화] 다른 곳에서 바뀐 판을 받아 합쳤어요',r.id);
      if(r.kind==='emb')return;
      return renderPNG(r).then(function(b){ return blobToData(b); }).then(function(u){ r.png=u; r._pngUp=false; }).catch(function(e){ console.warn('[도식화] 합친 뒤 미리보기 실패',e); });
    });
  });
  chain=chain.then(function(){ if(r.base.url||!r.base.data)return; return upload(pre+'_base.png',dataToBlob(r.base.data)).then(function(u){ r.base.url=u; }); });
  chain=chain.then(function(){ if(r.png&&!r._pngUp)return upload(pre+'.png',dataToBlob(r.png)).then(function(u){ r.pngUrl=u; r._pngUp=true; }); });
  chain=chain.then(function(){ if(r.kind!=='emb'||!r.pdf||r.pdf.url||!r.pdf.data)return;   /* 12-03h 자수 도안 실제 크기 PDF — 못 올려도 그림·글은 올리고, 다음 저장 때 다시 */
    return upload(pre+'.pdf',new Blob([dataToBlob(r.pdf.data)],{type:'application/pdf'})).then(function(u){ r.pdf.url=u; pdfUp=true; })
      .catch(function(e){ console.warn('[도식화] 자수 도안 PDF 올리기 실패',e); if(!r._pdfWarn){ r._pdfWarn=1; toast('PDF를 클라우드에 못 올렸어요 — 이 기기에는 있어요. 다음 저장 때 다시 올려요',4000); } }); });
  /* 11-16d 글 파일은 저장마다 새 이름(jsonPath) — 같은 이름에 두 기기가 번갈아 덮어써서, 합치려고 받은 남의 파일이 이미 내 옛 내용이던 것 */
  var jp='', prevPath='';
  r._pushing=chain.then(function(){ jp=pre+'.'+Number(r.updated||Date.now()).toString(36)+'.json'; return upload(jp,new Blob([JSON.stringify(clean(r))],{type:'application/json'})); })
    .then(function(jsonUrl){
      var rec={id:r.id,name:r.name||'',code:r.code||'',itemId:r.itemId||'',updated:r.updated,del:r.del||0,jsonUrl:jsonUrl,jsonPath:jp,pngUrl:r.pngUrl||'',baseUrl:r.base.url||''}, ref=cloudDoc();
      if(r.kind==='emb')rec.kind='emb';   /* Firestore 는 undefined 못 받음 — 자수 도안일 때만 */
      /* 11-16b2 기록하는 순간 다시 확인(트랜잭션) — 올리는 몇 초 사이 다른 기기가 먼저 썼으면 쓰지 않고 받아 합친 뒤 다시 */
      return window.fbDB.runTransaction(function(tx){ return tx.get(ref).then(function(s){
        var now=((s.exists&&s.data()&&s.data().items)||{})[r.id];
        if(r.syncU&&now&&(now.updated||0)!==base0&&now.updated!==r.updated)throw new Error('DK2_STALE');
        prevPath=(now&&now.jsonPath)||'';
        var o={items:{}}; o.items[r.id]=rec; tx.set(ref,o,{merge:true}); }); }); })
    .then(function(){ if(prevPath&&prevPath!==jp&&prevPath.indexOf('dosik2/'+uid+'/')===0)window.fbStorage.ref().child(prevPath).delete().catch(function(){});   /* 바뀐 옛 글 파일 정리 */
      r.syncU=r.updated; r.snap=snapOf(r); return saveLocal(r); })
    .then(function(){ if(merged){ if(r.id===st.cur)toast('다른 곳에서 바뀐 것과 합쳐서 저장했어요'); rerender(); } else if(pdfUp&&r.id===st.cur)rerender();   /* 12-03i PDF 올라간 뒤 「이 기기에만」 글씨 지우기 */
      return true; })
    .catch(function(e){ if(e&&e.message==='DK2_STALE'&&jp)window.fbStorage.ref().child(jp).delete().catch(function(){});   /* 못 쓴 내 글 파일 지움 */
      if(e&&e.message==='DK2_STALE'&&_try<4){ console.info('[도식화] 올리는 사이 다른 곳이 먼저 저장 — 합쳐서 다시',r.id); return 'retry'; }
      if(e&&e.message==='DK2_NOREC'&&_try<4){ console.info('[도식화] 클라우드 글 파일을 아직 못 받음 — 다시',r.id); return 'retry'; }   /* 합칠 판을 못 받으면 덮지 않고 처음부터 다시 */
      console.warn('[도식화] 클라우드 올리기 실패 — Storage 규칙(dosik2/ 경로) 확인',e); return false; })
    .then(function(ok){ r._pushing=null;
      if(ok==='retry')return cloudPush(r,_try+1);
      if(r._pushAgain){ r._pushAgain=false; cloudPush(r); } return ok; });
  return r._pushing;
}
function pullFrom(items){
  var chain=Promise.resolve(), changed=false;
  Object.keys(items).forEach(function(id){
    var rem=items[id], loc=st.recs.find(function(x){return x.id===id;});
    if(loc&&loc._pushing)return;                               /* 올리는 중 → 올리기가 합침 */
    if(loc&&(loc.updated||0)>=(rem.updated||0)){
      if(loc.updated===rem.updated&&(loc.syncU!==rem.updated||!loc.snap)){ loc.syncU=rem.updated; loc.snap=snapOf(loc); saveLocal(loc); }   /* 같은 판 = 기준 잡기 */
      return; }
    if(loc&&loc.syncU===rem.updated)return;
    chain=chain.then(function(){ return getRec(rem.jsonUrl,id).then(function(j){
      var r=normalizeRec(j), cur2=st.recs.find(function(x){return x.id===id;});
      if(cur2&&cur2._pushing)return;
      if(cur2&&isDirty(cur2)){                                 /* 이 기기에도 아직 안 올린 고친 것 → 합쳐서 다시 올림 */
        mergeRemote(cur2,r); cur2.syncU=rem.updated; cur2.updated=Math.max(Date.now(),(rem.updated||0)+1);
        changed=true; return saveLocal(cur2).then(function(){ refreshPreview(cur2); }); }
      if(cur2&&cur2.base&&cur2.base.data&&cur2.base.url===r.base.url)r.base.data=cur2.base.data;
      if(cur2&&cur2.pdf&&cur2.pdf.data&&r.pdf&&r.pdf.url&&cur2.pdf.url===r.pdf.url)r.pdf.data=cur2.pdf.data;
      r.syncU=rem.updated; r.snap=snapOf(r);
      var put=function(){ var i=st.recs.findIndex(function(x){return x.id===id;}); if(i>=0)st.recs[i]=r; else st.recs.push(r); changed=true; };
      return idbPut(rowOf(r)).then(put,function(e){ console.warn('[도식화] 기기 저장 실패 — 화면엔 보여 줌',id,e); put(); });   /* 12-10b 기기 저장소가 안 열려도 목록이 비지 않게 */
    }).catch(function(e){ console.warn('[도식화] 받기 실패',id,e); }); });
  });
  st.recs.forEach(function(r){ var rem=items[r.id]; if(!rem||(r.updated||0)>(rem.updated||0)) cloudPush(r); });
  return chain.then(function(){ return changed; });
}
/* 12-10b 새로고침하면 보던 탭(도식화)이 로그인보다 먼저 열림 → 그때 받기를 건너뛰고 다시 안 해서, 기기에 저장된 게 없는 화면은 「도식화 0개」로 남았음.
   로그인 전이면 1초마다 보고(최대 3분) 로그인되는 순간 받기·실시간 받기 */
var _loginWait=null;
function pullWhenLogin(){
  if(_loginWait)return; var n=0;
  _loginWait=setInterval(function(){
    if(cloudOk()){ clearInterval(_loginWait); _loginWait=null; if(!st.loaded)return; watchCloud(); cloudPull().then(function(ch){ if(ch)rerender(); }); return; }
    if(++n>=180){ clearInterval(_loginWait); _loginWait=null; }
  },1000);
}
function cloudPull(){
  if(!cloudOk()){ pullWhenLogin(); return Promise.resolve(false); }
  return cloudDoc().get().then(function(snap){ return pullFrom((snap.exists&&snap.data()&&snap.data().items)||{}); })
    .catch(function(e){ console.warn('[도식화] 클라우드 받기 실패',e); return false; });
}
var _watchUid=null, _unwatch=null;
function watchCloud(){   /* 열려 있는 동안 다른 기기 저장을 바로 받음 */
  if(!cloudOk()||!st.loaded)return; if(_unwatch&&_watchUid===window.fbUser.uid)return;
  try{ if(_unwatch)_unwatch(); }catch(e){}
  _watchUid=window.fbUser.uid;
  try{ _unwatch=cloudDoc().onSnapshot(function(snap){ if(snap.metadata&&snap.metadata.hasPendingWrites)return;
      pullFrom((snap.exists&&snap.data()&&snap.data().items)||{}).then(function(ch){ if(ch)rerender(); }); },
    function(e){ console.warn('[도식화] 실시간 받기 끊김',e); _unwatch=null; }); }catch(e){ _unwatch=null; }
}
window.addEventListener('pointerdown',function(){ _ptrDown=true; },true);
window.addEventListener('pointerup',function(){ _ptrDown=false; },true);
window.addEventListener('pointercancel',function(){ _ptrDown=false; },true);
document.addEventListener('visibilitychange',function(){ if(document.visibilityState!=='visible'||!st.loaded)return; watchCloud(); cloudPull().then(function(ch){ if(ch)rerender(); }); });

/* ---------- 불러온 파일 → 옷 그림 기준 좌표(0~1) ---------- */
function normalizeRec(r){
  r.parts=r.parts||[]; r.tp=r.tp||{log:[]}; r.base=r.base||{};
  if(r.doc&&r.doc.baseRect){   // annotate.py 가 만든 도식화.json (종이 좌표) → 0~1
    var br=r.doc.baseRect, bx=br[0],by=br[1],bw=br[2],bh=br[3], d=r.doc;
    d.asp=bh/bw; d.fs=d.fs||DEF_FS; d.orient=orientFromPage(d.page,d.orient||'land'); delete d.page;
    d.callouts=(d.callouts||[]).map(function(c){ var fr=!c.anchor, ap=fr?(c.box?[c.box[0]+c.box[2]/2,c.box[1]+c.box[3]/2]:[bx+bw/2,by+bh/2]):c.anchor, o={id:c.id||newId(),kind:c.kind||'etc',text:c.text||NEW_TEXT,value:'',an:[(ap[0]-bx)/bw,(ap[1]-by)/bh]}; if(fr)o.free=true; if((c.fixed||fr)&&c.box){ o.moved=true; o.x=c.box[0]; o.y=c.box[1]; } return o; });   /* fixed = 클로드가 빈 곳에 놓은 자리 그대로(10-20 아루드 상의) · 12-03d anchor 없음(null) = 화살표 없는 글(free) — 전엔 c.anchor[0] 에서 멈춰 「파일을 읽지 못했어요」 */
    d.marks=(d.marks||[]).map(function(m){ var o={type:m.type}; if(m.prect)o.rn=[(m.prect[0]-bx)/bw,(m.prect[1]-by)/bh,m.prect[2]/bw,m.prect[3]/bh];
      if(m.pat)o.pn=[(m.pat[0]-bx)/bw,(m.pat[1]-by)/bh]; if(m.pspan)o.sn=m.pspan/bw; if(m.dir!=null)o.dir=m.dir; return o; });
    d.notes=(d.notes||[]).map(function(n){return {text:n.text};}); delete d.baseRect;
  }
  if(r.doc){ r.doc.fs=r.doc.fs||DEF_FS; r.doc.callouts.forEach(function(c){ if(c.value==null)c.value=''; }); }
  return r;
}
/* 12-17 사용자 「그림도 도식화탭에서 내가 줄일수있게」: 옷 그림(밑그림)만 줄이는 비율 0.5~1 · 화살표 끝은 따라가고 글 상자·확대 부품은 제자리 */
function gsOf(r){ var v=r&&r.doc&&+r.doc.gs; return v>=0.5&&v<1?v:1; }
function pgeo(r){ return r&&r.doc&&r.doc.ar?{x:0,y:0,w:PAGE_W,h:PAGE_H}:geo(r); }
function toNP(r,p){ var g=pgeo(r); return [(p.x-g.x)/g.w,(p.y-g.y)/g.h]; }
function geo(r){
  pageOf(r);
  if(r.doc&&r.doc.geo)return r.doc.geo;
  var w=r.base.w||4,h=r.base.h||3,s=Math.min((PAGE_W-240)/w,(PAGE_H-240)/h);
  return {x:(PAGE_W-w*s)/2,y:(PAGE_H-h*s)/2,w:w*s,h:h*s};
}

/* ---------- 배치(사용자 10-19): 옷 꽉 · 설명 위/아래 줄 · 가리키는 곳 바로 위아래 · 붐비면 반대 줄 · 그래도 넘치면 두 줄(바깥 줄 지시선은 틈으로) ---------- */
function lines(c){ var t=(c.value||'').trim()||c.text; return t.split(/\s+\/\s+|\n/).filter(Boolean); }
function written(c){ return (c.value||'').trim().length>0; }
function wrapLine(t,fs,maxw,strict){   /* strict = 칸 폭을 넘기지 않음(아루드 빈자리) */
  if(measure(t,fs)<=maxw||t.indexOf(' ')<0)return [t];
  var out=[],cur='';
  t.split(' ').forEach(function(wd){ var cand=(cur+' '+wd).trim(); if(cur&&measure(cand,fs)>maxw){out.push(cur);cur=wd;} else cur=cand; });
  if(cur)out.push(cur);
  if(out.length>1&&measure(out[out.length-1],fs)<maxw*0.3){   /* 한 글자 줄바꿈 금지: 붙여도 칸을 안 넘치면 앞줄에 붙이고, 넘치면 앞줄 끝 단어를 아랫줄로 (10-20) */
    var pv=out[out.length-2], merged=pv+' '+out[out.length-1];
    if(measure(merged,fs)<=maxw*(strict?1:1.08)){ out.pop(); out[out.length-1]=merged; }
    else if(pv.indexOf(' ')>0){ var cut=pv.lastIndexOf(' '); out[out.length-2]=pv.slice(0,cut); out[out.length-1]=pv.slice(cut+1)+' '+out[out.length-1]; } }
  return out;
}
function placeBand(items,xmin,xmax,GAP){
  items.forEach(function(c){ c.x=Math.min(Math.max(c.ax-c.w/2,xmin),xmax-c.w); });
  for(var i=1;i<items.length;i++){ var p=items[i-1]; if(items[i].x<p.x+p.w+GAP)items[i].x=p.x+p.w+GAP; }
  var last=items[items.length-1];
  if(last&&last.x+last.w>xmax){ last.x=xmax-last.w; for(var j=items.length-2;j>=0;j--){ var n=items[j+1]; if(items[j].x+items[j].w+GAP>n.x)items[j].x=n.x-GAP-items[j].w; } }
  return !items.length||items[0].x>=xmin-1;
}
function placeVertical(rows,xmin,xmax,GAP){   /* 여러 줄: 지시선 전부 수직, 안쪽 줄 상자는 바깥 줄 지시선 자리를 비움 → 화살표가 글자·다른 화살표와 안 겹침. 되면 비켜난 정도 합, 안 되면 null */
  var pad=22, dev=0;
  for(var r=0;r<rows.length;r++){
    var forb=[]; rows.slice(r+1).forEach(function(rr){ rr.forEach(function(c){ forb.push(c.ax); }); });
    var row=rows[r].slice().sort(function(a,b){return a.ax-b.ax;}), plan=null;
    ['near','left'].some(function(strat){
      var prevEnd=xmin-GAP, p=[];
      for(var i=0;i<row.length;i++){ var c=row[i], lo=Math.max(prevEnd+GAP,c.ax-c.w+24,xmin), hi=Math.min(c.ax-24,xmax-c.w), ideal=Math.min(Math.max(c.ax-c.w/2,lo),hi), cands=[ideal,lo,hi];
        forb.forEach(function(f){ cands.push(f+pad,f-pad-c.w); });
        var valid=cands.filter(function(x){ return x>=lo-0.01&&x<=hi+0.01&&!forb.some(function(f){return x-pad<f&&f<x+c.w+pad;}); });
        if(!valid.length)return false;
        var x=strat==='near'?valid.reduce(function(a,b){return Math.abs(b-ideal)<Math.abs(a-ideal)?b:a;}):Math.min.apply(null,valid);
        p.push([c,x]); prevEnd=x+c.w; }
      plan=p; return true; });
    if(!plan)return null;
    plan.forEach(function(q){ q[0].x=q[1]; q[0].lx=q[0].ax; dev+=Math.abs(q[1]+q[0].w/2-q[0].ax); });
  }
  return dev;
}
function layout(r){
  if(!r)return; pageOf(r); if(!r.doc)return;
  if(r.doc.ar){ layoutAr(r); return; }   /* 아루드 배치(10-20) */
  var d=r.doc, fs=d.fs, lh=Math.round(fs*1.3), cs=d.callouts, GAP=Math.max(46,Math.round(fs*1.0)), MAXW=Math.min(fs*12.5,(PAGE_W-120)*0.34);   /* 세로 종이는 글 상자 조금 좁게 → 수직 계단 배치 잘 나옴 (annotate.py 와 같음) */
  cs.forEach(function(c){ c.ls=[].concat.apply([],lines(c).map(function(t){return wrapLine(t,fs,MAXW);})); c.w=Math.max.apply(null,[fs*2].concat(c.ls.map(function(t){return measure(t,fs);}))); c.h=c.ls.length*lh; });
  var M=90, minBand=lh*3+110, gw=PAGE_W-2*M, gh=gw*d.asp, maxGh=PAGE_H-2*minBand-60;
  if(gh>maxGh){ gh=maxGh; gw=gh/d.asp; }
  gw*=gsOf(r); gh*=gsOf(r);   /* 12-17 그림 크기 */
  var xmin=60,xmax=PAGE_W-60, free=cs.filter(function(c){return !c.moved;}), g, plan, pad=30, nfN=Math.max(60,fs*1.5), nN=(d.notes||[]).length, padTop=nN?50+nN*(nfN*1.5+20)+10:pad;
  function rowsFor(all){   /* 한 줄에 다 들어가면 한 줄. 아니면 2줄(→3줄)로 나누는 모든 경우 중 지시선을 전부 수직으로 세울 수 있는 것(10-20, annotate.py 와 같은 순서·규칙) */
    if(placeBand(all,xmin,xmax,GAP))return {mode:'one',rows:[all]};
    var k=all.length,best=null;
    [2,3].some(function(n){ if((n===2&&k>12)||(n===3&&k>7))return false;
      for(var m=0,total=Math.pow(n,k);m<total;m++){ var asg=new Array(k),t=m; for(var i=k-1;i>=0;i--){ asg[i]=t%n; t=Math.floor(t/n); }
        var used={}; asg.forEach(function(a){used[a]=1;}); if(Object.keys(used).length<n)continue;
        var rows=[]; for(var r=0;r<n;r++)rows.push(all.filter(function(_,j){return asg[j]===r;}));
        var dev=placeVertical(rows,xmin,xmax,GAP); if(dev!=null&&(best==null||dev<best.dev))best={dev:dev,rows:rows}; }
      return !!best; });
    if(best)return {mode:'vert',rows:best.rows};
    for(var n=2;n<=4;n++){ var rows=[]; for(var i=0;i<n;i++)rows.push(all.filter(function(_,j){return j%n===i;}));
      if(rows.every(function(rw){return placeBand(rw,xmin,xmax,GAP);})||n===4)return {mode:'route',rows:rows}; } }
  function bandH(pb){ var rs=pb.rows.filter(function(rw){return rw.length;}); if(!rs.length)return 0;
    return 40+rs.reduce(function(s,rw){return s+Math.max.apply(null,rw.map(function(c){return c.h;}));},0)+34*(rs.length-1); }
  function planBands(g){
    cs.forEach(function(c){ c.ax=g.x+c.an[0]*g.w; c.ay=g.y+c.an[1]*g.h; c.band=c.an[1]<0.5?'top':'bottom'; c.lx=null; });
    var need=function(b){ var a=free.filter(function(c){return c.band===b;}); return a.reduce(function(s,c){return s+c.w;},0)+GAP*Math.max(0,a.length-1); };
    for(var k=0;k<free.length;k++)[['top','bottom'],['bottom','top']].forEach(function(p){
      if(need(p[0])>xmax-xmin){ var cand=free.filter(function(c){return c.band===p[0]&&Math.abs(c.an[1]-0.5)<=0.15&&need(p[1])+c.w+GAP<=xmax-xmin;}); if(cand.length){   /* 10-20: 가운데쯤 가리키는 것만, 반대 줄에 한 줄로 들어갈 때만 옮김 */ cand.sort(function(a,b){return Math.abs(a.an[1]-0.5)-Math.abs(b.an[1]-0.5);}); cand[0].band=p[1]; } } });
    var o={}; ['top','bottom'].forEach(function(band){ o[band]=rowsFor(free.filter(function(c){return c.band===band;}).sort(function(a,b){return a.ax-b.ax;})); });
    return o;
  }
  /* 옷 크기(10-20): 큰 것부터 4%씩 줄여 가며 화살표가 수직으로 서는(한 줄 또는 계단) 가장 큰 크기 · 메모(워싱 등) 자리는 위에 비움 */
  function trySize(w){ var h=w*d.asp, g2={x:(PAGE_W-w)/2,y:(PAGE_H-h)/2+10,w:w,h:h}, p2=planBands(g2), ht=bandH(p2.top), hb=bandH(p2.bottom);
    if(g2.y-ht>=padTop&&g2.y+h+hb<=PAGE_H-pad)return {g:g2,p:p2};
    var room=PAGE_H-padTop-pad-ht-hb; if(room>=h){ g2.y=padTop+ht+(room-h)/2; return {g:g2,p:planBands(g2)}; }
    return null; }
  var gw0=gw, best=null, first=null;
  for(var k=0;k<15;k++){ var res=trySize(gw0*(1-0.04*k)); if(!res)continue; first=first||res; if(res.p.top.mode!=='route'&&res.p.bottom.mode!=='route'){ best=res; break; } }
  if(best||first){ g=(best||first).g; plan=planBands(g); }   /* 마지막으로 시험한 크기의 시작점이 남지 않게 다시 계산 */
  else { gw=gw0*0.44; gh=gw*d.asp; g={x:(PAGE_W-gw)/2,y:(PAGE_H-gh)/2+10,w:gw,h:gh}; plan=planBands(g); }
  d.geo=g;
  d.marks.forEach(function(m){ if(m.rn)m.r2=[g.x+m.rn[0]*g.w,g.y+m.rn[1]*g.h,m.rn[2]*g.w,m.rn[3]*g.h]; if(m.pn)m.p2=[g.x+m.pn[0]*g.w,g.y+m.pn[1]*g.h]; if(m.sn!=null)m.s2=m.sn*g.w; });
  ['top','bottom'].forEach(function(band){
    var pb=plan[band], rows=pb.rows, edge=band==='top'?g.y-40:g.y+g.h+40, inner=[];
    if(pb.mode==='vert'){ placeVertical(rows,xmin,xmax,GAP);
      rows.forEach(function(row){ if(!row.length)return; row.forEach(function(c){ c.y=band==='top'?edge-c.h:edge; }); var rh=Math.max.apply(null,row.map(function(c){return c.h;})); edge=band==='top'?edge-rh-34:edge+rh+34; });
      return; }
    rows.forEach(function(row,ri){ if(!row.length)return; var rh=Math.max.apply(null,row.map(function(c){return c.h;}));
      row.forEach(function(c){ c.y=band==='top'?edge-c.h:edge; c.lx=Math.min(Math.max(c.ax,c.x+24),c.x+c.w-24);
        if(ri>0&&inner.some(function(b){return b.x-12<c.lx&&c.lx<b.x+b.w+12;})){
          var ed=inner.map(function(b){return [b.x,b.x+b.w];}).sort(function(a,b){return a[0]-b[0];}), gaps=[], l=xmin;
          ed.forEach(function(e){ if(e[0]-l>40)gaps.push([l,e[0]]); l=Math.max(l,e[1]); }); if(xmax-l>40)gaps.push([l,xmax]);
          if(gaps.length){ var g0=gaps.sort(function(a,b){return Math.abs((a[0]+a[1])/2-c.ax)-Math.abs((b[0]+b[1])/2-c.ax);})[0];
            c.lx=Math.min(Math.max(c.ax,g0[0]+20),g0[1]-20); c.x=Math.min(Math.max(c.lx-c.w/2,xmin),xmax-c.w); } } });
      inner.push.apply(inner,row); edge=band==='top'?edge-rh-34:edge+rh+34; });
  });
  cs.forEach(function(c){
    var lx=Math.min(Math.max(c.moved?c.ax:(c.lx==null?c.ax:c.lx),c.x+24),c.x+c.w-24);
    if(!c.moved){ c.sx=lx; c.sy=c.band==='top'?c.y+c.h+12:c.y-12; }
    else if(c.ay>c.y+c.h){ c.sx=lx; c.sy=c.y+c.h+12; }
    else if(c.ay<c.y){ c.sx=lx; c.sy=c.y-12; }
    else if(c.ax<c.x){ c.sx=c.x-20; c.sy=c.y+lh/2; }
    else { c.sx=c.x+c.w+20; c.sy=c.y+lh/2; }
  });
}

/* ---------- 아루드 배치(10-20, dosik-ai/learn/아루드_도식화_규칙.md): A4 세로 · 앞판 위 · 뒷판 아래
   긴 옷 diag = 앞판 왼쪽 위 / 뒷판 오른쪽 아래, 설명은 앞판 오른쪽(A)·뒷판 왼쪽(B) 빈자리에 세로로 쌓기
   넓은 옷 stack = 앞판 위 가운데 / 뒷판 아래 가운데, 설명은 각 옷 왼쪽(L)·오른쪽(R)
   밑그림은 종이 전체(앞·뒤 배치 끝난 그림) → 옷 크기는 고정, 글씨 크기를 바꾸면 설명만 다시 쌓음. annotate_ar.py 와 같은 규칙 ---------- */
function arRegionFor(d,c){
  var A=d.ar, f=A.views.f, b=A.views.b, x=c.an[0], y=c.an[1];
  var inV=function(v){ return x>=v[0]-0.02&&x<=v[0]+v[2]+0.02&&y>=v[1]-0.02&&y<=v[1]+v[3]+0.02; };
  var dist=function(v){ return Math.hypot(x-(v[0]+v[2]/2),y-(v[1]+v[3]/2)); };
  var front=inV(f)&&!inV(b)?true:(!inV(f)&&inV(b)?false:dist(f)<=dist(b));
  if(A.mode==='diag'){ var k=front?(y<b[1]?'A':'B'):(y<f[1]+f[3]?'A':'B'); if(k==='B'&&A.regions&&A.regions.C&&y>=A.regions.C.r[1])k='C'; return k; }   /* C = 아래 확대 그림 옆 빈자리 */
  var v=front?f:b; return (x<v[0]+v[2]/2?'L':'R')+(front?'f':'b');
}
function arLeadEnd(c,lh){ var x0=c.x,x1=c.x+c.w,y0=c.y,y1=c.y+c.h;
  if(c.ax>x1+10)return [x1+14,y0+lh*0.5]; if(c.ax<x0-10)return [x0-14,y0+lh*0.5];
  if(c.ay<y0)return [Math.min(Math.max(c.ax,x0+20),x1-20),y0-12]; return [Math.min(Math.max(c.ax,x0+20),x1-20),y1+12]; }
function segCross(p,q){ var d=(p[2]-p[0])*(q[3]-q[1])-(p[3]-p[1])*(q[2]-q[0]); if(Math.abs(d)<1e-9)return false;
  var t=((q[0]-p[0])*(q[3]-q[1])-(q[1]-p[1])*(q[2]-q[0]))/d, u=((q[0]-p[0])*(p[3]-p[1])-(q[1]-p[1])*(p[2]-p[0]))/d; return t>0.01&&t<0.99&&u>0.01&&u<0.99; }
function layoutAr(r){
  var d=r.doc, fs=d.fs, lh=Math.round(fs*1.3), GAP=34, _s=gsOf(r), g=d.geo={x:PAGE_W*(1-_s)/2,y:PAGE_H*(1-_s)/2,w:PAGE_W*_s,h:PAGE_H*_s}, R={};   /* 12-17 그림 크기 _s */
  if(d.ar.mode==='free'){   /* 10-20 빈 곳 배치(넓은 상의): 상자 자리는 고정, 새 화살표만 가리키는 곳 오른쪽에 */
    d.marks.forEach(function(m){ if(m.rn)m.r2=[g.x+m.rn[0]*g.w,g.y+m.rn[1]*g.h,m.rn[2]*g.w,m.rn[3]*g.h]; if(m.pn)m.p2=[g.x+m.pn[0]*g.w,g.y+m.pn[1]*g.h]; if(m.sn!=null)m.s2=m.sn*g.w; });
    d.callouts.forEach(function(c){ c.ax=g.x+c.an[0]*g.w; c.ay=g.y+c.an[1]*g.h; c.band='F';
      c.ls=[].concat.apply([],lines(c).map(function(t){return wrapLine(t,fs,fs*30,true);})); c.w=Math.max.apply(null,[fs*2].concat(c.ls.map(function(t){return measure(t,fs);}))); c.h=c.ls.length*lh;
      if(!c.moved){ c.x=Math.min(Math.max(c.ax+80,30),PAGE_W-c.w-30); c.y=Math.min(Math.max(c.ay-lh/2,30),PAGE_H-c.h-30); }
      var e=arLeadEnd(c,lh); c.sx=e[0]; c.sy=e[1]; });
    return; }
  d.marks.forEach(function(m){ if(m.rn)m.r2=[g.x+m.rn[0]*g.w,g.y+m.rn[1]*g.h,m.rn[2]*g.w,m.rn[3]*g.h]; if(m.pn)m.p2=[g.x+m.pn[0]*g.w,g.y+m.pn[1]*g.h]; if(m.sn!=null)m.s2=m.sn*g.w; });
  Object.keys(d.ar.regions||{}).forEach(function(k){ var q=d.ar.regions[k]; R[k]={x0:q.r[0]*PAGE_W,y0:q.r[1]*PAGE_H,x1:q.r[2]*PAGE_W,y1:q.r[3]*PAGE_H,al:q.al}; });
  var keys=Object.keys(R); if(!keys.length)return;
  var meas=function(c){ var rg=R[c.band], maxw=Math.max(fs*4,Math.min(fs*12.5,rg.x1-rg.x0));
    c.ls=[].concat.apply([],lines(c).map(function(t){return wrapLine(t,fs,maxw,true);})); c.w=Math.max.apply(null,[fs*2].concat(c.ls.map(function(t){return measure(t,fs);}))); c.h=c.ls.length*lh; };
  d.callouts.forEach(function(c){ c.ax=g.x+c.an[0]*g.w; c.ay=g.y+c.an[1]*g.h; c.band=arRegionFor(d,c); if(!R[c.band])c.band=keys[0]; meas(c); });
  var free=d.callouts.filter(function(c){return !c.moved;});
  var hsum=function(k){ var a=free.filter(function(c){return c.band===k;}); return a.reduce(function(s,c){return s+c.h;},0)+GAP*Math.max(0,a.length-1); };
  var pairs=d.ar.mode==='diag'?[['A','B'],['B','C']]:[['Lf','Rf'],['Lb','Rb']];   /* 한쪽 빈자리가 넘치면 짝 빈자리로 (annotate_ar.py 와 같음) */
  pairs.forEach(function(pr){ if(!R[pr[0]]||!R[pr[1]])return; [[pr[0],pr[1]],[pr[1],pr[0]]].forEach(function(ko){ var k=ko[0],o=ko[1];
    for(var guard=0;guard<20&&hsum(k)>R[k].y1-R[k].y0;guard++){ var ro=R[o], dst=function(c){ return Math.hypot(Math.max(ro.x0-c.ax,0,c.ax-ro.x1),Math.max(ro.y0-c.ay,0,c.ay-ro.y1)); }, cand=free.filter(function(c){return c.band===k;}).sort(function(a,b){return dst(a)-dst(b);})[0];   /* 옮길 빈자리에 가장 가까운 설명부터 */
      if(!cand)break; cand.band=o; meas(cand); if(hsum(o)>R[o].y1-R[o].y0){ cand.band=k; meas(cand); break; } } }); });
  keys.forEach(function(k){ var rg=R[k], items=free.filter(function(c){return c.band===k;}).sort(function(a,b){return a.ay-b.ay;});
    var place=function(){ items.forEach(function(c){ c.x=rg.al==='l'?rg.x0:rg.x1-c.w; c.y=Math.min(Math.max(c.ay-lh*0.5,rg.y0),rg.y1-c.h); });
      for(var i=1;i<items.length;i++){ var p=items[i-1]; if(items[i].y<p.y+p.h+GAP)items[i].y=p.y+p.h+GAP; }
      var last=items[items.length-1]; if(last&&last.y+last.h>rg.y1){ last.y=rg.y1-last.h; for(var j=items.length-2;j>=0;j--){ var n=items[j+1]; if(items[j].y+items[j].h+GAP>n.y)items[j].y=n.y-GAP-items[j].h; } } };
    for(var it=0;it<items.length*2+1;it++){ place(); var sw=false;   /* 이웃 지시선이 엇갈리면 순서 바꿔 다시 쌓기 */
      for(var i=0;i<items.length-1;i++){ var a=items[i],b=items[i+1],ea=arLeadEnd(a,lh),eb=arLeadEnd(b,lh);
        if(segCross([a.ax,a.ay,ea[0],ea[1]],[b.ax,b.ay,eb[0],eb[1]])){ items[i]=b; items[i+1]=a; sw=true; break; } }
      if(!sw)break; } });
  d.callouts.forEach(function(c){ var e=arLeadEnd(c,lh); c.sx=e[0]; c.sy=e[1]; });
}

/* ---------- 종이 그리기(화면·내보내기 공용) ---------- */
function arrowhead(x,y,fx,fy,s){   /* 10-20 사용자 지정: 열린 V자 촉(선 두 개), 채운 삼각형 아님 */
  var d=Math.hypot(x-fx,y-fy)||1,ux=(x-fx)/d,uy=(y-fy)/d,L=s*1.05,bx=x-ux*L,by=y-uy*L,nx=-uy*L*0.5,ny=ux*L*0.5;
  return '<path d="M'+(bx+nx).toFixed(1)+','+(by+ny).toFixed(1)+' L'+x.toFixed(1)+','+y.toFixed(1)+' L'+(bx-nx).toFixed(1)+','+(by-ny).toFixed(1)+'" fill="none" stroke="#231f20" stroke-width="'+LEADER_W+'" stroke-linecap="round" stroke-linejoin="round"/>'; }
function foldArrow(p,s,dir){ var x=p[0],y=p[1],x0=dir>0?x-s:x+s,x1=dir>0?x+s:x-s,tip=[x1+dir*s*0.05,y+s*0.45],a=Math.atan2(tip[1]-y,tip[0]-x1),hs=Math.max(s*0.5,11);
  var l=[tip[0]-hs*Math.cos(a-0.5),tip[1]-hs*Math.sin(a-0.5)],rr=[tip[0]-hs*Math.cos(a+0.5),tip[1]-hs*Math.sin(a+0.5)];
  return '<path d="M'+x0+','+y+' Q'+x+','+(y-s*0.55)+' '+x1+','+y+' L'+tip[0]+','+tip[1]+'" fill="none" stroke="#e8402c" stroke-width="3.6" stroke-linecap="round"/><path d="M'+tip[0]+','+tip[1]+' L'+l[0]+','+l[1]+' L'+rr[0]+','+rr[1]+' Z" fill="#e8402c"/>'; }
function partSVG(r,p,ui,opt2){ var g=pgeo(r),x=g.x+p.pn[0]*g.w,y=g.y+p.pn[1]*g.h, def=p.k==='custom'?null:allParts().find(function(z){return z.k===p.k;}), on=ui&&st.selPart===p.id;
  var src=(opt2&&opt2[p.src])||p.src, inner=def?def.svg:'<image href="'+esc(src)+'" x="-40" y="-40" width="80" height="80" preserveAspectRatio="xMidYMid meet"/>', hw=(def?def.w:80)/2+8, hh=(def?def.h:80)/2+8;
  return '<g class="pt" data-pid="'+p.id+'" transform="translate('+x.toFixed(1)+','+y.toFixed(1)+')'+(p.r?' rotate('+p.r+')':'')+' scale('+p.s+')">'+(on?'<rect x="'+(-hw)+'" y="'+(-hh)+'" width="'+(hw*2)+'" height="'+(hh*2)+'" fill="none" stroke="#e0a800" stroke-width="3" stroke-dasharray="8 6"/>':'')+inner+'</g>'; }
function sheetSVG(r,opt){   /* opt.ui=화면(선택·옮기기 표시) / opt.noBase=내보내기용(밑그림은 캔버스에 따로 그림) */
  opt=opt||{}; layout(r);
  var s='', g=geo(r), base=(r.base&&(r.base.data||r.base.url))||r.png||'';
  if(!opt.noBase)s+='<rect width="'+PAGE_W+'" height="'+PAGE_H+'" fill="#ffffff"/>'+(base?'<image href="'+esc(base)+'" x="'+g.x+'" y="'+g.y+'" width="'+g.w+'" height="'+g.h+'"/>':'');
  if(r.doc){
    var d=r.doc, fs=d.fs, lh=Math.round(fs*1.3), ah=Math.round(fs*0.46);
    d.marks.forEach(function(m,i){
      if(m.type==='care'||m.type==='main'){ var q=m.r2; s+='<rect class="lb" data-mi="'+i+'" x="'+q[0]+'" y="'+q[1]+'" width="'+q[2]+'" height="'+q[3]+'" fill="'+(m.type==='care'?'#f7f3b8':'#f4b8c8')+'" stroke="#9a9a9a" stroke-width="1.5"/>'; }
      else if(m.type==='fold'&&m.p2)s+=foldArrow(m.p2,m.s2||20,m.dir||1);
      else if(m.type==='spot'&&m.p2)s+='<circle cx="'+m.p2[0]+'" cy="'+m.p2[1]+'" r="'+(m.s2||30)+'" fill="none" stroke="#231f20" stroke-width="2" stroke-dasharray="6 5"/>';
    });
    (d.notes||[]).forEach(function(n,i){ var nf=Math.max(60,fs*1.5),x=60,y=50+i*(nf*1.5+20),tw=measure(n.text,nf);
      s+='<rect x="'+x+'" y="'+y+'" width="'+(tw+50).toFixed(0)+'" height="'+(nf*1.5).toFixed(0)+'" fill="#fff" stroke="#f0a0a8" stroke-width="3"/><text x="'+(x+25)+'" y="'+(y+nf*1.1).toFixed(0)+'" font-size="'+nf+'" font-weight="700" fill="#231f20" font-family=\''+FONT_STACK+'\'>'+esc(n.text)+'</text>'; });
    d.callouts.forEach(function(c){ if(c.free)return; s+='<line x1="'+c.ax.toFixed(1)+'" y1="'+c.ay.toFixed(1)+'" x2="'+c.sx.toFixed(1)+'" y2="'+c.sy.toFixed(1)+'" stroke="#231f20" stroke-width="'+LEADER_W+'"/>'+arrowhead(c.sx,c.sy,c.ax,c.ay,ah); });
    if(opt.ui)d.callouts.forEach(function(c){ if(c.free||(!st.moving&&st.sel!==c.id))return; s+='<circle class="ah" data-cid="'+c.id+'" cx="'+c.ax.toFixed(1)+'" cy="'+c.ay.toFixed(1)+'" r="13" fill="#fff1a1" stroke="#231f20" stroke-width="2.4"/>'; });
    d.callouts.forEach(function(c){ var on=opt.ui&&st.sel===c.id, w=written(c);
      if(!opt.ui&&!w)return;   /* 내보내기·작지: 안 쓴 예시 글은 빼고 */
      s+='<g class="co" data-cid="'+c.id+'">';
      if(opt.ui)s+='<rect x="'+(c.x-10)+'" y="'+(c.y-6)+'" width="'+(c.w+20)+'" height="'+(c.h+12)+'" fill="'+(on?'#fff1a1':'#ffffff')+'" fill-opacity="'+(on?1:0.01)+'" stroke="'+(on?'#231f20':(st.moving?'#c9c3b8':'none'))+'" stroke-width="2"'+(st.moving&&!on?' stroke-dasharray="8 6"':'')+'/>';
      s+=c.ls.map(function(t,k){ return '<text x="'+c.x+'" y="'+(c.y+(k+0.78)*lh).toFixed(1)+'" font-size="'+fs+'" font-family=\''+FONT_STACK+'\' fill="'+(w?'#231f20':'#a39d93')+'">'+esc(t)+'</text>'; }).join('')+'</g>'; });
  }
  (r.parts||[]).forEach(function(p){ s+=partSVG(r,p,opt.ui,opt.srcMap); });
  return s;
}
/* 화살표가 붙지 않은 예시 글의 지시선도 내보내기에서 빼기 */
function sheetSVGExport(r,srcMap){
  var keep=r.doc?r.doc.callouts:null;
  if(keep){ r.doc.callouts=keep.filter(written); }
  try{ return sheetSVG(r,{noBase:true,srcMap:srcMap}); } finally { if(keep)r.doc.callouts=keep; layout(r); }
}
function loadImg(src,cors){ return new Promise(function(res,rej){ var im=new Image(); if(cors&&!/^data:/.test(src))im.crossOrigin='anonymous'; im.onload=function(){res(im);}; im.onerror=function(){rej(new Error('그림을 못 불러왔어요'));}; im.src=src; }); }
function renderPNG(r){   /* 종이 PNG(Blob) — A4 가로 3300×2334 / 세로 2334×3300 / 넓은 가로 3968×2334 */
  pageOf(r); var cv=document.createElement('canvas'); cv.width=PAGE_W; cv.height=PAGE_H; var cx=cv.getContext('2d');
  cx.fillStyle='#fff'; cx.fillRect(0,0,PAGE_W,PAGE_H); layout(r);
  var g=geo(r), base=(r.base&&(r.base.data||r.base.url))||r.png;
  return (base?loadImg(base,true).then(function(im){ cx.drawImage(im,g.x,g.y,g.w,g.h); }):Promise.resolve())
    .then(function(){ return inlineSrcs(r); })
    .then(function(map){ pageOf(r); var svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+PAGE_W+'" height="'+PAGE_H+'" viewBox="0 0 '+PAGE_W+' '+PAGE_H+'">'+sheetSVGExport(r,map)+'</svg>';
      return loadImg('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)); })
    .then(function(ov){ cx.drawImage(ov,0,0,PAGE_W,PAGE_H); return new Promise(function(res){ cv.toBlob(function(b){res(b);},'image/png'); }); });
}
function inlineSrcs(r){ var map={}, urls=(r.parts||[]).map(function(p){return p.src;}).filter(function(u){return u&&!/^data:/.test(u);});
  return Promise.all(urls.map(function(u){ return fetch(u,{mode:'cors'}).then(function(x){return x.blob();}).then(blobToData).then(function(d){ map[u]=d; }).catch(function(){}); })).then(function(){ return map; }); }
/* 클라우드에 못 올릴 때 작지에 넣는 그림 — 가로 1800px JPEG 로 줄여서(앱 저장 공간 보호, 작지 사진 폴백과 같은 생각) */
function smallData(blob){ return blobToData(blob).then(function(u){ return loadImg(u); }).then(function(im){ var s=Math.min(1,1800/Math.max(im.naturalWidth,im.naturalHeight)), cv=document.createElement('canvas'); cv.width=Math.round(im.naturalWidth*s); cv.height=Math.round(im.naturalHeight*s); var cx=cv.getContext('2d'); cx.fillStyle='#fff'; cx.fillRect(0,0,cv.width,cv.height); cx.drawImage(im,0,0,cv.width,cv.height); return cv.toDataURL('image/jpeg',0.86); }); }
function blobToData(b){ return new Promise(function(res){ var fr=new FileReader(); fr.onload=function(){res(fr.result);}; fr.readAsDataURL(b); }); }
function refreshPreview(r){ if(!r||r.kind==='old'||r.kind==='emb')return Promise.resolve();
  return renderPNG(r).then(function(b){ return blobToData(b); }).then(function(u){ r.png=u; r._pngUp=false; return persist(r,true); }).catch(function(e){ console.warn('[도식화] 미리보기 그림 실패',e); }); }

/* ---------- 상태 ---------- */
function stat(r){
  if(r.kind==='old')return {cls:'old',t:'옛 도식화 · 그림만'};
  if(r.kind==='emb')return r.pdf?{cls:'done',t:'실제 크기 PDF'}:{cls:'text',t:'그림만 · PDF 없음'};
  if(!r.doc)return {cls:'base',t:'밑그림만 · 설명 상자 전'};
  var n=r.doc.callouts.length,w=r.doc.callouts.filter(written).length;
  return w===n?{cls:'done',t:'글 다 씀 '+w+'/'+n}:{cls:'text',t:'글 쓰는 중 '+w+'/'+n};
}
function needStatus(r){
  var o={main:false,care:false,stitch:false,band:false,lining:false};
  if(r.doc){ r.doc.marks.forEach(function(m){ if(m.type==='main')o.main=true; if(m.type==='care')o.care=true; });
    r.doc.callouts.forEach(function(c){ var t=(c.value||'')+' '+(c.text||''); if(/메인\s*,?\s*(·|케어)?\s*라벨|메인라벨/.test(t))o.main=true; if(/케어\s*라벨/.test(t))o.care=true; });   /* 10-20 라벨 상자를 그림에서 뺀 도식화도 설명 글로 확인 */
    r.doc.callouts.forEach(function(c){ if(c.kind==='stitch'||c.kind==='tuck')o.stitch=true; if(c.kind==='band')o.band=true; if(c.kind==='lining')o.lining=true; }); }
  (r.parts||[]).forEach(function(p){ var def=allParts().find(function(x){return x.k===p.k;}); if(def&&def.need)o[def.need]=true; });
  return o;
}

/* ---------- 화면 뼈대(한 번만) ---------- */
function shell(){
  var host=$('dosik2-root'); if(host)return host;
  var pane=$('pane-dosik'); if(!pane)return null;
  pane.innerHTML='<div id="dosik2-root" class="dk2" data-view="detail">'
   +'<div class="dk2-top"><h1>도식화</h1><div class="dk2-grow"></div>'
   +'<input id="dk2-q" class="dk2-search" placeholder="품번·이름 검색" autocomplete="off" aria-label="도식화 검색">'
   +'<button class="dk2-btn" id="dk2-import" type="button">도식화 파일 불러오기</button></div>'
   +'<div class="dk2-body">'
   + '<aside class="dk2-col dk2-list" id="dk2-list" aria-label="도식화 목록"><div class="dk2-col-h"><span id="dk2-list-t">도식화</span> <span class="dk2-n" id="dk2-list-n"></span><div class="dk2-grow"></div><button class="dk2-btn sm dk2-drawer-x" id="dk2-list-x" type="button">닫기</button></div>'
   +  '<div class="dk2-seg" id="dk2-seg" role="tablist" aria-label="도식화·자수 도안"></div><div id="dk2-embadd"></div>'
   +  '<div class="dk2-chips" id="dk2-chips"></div><div class="dk2-scroll" id="dk2-cards"></div></aside>'
   + '<main class="dk2-col dk2-stage" id="dk2-stage">'
   +  '<div class="dk2-stage-bar"><button class="dk2-btn sm dk2-back" id="dk2-back" type="button">목록</button>'
   +   '<div class="dk2-ttl"><b id="dk2-ttl"></b><span id="dk2-sub"></span></div><div class="dk2-grow"></div>'
   +   '<button class="dk2-btn sm" id="dk2-info" type="button">정보</button><button class="dk2-btn" id="dk2-pdf" type="button" hidden>실제 크기 PDF</button><button class="dk2-btn" id="dk2-png" type="button" hidden>PNG 저장</button><button class="dk2-btn" id="dk2-export" type="button">내보내기</button>'
   +   '<button class="dk2-btn save" id="dk2-save" type="button">저장</button></div>'
   +  '<div class="dk2-tool" role="toolbar" aria-label="편집 도구">'
   +   '<button class="dk2-btn sm" id="dk2-add" type="button" aria-pressed="false">＋ 화살표</button><button class="dk2-btn sm" id="dk2-addtext" type="button" aria-pressed="false">＋ 글</button><button class="dk2-btn sm" id="dk2-move" type="button" aria-pressed="false">상자 옮기기</button>'
   +   '<button class="dk2-btn sm dk2-phone" id="dk2-parts" type="button">부품</button><span class="dk2-sep" aria-hidden="true"></span>'
   +   '<span class="dk2-fs" role="group" aria-label="글씨 크기"><button class="dk2-btn sm" id="dk2-fs-down" type="button">글씨 −</button><b id="dk2-fs-val">20pt</b><button class="dk2-btn sm" id="dk2-fs-up" type="button">글씨 +</button></span>'
   +   '<span class="dk2-fs" role="group" aria-label="그림 크기"><button class="dk2-btn sm" id="dk2-gs-down" type="button" title="옷 그림만 5% 작게 (글 상자·확대 부품은 제자리)">그림 −</button><b id="dk2-gs-val">100%</b><button class="dk2-btn sm" id="dk2-gs-up" type="button" title="옷 그림 5% 크게 (100%까지)">그림 +</button></span>'
   +   '<div class="dk2-grow"></div><button class="dk2-btn sm" id="dk2-zoom" type="button" aria-pressed="false">크게 보기</button></div>'
   +  '<div class="dk2-embtool" id="dk2-embtool"><span>보기용 그림이에요. 자수 집에는 <b>실제 크기 PDF</b>를 보내고, 인쇄는 100%(맞춤 끄기)로 — 도안의 cm 막대를 자로 재서 확인</span><div class="dk2-grow"></div><button class="dk2-btn sm" id="dk2-ezoom" type="button" aria-pressed="false">크게 보기</button></div>'
   +  '<div class="dk2-paper" id="dk2-paper"><svg id="dk2-sheet" viewBox="0 0 '+PAGE_W+' '+PAGE_H+'" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="도식화 종이"></svg><img id="dk2-embimg" class="dk2-embimg" alt="자수 도안"><div class="dk2-empty" id="dk2-empty" hidden></div></div><div class="dk2-pbar" id="dk2-pbar" role="group" aria-label="고른 부품" hidden><b id="dk2-pname"></b><button class="dk2-btn sm" data-pbar="-" type="button">작게</button><button class="dk2-btn sm" data-pbar="+" type="button">크게</button><button class="dk2-btn sm" data-pbar="l45" type="button">왼쪽 45°</button><button class="dk2-btn sm" data-pbar="r45" type="button">오른쪽 45°</button><button class="dk2-btn sm" data-pbar="l" type="button">왼쪽 90°</button><button class="dk2-btn sm" data-pbar="r" type="button">오른쪽 90°</button><button class="dk2-btn sm" data-pbar="del" type="button">빼기</button></div>'
   +  '<div class="dk2-hint" id="dk2-hint"></div></main>'
   + '<aside class="dk2-col dk2-side" id="dk2-side" aria-label="글쓰기와 부품"><div class="dk2-scroll" id="dk2-side-in"></div></aside>'
   +'</div><div id="dk2-float"></div><div id="dk2-modal"></div>'
   +'<input type="file" id="dk2-file" accept=".json,image/*" multiple hidden><input type="file" id="dk2-file-part" accept="image/*" hidden><input type="file" id="dk2-file-emb" accept="image/*,.pdf,application/pdf" multiple hidden></div>';
  wire();
  return $('dosik2-root');
}
function fitHeight(){ var root=$('dosik2-root'); if(!root)return; if(st.side||isPhone()){ root.style.height=''; return; }
  var top=root.getBoundingClientRect().top; root.style.height=Math.max(520,window.innerHeight-top-12)+'px'; }

/* ---------- 목록 ---------- */
function allRecs(){ return st.recs.filter(function(r){return !r.del;}).sort(function(a,b){return (b.updated||0)-(a.updated||0);}).concat(st.old); }
function inTab(r,t){ return (t||st.tab)==='emb'?r.kind==='emb':r.kind!=='emb'; }
function tabRecs(t){ return allRecs().filter(function(r){ return inTab(r,t); }); }
function isEmbView(){ var r=cur(); return r?r.kind==='emb':st.tab==='emb'; }
function setTab(t){ if(st.tab===t)return; st.curBy[st.tab]=st.cur; st.tab=t; var c=st.curBy[t], list=tabRecs();
  st.cur=(c&&list.some(function(x){return x.id===c;}))?c:((list[0]||{}).id||null);
  Object.assign(st,{sel:null,selPart:null,placing:null,adding:false,addingText:false,moving:false,brand:'전체'}); renderAll(); }
function openRec(id){ var r=st.recs.concat(st.old).find(function(x){return x.id===id;});
  if(r){ var t=r.kind==='emb'?'emb':'dosik'; if(st.tab!==t){ st.curBy[st.tab]=st.cur; st.tab=t; st.brand='전체'; } }
  Object.assign(st,{cur:id,sel:null,selPart:null,placing:null,adding:false,addingText:false,moving:false,view:'detail',listOpen:false}); applyView(); renderAll(); }
function thumbSrc(r){ return r.png||r.pngUrl||(r.base&&(r.base.data||r.base.url))||''; }
function renderList(){
  var all=allRecs(), nD=all.filter(function(r){return r.kind!=='emb';}).length, nE=all.length-nD, emb=st.tab==='emb';
  $('dk2-seg').innerHTML=[['dosik','도식화',nD],['emb','자수 도안',nE]].map(function(x){ var on=st.tab===x[0]; return '<button type="button" class="dk2-segb'+(on?' on':'')+'" data-tab="'+x[0]+'" role="tab" aria-selected="'+on+'">'+x[1]+' '+x[2]+'</button>'; }).join('');
  $('dk2-embadd').innerHTML=emb?'<button type="button" class="dk2-btn dk2-embadd-b" data-embnew>＋ 자수 도안 올리기 (PNG·PDF)</button>':'';
  $('dk2-list-t').textContent=emb?'자수 도안':'도식화';
  var recs=tabRecs(), brands=['전체'];
  recs.forEach(function(r){ var b=recBrand(r); if(brands.indexOf(b)<0)brands.push(b); });
  if(brands.indexOf(st.brand)<0)st.brand='전체';
  $('dk2-chips').innerHTML=brands.map(function(b){ return '<button type="button" class="dk2-chip'+(st.brand===b?' on':'')+'" data-b="'+esc(b)+'">'+esc(b)+'</button>'; }).join('');
  var q=st.q.trim().toLowerCase();
  var list=recs.filter(function(r){ return (st.brand==='전체'||recBrand(r)===st.brand)&&(!q||((r.code||'')+' '+(r.name||'')).toLowerCase().indexOf(q)>=0); });
  $('dk2-list-n').textContent=list.length+'개';
  $('dk2-cards').innerHTML=list.length?list.map(function(r){ var s=stat(r), it=itemOf(r), src=thumbSrc(r);
    return '<div class="dk2-card'+(r.id===st.cur?' on':'')+'" data-id="'+esc(r.id)+'" role="button" tabindex="0">'
      +'<div class="dk2-thumb">'+(src?'<img alt="" loading="lazy" src="'+esc(src)+'">':'')+'</div>'
      +'<div class="dk2-ci"><div class="dk2-nm">'+esc(r.name||'이름 없음')+'</div><div class="dk2-cd">'+esc((it&&it.code)||r.code||'품번 없음')+' · '+esc(recBrand(r))+'</div>'
      +'<span class="dk2-st '+s.cls+'">'+esc(s.t)+'</span></div></div>'; }).join('')
    :'<div class="dk2-emptytxt">'+(recs.length?(emb?'조건에 맞는 자수 도안이 없어요.':'조건에 맞는 도식화가 없어요.')
      :emb?'아직 자수 도안이 없어요.<br>클로드가 만든 <b>자수 도안 그림(PNG)</b>과 <b>실제 크기 PDF</b>를 위의 「＋ 자수 도안 올리기」로 넣어 주세요.'
      :'아직 도식화가 없어요.<br>클로드에게 받은 <b>도식화 파일</b>을 위의 「도식화 파일 불러오기」로 넣어 주세요.')+'</div>';
}

/* ---------- 종이·오른쪽 칸 ---------- */
function renderSheet(){
  var r=cur(), svg=$('dk2-sheet'), em=$('dk2-empty'), img=$('dk2-embimg');
  $('dosik2-root').classList.toggle('emb-on',isEmbView());
  if(!r||r.kind!=='emb'){ if(img.getAttribute('src'))img.removeAttribute('src'); }
  if(!r){ renderPartBar(); svg.innerHTML=''; svg.style.display='none'; em.hidden=false; em.innerHTML=st.tab==='emb'?'왼쪽 목록에서 자수 도안을 고르거나, 「＋ 자수 도안 올리기」로 새 도안을 넣어 주세요.':'왼쪽 목록에서 도식화를 고르거나, 「도식화 파일 불러오기」로 새 도식화를 넣어 주세요.'; return; }
  if(r.kind==='emb'){ renderPartBar(); svg.innerHTML=''; var src=(r.base&&(r.base.data||r.base.url))||'';   /* 12-03h 자수 도안 = 그림 그대로 보기 */
    em.hidden=!!src; if(!src)em.innerHTML='그림이 아직 이 기기에 없어요 — 잠시 뒤 다시 열어 주세요.';
    if(src&&img.getAttribute('src')!==src)img.setAttribute('src',src); img.classList.toggle('zoom',st.zoom); return; }
  svg.style.display=''; em.hidden=true;
  var pg=pageOf(r); svg.setAttribute('viewBox','0 0 '+pg.w+' '+pg.h); svg.classList.toggle('port',pg===PORT);
  svg.innerHTML=sheetSVG(r,{ui:true}); renderPartBar();
  svg.classList.toggle('moving',st.moving); svg.classList.toggle('selco',!!st.sel&&isPhone()); svg.classList.toggle('adding',st.adding||!!st.addingText||!!st.placing); svg.classList.toggle('zoom',st.zoom);
}
function partsHTML(inFloat){
  var r=cur();
  var tile=function(p){ return '<button type="button" class="dk2-tile'+(st.placing===p.k?' on':'')+'" data-part="'+esc(p.k)+'"><svg viewBox="'+(-p.w/2-6)+' '+(-p.h/2-6)+' '+(p.w+12)+' '+(p.h+12)+'">'+p.svg+'</svg>'+esc(p.nm)+'</button>'; };
  var extra=(window.DK2_EXTRA_PARTS||[]).filter(function(p){return p&&p.k&&p.svg;});
  var bgroups=brandAssets(r).filter(function(g){return g.list.length;});
  var tiles=PARTS.map(tile).join('')
    +st.custom.map(function(c){ return '<button type="button" class="dk2-tile'+(st.placing===c.id?' on':'')+'" data-custom="'+c.id+'"><img alt="" src="'+esc(c.src)+'">'+esc(c.nm)+'</button>'; }).join('')
    +'<button type="button" class="dk2-tile add" data-addpart="1"><svg viewBox="-20 -16 40 32"><path d="M0 -10 V10 M-10 0 H10" stroke="currentColor" stroke-width="3"/></svg>내 부품</button>';
  var more=(extra.length?'<div class="dk2-grp">클로드가 그린 부품</div><div class="dk2-tiles">'+extra.map(tile).join('')+'</div>':'')
    +bgroups.map(function(g){ return '<div class="dk2-grp">'+esc(g.brand)+' · '+esc(g.nm)+'</div><div class="dk2-tiles">'+g.list.map(function(a){ return '<button type="button" class="dk2-tile img'+(st.placing===a.key?' on':'')+'" data-asset="'+esc(a.key)+'"><img alt="" loading="lazy" src="'+esc(a.img)+'">'+esc(a.nm)+'</button>'; }).join('')+'</div>'; }).join('')
    +(r&&r.kind!=='old'&&!bgroups.length?'<div class="dk2-note" style="margin-top:8px">'+(itemOf(r)?'이 브랜드에 등록된 라벨·자수 그림이 없어요. 「업체관리 → 브랜드」에 올리면 여기 떠요.':'아이템을 연결하면 그 브랜드의 라벨·자수 그림이 여기 떠요.')+'</div>':'');
  var sp=r&&(r.parts||[]).find(function(p){return p.id===st.selPart;});
  return (inFloat?'<div class="dk2-note" style="margin-bottom:8px">눌러서 고르고 → 종이를 누르면 찍혀요</div>':'<h3>부품 서랍 <span class="dk2-n">눌러서 고르고 → 종이를 누르면 찍혀요</span></h3>')
    +'<div class="dk2-tiles">'+tiles+'</div>'+more
    +(sp?'<div class="dk2-selpart"><b>고른 부품: '+esc(sp.nm)+'</b><span class="dk2-n">크기·돌리기·빼기는 종이 맨 위 막대에서</span></div>':'');
}
function kindSel(c){ return '<select class="dk2-kind" data-kind="'+c.id+'" aria-label="설명 종류">'+Object.keys(KIND).map(function(k){return '<option value="'+k+'"'+(c.kind===k?' selected':'')+'>'+KIND[k]+'</option>';}).join('')+'</select>'; }
function countText(r){ var w=r.doc.callouts.filter(written).length; return w+'/'+r.doc.callouts.length+' 씀 · 상자를 누르거나 여기서 바로 쓰기'; }
function renderSide(){
  var r=cur(), host=$('dk2-side-in'); if(!r){ host.innerHTML=''; return; }
  if(r.kind==='emb'){ host.innerHTML=embSideHTML(r); var fp0=$('dk2-float-in'); if(fp0)fp0.innerHTML=''; return; }
  var need=needStatus(r), h='';
  if(r.kind!=='old')h+='<div class="dk2-sec"><h3>필수 표시 확인</h3><div class="dk2-need">'+NEED.map(function(p){ return '<div class="'+(need[p[0]]?'y':'n')+'">'+p[1]+'<i>'+(need[p[0]]?'있음':'없음')+'</i></div>'; }).join('')+'</div></div>';
  if(r.doc){
    layout(r);
    var BO={top:0,A:0,Lf:0,Rf:0,bottom:1,B:1,C:2,Lb:1,Rb:1,F:0}, order=r.doc.callouts.slice().sort(function(a,b){ return ((BO[a.band]||0)-(BO[b.band]||0))||a.ax-b.ax; });
    h+='<div class="dk2-sec"><h3>설명 글 <span class="dk2-n" id="dk2-count">'+countText(r)+'</span></h3>'
      +'<div class="dk2-addrow"><button type="button" class="dk2-btn sm" data-addmode="adding">＋ 화살표 달린 설명</button><button type="button" class="dk2-btn sm" data-addmode="addingText">＋ 글만</button></div>'   /* 10-20 설명 글 칸에서도 바로 추가 */
      +order.map(function(c){ var isNew=c.text===NEW_TEXT;
        return '<div class="dk2-co'+(st.sel===c.id?' on':'')+'" data-cid="'+c.id+'"><div class="dk2-co-h">'+kindSel(c)+'<span class="dk2-side-l">'+esc(c.free?'글만(화살표 없음)':c.moved?'옮긴 상자':SIDE[c.band])+'</span><span class="dk2-grow"></span>'
          +'<span class="dk2-w '+(written(c)?'y':'e')+'">'+(written(c)?'씀':(isNew?(c.free?'새 글':'새 화살표'):'예시 글'))+'</span></div>'
          +'<textarea id="dk2-ta-'+c.id+'" rows="'+Math.max(2,lines(c).length)+'" placeholder="'+esc(c.text.replace(/\s+\/\s+/g,'\n'))+'">'+esc(c.value||'')+'</textarea>'
          +'<div class="dk2-co-f">'+(written(c)?'<button type="button" class="dk2-btn sm ghost" data-clear="'+c.id+'">지우기</button>':(isNew?'':'<button type="button" class="dk2-btn sm ghost" data-fill="'+c.id+'">예시 그대로 쓰기</button>'))
          +'<button type="button" class="dk2-btn sm ghost" data-del="'+c.id+'">'+(c.free?'글 지우기':'화살표 빼기')+'</button></div></div>'; }).join('')
      +'<div class="dk2-note">줄을 바꾸면 도식화에서도 줄이 바뀌어요. 「부위) 내용」 형식으로 써 주세요. 안 쓴 회색 예시 글은 작지·내보내기에 안 나가요.</div></div>';
  } else if(r.kind==='old'){
    h+='<div class="dk2-sec"><h3>옛 도식화</h3><div class="dk2-note">예전 도식화 편집기로 그린 <b>그림만</b> 있어요. 작지에는 작지 칸의 <b>불러오기</b>로 이 그림을 넣을 수 있어요. 설명 상자를 붙이려면 클로드에게 「이 도식화에 설명 붙여줘」라고 해 주세요.</div></div>';
  } else {
    h+='<div class="dk2-sec"><h3>설명 상자 전</h3><div class="dk2-note">밑그림만 있어요. 클로드가 라벨 상자·화살표·설명 상자를 붙인 도식화 파일을 다시 불러오면 글을 쓸 수 있어요. 그 전에도 <b>＋ 화살표</b>로 직접 더할 수 있어요.</div></div>';
  }
  var embs=(!st.side&&r.itemId)?st.recs.filter(function(x){ return !x.del&&x.kind==='emb'&&x.itemId===r.itemId; }):[];
  if(embs.length)h+='<div class="dk2-sec"><h3>같은 아이템 자수 도안</h3>'+embs.map(function(x){ return '<div class="dk2-frow"><span>'+esc(x.name||'이름 없음')+'</span><button type="button" class="dk2-btn sm" data-opendk="'+esc(x.id)+'">자수 도안 열기</button></div>'; }).join('')+'</div>';
  if(r.kind!=='old')h+='<div class="dk2-sec dk2-parts-sec">'+partsHTML()+'</div>';
  host.innerHTML=h;
  var fp=$('dk2-float-in'); if(fp)fp.innerHTML=partsHTML(true);
}
/* 12-03h 자수 도안 오른쪽 칸: 파일 · 자수 정보 글 · 같은 아이템 도식화 */
function fmtSize(n){ n=+n||0; return n>=1048576?(n/1048576).toFixed(1)+'MB':Math.max(1,Math.round(n/1024))+'KB'; }
function embSideHTML(r){
  var b=r.base||{}, pd=r.pdf, it=itemOf(r);
  var sib=it?st.recs.filter(function(x){ return !x.del&&x.kind!=='emb'&&x.itemId===r.itemId; }):[];
  return '<div class="dk2-sec"><h3>파일</h3>'
    +'<div class="dk2-frow"><span>보기용 그림</span><b>'+(b.w&&b.h?b.w+'×'+b.h:'있음')+'</b></div>'
    +'<div class="dk2-frow"><span>인쇄용 PDF</span>'+(pd?'<b>실제 크기 · '+fmtSize(pd.size)+(pd.url?'':' · 이 기기에만')+'</b>':'<b class="warn">없음</b>')+'</div>'
    +'<div class="dk2-addrow" style="margin:10px 0 0"><button type="button" class="dk2-btn sm" data-embfile>파일 바꾸기</button></div>'
    +'<div class="dk2-note" style="margin-top:6px">그림이나 PDF 하나만 골라도 그것만 바뀌어요.</div></div>'
    +'<div class="dk2-sec"><h3>자수 정보 <span class="dk2-n">위치·크기·실 색</span></h3><textarea id="dk2-emb-memo" class="dk2-memo" rows="5" placeholder="예) F 로고 가로 1.2cm&#10;착 좌측 밑단에서 2.5cm 위">'+esc(r.memo||'')+'</textarea></div>'
    +'<div class="dk2-sec"><h3>같은 아이템 도식화</h3>'+(!it?'<div class="dk2-note">아이템을 연결하면 같은 아이템 도식화가 여기 떠요.</div>'
      :sib.length?sib.map(function(x){ return '<div class="dk2-frow"><span>'+esc(x.name||'이름 없음')+'</span><button type="button" class="dk2-btn sm" data-opendk="'+esc(x.id)+'">도식화 열기</button></div>'; }).join('')
      :'<div class="dk2-note">이 아이템 도식화가 아직 없어요.</div>')+'</div>';
}
function brandAssets(r){
  var it=r&&itemOf(r); if(!it)return [];
  var b=(typeof tpBrandObj==='function')?tpBrandObj(it):((SS()&&SS().brands)||[]).find(function(x){return x.id===it.brandId;});
  if(!b)return [];
  var bn=b.name||'브랜드';
  return [['메인라벨',b.mainLabels,'main'],['케어라벨',b.careLabels,'care'],['자수',b.embroideries,'emb'],['아트웍',b.artworks,'art'],['단추로고',b.buttonLogos,'btn'],['완성부자재',b.finishMaterials,'fin']].map(function(g){
    return {brand:bn,nm:g[0],list:(Array.isArray(g[1])?g[1]:[]).map(function(a,i){ return a&&a.img?{key:'b:'+g[2]+':'+i,img:a.img,nm:(a.name||a.labelName||g[0]).slice(0,10),kind:g[2]}:null; }).filter(Boolean)};
  });
}
function assetByKey(r,key){ var f=null; brandAssets(r).forEach(function(g){ g.list.forEach(function(a){ if(a.key===key)f=a; }); }); return f; }
function placingName(){ var p=allParts().find(function(x){return x.k===st.placing;}); if(p)return p.nm; var c=st.custom.find(function(x){return x.id===st.placing;}); if(c)return c.nm; var a=assetByKey(cur(),st.placing); return a?a.nm:''; }
function renderTitle(){
  var r=cur();
  var emb=isEmbView();
  $('dk2-ttl').textContent=r?(r.name||'이름 없음'):(st.tab==='emb'?'자수 도안':'도식화');
  $('dosik2-root').classList.toggle('emb-on',emb);
  $('dk2-pdf').hidden=$('dk2-png').hidden=!(emb&&r); $('dk2-export').hidden=$('dk2-save').hidden=emb; $('dk2-embtool').hidden=!(emb&&r);
  if(emb&&r){ $('dk2-pdf').disabled=!r.pdf; $('dk2-pdf').title=r.pdf?'인쇄용 실제 크기 PDF 저장':'PDF가 없어요 — 오른쪽 「파일 바꾸기」로 넣어 주세요'; }
  $('dk2-ezoom').textContent=st.zoom?'한눈에 보기':'크게 보기'; $('dk2-ezoom').classList.toggle('on',st.zoom); $('dk2-ezoom').setAttribute('aria-pressed',st.zoom);
  var it=r&&itemOf(r);
  var sub=$('dk2-sub'), code=r?((it&&it.code)||r.code||'품번 없음'):'';
  if(!r)sub.textContent='';
  else if(r.kind==='old')sub.textContent=code+' · '+recBrand(r)+' · '+stat(r).t;
  else sub.innerHTML=esc(code)+' · '+(it?esc(brandName(it.brandId)||'브랜드 없음')+' · <button type="button" class="dk2-ilbtn" data-ilink aria-haspopup="dialog" title="연결된 아이템 바꾸기">'+esc(it.name||'이름 없음')+' ▾</button>'
    :'<button type="button" class="dk2-ilbtn need" data-ilink aria-haspopup="dialog">아이템 연결 ▾</button>')+' · '+esc(stat(r).t);   /* 12-03 사용자 「도식화에서 연결할 수 있게」 */
  var editable=!!(r&&r.kind!=='old');
  ['dk2-add','dk2-addtext','dk2-move','dk2-parts','dk2-fs-down','dk2-fs-up','dk2-gs-down','dk2-gs-up','dk2-info'].forEach(function(id){ $(id).disabled=!editable&&id!=='dk2-info'; });
  $('dk2-info').disabled=!r; $('dk2-export').disabled=!r; $('dk2-save').disabled=!editable;
  $('dk2-fs-down').disabled=$('dk2-fs-up').disabled=!(r&&r.doc);
  var _gs=gsOf(r), _gsOk=editable&&r.kind!=='emb'; $('dk2-gs-down').disabled=!_gsOk||_gs<=0.5; $('dk2-gs-up').disabled=!_gsOk||_gs>=1;
  [['dk2-move',st.moving],['dk2-add',st.adding],['dk2-addtext',!!st.addingText],['dk2-zoom',st.zoom]].forEach(function(p){ $(p[0]).classList.toggle('on',p[1]); $(p[0]).setAttribute('aria-pressed',p[1]); });
  $('dk2-zoom').textContent=st.zoom?'한눈에 보기':'크게 보기';
  $('dk2-fs-val').textContent=r&&r.doc?Math.round(r.doc.fs/PX_PT)+'pt':'—';
  $('dk2-gs-val').textContent=r&&r.kind!=='old'&&r.kind!=='emb'?Math.round(gsOf(r)*100)+'%':'—';
  $('dk2-hint').innerHTML=!r?'':st.placing?'<b>'+esc(placingName())+'</b> — 종이에서 놓을 곳을 누르세요. 부품을 다시 누르면 취소.'
    :st.addingText?'<b>＋ 글</b> — 글을 놓을 곳을 누르세요(화살표 없는 설명 글). 놓은 뒤 끌어서 옮길 수 있어요. 다시 누르면 취소.'
    :st.adding?'<b>＋ 화살표</b> — 옷에서 화살표가 가리킬 곳을 누르세요. 새 설명 상자가 생겨요. 다시 누르면 취소.'
    :st.moving?'<b>상자 옮기기</b> — 설명 상자, 노란 점(가리키는 곳), 라벨, 부품을 끌어서 옮겨요.'
    :r.doc?('설명 상자를 누르면 '+(isPhone()?'아래':'오른쪽')+'에서 글을 써요. 케어·메인라벨 상자는 언제든 끌어서 옮길 수 있어요.'):'';
}
function tpInfo(r){ r.tp=r.tp||{log:[]}; return r.tp; }
function renderSent(){
  var r=cur(), host=$('dk2-sent'); if(!host)return; if(!r||r.kind==='old'){ host.innerHTML=''; return; }
  var seen={}, last=tpInfo(r).log.slice().reverse().filter(function(x){ if(seen[x.to])return false; seen[x.to]=1; return true; }).reverse();
  host.innerHTML=last.length?last.map(function(x){ var old=(r.ver||0)>x.ver; return '<span class="'+(old?'old':'')+'" title="'+(old?'보낸 뒤 고쳤어요 — 다시 보내면 최신으로 바뀌어요':'보낸 그대로예요')+'">'+esc(x.lbl)+' '+esc(x.at)+(old?' · 다시 보내기':'')+'</span>'; }).join(''):'<span>작지 안 보냄</span>';
}
/* 10-23f 고른 부품 작게·크게·빼기 = 종이 맨 위 가운데에 떠 있는 막대(옆 칸 맨 아래라 안 보이던 것 · 자리 차지 안 해서 종이가 안 밀림). 크기는 처음 찍은 크기 대비 % 로 보여 줌 */
function partBase(p){ return p.k==='custom'?2.2:1.4; }
function partMax(p){ return p.k==='custom'?40:12; }   /* 12-03 넣은 그림(상세 그림 등)은 80칸 상자라 12배(종이 폭 ¼)에서 막혀 「크게」가 안 눌렸음 → 40배(종이 폭 가까이)까지. 라벨 등 기본 부품은 12 그대로 */
function partAct(act){ var r=cur(); if(!r)return; var p=(r.parts||[]).find(function(x){return x.id===st.selPart;}); if(!p)return;
  if(act==='del'){ r.parts=r.parts.filter(function(x){return x!==p;}); st.selPart=null; }
  else if(/^[lr](45)?$/.test(act)){ var step=act.length>1?45:90; p.r=((((p.r||0)+(act.charAt(0)==='r'?step:-step))%360)+360)%360; if(!p.r)delete p.r; }   /* 12-03 사용자 「45도 둬줘」: 45° 버튼(l45·r45) 다시 + 90° 버튼은 정확히 ±90(45→135). 11-30 의 「가까운 90° 칸으로 맞춤」은 뺌 */
  else p.s=Math.max(0.4,Math.min(partMax(p),+(p.s*(act==='+'?1.2:1/1.2)).toFixed(2)));
  touch(r); renderSheet(); renderSide(); }
function renderPartBar(){ var bar=$('dk2-pbar'); if(!bar)return; var r=cur(), p=r&&r.kind!=='old'&&(r.parts||[]).find(function(x){return x.id===st.selPart;});
  bar.hidden=!p; if(!p)return;
  $('dk2-pname').textContent=(p.nm||'부품')+' '+Math.round(p.s/partBase(p)*100)+'%'+(p.r?' · '+(p.r===180?'180°':p.r>180?'왼쪽 '+(360-p.r)+'°':'오른쪽 '+p.r+'°'):'');   /* 270° 대신 「왼쪽 90°」 · 315° 대신 「왼쪽 45°」 · 225° 대신 「왼쪽 135°」 */
  bar.querySelector('[data-pbar="+"]').disabled=p.s>=partMax(p); bar.querySelector('[data-pbar="-"]').disabled=p.s<=0.4; }
function renderAll(){ if(!$('dosik2-root'))return; renderList(); renderTitle(); renderSheet(); renderSide(); renderSent(); }

/* ---------- 좌표 ---------- */
function svgPt(e){ var svg=$('dk2-sheet'),pt=svg.createSVGPoint(); pt.x=e.clientX; pt.y=e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); }
function toN(r,p){ var g=geo(r); return [(p.x-g.x)/g.w,(p.y-g.y)/g.h]; }

/* ---------- 확인창(앱 안) ---------- */
function modal(html){ $('dk2-modal').innerHTML='<div class="dk2-modal-bg"><div class="dk2-modal" role="dialog">'+html+'</div></div>';
  Array.prototype.forEach.call($('dk2-modal').querySelectorAll('[data-x]'),function(b){ b.addEventListener('click',closeModal); }); }
function closeModal(){ $('dk2-modal').innerHTML=''; }
function mhead(t){ return '<div class="dk2-mh"><span>'+t+'</span><span class="dk2-grow"></span><button type="button" class="dk2-x" data-x aria-label="닫기">×</button></div>'; }
function itemOptions(){ return Object.values((SS()&&SS().items)||{}).sort(function(a,b){return String(a.code||'').localeCompare(String(b.code||''));})
  .map(function(it){ return '<option value="'+esc((it.code?it.code+' · ':'')+(it.name||''))+'">'; }).join(''); }
function findItem(txt){ txt=String(txt||'').trim(); if(!txt)return null; var all=Object.values((SS()&&SS().items)||{});
  return all.find(function(it){ return ((it.code?it.code+' · ':'')+(it.name||''))===txt; })||all.find(function(it){ return it.code&&it.code===txt; })||all.find(function(it){ return it.name===txt; })||null; }
function itemLabel(it){ return it?((it.code?it.code+' · ':'')+(it.name||'')):''; }

/* ---------- 12-03 아이템 연결 작은 창(제목 밑 「아이템 연결 ▾」) — 누르면 바로 연결·저장, 끊기는 「정보」에서. datalist 안 씀(아이폰 조합 끊김) ---------- */
function _ilNorm(t){ return String(t||'').toLowerCase().replace(/[\s()\[\]·\-_.,\/]+/g,''); }
function _ilBig(t){ var o={},n=0; for(var i=0;i<t.length-1;i++){ if(!o[t.substr(i,2)]){o[t.substr(i,2)]=1;n++;} } if(t.length===1){o[t]=1;n=1;} return {m:o,n:n}; }
function _ilScore(it,base){ var A=_ilBig(_ilNorm(it.name)), B=_ilBig(_ilNorm(base)), k, hit=0; if(!A.n||!B.n)return 0;
  for(k in A.m)if(B.m[k])hit++; var sc=2*hit/(A.n+B.n), bn=_ilNorm(brandName(it.brandId)); if(bn&&_ilNorm(base).indexOf(bn)>=0)sc+=0.2; return sc; }
function closeItemLink(){ var b=document.getElementById('dk2-ilink'); if(b)b.remove(); document.removeEventListener('mousedown',_ilOut,true); document.removeEventListener('touchstart',_ilOut,true); }
function _ilOut(e){ var b=document.getElementById('dk2-ilink'); if(b&&!b.contains(e.target)&&!(e.target.closest&&e.target.closest('[data-ilink]')))closeItemLink(); }
function openItemLink(btn){
  var r=cur(); if(!r||r.kind==='old')return;
  if(document.getElementById('dk2-ilink')){ closeItemLink(); return; }
  var box=document.createElement('div'); box.id='dk2-ilink'; box.className='dk2-ilink'; box.setAttribute('role','dialog'); box.setAttribute('aria-label','아이템 연결');
  box.innerHTML='<input id="dk2-il-q" class="dk2-il-q" placeholder="품번 · 이름 검색" autocomplete="off" aria-label="아이템 검색"><div class="dk2-il-list" id="dk2-il-list"></div><div class="dk2-il-note">누르면 바로 연결·저장 · 연결 끊기는 「정보」에서</div>';
  document.body.appendChild(box);
  var bb=btn.getBoundingClientRect(), W=Math.min(380,window.innerWidth-16);
  box.style.width=W+'px'; box.style.left=Math.max(8,Math.min(bb.left,window.innerWidth-W-8))+'px'; box.style.top=(bb.bottom+6)+'px';
  box.style.maxHeight=Math.max(200,window.innerHeight-bb.bottom-16)+'px';
  var q=$('dk2-il-q'), list=$('dk2-il-list'), shown=[];
  function draw(){ var t=_ilNorm(q.value), all=Object.values((SS()&&SS().items)||{}).filter(function(it){ return it&&it.id; });
    shown=all.map(function(it){ return {it:it,sc:_ilScore(it,r.name||'')}; })
      .filter(function(o){ return !t||_ilNorm(itemLabel(o.it)+' '+(o.it.season||'')).indexOf(t)>=0; })
      .sort(function(a,b){ return (b.sc-a.sc)||String(b.it.season||'').localeCompare(String(a.it.season||''))||String(a.it.name||'').localeCompare(String(b.it.name||'')); })
      .slice(0,t?40:8).map(function(o){ return o.it; });
    list.innerHTML=shown.length?shown.map(function(it,i){ var on=it.id===r.itemId;
        return '<button type="button" class="dk2-il-row'+(i===0?' top':'')+(on?' on':'')+'" data-iid="'+esc(it.id)+'"><b>'+esc(it.name||'이름 없음')+'</b> · '+esc(it.code||'품번 없음')+(it.season?' · '+esc(it.season):'')+(on?' <span>지금 연결</span>':'')+'</button>'; }).join('')
      :'<div class="dk2-il-none">맞는 아이템이 없어요 — 품번이나 이름 일부만 쳐 보세요</div>'; }
  function pick(id){ var it=SS()&&SS().items&&SS().items[id]; if(!it)return; r.itemId=it.id; r.code=it.code||''; closeItemLink(); persist(r); renderAll(); toast('「'+(it.name||itemLabel(it))+'」에 연결했어요'); }
  q.addEventListener('input',draw);
  q.addEventListener('keydown',function(e){ if(e.key==='Escape'){ e.preventDefault(); closeItemLink(); } else if(e.key==='Enter'&&!e.isComposing&&shown[0]){ e.preventDefault(); pick(shown[0].id); } });
  list.addEventListener('click',function(e){ var b=e.target.closest('[data-iid]'); if(b)pick(b.getAttribute('data-iid')); });
  draw(); setTimeout(function(){ document.addEventListener('mousedown',_ilOut,true); document.addEventListener('touchstart',_ilOut,true); },0);
  if(!isPhone())q.focus();
}

/* ---------- 불러오기 ---------- */
function openImport(){
  modal(mhead('도식화 파일 불러오기')+'<div class="dk2-mb"><div class="dk2-note">클로드에게 <b>「OO 도식화 만들어줘」</b>라고 하면 받는 두 파일(<b>도식화.json</b> + <b>밑그림.png</b>)을 같이 고르세요. 그림만 고르면 「밑그림만」으로 들어와요.</div>'
    +'<label class="dk2-lbl">연결할 아이템 <span class="dk2-n">(비워 두면 파일 이름으로 찾아요)</span></label><input id="dk2-imp-item" class="dk2-search wide" list="dk2-items" placeholder="품번 · 이름 검색" autocomplete="off"><datalist id="dk2-items">'+itemOptions()+'</datalist></div>'
    +'<div class="dk2-ma"><button type="button" class="dk2-btn" data-x>취소</button><button type="button" class="dk2-btn save" id="dk2-imp-pick">파일 고르기</button></div>');
  $('dk2-imp-pick').addEventListener('click',function(){ st._impItem=$('dk2-imp-item').value; $('dk2-file').click(); });
}
function readURL(f){ return new Promise(function(res){ var fr=new FileReader(); fr.onload=function(){res(fr.result);}; fr.readAsDataURL(f); }); }
function readTXT(f){ return new Promise(function(res){ var fr=new FileReader(); fr.onload=function(){res(fr.result);}; fr.readAsText(f); }); }
function shrinkImage(dataUrl,maxW){ return loadImg(dataUrl).then(function(im){ var w=im.naturalWidth,h=im.naturalHeight; if(w<=maxW)return {data:dataUrl,w:w,h:h};
  var s=maxW/w,cv=document.createElement('canvas'); cv.width=Math.round(w*s); cv.height=Math.round(h*s); cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);
  return {data:cv.toDataURL('image/png'),w:cv.width,h:cv.height}; }); }
function onImportFiles(e){
  var fs=Array.prototype.slice.call(e.target.files); e.target.value=''; closeModal();
  var jf=fs.find(function(f){return /\.json$/i.test(f.name);}), imf=fs.find(function(f){return /^image\//.test(f.type);});
  if(!imf){ toast('그림 파일(밑그림.png)이 필요해요'); return; }
  var doc=null;
  (jf?readTXT(jf).then(function(t){ doc=JSON.parse(t); }):Promise.resolve()).then(function(){ return readURL(imf); }).then(function(u){ return shrinkImage(u,2600); })
  .then(function(img){
    var it=findItem(st._impItem)||(doc&&(findItem(doc.code)||findItem(doc.name)))||null;
    var r=normalizeRec({id:newId(),itemId:it?it.id:'',name:(doc&&doc.name)||(it&&it.name)||imf.name.replace(/\.[^.]+$/,''),code:(it&&it.code)||(doc&&doc.code)||'',
      base:{data:img.data,w:img.w,h:img.h,url:''},orient:orientFromPage(doc&&doc.page,'land'),doc:doc?{baseRect:doc.baseRect,page:doc.page,callouts:doc.callouts,marks:doc.marks,notes:doc.notes,fs:doc.fs,ar:doc.ar||undefined}:null,ver:0});
    st.recs.push(r); if(st.tab!=='dosik'){ st.curBy[st.tab]=st.cur; st.tab='dosik'; } st.cur=r.id; st.view='detail'; st.listOpen=false; applyView(); renderAll();
    toast('「'+r.name+'」 불러왔어요'+(it?' · '+itemLabel(it)+'에 연결':' — 아이템 연결은 「정보」에서'),3200);
    return refreshPreview(r);
  }).catch(function(err){ console.warn(err); toast('파일을 읽지 못했어요 — 클로드가 만든 도식화.json·밑그림인지 확인해 주세요',3500); });
}

/* ---------- 12-03h 자수 도안 올리기·파일 바꾸기·저장 ----------
   그림(PNG·JPG) = 화면에 보는 것(밑그림 칸 base 에 저장, 도식화와 같은 길로 올라감) · PDF = 자수 집 인쇄용 실제 크기(Storage {id}.pdf). 그림은 꼭, PDF 는 나중에도 됨 */
function openEmbUpload(r){
  var rep=!!r;
  modal(mhead(rep?'자수 도안 파일 바꾸기':'자수 도안 올리기')+'<div class="dk2-mb"><div class="dk2-note">'
    +(rep?'새 <b>그림(PNG·JPG)</b>이나 <b>실제 크기 PDF</b>를 고르세요. 고른 것만 바뀌고, 자수 정보 글은 그대로예요.'
      :'클로드가 만든 <b>자수 도안 그림(PNG)</b>과 <b>실제 크기 PDF</b>를 같이 고르세요. 그림은 꼭 필요하고, PDF는 나중에 「파일 바꾸기」로 넣어도 돼요.')+'</div>'
    +(rep?'':'<label class="dk2-lbl">연결할 아이템</label><input id="dk2-emb-item" class="dk2-search wide" list="dk2-items3" placeholder="품번 · 이름 검색" autocomplete="off"><datalist id="dk2-items3">'+itemOptions()+'</datalist>'
      +'<label class="dk2-lbl">이름 <span class="dk2-n">(비워 두면 「아이템 이름 자수 도안」)</span></label><input id="dk2-emb-name" class="dk2-search wide" autocomplete="off" placeholder="예) 레글런 이너티 — 자수 위치">')
    +'</div><div class="dk2-ma"><button type="button" class="dk2-btn" data-x>취소</button><button type="button" class="dk2-btn save" id="dk2-emb-pick">파일 고르기</button></div>');
  $('dk2-emb-pick').addEventListener('click',function(){
    if(rep)st._embCtx={id:r.id};
    else { var t=$('dk2-emb-item').value.trim(), it=findItem(t); if(t&&!it){ toast('그 아이템을 찾지 못했어요 — 목록에서 골라 주세요'); return; }
      st._embCtx={name:$('dk2-emb-name').value.trim(),itemId:it?it.id:''}; }
    $('dk2-file-emb').click(); });
}
function isPdfFile(f){ return f.type==='application/pdf'||/\.pdf$/i.test(f.name); }
function onEmbFiles(e){
  var fs=Array.prototype.slice.call(e.target.files), ctx=st._embCtx||{}; e.target.value=''; st._embCtx=null; closeModal();
  var imf=fs.find(function(f){return /^image\//.test(f.type);}), pf=fs.find(isPdfFile);
  var r=ctx.id?st.recs.find(function(x){return x.id===ctx.id;}):null;
  if(!r&&!imf){ toast('그림 파일(PNG·JPG)이 꼭 필요해요 — PDF만으로는 화면에 못 보여요',3500); return; }
  if(!imf&&!pf){ toast('그림(PNG·JPG)이나 PDF 파일을 골라 주세요'); return; }
  if(pf&&pf.size>20*1048576){ toast('PDF가 너무 커요(20MB 넘음) — 클로드에게 작게 다시 만들어 달라고 해 주세요',4000); return; }
  Promise.all([imf?readURL(imf).then(function(u){ return shrinkImage(u,3300); }):null, pf?readURL(pf):null]).then(function(a){
    var img=a[0], pdfU=a[1], it;
    if(!r){ it=ctx.itemId&&SS()&&SS().items?SS().items[ctx.itemId]:null;
      r=normalizeRec({id:newId(),kind:'emb',itemId:it?it.id:'',code:(it&&it.code)||'',name:ctx.name||(it?(it.name||'')+' 자수 도안':imf.name.replace(/\.[^.]+$/,'')),memo:'',
        base:{data:img.data,w:img.w,h:img.h,url:''},doc:null,ver:0});
      st.recs.push(r); }
    else if(img)r.base={url:'',w:img.w,h:img.h,data:img.data};
    if(pdfU){ r.pdf={url:'',name:pf.name,size:pf.size,data:pdfU.replace(/^data:[^;,]*/,'data:application/pdf')}; r._pdfWarn=0; }
    r.ver=(r.ver||0)+1; persist(r,true);
    if(st.tab!=='emb'){ st.curBy[st.tab]=st.cur; st.tab='emb'; st.brand='전체'; }
    st.cur=r.id; st.view='detail'; st.listOpen=false; applyView(); renderAll();
    toast(ctx.id?((img&&pdfU)?'그림과 PDF를 바꿨어요':img?'그림을 바꿨어요':'PDF를 바꿨어요')
      :'「'+r.name+'」 올렸어요'+(pdfU?'':' — PDF는 오른쪽 「파일 바꾸기」로 넣어 주세요')+(r.itemId?'':' · 아이템 연결은 제목 밑 버튼으로'),3600);
  }).catch(function(err){ console.warn('[자수 도안]',err); toast('파일을 읽지 못했어요 — PNG·JPG 그림과 PDF인지 확인해 주세요',3500); });
}
function embFileBase(r){ var it=itemOf(r), nm=r.name||'자수도안';
  return String(((it&&it.code)||r.code||'')+'_'+nm).replace(/^_/,'').replace(/[\\/:*?"<>|]/g,'')+(/자수\s*도안/.test(nm)?'':'_자수도안'); }
function embBlob(r,which){
  if(which==='pdf'){ if(!r.pdf)return Promise.reject(new Error('PDF가 없어요'));
    if(r.pdf.data)return Promise.resolve(new Blob([dataToBlob(r.pdf.data)],{type:'application/pdf'}));
    return fetch(r.pdf.url).then(function(x){ if(!x.ok)throw new Error('PDF를 못 받았어요'); return x.blob(); }).then(function(b){ return new Blob([b],{type:'application/pdf'}); }); }
  var b=r.base||{}; if(b.data)return Promise.resolve(dataToBlob(b.data));
  if(b.url)return fetch(b.url).then(function(x){ if(!x.ok)throw new Error('그림을 못 받았어요'); return x.blob(); });
  return Promise.reject(new Error('그림이 없어요'));
}
function embSave(which){ var r=cur(); if(!r||r.kind!=='emb')return;
  embBlob(r,which).then(function(b){
    if(which==='pdf')return fpfSaveFile(b,embFileBase(r)+'.pdf',{mime:'application/pdf',label:'실제 크기 PDF 저장됨'});
    return fpfSaveFile(b,embFileBase(r)+(/jpe?g/.test(b.type)?'.jpg':'.png'),{mime:b.type||'image/png',label:'그림 저장됨'});
  }).catch(function(e){ console.warn('[자수 도안] 저장 실패',e); toast('저장하지 못했어요 — '+((e&&e.message)||'잠시 후 다시 해 주세요'),3500); }); }

/* ---------- 정보(이름·아이템 연결·지우기) ---------- */
function openInfo(){
  var r=cur(); if(!r)return;
  if(r.kind==='old'){ modal(mhead('옛 도식화')+'<div class="dk2-mb"><div class="dk2-note">예전 도식화 편집기로 그린 그림이에요. 이름·지우기는 예전 화면에서 해 주세요(새 탭에서는 그림 보기·내보내기만 돼요. 작지에는 작지 칸의 「불러오기」로 넣어요).</div></div><div class="dk2-ma"><button type="button" class="dk2-btn" data-x>닫기</button></div>'); return; }
  var it=itemOf(r), what=r.kind==='emb'?'자수 도안':'도식화';
  modal(mhead(what+' 정보')+'<div class="dk2-mb"><label class="dk2-lbl">이름</label><input id="dk2-inf-name" class="dk2-search wide" value="'+esc(r.name||'')+'">'
    +'<label class="dk2-lbl">연결된 아이템 <span class="dk2-n">'+(r.kind==='emb'?'(비우면 연결 끊김)':'(작지로 보내려면 꼭 필요)')+'</span></label><input id="dk2-inf-item" class="dk2-search wide" list="dk2-items2" value="'+esc(itemLabel(it))+'" placeholder="품번 · 이름 검색" autocomplete="off"><datalist id="dk2-items2">'+itemOptions()+'</datalist>'
    +'<div class="dk2-danger"><button type="button" class="dk2-btn sm ghost" id="dk2-inf-del">이 '+what+' 지우기</button></div></div>'
    +'<div class="dk2-ma"><button type="button" class="dk2-btn" data-x>취소</button><button type="button" class="dk2-btn save" id="dk2-inf-ok">저장</button></div>');
  $('dk2-inf-ok').addEventListener('click',function(){ var nm=$('dk2-inf-name').value.trim(), t=$('dk2-inf-item').value.trim(), it2=findItem(t);
    if(t&&!it2){ toast('그 아이템을 찾지 못했어요 — 목록에서 골라 주세요'); return; }
    r.name=nm||r.name; r.itemId=it2?it2.id:''; r.code=it2?(it2.code||''):r.code; closeModal(); persist(r); renderAll(); toast('정보를 저장했어요'); });
  $('dk2-inf-del').addEventListener('click',function(){
    modal(mhead(what+' 지우기')+'<div class="dk2-mb"><div class="dk2-note"><b>'+esc(r.name)+'</b>을(를) 지울까요? '+(r.kind==='emb'?'지운 뒤 30초 안에는 되살릴 수 있어요.':'이미 작지로 보낸 그림은 작지에 그대로 남아요.')+'</div></div><div class="dk2-ma"><button type="button" class="dk2-btn" data-x>취소</button><button type="button" class="dk2-btn" id="dk2-del-ok">지우기</button></div>');
    $('dk2-del-ok').addEventListener('click',function(){ r.del=Date.now(); persist(r,true); st.cur=(tabRecs()[0]||{}).id||null; closeModal(); renderAll();
      toast('지웠어요 — 30초 안에 「정보」 옆 되살리기',4000); st._undoDel=r; clearTimeout(st._undoT); st._undoT=setTimeout(function(){ st._undoDel=null; renderTitle(); },30000); renderUndo(); });
  });
}
function renderUndo(){ var b=$('dk2-undo'); if(st._undoDel){ if(!b){ b=document.createElement('button'); b.id='dk2-undo'; b.className='dk2-btn sm'; b.type='button'; b.textContent='되살리기'; $('dk2-info').after(b);
    b.addEventListener('click',function(){ var r=st._undoDel; if(!r)return; r.del=0; persist(r,true); st._undoDel=null; b.remove(); openRec(r.id); toast('되살렸어요'); }); } } else if(b) b.remove(); }

/* ---------- 작지로 보내기 — 11-17 버튼 뺌(사용자 「작지에서 불러오기만 해도 돼」, 불러오기가 복사본을 넣게 고친 뒤 11-17c). 아래 함수는 안 불림 ---------- */
function spatRounds(it){ var d=it&&it.techpack; return (d&&Array.isArray(d.spatRounds))?d.spatRounds.slice():[]; }
function spatKeyOf(n){ return (typeof tpSpatKeyOf==='function')?tpSpatKeyOf(n):(n===1?'spat':'spat'+n); }
function ensureRound(it,n){
  if(!it.techpack)it.techpack={};
  var d=it.techpack;
  if(!Array.isArray(d.spatRounds)||!d.spatRounds.length){ d.spatRounds=['spat']; if(!d.spat)d.spat={}; if(!d.images)d.images={}; }
  if(n>d.spatRounds.length&&typeof _rndSyncToTechpack==='function')_rndSyncToTechpack(it.id,n);
  if(typeof _rndSyncToComment==='function')_rndSyncToComment(it.id,n);
  return d.spatRounds[n-1]||null;
}
function lastSent(r,to){ var l=tpInfo(r).log.filter(function(x){return x.to===to;}); return l[l.length-1]; }
function openSend(){
  var r=cur(); if(!r)return; var it=itemOf(r);
  if(!it){ modal(mhead('작지로 보내기')+'<div class="dk2-mb"><div class="dk2-note">이 도식화가 <b>어느 아이템</b>인지 먼저 연결해 주세요. 작지는 아이템마다 있어요.</div></div><div class="dk2-ma"><button type="button" class="dk2-btn" data-x>닫기</button><button type="button" class="dk2-btn save" id="dk2-go-info">아이템 연결하기</button></div>');
    $('dk2-go-info').addEventListener('click',openInfo); return; }
  var rounds=spatRounds(it), phase=(typeof deriveItemBadge==='function')?deriveItemBadge(it).phase:'sample';
  var rec=phase==='sample'?(rounds.length?rounds[rounds.length-1]:'new'):'sewSketch';
  var row=function(to,title,sub){ var ls=r.kind==='old'?null:lastSent(r,to), chg=ls&&(r.ver||0)>ls.ver;
    return '<label class="dk2-radio'+(to===rec?' on':'')+'"><input type="checkbox" value="'+to+'"'+(to===rec?' checked':'')+'><div><b>'+title+'</b><span>'+sub+'</span></div>'
      +'<span class="dk2-meta'+(ls?(chg?'':' sent'):(to===rec?' rec':''))+'">'+(ls?(chg?esc(ls.at)+' 보냄 · 그 뒤 고침':esc(ls.at)+' 보냄'):(to===rec?'추천':''))+'</span></label>'; };
  var next=rounds.length+1, max=(typeof TP_SPAT_MAX!=='undefined')?TP_SPAT_MAX:5;
  modal(mhead('작지로 보내기')+'<div class="dk2-mb"><div class="dk2-note"><b>'+esc(itemLabel(it))+'</b> — 지금 모습 그대로 <b>복사본</b>으로 들어가요. 여기서 나중에 고쳐도 <b>이미 보낸 작지는 안 바뀌어요</b>. 여러 곳을 한 번에 고를 수 있어요. 안 쓴 회색 예시 글은 빠져요.</div>'
    +'<div class="dk2-grp">샘플 작지 (샘플·패턴 지시서)</div>'
    +rounds.map(function(k,i){ return row(k,'샘플 '+(i+1)+'차','작지 「샘플·패턴」 '+(i+1)+'차의 도식화 칸'); }).join('')
    +(next<=max?'<label class="dk2-radio'+(rec==='new'?' on':'')+'"><input type="checkbox" value="new"'+(rec==='new'?' checked':'')+'><div><b>＋ 샘플 '+next+'차 새로 만들어서 넣기</b><span>작지 '+next+'차와 샘플 코멘트 '+next+'차가 같이 생겨요</span></div>'+(rec==='new'?'<span class="dk2-meta rec">추천</span>':'')+'</label>':'')
    +'<div class="dk2-grp">메인 작지</div>'
    +row('sewSketch','지시서 도식화','작지 「지시서」 큰 도식화 칸 (완성·검품 탭에도 같이 나와요)')
    +row('cutSketch','재단 썸네일','작지 위 막대·재단에 나오는 작은 그림')
    +row('innSketch','안사양 도식화','작지 「안사양」 도식화 칸')
    +'</div><div class="dk2-ma"><button type="button" class="dk2-btn" data-x>취소</button><button type="button" class="dk2-btn save" id="dk2-send-ok">보내기</button></div>');
  var upd=function(){ var n=$('dk2-modal').querySelectorAll('input:checked').length; $('dk2-send-ok').textContent=n?n+'곳에 보내기':'보내기'; $('dk2-send-ok').disabled=!n; };
  Array.prototype.forEach.call($('dk2-modal').querySelectorAll('.dk2-radio'),function(lb){ var cb=lb.querySelector('input'); lb.addEventListener('click',function(e){ if(e.target!==cb){ e.preventDefault(); cb.checked=!cb.checked; } lb.classList.toggle('on',cb.checked); upd(); }); });
  upd();
  $('dk2-send-ok').addEventListener('click',function(){ var tos=Array.prototype.map.call($('dk2-modal').querySelectorAll('input:checked'),function(x){return x.value;}); closeModal(); dk2SendToTp(r,it,tos); });
}
function dk2SendToTp(r,it,tos){
  toast('작지에 넣는 중이에요…',6000);
  var blobP=r.kind==='old'?fetch(r.png).then(function(x){return x.blob();}):renderPNG(r);
  blobP.then(function(blob){
    var names=[], chain=Promise.resolve();
    tos.forEach(function(to){
      chain=chain.then(function(){
        var slot,lbl;
        if(to==='new'){ var n=spatRounds(it).length+1, k=ensureRound(it,n); if(!k)throw new Error('회차를 만들지 못했어요'); slot=k+'Sketch'; lbl='샘플 '+n+'차'; to=k; }
        else if(/^spat/.test(to)){ var idx=spatRounds(it).indexOf(to); slot=to+'Sketch'; lbl='샘플 '+(idx+1)+'차'; }
        else { slot=to; lbl=SLOT_LBL[to]||to; }
        var up=(window.fbStorage&&window.fbUser&&typeof tpUpload==='function')?tpUpload(blob,it.id,slot,true).catch(function(){ return smallData(blob); }):smallData(blob);
        return up.then(function(url){
          if(!it.techpack)it.techpack={}; if(!it.techpack.images)it.techpack.images={};
          it.techpack.images[slot]=url;
          if(r.kind!=='old')tpInfo(r).log.push({to:to,lbl:lbl,at:today(),ver:r.ver||0});
          names.push(lbl);
        });
      });
    });
    return chain.then(function(){
      try{ if(typeof saveData==='function')saveData(); }catch(e){}
      if(r.kind!=='old')persist(r);
      renderSent(); toast(names.join(' · ')+'에 넣었어요',3200);
      if(!(window.fbStorage&&window.fbUser))toast('로그인이 안 돼 있어 그림을 이 기기에만 넣었어요 — 로그인 후 다시 보내 주세요',4200);
    });
  }).catch(function(e){ console.warn('[도식화] 작지로 보내기 실패',e); toast('작지로 보내지 못했어요 — '+((e&&e.message)||'잠시 후 다시 해 주세요'),4000); });
}

/* ---------- 내보내기(PNG · PDF) ---------- */
function loadJsPDF(){ if(window.jspdf&&window.jspdf.jsPDF)return Promise.resolve(window.jspdf.jsPDF);
  return new Promise(function(res,rej){ var s=document.createElement('script'); s.src='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'; s.onload=function(){ res(window.jspdf.jsPDF); }; s.onerror=function(){ rej(new Error('PDF 도구를 못 불러왔어요')); }; document.head.appendChild(s); }); }
function fileBase(r){ var it=itemOf(r); return String(((it&&it.code)||r.code||'')+'_'+(r.name||'도식화')).replace(/^_/,'').replace(/[\\/:*?"<>|]/g,'')+'_도식화'; }
function openExport(){
  var r=cur(); if(!r||r.kind==='emb')return;
  modal(mhead('내보내기')+'<div class="dk2-mb">'
    +'<label class="dk2-radio on"><input type="radio" name="dk2ex" value="png" checked><div><b>PNG 그림</b><span>카톡·메신저로 공장에 보낼 때</span></div></label>'
    +'<label class="dk2-radio"><input type="radio" name="dk2ex" value="pdf"><div><b>PDF ('+(pageOf(r)===PORT?'A4 세로':pageOf(r)===WIDE?'넓은 가로 357×210mm':'A4 가로')+')</b><span>인쇄해서 붙일 때</span></div></label>'
    +'<div class="dk2-note">「FPF 파일 저장 폴더」로 저장돼요. 안 쓴 회색 예시 글은 빠져요.</div></div>'
    +'<div class="dk2-ma"><button type="button" class="dk2-btn" data-x>취소</button><button type="button" class="dk2-btn save" id="dk2-ex-ok">저장</button></div>');
  Array.prototype.forEach.call($('dk2-modal').querySelectorAll('.dk2-radio'),function(lb){ lb.addEventListener('click',function(){ Array.prototype.forEach.call($('dk2-modal').querySelectorAll('.dk2-radio'),function(x){x.classList.toggle('on',x===lb);}); lb.querySelector('input').checked=true; }); });
  $('dk2-ex-ok').addEventListener('click',function(){ var v=$('dk2-modal').querySelector('input:checked').value; closeModal();
    var blobP=r.kind==='old'?fetch(r.png).then(function(x){return x.blob();}):renderPNG(r);
    blobP.then(function(blob){
      if(v==='png')return fpfSaveFile(blob,fileBase(r)+'.png',{mime:'image/png',label:'PNG 저장됨'});
      return Promise.all([loadJsPDF(),blobToData(blob)]).then(function(a){ var pg=pageOf(r), port=pg===PORT, wide=pg===WIDE, pw=port?210:wide?357:297, ph=port?297:210, pdf=new a[0]({orientation:port?'portrait':'landscape',unit:'mm',format:wide?[pw,ph]:'a4'}); pdf.addImage(a[1],'PNG',0,0,pw,ph); return fpfSaveFile(pdf.output('blob'),fileBase(r)+'.pdf',{mime:'application/pdf',label:'PDF 저장됨'}); });
    }).catch(function(e){ console.warn(e); toast('내보내지 못했어요 — '+((e&&e.message)||''),3500); }); });
}

/* ---------- 이벤트(한 번만 연결) ---------- */
var drag=null;
function wire(){
  $('dk2-q').addEventListener('input',function(e){ st.q=e.target.value; renderList(); });
  $('dk2-chips').addEventListener('click',function(e){ var b=e.target.closest('[data-b]'); if(!b)return; st.brand=b.getAttribute('data-b'); renderList(); });
  var open=openRec;
  $('dk2-seg').addEventListener('click',function(e){ var b=e.target.closest('[data-tab]'); if(b)setTab(b.getAttribute('data-tab')); });
  $('dk2-embadd').addEventListener('click',function(e){ if(e.target.closest('[data-embnew]'))openEmbUpload(null); });
  $('dk2-file-emb').addEventListener('change',onEmbFiles);
  $('dk2-pdf').addEventListener('click',function(){ embSave('pdf'); }); $('dk2-png').addEventListener('click',function(){ embSave('png'); });
  $('dk2-ezoom').addEventListener('click',function(){ st.zoom=!st.zoom; renderTitle(); renderSheet(); });
  $('dk2-cards').addEventListener('click',function(e){ var c=e.target.closest('.dk2-card'); if(c)open(c.getAttribute('data-id')); });
  $('dk2-cards').addEventListener('keydown',function(e){ if(e.key==='Enter'){ var c=e.target.closest('.dk2-card'); if(c)open(c.getAttribute('data-id')); } });
  $('dk2-back').addEventListener('click',function(){ if(isPhone())st.view='list'; else st.listOpen=true; applyView(); renderList(); });
  $('dk2-list-x').addEventListener('click',function(){ st.listOpen=false; if(isPhone())st.view='detail'; applyView(); });
  $('dk2-import').addEventListener('click',openImport);
  $('dk2-file').addEventListener('change',onImportFiles);
  $('dk2-file-part').addEventListener('change',function(e){ var f=e.target.files[0]; e.target.value=''; if(!f)return;
    readURL(f).then(function(u){ return shrinkImage(u,400); }).then(function(img){ var id='c'+Date.now(); st.custom.push({id:id,nm:f.name.replace(/\.[^.]+$/,'').slice(0,6)||'내 부품',src:img.data}); saveMyParts(); st.placing=id; renderSide(); renderTitle(); renderSheet(); toast('내 부품을 추가했어요 — 종이를 누르면 찍혀요'); }); });
  var mode=function(k){ var v=!st[k]; st.moving=false; st.adding=false; st.addingText=false; st.placing=null; st[k]=v; renderTitle(); renderSheet(); renderSide(); };
  $('dk2-move').addEventListener('click',function(){ mode('moving'); });
  $('dk2-addtext').addEventListener('click',function(){ mode('addingText'); if(st.addingText&&isPhone())toast('글을 놓을 곳을 누르세요'); });
  $('dk2-add').addEventListener('click',function(){ mode('adding'); if(st.adding&&isPhone())toast('옷에서 화살표가 가리킬 곳을 누르세요'); });
  $('dk2-zoom').addEventListener('click',function(){ st.zoom=!st.zoom; renderTitle(); renderSheet(); });
  var setFs=function(dl){ var r=cur(); if(!r||!r.doc)return; r.doc.fs=Math.max(32,Math.min(104,r.doc.fs+dl)); touch(r); renderTitle(); renderSheet(); };
  $('dk2-fs-down').addEventListener('click',function(){ setFs(-4); }); $('dk2-fs-up').addEventListener('click',function(){ setFs(4); });
  var setGs=function(dl){ var r=cur(); if(!r||r.kind==='old'||r.kind==='emb')return; if(!r.doc)r.doc={asp:r.base.h/r.base.w,fs:DEF_FS,callouts:[],marks:[],notes:[]}; var v=Math.round(Math.max(0.5,Math.min(1,gsOf(r)+dl))*100)/100; if(v===gsOf(r))return; if(v>=1)delete r.doc.gs; else r.doc.gs=v; touch(r); renderTitle(); renderSheet(); };   /* 12-17 그림 크기 5%씩 */
  $('dk2-gs-down').addEventListener('click',function(){ setGs(-0.05); }); $('dk2-gs-up').addEventListener('click',function(){ setGs(0.05); });
  $('dk2-info').addEventListener('click',openInfo); $('dk2-export').addEventListener('click',openExport);
  $('dk2-save').addEventListener('click',function(){ var r=cur(); if(!r||r.kind==='old'||r.kind==='emb')return; refreshPreview(r).then(function(){ renderList(); toast(cloudOk()?'저장했어요':'이 기기에 저장했어요 — 로그인하면 다른 기기와 맞춰져요');
    if(st.side&&typeof window.dk2OnSaved==='function'){ try{ window.dk2OnSaved({id:r.id,itemId:r.itemId||'',name:r.name||'',png:r.png||''}); }catch(e){ console.warn('[도식화] 작지 칸 바꾸기 실패',e); } } }); });   /* 12-03 작지 옆 칸에서 저장하면 작지 도식화 칸도 (index.html dk2OnSaved) */
  $('dk2-parts').addEventListener('click',function(){
    $('dk2-float').innerHTML='<div class="dk2-floatbox" role="dialog" aria-label="부품 서랍"><div class="dk2-mh"><span>부품 서랍</span><span class="dk2-grow"></span><button type="button" class="dk2-x" id="dk2-float-x" aria-label="닫기">×</button></div><div class="dk2-scroll" style="padding:12px" id="dk2-float-in">'+partsHTML(true)+'</div></div>';
    $('dk2-float-x').addEventListener('click',function(){ $('dk2-float').innerHTML=''; }); });
  /* 오른쪽 칸: 글쓰기 */
  var side=$('dk2-side-in');
  side.addEventListener('focusin',function(e){ var t=e.target.closest('textarea'); if(!t||!/^dk2-ta-/.test(t.id))return; var id=t.id.replace('dk2-ta-',''); if(st.sel!==id){ st.sel=id; renderSheet(); Array.prototype.forEach.call(document.querySelectorAll('.dk2-co'),function(x){ x.classList.toggle('on',x.getAttribute('data-cid')===id); }); } });
  side.addEventListener('input',function(e){ var t=e.target.closest('textarea'); if(!t)return;
    if(t.id==='dk2-emb-memo'){ var re=cur(); if(re&&re.kind==='emb'){ re.memo=t.value; touch(re); } return; }   /* 12-03h 자수 정보 글 */
    var r=cur(), c=r.doc.callouts.find(function(x){return x.id===t.id.replace('dk2-ta-','');}); c.value=t.value; touch(r);
    t.rows=Math.max(2,lines(c).length); renderSheet(); renderList(); renderTitle();
    var box=t.closest('.dk2-co'), w=written(c), ws=box.querySelector('.dk2-w'); ws.className='dk2-w '+(w?'y':'e'); ws.textContent=w?'씀':(c.text===NEW_TEXT?'새 화살표':'예시 글');
    var cc=$('dk2-count'); if(cc)cc.textContent=countText(r); });
  side.addEventListener('change',function(e){ var k=e.target.closest('[data-kind]'); if(!k)return; var r=cur(), c=r.doc.callouts.find(function(x){return x.id===k.getAttribute('data-kind');}); c.kind=k.value; touch(r); renderSide(); });
  side.addEventListener('focusout',function(e){ if(e.target.closest('textarea'))setTimeout(function(){ var a=document.activeElement; if(!a||!a.closest('#dk2-side-in'))renderSide(); },150); });
  var sideClick=function(e){
    var r=cur(); if(!r)return;
    if(e.target.closest('[data-embfile]')){ openEmbUpload(r); return; }
    var od=e.target.closest('[data-opendk]'); if(od){ openRec(od.getAttribute('data-opendk')); return; }
    var am=e.target.closest('[data-addmode]');
    if(am){ $(am.getAttribute('data-addmode')==='adding'?'dk2-add':'dk2-addtext').click(); var sh=$('dk2-sheet'); if(sh)sh.scrollIntoView({block:'center',behavior:'smooth'}); return; }
    var f=e.target.closest('[data-fill]'), cl=e.target.closest('[data-clear]'), dl=e.target.closest('[data-del]'), pt=e.target.closest('[data-part]'), cu=e.target.closest('[data-custom]')||e.target.closest('[data-asset]'), ps=e.target.closest('[data-ps]');
    if(f){ var c=r.doc.callouts.find(function(x){return x.id===f.getAttribute('data-fill');}); c.value=c.text.replace(/\s+\/\s+/g,'\n'); st.sel=c.id; touch(r); renderAll(); return; }
    if(cl){ var c2=r.doc.callouts.find(function(x){return x.id===cl.getAttribute('data-clear');}); c2.value=''; touch(r); renderAll(); return; }
    if(dl){ var i=r.doc.callouts.findIndex(function(x){return x.id===dl.getAttribute('data-del');}); if(i<0)return; var wasFree=r.doc.callouts[i].free; r.doc.callouts.splice(i,1); st.sel=null; touch(r); renderAll(); toast(wasFree?'글을 지웠어요':'화살표를 뺐어요'); return; }
    if(pt||cu){ var key=pt?pt.getAttribute('data-part'):(cu.getAttribute('data-custom')||cu.getAttribute('data-asset')); st.moving=false; st.adding=false; st.placing=st.placing===key?null:key; renderTitle(); renderSheet(); renderSide();
      if(isPhone()&&st.placing){ $('dk2-float').innerHTML=''; toast(placingName()+' — 종이에서 놓을 곳을 누르세요'); } return; }
    if(e.target.closest('[data-addpart]')){ $('dk2-file-part').click(); return; }
    if(ps){ partAct(ps.getAttribute('data-ps')); }
  };
  $('dk2-pbar').addEventListener('click',function(e){ var b=e.target.closest('[data-pbar]'); if(b)partAct(b.getAttribute('data-pbar')); });
  $('dk2-sub').addEventListener('click',function(e){ var b=e.target.closest('[data-ilink]'); if(b)openItemLink(b); });
  side.addEventListener('click',sideClick); $('dk2-float').addEventListener('click',sideClick);
  /* 종이: 부품 찍기 · 화살표 더하기 · 끌어 옮기기 */
  var sheet=$('dk2-sheet');
  sheet.addEventListener('pointerdown',function(e){
    var r=cur(); if(!r||r.kind==='old'||r.kind==='emb')return; var p=svgPt(e);
    if(st.placing){ var def=allParts().find(function(x){return x.k===st.placing;}), cu=st.custom.find(function(x){return x.id===st.placing;})||assetByKey(r,st.placing), id='p'+Date.now();
      if(!def&&!cu){ st.placing=null; renderAll(); return; }
      r.parts=r.parts||[]; r.parts.push({id:id,k:def?def.k:'custom',nm:def?def.nm:cu.nm,src:cu?(cu.src||cu.img):null,pn:toNP(r,p),s:def?1.4:2.2});
      st.selPart=id; st.placing=null; touch(r); renderAll(); toast((def?def.nm:cu.nm)+' 찍었어요'); return; }
    if(st.addingText){ if(!r.doc)r.doc={asp:r.base.h/r.base.w,fs:DEF_FS,callouts:[],marks:[],notes:[]};   /* 10-20 화살표 없는 설명 글 */
      var tid='t'+Date.now(); r.doc.callouts.push({id:tid,kind:'etc',text:'설명) 내용',value:'',an:toN(r,p),free:true,moved:true,x:p.x,y:p.y-r.doc.fs*0.6});
      st.addingText=false; st.sel=tid; touch(r); renderAll(); selectCallout(tid,!isPhone()); toast('글 상자를 놓았어요 — 글을 써 주세요(끌어서 옮길 수 있어요)'); return; }
    if(st.adding){ if(!r.doc)r.doc={asp:r.base.h/r.base.w,fs:DEF_FS,callouts:[],marks:[],notes:[]};
      var nid='n'+Date.now(); r.doc.callouts.push({id:nid,kind:'etc',text:NEW_TEXT,value:'',an:toN(r,p)});
      st.adding=false; st.sel=nid; touch(r); renderAll(); selectCallout(nid,!isPhone()); toast('화살표를 더했어요 — 글을 써 주세요'); return; }
    var t=e.target, ahEl=t.closest('.ah'), lbEl=t.closest('.lb'), ptEl=t.closest('.pt'), coEl=t.closest('.co');
    if(ahEl){ drag={type:'anchor',obj:r.doc.callouts.find(function(x){return x.id===ahEl.getAttribute('data-cid');})}; e.preventDefault(); return; }
    if(lbEl){ var m=r.doc.marks[+lbEl.getAttribute('data-mi')], q=m.r2, pad=40;
      var linked=r.doc.callouts.filter(function(c){ return c.ax>=q[0]-pad&&c.ax<=q[0]+q[2]+pad&&c.ay>=q[1]-pad&&c.ay<=q[1]+q[3]+pad; });
      var inner=r.doc.marks.filter(function(o){ return o!==m&&o.r2&&o.r2[0]>=q[0]&&o.r2[1]>=q[1]&&o.r2[0]+o.r2[2]<=q[0]+q[2]&&o.r2[1]+o.r2[3]<=q[1]+q[3]; });
      drag={type:'label',obj:m,linked:linked,inner:inner,last:toN(r,p)}; e.preventDefault(); return; }
    if(ptEl){ st.selPart=ptEl.getAttribute('data-pid'); st.sel=null; var part=r.parts.find(function(x){return x.id===st.selPart;}), n=toNP(r,p);
      drag={type:'part',obj:part,off:[n[0]-part.pn[0],n[1]-part.pn[1]]}; renderSheet(); renderSide(); e.preventDefault(); return; }
    if(coEl){ var c=r.doc.callouts.find(function(x){return x.id===coEl.getAttribute('data-cid');});
      /* 10-20 글 상자는 「상자 옮기기」 없이도 바로 끌어 옮김(웹은 언제나, 폰은 한 번 눌러 고른 상자만 — 화면 밀기와 안 섞이게). 6px 넘게 움직여야 끌기 */
      if(st.moving||!isPhone()||st.sel===c.id){ drag={type:'co',obj:c,ox:p.x-c.x,oy:p.y-c.y,cx:e.clientX,cy:e.clientY,pending:true}; e.preventDefault(); }
      if(!st.moving&&st.sel!==c.id)selectCallout(c.id,!isPhone()); return; }
    if(st.sel||st.selPart){ st.sel=null; st.selPart=null; renderSheet(); renderSide(); }
  });
  window.addEventListener('pointermove',function(e){ if(!drag)return; var r=cur(); if(!r)return;
    if(drag.pending){ if(Math.hypot(e.clientX-drag.cx,e.clientY-drag.cy)<6)return; drag.pending=false; }
    var p=svgPt(e), n=toN(r,p); drag.moved=true;
    if(drag.type==='part'){ var np=toNP(r,p); drag.obj.pn=[np[0]-drag.off[0],np[1]-drag.off[1]]; }
    else if(drag.type==='anchor')drag.obj.an=n;
    else if(drag.type==='label'){ var du=n[0]-drag.last[0],dv=n[1]-drag.last[1]; drag.last=n; [drag.obj].concat(drag.inner).forEach(function(m){ m.rn[0]+=du; m.rn[1]+=dv; }); drag.linked.forEach(function(c){ c.an[0]+=du; c.an[1]+=dv; }); }
    else { var o=drag.obj; o.x=Math.max(10,Math.min(PAGE_W-o.w-10,p.x-drag.ox)); o.y=Math.max(10,Math.min(PAGE_H-o.h-10,p.y-drag.oy)); o.moved=true; }
    renderSheet(); });
  window.addEventListener('pointerup',function(){ if(drag&&drag.moved){ touch(); if(drag.type==='label')toast('라벨 위치를 옮겼어요 — 가리키던 화살표도 같이 따라가요'); renderSide(); } drag=null; });
  window.addEventListener('pointercancel',function(){ drag=null; });
  window.addEventListener('resize',function(){ if(!$('dosik2-root')||(!st.side&&$('pane-dosik').style.display==='none'))return; if(!isPhone())st.view='detail'; applyView(); fitHeight(); renderTitle(); });
}
function saveMyParts(){ idbPut({id:'__myparts',del:1,list:st.custom}).catch(function(){}); }
function selectCallout(id,focus){
  st.sel=id; st.selPart=null; renderSheet(); renderSide();
  var card=document.querySelector('.dk2-co[data-cid="'+id+'"]');
  if(card){ card.scrollIntoView({block:isPhone()?'center':'nearest',behavior:'smooth'}); if(focus){ var ta=$('dk2-ta-'+id); if(ta)ta.focus({preventScroll:true}); } }
}
function applyView(){ var root=$('dosik2-root'); if(!root)return; root.setAttribute('data-view',isPhone()?st.view:'detail'); root.classList.toggle('list-open',st.listOpen); }

/* ---------- 바깥에서 부르는 것 ---------- */
function loadAll(){
  var oldP=(typeof _dosikLibAsync==='function')?_dosikLibAsync().catch(function(){return [];}):Promise.resolve([]);
  return Promise.all([idbAll().catch(function(e){ console.warn('[도식화] 기기 저장소 읽기 실패',e); return []; }),oldP]).then(function(a){
    var mp=a[0].find(function(o){return o.id==='__myparts';}); if(mp&&Array.isArray(mp.list))st.custom=mp.list;
    st.recs=a[0].filter(function(o){return o.id!=='__myparts';}).map(function(o){ var r=normalizeRec(o); return r; });
    st.old=(a[1]||[]).filter(function(p){return p&&p.png;}).map(function(p){ return {id:'old:'+p.id,kind:'old',name:p.name||'옛 도식화',code:p.code||'',png:p.png,base:{},updated:p.updated||0}; });
    st.loaded=true;
    if(!st.cur||!cur()){ var first=tabRecs()[0]; st.cur=first?first.id:null; }
    if(st.side&&st._sidePick){ var sp=st._sidePick; st._sidePick=null; sp(); applyView(); }   /* 12-03 작지 옆 칸 — 기기 것 읽자마자 이 아이템 도식화로 */
    renderAll();
    return cloudPull().then(function(ch){ if(ch)renderAll(); watchCloud(); });
  });
}
window.renderDosikPane=function(opts){
  var root=shell(); if(!root)return;
  if(isPhone()&&!st.loaded)st.view='list';
  applyView(); fitHeight();
  var findD=function(){ return st.recs.find(function(x){return x.itemId===opts.itemId&&!x.del&&x.kind!=='emb';}); }, toD=function(r){ if(st.tab!=='dosik'){ st.curBy[st.tab]=st.cur; st.tab='dosik'; } st.cur=r.id; st.view='detail'; };
  if(opts&&opts.itemId){ st.q=''; var r=findD(); if(r)toD(r); }
  if(!st.loaded)loadAll().then(function(){ if(opts&&opts.itemId){ var r=findD(); if(r){ toD(r); applyView(); renderAll(); } } });
  else { renderAll(); watchCloud(); cloudPull().then(function(ch){ if(ch)rerender(); }); }   /* 11-16 탭 다시 열 때도 클라우드 새 판 받기 */
  setTimeout(fitHeight,60);
};
/* 12-03 작지 옆 칸 「도식화」(index.html tpDkToggle) — 이 편집 화면(#dosik2-root) 하나를 작지 옆 칸으로 옮겨 오고, 닫으면 도식화 탭 자리로 되돌린다.
   화면이 하나뿐이라 id 가 겹치지 않고, 저장·동기화·합치기는 도식화 탭과 100% 같은 길. 이 아이템 도식화가 없으면 목록을 열어 고르게 한다. */
window.dk2MountSide=function(host,opts){
  var root=shell(); if(!root||!host)return false;
  st.side=true; if(root.parentNode!==host)host.appendChild(root); root.classList.add('dk2-in-tp'); root.style.height='';
  var iid=opts&&opts.itemId;
  if(st.tab!=='dosik'){ st.curBy[st.tab]=st.cur; st.tab='dosik'; st.cur=st.curBy.dosik||null; }   /* 12-03h 작지 옆 칸은 도식화만(자수 도안 탭 숨김) */
  var pick=function(){ st.view='detail'; st.listOpen=false; if(!iid)return; var r=st.recs.find(function(x){return x.itemId===iid&&!x.del&&x.kind!=='emb';});
    if(r){ st.cur=r.id; } else { st.cur=null; st.q=''; st.listOpen=true; if(isPhone())st.view='list'; } };
  pick(); applyView();
  /* 처음이면 기기 저장소를 읽은 순간 고르고(loadAll 안 _sidePick), 클라우드까지 받은 뒤엔 아직 아무것도 안 골랐을 때만 다시 찾음 — 그 사이 사용자가 고른 건 그대로 */
  if(!st.loaded){ st._sidePick=pick; loadAll().then(function(){ if(!st.side||st.cur)return; pick(); applyView(); renderAll(); }); }
  else { renderAll(); watchCloud(); cloudPull().then(function(ch){ if(ch)rerender(); }); }
  return true;
};
window.dk2UnmountSide=function(){
  var root=$('dosik2-root'); st.side=false; if(!root)return;
  root.classList.remove('dk2-in-tp'); st.listOpen=false;
  var pane=$('pane-dosik'); if(pane&&root.parentNode!==pane)pane.appendChild(root);
  applyView(); fitHeight();
};
/* 작지 「도식화」 버튼(dosikPick)이 새 도식화도 고를 수 있게 — 저장 때 만든 그림을 씀 */
/* 12-04a 작지 자수 시트 불러오기(위치 칸·도안 칸)에서는 자수 도안(kind:'emb')도 — opt.emb=도식화+자수 도안, opt.onlyEmb=자수 도안만. 그림 = 올린 그림(base) 그대로.
   (사용자 「자수도안은 자수 탭 불러오기에 안떠」 — 12-03h 때 빼 두고 「2단계」로 미뤘던 것) 지시서 도식화 칸 등 다른 칸은 예전대로 도식화만 */
/* 12-17a 카드엔 작은 그림(thumb) — png 는 예전처럼 원본(작지에 넣는 그림). tid·tk = 작은 그림 만들 때 쓰는 id·열쇠 */
window.dk2PickList=function(opt){ var wE=!!(opt&&opt.emb), oE=!!(opt&&opt.onlyEmb); return Promise.all([idbAll(),thAll()]).then(function(two){ var rows=two[0], tm=two[1]||{}; return rows.filter(function(o){ if(o.id==='__myparts'||o.del)return false; if(o.kind==='emb')return (wE||oE)&&!!(o.base&&(o.base.url||o.base.data)); return !oE&&!!(o.png||o.pngUrl); }).map(function(o){ var e=o.kind==='emb', src=e?(o.base.url||o.base.data):(o.pngUrl||o.png), k=thKey(src,o.updated), t=tm[o.id]; return {id:'v2:'+o.id,name:o.name||'',code:o.code||'',png:src,updated:o.updated||0,emb:e,itemId:o.itemId||'',tid:o.id,tk:k,thumb:(t&&t.k===k&&t.d)||''}; }); }).catch(function(){ return []; }); };
/* ---------- 12-17a 작은 그림 — 작지 「도식화 불러오기」 카드용 (사용자 「불러오기가 너무 느려」) ----------
   카드마다 원본 PNG(3968×2334, 장당 0.4~1.9MB · 27장 31MB, 클라우드가 max-age=0 이라 열 때마다 다시 확인)를 받아 풀어서 느렸음.
   → 기기에 작은 그림(가로 440px)을 한 번 만들어 따로 IDB(fpfDosik2Thumb)에 두고 카드엔 그것만. 원본 주소나 고친 시각이 바뀌면 다시 만듦.
   도식화 기록·동기화(fpfDosik2 · fpm_dosik2)는 안 건드림. 작지에 넣는 그림은 예전처럼 원본(dosikChoose → _tpPutSketch 복사본). */
var TH_W=440, TH_H=300, TH_NET=12, _thDb=null, _thQ=[], _thNet=0, _thCpuQ=[], _thCpu=0, _thJob={};   /* 받기는 12개씩 동시에(받는 시간이 대부분 — 6개면 27장 11초·12개 이상이면 5초대), 줄이기는 하나씩(아이패드 메모리) */
function thIdb(){ if(_thDb)return _thDb; _thDb=new Promise(function(res,rej){ try{ var rq=indexedDB.open('fpfDosik2Thumb',1); rq.onupgradeneeded=function(){ var db=rq.result; if(!db.objectStoreNames.contains('t'))db.createObjectStore('t',{keyPath:'id'}); }; rq.onsuccess=function(){ var db=rq.result; db.onversionchange=function(){ try{db.close();}catch(e){} _thDb=null; }; res(db); }; rq.onerror=function(){rej(rq.error);}; }catch(e){rej(e);} }); _thDb.catch(function(){ _thDb=null; }); return _thDb; }
function thAll(){ return thIdb().then(function(db){ return new Promise(function(res,rej){ var m={}, cr=db.transaction('t','readonly').objectStore('t').openCursor(); cr.onsuccess=function(){ var c=cr.result; if(c){ m[c.value.id]=c.value; c.continue(); } else res(m); }; cr.onerror=function(){rej(cr.error);}; }); }).catch(function(){ return {}; }); }
function thPut(o){ return thIdb().then(function(db){ return new Promise(function(res,rej){ var tx=db.transaction('t','readwrite'); tx.objectStore('t').put(o); tx.oncomplete=function(){res(true);}; tx.onerror=function(){rej(tx.error);}; }); }).catch(function(){ return false; }); }
function thKey(src,updated){ src=String(src||''); return (/^data:/.test(src)?('d'+src.length):src)+'|'+(updated||0); }
function thImg(b){ return (typeof createImageBitmap==='function'?createImageBitmap(b):Promise.reject(0)).catch(function(){ return new Promise(function(res,rej){ var u=URL.createObjectURL(b), im=new Image(); im.onload=function(){ URL.revokeObjectURL(u); res(im); }; im.onerror=function(){ URL.revokeObjectURL(u); rej(new Error('그림을 못 읽음')); }; im.src=u; }); }); }
function thBlob(src){ return /^data:/.test(src)?Promise.resolve().then(function(){ return dataToBlob(src); }):fetch(src).then(function(x){ if(!x.ok)throw new Error('HTTP '+x.status); return x.blob(); }); }
function thDraw(b){
  return thImg(b).then(function(im){
    var w=im.width||im.naturalWidth, h=im.height||im.naturalHeight; if(!w||!h)throw new Error('빈 그림');
    var s=Math.min(1,TH_W/w,TH_H/h), tw=Math.max(1,Math.round(w*s)), th=Math.max(1,Math.round(h*s)), cur=im, cw=w, ch=h, tmp=null;
    while(cw/2>=tw*1.5){ var nw=Math.round(cw/2), nh=Math.round(ch/2), c=document.createElement('canvas'); c.width=nw; c.height=nh; var x=c.getContext('2d'); x.imageSmoothingQuality='high'; x.drawImage(cur,0,0,nw,nh); if(tmp)tmp.width=tmp.height=0; tmp=c; cur=c; cw=nw; ch=nh; }   /* 반씩 줄여 가며 — 가는 선이 끊기지 않게 */
    var out=document.createElement('canvas'); out.width=tw; out.height=th; var ox=out.getContext('2d'); ox.fillStyle='#fff'; ox.fillRect(0,0,tw,th); ox.imageSmoothingQuality='high'; ox.drawImage(cur,0,0,tw,th);
    try{ if(im.close)im.close(); }catch(e){} if(tmp)tmp.width=tmp.height=0;
    var d=out.toDataURL('image/webp',0.86); if(!/^data:image\/webp/.test(d))d=out.toDataURL('image/jpeg',0.88); out.width=out.height=0; return d;
  });
}
function thByPri(a,b){ return a.pri-b.pri; }
function thPump(){ while(_thNet<TH_NET&&_thQ.length){ _thQ.sort(thByPri); thFetchJob(_thQ.shift()); } while(_thCpu<1&&_thCpuQ.length){ _thCpuQ.sort(thByPri); thDrawJob(_thCpuQ.shift()); } }
function thDone(j,d,e){ delete _thJob[j.id+'|'+j.k]; j.blob=null; if(d)j.res(d); else j.rej(e||new Error('작은 그림 못 만듦')); }
function thFetchJob(j){ _thNet++; thBlob(j.src).then(function(b){ j.blob=b; _thCpuQ.push(j); },function(e){ thDone(j,null,e); }).then(function(){ _thNet--; thPump(); }); }
function thDrawJob(j){ _thCpu++; thDraw(j.blob).then(function(d){ return thPut({id:j.id,k:j.k,d:d}).then(function(){ thDone(j,d); }); }).catch(function(e){ thDone(j,null,e); }).then(function(){ _thCpu--; thPump(); }); }
/* 작은 그림 하나(dataURL) — 없으면 원본을 받아 만들어 둠. pri 작을수록 먼저(창에 위에 있는 카드부터, 미리 준비는 1000+) */
window.dk2Thumb=function(id,k,src,pri){ var key=id+'|'+k, j=_thJob[key]; pri=(pri==null)?999:pri; if(j){ if(pri<j.pri)j.pri=pri; return j.p; }
  j={id:id,k:k,src:src,pri:pri}; j.p=new Promise(function(res,rej){ j.res=res; j.rej=rej; }); _thJob[key]=j; _thQ.push(j); thPump(); return j.p; };
/* 작지를 열면 뒤에서 미리 — 아직 없는 작은 그림만(창을 열 때 이미 준비돼 있게). 한 번 만든 건 기기에 남음 */
window.dk2ThumbWarm=function(){ return window.dk2PickList({emb:true}).then(function(list){ list.forEach(function(p,i){ if(!p.thumb&&p.tid&&p.png)window.dk2Thumb(p.tid,p.tk,p.png,1000+i).catch(function(){}); }); }); };
})();

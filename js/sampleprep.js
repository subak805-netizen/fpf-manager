/* ===== 샘플 준비표 (2026-12-17) ============================================
   샘플 들어가기 «전» 정리용 표. 샘플 스케줄표(날짜)와 따로, 여기는 «무엇을 정했나»를 본다. (시안 EHJXDfb2e5rMQcxz37koW8)
   · 줄 = 자동: 샘플 단계이고 아직 샘플 투입 전인 아이템(_ssRows 그대로). 투입하면 아래 「샘플 투입됨」으로 내려간다.
   · 컬러표 = 아이템의 진짜 자료(it.colors · it.fabrics · it.trims 의 colorLinks)를 그대로 보고 고친다 — 이중 저장 없음.
   · 준비표에만 있는 것은 전부 it.prepData «납작한 맵» 한 칸에: 키마다 따로 동기화(_fm 이 맵을 키 단위로 합친다)되므로 배열로 바꾸지 말 것.
       pic|id {u,at} 아이템 사진 · seek|id {t,img,at} 찾는 원부자재 · art|id {t,img,at} 아트웍 · fix|id {t,d,at} 수정사항 · cm|id {t,img,at} 코멘트
       mp|자재id 원부자재 사진 · sw|자재id|컬러 스와치 사진 · cand|자재id {k,m,at} 후보 자재(통째) · noTrim · jak(회차) · off(뺀 시각)
   ⚠️ 후보는 it.fabrics/trims 에 «넣지 않는다» — 넣으면 원가·발주 계산에 들어간다. 「정함」으로 바꿀 때 옮긴다.
   ⚠️ 컬러 연결(colorLinks)을 처음 만들 때는 반드시 «모든 컬러»에 만든다 — 일부만 있으면 calcSups 가 나머지 컬러를 발주에서 뺀다. */
var _spr={view:'list',flt:'',brand:'',season:'',q:'',showIn:false,showOff:false,loaded:false};
function _sprLoad(){ if(_spr.loaded)return; _spr.loaded=true; try{ var v=lsGet('fpm_sprep'); if(v&&typeof v==='object'){ _spr.view=v.view==='grid'?'grid':'list'; _spr.season=v.season||''; _spr.brand=v.brand||''; } }catch(e){} }
function _sprSaveUI(){ try{ lsSet('fpm_sprep',{view:_spr.view,season:_spr.season,brand:_spr.brand}); }catch(e){} }

/* ---- 자료 ---- */
function _sprD(it){ return (it&&it.prepData&&typeof it.prepData==='object')?it.prepData:{}; }
function _sprSet(it,k,v){ if(!it)return; if(!it.prepData||typeof it.prepData!=='object')it.prepData={}; if(v===undefined||v===null||v===false||v==='')delete it.prepData[k]; else it.prepData[k]=v; }
function _sprList(it,pre){ var d=_sprD(it),p=pre+'|'; return Object.keys(d).filter(function(k){return k.indexOf(p)===0&&d[k];}).map(function(k){return {k:k,v:d[k]};}).sort(function(a,b){return (+a.v.at||0)-(+b.v.at||0);}); }
function _sprIn(r){ var a=_ssGetAct(r); if(a.samIn||a.samOut||a.deliv||_ssGetDone(r))return true; return r.kind==='s'&&/^(sentToFactory|received|confirmed)$/.test((r.s&&r.s.status)||''); }
function _sprRows(){
  var seen={};
  return _ssRows().filter(function(r){
    if(!r.it||!r.it.id||seen[r.it.id]||r.ph!=='sample'||r.hold||_ssGetOff(r))return false;
    seen[r.it.id]=1; return true;
  });
}
function _sprColors(it){ return (Array.isArray(it.colors)?it.colors:[]).filter(Boolean); }
/* 컬러표에 올릴 자재 — 라벨·완성자재는 뺀다(작지와 같은 기준 tpIsLabelTrim) */
function _sprMats(it){
  var out=[];
  (it.fabrics||[]).forEach(function(m){ if(m)out.push({kind:'f',m:m,ok:true}); });
  (it.trims||[]).forEach(function(m){ if(m&&!tpIsLabelTrim(m))out.push({kind:'t',m:m,ok:true}); });
  _sprList(it,'cand').forEach(function(e){ if(e.v.m)out.push({kind:e.v.k==='t'?'t':'f',m:e.v.m,ok:false}); });
  return out;
}
function _sprMat(it,mid){ return _sprMats(it).find(function(x){return String(x.m.id)===String(mid);}); }
function _sprLinks(m,colors){ return (m.colorLinks||[]).filter(function(l){return l&&colors.indexOf(l.itemColor)>=0;}); }
function _sprVal(it,x,c){
  var colors=_sprColors(it), ls=_sprLinks(x.m,colors), n='', off=false;
  if(ls.length){ var l=ls.find(function(z){return z.itemColor===c;}); if(!l)off=true; else n=(x.kind==='f')?(l.fabricColor||l.colorName||''):(l.colorName||''); }
  else n=(x.kind==='f')?(x.m.fabricColor||x.m.color||''):(x.m.color||'');
  return {n:String(n||'').replace(/^#/,''),off:off,img:_sprD(it)['sw|'+x.m.id+'|'+c]||''};
}
function _sprSetVal(it,x,c,name){
  var colors=_sprColors(it), m=x.m, key=(x.kind==='f')?'fabricColor':'colorName';
  if(!_sprLinks(m,colors).length){
    if(!name)return;
    var base=(x.kind==='f')?(m.fabricColor||m.color||''):(m.color||'');
    m.colorLinks=colors.map(function(k){ var l={itemColor:k}; l[key]=base; return l; });   /* 모든 컬러에 — 위 ⚠️ */
  }
  var l=m.colorLinks.find(function(z){return z&&z.itemColor===c;});
  if(!l){ if(!name)return; l={itemColor:c}; m.colorLinks.push(l); }
  l[key]=name; if(x.kind==='f'&&l.colorName)l.colorName='';
}
function _sprFilled(v){ return !!(v.n||v.img||v.off); }
function _sprBlanks(it){ var cs=_sprColors(it); return _sprMats(it).reduce(function(n,x){ return x.ok?(n+cs.filter(function(c){return !_sprFilled(_sprVal(it,x,c));}).length):n; },0); }
function _sprChecks(it,r){
  var ms=_sprMats(it).filter(function(x){return x.ok;}), fs=ms.filter(function(x){return x.kind==='f';}), body=fs.filter(function(x){return /몸판/.test(x.m.part||'');});
  var nm=function(x){return !!String(x.m.name||'').trim();}, cs=_sprColors(it), d=_sprD(it);
  return {col:cs.length>0, fab:body.length?body.every(nm):fs.some(nm), trim:!!d.noTrim||ms.some(function(x){return x.kind==='t'&&nm(x);}),
    swc:cs.length>0&&ms.length>0&&!_sprBlanks(it), jak:+d.jak===_ssRound(r)};
}
var SPR_CK=[['col','컬러'],['fab','원단'],['trim','부자재'],['swc','원부자재 색'],['jak','작지']];
function _sprReady(r){ var c=_sprChecks(r.it,r); return SPR_CK.every(function(p){return c[p[0]];}); }
function _sprFixLeft(it){ return _sprList(it,'fix').filter(function(e){return !e.v.d;}).length; }

/* ---- 그리기 ---- */
function _sprHex(n){ if(!n)return ''; var ps=String(n).split(/[\/·]/).map(function(s){return s.trim();}).filter(Boolean), cs=ps.map(function(p){return colorToHex(p);}); if(!cs.length||cs.some(function(h){return /^hsl/.test(h);}))return ''; return cs.length===1?cs[0]:('linear-gradient(90deg,'+cs.map(function(h,i){return h+' '+Math.round(i*100/cs.length)+'% '+Math.round((i+1)*100/cs.length)+'%';}).join(',')+')'); }
function _sprUrl(u){ return esc(String(u||'').replace(/['()\\]/g,function(ch){return encodeURIComponent(ch)===ch?('%'+ch.charCodeAt(0).toString(16)):encodeURIComponent(ch);})); }
function _sprSw(v,x,c){
  var img=v.img; if(!img&&x&&x.kind==='t'&&_sgIsTrim(x.m)){ var no=_sgNo(v.n); if(no)img=_sgImg(no); }
  if(img)return '<span class="sw" style="background-image:url(\''+_sprUrl(img)+'\')"></span>';
  if(!v.n)return '<span class="sw no"></span>';
  var h=_sprHex(v.n)||_sprHex(c);   /* 이름에 색이 없으면(「맨위 컬러」·번호만) 아이템 컬러 색으로 */
  return h?('<span class="sw" style="background:'+h+'"></span>'):'<span class="sw q"></span>';
}
function _sprMatImg(it,x){ var u=_sprD(it)['mp|'+x.m.id]; if(u)return u; if(x.kind==='f'){ var e=_fabE(x.m.supplier,x.m.name); if(e&&Array.isArray(e.swatches)&&e.swatches[0])return e.swatches[0]; } return ''; }
function _sprA(a,id,more){ return ' data-spr="'+a+'" data-id="'+esc(id)+'"'+(more||''); }
function _sprChart(it,row){
  var cs=_sprColors(it), ms=_sprMats(it), id=it.id;
  var add='<div><button type="button" class="add"'+_sprA('addm',id)+'>＋ 원단·부자재</button><button type="button" class="add"'+_sprA('addc',id)+'>＋ 컬러</button>'+((row&&!_sprArtOn(it))?'<button type="button" class="add"'+_sprA('arton',id)+'>＋ 아트웍</button>':'')+'</div>';
  if(!cs.length&&!ms.length)return '<div class="none">아직 정한 원부자재와 컬러가 없습니다.</div>'+add;
  var H='<table class="ct"><thead><tr><th class="m">원부자재</th>'+(cs.length?cs:['컬러 미정']).map(function(c){return '<th>'+esc(c)+'</th>';}).join('')+'</tr></thead><tbody>';
  if(!ms.length)H+='<tr><td class="m" colspan="'+(Math.max(1,cs.length)+1)+'"><span>원단·부자재를 넣으면 여기에 줄이 생깁니다.</span></td></tr>';
  ms.forEach(function(x){
    var mid=String(x.m.id||''), u=_sprMatImg(it,x), dm=' data-m="'+esc(mid)+'"';
    H+='<tr class="'+(x.ok?'':'cand')+'"><th class="m"><div class="mw"><button type="button" class="mp'+(u?'':' e')+'"'+_sprA('mp',id,dm)+' data-drop="mp" title="원부자재 사진 — 끌어다 놓거나 눌러서 넣기">'+(u?'<img src="'+esc(u)+'" alt="" loading="lazy">':'사진')+'</button>'
      +'<div><b>'+(esc(x.m.name)||'(이름 미정)')+'</b><span>'+esc([x.m.part,x.m.supplier].filter(Boolean).join(' · '))+'</span>'
      +'<div><button type="button" class="stt'+(x.ok?' ok':'')+'"'+_sprA('ok',id,dm)+' title="누르면 정함 ↔ 후보">'+(x.ok?'정함':'후보')+'</button>'+(x.ok?'':'<button type="button" class="stt"'+_sprA('cdel',id,dm)+'>지우기</button>')+'</div></div></div></th>';
    if(!cs.length)H+='<td>·</td>';
    cs.forEach(function(c,j){ var v=_sprVal(it,x,c), t=v.n||(v.img?'사진':(v.off?'안 씀':(x.ok?'색 미정':'아직')));
      H+='<td><button type="button" class="cell'+(_sprFilled(v)?'':' nt')+'"'+_sprA('cell',id,dm+' data-j="'+j+'"')+' data-drop="sw">'+((v.off&&!v.img)?'<span class="sw off"></span>':_sprSw(v,x,c))+'<span>'+esc(t)+'</span></button></td>'; });
    H+='</tr>';
  });
  return H+'</tbody></table>'+add;
}
function _sprDay(at){ var d=new Date(+at||0); return (d.getMonth()+1)+'/'+d.getDate(); }
function _sprNotes(it,pre,ph,btn){
  var id=it.id;
  return _sprList(it,pre).map(function(e){ return '<div class="cm"><i>'+_sprDay(e.v.at)+'</i>'+esc(e.v.t||'').replace(/\n/g,'<br>')+(e.v.img?'<button type="button" class="ci"'+_sprA('view',id,' data-k="'+esc(e.k)+'"')+'><img src="'+esc(e.v.img)+'" alt="첨부 사진" loading="lazy"></button>':'')
      +'<button type="button" class="del"'+_sprA('del',id,' data-k="'+esc(e.k)+'"')+' aria-label="지우기">×</button></div>'; }).join('')
    +'<div class="in"><input type="text" id="spr-'+pre+'-'+esc(id)+'" data-add="'+pre+'" data-id="'+esc(id)+'" placeholder="'+esc(ph)+'"><button type="button" class="btn"'+_sprA('npic',id,' data-p="'+pre+'"')+'>사진</button><button type="button" class="btn"'+_sprA('nadd',id,' data-p="'+pre+'"')+'>'+btn+'</button></div>';
}
function _sprSeek(it){ return '<div class="seek" data-id="'+esc(it.id)+'" data-drop="seek"><b>찾는 원부자재</b>'+_sprNotes(it,'seek','어떤 걸로 찾을지 적기','적기')+'</div>'; }
/* 아트웍 — 하는 아이템만: 평소엔 「＋ 아트웍」 버튼, 누르면(prepData.art) 칸이 생긴다. 적은 게 있으면 늘 보인다 */
function _sprArtOn(it){ return !!_sprD(it).art||_sprList(it,'art').length>0; }
function _sprArt(it){ if(!_sprArtOn(it))return ''; return '<div class="seek art" data-id="'+esc(it.id)+'" data-drop="art"><b>아트웍'+(_sprList(it,'art').length?'':'<button type="button" class="lk"'+_sprA('artoff',it.id)+'>안 함</button>')+'</b>'+_sprNotes(it,'art','어떤 아트웍을 넣을지 적기','적기')+'</div>'; }
function _sprRow(r){
  var it=r.it, id=it.id, c=_sprChecks(it,r), d=_sprD(it), inn=_sprIn(r), rn=_ssRound(r), act=_ssGetAct(r);
  var pics=_sprList(it,'pic'), sk=lsSketchOf(it).src, rs=_scRounds(it).length;
  var main=pics.length?{u:pics[0].v.u,k:pics[0].k}:(sk?{u:sk,k:''}:null);
  var H='<tr class="it"><td class="ph"><button type="button" class="pic'+(main?'':' e')+'"'+_sprA(main?'view':'pic',id,main?(' data-k="'+esc(main.k)+'"'):'')+' data-drop="pic">'+(main?'<img src="'+esc(main.u)+'" alt="'+esc(r.nm)+'" loading="lazy">':'사진을 끌어다<br>놓거나 누르기')+'</button>'
    +(main&&!main.k?'<div class="mt">작지 도식화</div>':'')
    +'<div class="ths">'+pics.slice(1).map(function(p){return '<button type="button"'+_sprA('view',id,' data-k="'+esc(p.k)+'"')+'><img src="'+esc(p.v.u)+'" alt="" loading="lazy"></button>';}).join('')+(main?'<button type="button"'+_sprA('pic',id)+' data-drop="pic" aria-label="사진 추가">＋</button>':'')+'</div></td>';
  H+='<td data-l="아이템 · 준비"><div class="nm">'+esc(r.nm)+(rn>1?'<span class="rd">'+rn+'차</span>':'')+'</div><div class="mt">'+esc([r.bid?getBrandName(r.bid):'',it.code,r.fcName].filter(Boolean).join(' · '))+'</div><div class="chk">';
  SPR_CK.forEach(function(p){ var k=p[0], on=c[k], l=p[1];
    if(k==='jak'||(k==='trim'&&(d.noTrim||!on)))H+='<button type="button" class="ck'+(on?' ok':'')+'"'+_sprA(k==='jak'?'jak':'notrim',id)+'>'+(on?'✓ ':'')+(k==='trim'?(d.noTrim?'부자재 없음':'부자재 (없으면 누르기)'):l)+'</button>';
    else H+='<span class="ck'+(on?' ok':'')+'">'+(on?'✓ ':'')+l+'</span>'; });
  H+='</div><div class="go">';
  if(inn)H+='<span class="mt">샘플 투입 '+esc(act.samIn?_ssMD(act.samIn):'됨')+'</span>'+((act.samIn&&!act.samOut&&!act.deliv&&!_ssGetDone(r))?'<button type="button" class="lk"'+_sprA('undo',id)+'>투입 취소</button>':'');
  else H+='<button type="button" class="btn'+(_sprReady(r)?' g':'')+'"'+_sprA('inn',id)+'>샘플 투입</button>';
  H+='</div><div><button type="button" class="lk"'+_sprA('jopen',id)+'>작지 열기</button>'+(rs?'<button type="button" class="lk"'+_sprA('sc',id)+'>샘플 코멘트 '+rs+'회차</button>':'')+(inn?'':'<button type="button" class="lk"'+_sprA('off',id)+'>빼기</button>')+'</div></td>';
  H+='<td data-l="원부자재">'+_sprSeek(it)+_sprChart(it,true)+_sprArt(it)+'</td>';
  H+='<td data-l="수정사항">'+_sprList(it,'fix').map(function(e){ return '<div class="fx'+(e.v.d?' done':'')+'"><label><input type="checkbox" data-fix="'+esc(e.k)+'" data-id="'+esc(id)+'"'+(e.v.d?' checked':'')+'><span>'+esc(e.v.t)+'</span></label><button type="button" class="del"'+_sprA('del',id,' data-k="'+esc(e.k)+'"')+' aria-label="지우기">×</button></div>'; }).join('')
    +'<div class="in"><input type="text" id="spr-fix-'+esc(id)+'" data-add="fix" data-id="'+esc(id)+'" placeholder="수정할 내용"><button type="button" class="btn"'+_sprA('nadd',id,' data-p="fix"')+'>추가</button></div></td>';
  H+='<td data-l="코멘트" data-id="'+esc(id)+'" data-drop="cm">'+_sprNotes(it,'cm','코멘트','등록')+'</td></tr>';
  return H;
}
/* 12-17j 묶음 = 라인시트와 같은 순서(요청 「공장별로 말고 라인시트처럼」): 시즌 → 메인 라인·베이비·콜라보 → 품목 → 품번 최신순.
   구분은 라인시트 함수(lsLineOf·lsCatOf)를 그대로 쓴다 — 라인시트에서 바꾸면 여기도 바뀐다. 공장 이름은 줄 안에 표시. */
function _sprSects(list){
  var out=[], by={}; list.forEach(function(r){ var k=r.it.season||''; (by[k]=by[k]||[]).push(r); });
  sortSeasonsDesc(Object.keys(by).filter(Boolean)).concat(by['']?['']:[]).forEach(function(ss){
    var S1=by[ss]; out.push({lv:'ss',t:ss||'시즌 미지정',n:S1.length});
    var used=LS_LINES.filter(function(ln){ return S1.some(function(r){return lsLineOf(r.it)===ln;}); });
    used.forEach(function(ln){
      var L=S1.filter(function(r){return lsLineOf(r.it)===ln;});
      if(!(used.length===1&&ln==='기본'))out.push({lv:'ln',t:ln==='기본'?'메인 라인':ln,n:L.length});
      LS_CATS.forEach(function(c){
        var C=L.filter(function(r){return lsCatOf(r.it)===c;}); if(!C.length)return;
        out.push({lv:'ct1',t:lsCatLabel(c),n:C.length});
        C.sort(function(a,b){ return itemCodeSortNum(b.it.code)-itemCodeSortNum(a.it.code)||a.nm.localeCompare(b.nm,'ko'); }).forEach(function(r){ out.push({r:r}); });
      });
    });
  });
  return out;
}
/* 12-17m 구분 제목 모양도 라인시트와 같게(요청 「이렇게 구분지어줘」) */
function _sprHead(x){ return '<div class="hd-'+x.lv+'">'+esc(x.t)+(x.lv==='ct1'?' ('+x.n+')':' — '+x.n+' STYLES')+'</div>'; }
function _sprTable(list){
  var g={}, H='<div class="tw"><table class="main"><colgroup><col style="width:210px"><col style="width:168px"><col><col style="width:200px"><col style="width:225px"></colgroup><thead><tr><th>이미지</th><th>아이템 · 준비</th><th>원부자재 컬러표</th><th>수정사항</th><th>코멘트</th></tr></thead><tbody>';
  _sprSects(list).forEach(function(x){ H+=x.r?_sprRow(x.r):'<tr class="cat"><td colspan="5">'+_sprHead(x)+'</td></tr>'; });
  return H+'</tbody></table></div>';
}
function _sprGrid(list){
  var a=list.filter(function(r){return _sprMats(r.it).length;}); if(!a.length)return '<div class="empty">원부자재가 들어간 아이템이 아직 없습니다.</div>';
  return '<div class="grid">'+_sprSects(a).map(function(x){ var r=x.r; if(!r)return '<div class="gs">'+_sprHead(x)+'</div>'; return '<div class="gc"><div class="gh"><span class="nm">'+esc(r.nm)+'</span> <span class="mt">'+esc([r.bid?getBrandName(r.bid):'',r.it.code,r.fcName].filter(Boolean).join(' · '))+'</span></div>'+_sprChart(r.it)+'</div>'; }).join('')+'</div>';
}
var SPR_FLT=[['','준비 중',function(){return true;}],
  ['blank','원부자재·색 미정',function(r){var c=_sprChecks(r.it,r);return !(c.col&&c.fab&&c.swc);}],
  ['fix','수정사항 남음',function(r){return _sprFixLeft(r.it)>0;}],
  ['ready','준비 끝',_sprReady]];
function renderSamplePrep(){
  var el=document.getElementById('sprep-body'); if(!el)return; _sprLoad(); _sprBind();
  /* 다시 그려도 적던 글·커서·가로 위치는 그대로 (동기화로 다시 그려질 때도) */
  var keep={}, act=document.activeElement, fid=(act&&el.contains(act)&&act.id)||'', sel=fid&&act.selectionStart, sx=[];
  [].forEach.call(el.querySelectorAll('.in input'),function(i){ if(i.value)keep[i.id]=i.value; });
  [].forEach.call(el.querySelectorAll('.tw'),function(t){ sx.push(t.scrollLeft); });
  /* 12-17k 브랜드·시즌 버튼(요청 「라인시트처럼 눌러서」) — 이 표에 아이템이 있는 것만 나온다. 고른 값은 이 기기에 기억 */
  var all=_sprRows(), brands={}, seasons={}; all.forEach(function(r){ brands[r.bid||'_']=1; seasons[r.it.season||'_']=1; });
  var bs=brands[_spr.brand]?_spr.brand:'', ss=seasons[_spr.season]?_spr.season:'';
  var q=String(_spr.q||'').toLowerCase().replace(/\s+/g,'');
  var hit=all.filter(function(r){ return (!bs||(r.bid||'_')===bs)&&(!ss||(r.it.season||'_')===ss)&&(!q||(r.nm+(r.it.code||'')).toLowerCase().replace(/\s+/g,'').indexOf(q)>=0); });
  var offs=hit.filter(function(r){return _sprD(r.it).off&&!_sprIn(r);}), inn=hit.filter(_sprIn), live=hit.filter(function(r){return !_sprIn(r)&&!_sprD(r.it).off;});
  var f=SPR_FLT.find(function(x){return x[0]===_spr.flt;})||SPR_FLT[0], view=live.filter(f[2]), draw=(_spr.view==='grid')?_sprGrid:_sprTable;
  var B=function(v,l){ return '<button type="button" class="btn'+(_spr.view===v?' on':'')+'" data-spr="vw" data-v="'+v+'">'+l+'</button>'; };
  var C=function(a,sel,v,l){ return '<button type="button" class="chip'+(sel===v?' on':'')+'" aria-pressed="'+(sel===v)+'" data-spr="'+a+'" data-v="'+esc(v)+'">'+esc(l)+'</button>'; };
  var chips='<div class="chips">'+C('fb',bs,'','전체 브랜드')+Object.keys(brands).sort(function(a,b){ return _ssKeyOrd(a,true)-_ssKeyOrd(b,true); }).map(function(k){ return C('fb',bs,k,k==='_'?'브랜드 미지정':getBrandName(k)); }).join('')
    +'<i></i>'+C('fs',ss,'','전체 시즌')+sortSeasonsDesc(Object.keys(seasons)).map(function(k){ return C('fs',ss,k,k==='_'?'시즌 미지정':k); }).join('')+'</div>';
  var H='<div class="top"><h2>샘플 준비표</h2><span class="mt">샘플 단계 아이템이 자동으로 올라옵니다 · 샘플 투입하면 아래로 내려갑니다</span></div>'
    +chips+'<div class="card bar">'+B('list','준비표')+B('grid','컬러표 모아보기')+'<span class="sp"></span><input type="text" id="spr-q" value="'+esc(_spr.q)+'" placeholder="아이템명·품번 검색"></div>'
    +'<div class="stats">'+SPR_FLT.map(function(x){ return '<button type="button" class="st'+(x[0]==='blank'?' warn':'')+(x[0]===_spr.flt?' on':'')+'" data-spr="flt" data-v="'+x[0]+'"><b>'+live.filter(x[2]).length+'</b>'+x[1]+'</button>'; }).join('')+'</div>';
  if(view.length)H+='<div class="card sheet"><div class="shd"><b>'+esc(!bs?'전체 브랜드':(bs==='_'?'브랜드 미지정':getBrandName(bs)))+'</b><span>'+esc(!ss?'ALL SEASONS':(ss==='_'?'시즌 미지정':ss))+' · SAMPLE PREP</span><i>'+esc(fmtKoDate(todayISO()))+'</i></div>'+draw(view)+'</div>';
  if(!view.length)H+='<div class="card empty">'+(all.length?'여기에 해당하는 아이템이 없습니다.':'준비 중인 샘플이 없습니다. 아이템을 새로 만들면 여기에 올라옵니다.')+'</div>';
  if(inn.length)H+='<div class="card sheet"><div class="bhd"><b>샘플 투입됨</b><span class="cnt">'+inn.length+'건 · 컬러표와 메모는 그대로 남습니다</span><span class="sp"></span><button type="button" class="btn" data-spr="tin">'+(_spr.showIn?'접기':'펼치기')+'</button></div>'+(_spr.showIn?draw(inn):'')+'</div>';
  if(offs.length)H+='<div class="card"><div class="bhd"><b>뺀 것</b><span class="cnt">'+offs.length+'건 · 준비표에서만 뺐습니다</span><span class="sp"></span><button type="button" class="btn" data-spr="toff">'+(_spr.showOff?'접기':'펼치기')+'</button></div>'
    +(_spr.showOff?offs.map(function(r){return '<div class="ofr"><span class="nm">'+esc(r.nm)+'</span><button type="button" class="btn"'+_sprA('on',r.it.id)+'>되돌리기</button></div>';}).join(''):'')+'</div>';
  el.innerHTML=H;
  Object.keys(keep).forEach(function(i){ var n=document.getElementById(i); if(n)n.value=keep[i]; });
  [].forEach.call(el.querySelectorAll('.tw'),function(t,i){ if(sx[i])t.scrollLeft=sx[i]; });
  if(fid){ var n=document.getElementById(fid); if(n){ try{ n.focus({preventScroll:true}); if(sel!=null&&n.setSelectionRange)n.setSelectionRange(sel,sel); }catch(e){} } }
}

/* ---- 손대기 ---- */
function _sprDone(){ saveData(); renderSamplePrep(); }
function _sprAdd(it,pre,img){
  var el=document.getElementById('spr-'+pre+'-'+it.id), t=el?el.value.trim():''; if(!t&&!img){ if(el)el.focus(); return; }
  if(el)el.value=''; var v={t:t,at:Date.now()}; if(img)v.img=img; _sprSet(it,pre+'|'+uid(),v); _sprDone();
}
/* 사진 — 올리기 실패하면 이 기기에 두고 자동 재시도(_collectInlineImages 가 prepData 도 본다) */
function _sprUp(f,id){
  if(!f||!/^image\//.test(f.type||'')){ showToast('이미지 파일을 넣어주세요'); return Promise.reject(new Error('not image')); }
  showToast('사진 넣는 중…',1500);
  return tpCompress(f,1400,0.82).then(function(z){
    if(!(window.fbStorage&&window.fbUser)){ showToast('사진 넣음 (이 기기에만 — 로그인하면 자동으로 올라가요)',4000); return z.dataUrl; }
    return tpUpload(z.blob,id,'prep_'+uid(),false).then(function(u){ showToast('사진 올림'); return u; },function(){ showToast('사진 넣음 (인터넷 되면 자동으로 올라가요)',4000); return z.dataUrl; });
  },function(e){ showToast('사진을 읽지 못했어요',3000); throw e; });
}
function _sprPut(t,files){
  [].slice.call(files||[],0,(t.p==='pic'||t.p==='art')?20:1).reduce(function(p,f){ return p.then(function(){ return _sprUp(f,t.id).then(function(u){
    var it=S.items[t.id]; if(!it)return;   /* 올리는 동안 동기화로 아이템이 바뀌었을 수 있어 다시 찾는다 */
    if(t.p==='pic')_sprSet(it,'pic|'+uid(),{u:u,at:Date.now()});
    else if(t.p==='mp')_sprSet(it,'mp|'+t.m,u);
    else if(t.p==='sw')_sprSet(it,'sw|'+t.m+'|'+t.c,u);
    else { _sprAdd(it,t.p,u); if(/^data:/.test(u))_scheduleImgRetry(); return; }
    _sprDone(); if(/^data:/.test(u))_scheduleImgRetry();
  }).catch(function(e){ console.warn('[준비표 사진]',e); }); }); },Promise.resolve());
}
function _sprTarget(n){ n=n&&n.closest&&n.closest('#sprep-body [data-drop]'); if(!n)return null; var it=S.items[n.dataset.id]; if(!it)return null; return {el:n,p:n.dataset.drop,id:it.id,m:n.dataset.m||'',c:n.dataset.j!=null?_sprColors(it)[+n.dataset.j]:''}; }
function _sprPick(t){ var i=document.createElement('input'); i.type='file'; i.accept='image/*'; i.multiple=(t.p==='pic'||t.p==='art'); i.style.display='none'; document.body.appendChild(i); i.onchange=function(){ _sprPut(t,i.files); i.remove(); }; i.click(); }
function _sprClose(){ var o=document.getElementById('spr-ov'); if(o)o.remove(); }
function _sprBox(html){ _sprClose(); var o=document.createElement('div'); o.id='spr-ov'; o.innerHTML='<form class="bx">'+html+'</form>'; document.body.appendChild(o); o.querySelector('form').onsubmit=function(e){e.preventDefault();}; o.addEventListener('click',function(e){ if(e.target===o||(e.target.closest&&e.target.closest('[data-x]')))_sprClose(); }); return o; }
function _sprView(u,opt){
  opt=opt||{}; var o=_sprBox('<img class="vw" src="'+esc(u)+'" alt=""><div class="row">'+(opt.del?'<button type="button" class="btn" data-del>사진 지우기</button>':'')+(opt.rep?'<button type="button" class="btn" data-rep>다른 사진으로</button>':'')+'<span class="sp"></span><button type="button" class="btn b" data-x>닫기</button></div>');
  if(opt.del)o.querySelector('[data-del]').onclick=function(){ _sprClose(); opt.del(); };
  if(opt.rep)o.querySelector('[data-rep]').onclick=function(){ _sprClose(); opt.rep(); };
}
function _sprCell(it,mid,j){
  var x=_sprMat(it,mid), c=_sprColors(it)[j]; if(!x||!c)return; var v=_sprVal(it,x,c), id=it.id;
  var o=_sprBox('<h3>'+esc(x.m.name||'(이름 미정)')+' · '+esc(c)+'</h3><div class="pv">'+_sprSw(v,x,c)+'</div><label for="spr-cn">원단·부자재 색 이름이나 번호</label><input type="text" id="spr-cn" value="'+esc(v.n)+'" placeholder="예: 14번 민트" autocomplete="off"><div class="row"><button type="button" class="btn" data-p>'+(v.img?'사진 바꾸기':'스와치 사진')+'</button>'+(v.img?'<button type="button" class="btn" data-pd>사진 지우기</button>':'')+'<span class="sp"></span><button type="button" class="btn" data-x>닫기</button><button class="btn b">적용</button></div>');
  var inp=o.querySelector('#spr-cn'); inp.oninput=function(){ o.querySelector('.pv').innerHTML=_sprSw({n:inp.value.trim(),img:v.img},x,c); };
  var save=function(){ var i2=S.items[id], x2=i2&&_sprMat(i2,mid), n=inp.value.trim().replace(/^#/,''); if(x2&&n!==_sprVal(i2,x2,c).n)_sprSetVal(i2,x2,c,n); return i2; };
  o.querySelector('form').onsubmit=function(e){ e.preventDefault(); save(); _sprClose(); _sprDone(); };
  o.querySelector('[data-p]').onclick=function(){ save(); _sprClose(); _sprDone(); _sprPick({p:'sw',id:id,m:mid,c:c}); };
  if(v.img)o.querySelector('[data-pd]').onclick=function(){ var i2=save(); _sprSet(i2,'sw|'+mid+'|'+c,null); _sprClose(); _sprDone(); };
  inp.focus();
}
function _sprAddColor(it){
  var id=it.id, o=_sprBox('<h3>컬러 추가</h3><label for="spr-ac">컬러 이름</label><input type="text" id="spr-ac" placeholder="예: 소라" autocomplete="off"><div class="row"><span class="sp"></span><button type="button" class="btn" data-x>닫기</button><button class="btn b">추가</button></div>');
  o.querySelector('form').onsubmit=function(e){ e.preventDefault(); var n=o.querySelector('#spr-ac').value.trim(), i2=S.items[id]; if(!n||!i2)return; var cs=_sprColors(i2); if(cs.indexOf(n)>=0){ showToast('이미 있는 컬러예요'); return; }
    /* 지금까지 모든 컬러에 쓰던 자재는 새 컬러에도 쓴다 — 안 그러면 새 컬러만 발주에서 빠진다 */
    _sprMats(i2).map(function(x){return x.m;}).concat((i2.trims||[]).filter(function(t){return t&&tpIsLabelTrim(t);})).forEach(function(m){ if(cs.length&&cs.every(function(c){return (m.colorLinks||[]).some(function(l){return l&&l.itemColor===c;});}))m.colorLinks.push({itemColor:n}); });
    i2.colors=cs.concat([n]); _sprClose(); _sprDone(); };
  o.querySelector('#spr-ac').focus();
}
/* 새 자재 — 빈 틀은 아이템 폼(addFabRow·addTrimRow)과 같게, 단가·규격은 «같은 거래처» 단가장에 있을 때만 불러온다 */
var SPR_TT=[['count','개수'],['button','단추'],['zipper','지퍼'],['roll','롤'],['yard','야드']];
function _sprMk(kind,tt,sup,name,part){
  var pb=(S.priceBook||{})[sup]||{}, m, e, keys;
  if(kind==='f'){
    m={id:uid(),supplier:sup,name:name,pricingUnit:'yard',unitPrice:0,pricePerKg:0,yardsPerKg:1,consumption:0,buffer:FAB_LOSS_PCT,fabricColor:'',width:null,composition:'',priceAdditions:[],colorLinks:[]};
    e=_fabE(sup,name); if(e&&e.type!=='fabric')e=null; keys=['pricingUnit','unitPrice','pricePerKg','yardsPerKg','width','composition','weightGsm','weightOz','omude'];
  }else{
    m={id:uid(),supplier:sup,name:name,orderType:tt,unitPrice:0,buffer:TRIM_LOSS_PCT,sizeRates:[],colorLinks:[]};
    if(tt==='roll'){m.consumptionPerPiece=0;m.yardsPerRoll=0;} else if(tt==='yard')m.consumptionPerPiece=0; else m.qtyPerPiece=0;
    if(tt==='count')m.unit='ea'; if(tt==='button'){m.buttonSize='';m.buttonStyle='';}
    if(tt==='zipper')Object.assign(m,{zipperSize:'',zipperLength:'',zipperDirection:'',toothColor:'',sliderModel:'',sliderColor:'',hasSliderLogo:false,sliderLogoText:'',sliderCost:0,sliderLogoCost:0});
    e=_pbFindTrimMat(sup,{name:name,orderType:tt}); if(e&&(e.orderType!==tt||e.isButtonLoop||e.isLace))e=null;   /* 종류가 다르면 단가 단위가 달라 안 가져온다 */
    keys=['unitPrice','width','composition','yardsPerRoll','yardsPerJeol','useMinSplit','minSplitQty','hasMinOrder','minOrderQty','rollUnit','packUnit','sizeRates','size','buttonSize','buttonStyle','zipperSize','omude','madeIn','weightGsm','weightOz'];
  }
  if(part)m.part=part;
  if(e)keys.forEach(function(k){ if(e[k]!=null&&e[k]!=='')m[k]=JSON.parse(JSON.stringify(e[k])); });
  if(pb.market)m.market=pb.market; if(pb.building)m.building=pb.building; if(pb.floor)m.floor=pb.floor; if(pb.room)m.floorRoom=pb.room;
  return m;
}
function _sprAddMat(it){
  var id=it.id, opt=function(a){return a.map(function(s){return '<option value="'+esc(s)+'">';}).join('');};
  var o=_sprBox('<h3>원단·부자재 넣기</h3><div class="sg"><label><input type="radio" name="sprk" value="f" checked> 원단</label><label><input type="radio" name="sprk" value="t"> 부자재</label><select id="spr-mt" aria-label="부자재 종류" style="display:none">'+SPR_TT.map(function(t){return '<option value="'+t[0]+'">'+t[1]+'</option>';}).join('')+'</select></div>'
    +'<label for="spr-ms">거래처</label><input type="text" id="spr-ms" list="spr-dls" autocomplete="off"><datalist id="spr-dls">'+opt(Object.keys(S.priceBook||{}).sort())+'</datalist><label for="spr-mn">이름</label><input type="text" id="spr-mn" list="spr-dln" autocomplete="off"><datalist id="spr-dln"></datalist><label for="spr-mp">용도</label><input type="text" id="spr-mp" placeholder="예: 몸판" autocomplete="off">'
    +'<div class="row"><button type="button" class="btn" data-x>닫기</button><span class="sp"></span><button type="button" class="btn" data-c="1">후보로 넣기</button><button type="button" class="btn b" data-c="">정한 걸로 넣기</button></div>');
  var $=function(s){return o.querySelector(s);}, kind=function(){return $('[name=sprk]:checked').value;};
  var names=function(){ $('#spr-mt').style.display=kind()==='t'?'':'none'; var ms=((S.priceBook||{})[$('#spr-ms').value.trim()]||{}).materials||{}, seen={}; Object.keys(ms).forEach(function(k){ var e=ms[k]; if(!e||((e.type==='fabric')!==(kind()==='f')))return; seen[e.name||pbDecodeKey(k)[0]||k]=1; }); $('#spr-dln').innerHTML=opt(Object.keys(seen).sort()); };
  $('#spr-ms').oninput=names; [].forEach.call(o.querySelectorAll('[name=sprk]'),function(r){r.onchange=names;});
  $('#spr-mn').onchange=function(){ if(kind()!=='t')return; var e=_pbFindTrimMat($('#spr-ms').value.trim(),{name:this.value.trim()}); if(e&&SPR_TT.some(function(t){return t[0]===e.orderType;}))$('#spr-mt').value=e.orderType; };
  [].forEach.call(o.querySelectorAll('[data-c]'),function(b){ b.onclick=function(){
    var n=$('#spr-mn').value.trim(), i2=S.items[id]; if(!n){ showToast('이름을 적어주세요'); $('#spr-mn').focus(); return; } if(!i2)return;
    var k=kind(), m=_sprMk(k,$('#spr-mt').value,$('#spr-ms').value.trim(),n,$('#spr-mp').value.trim());
    if(b.dataset.c)_sprSet(i2,'cand|'+m.id,{k:k,m:m,at:Date.now()}); else { var a=(k==='f')?'fabrics':'trims'; i2[a]=(i2[a]||[]).concat([m]); if(k==='t')_sprSet(i2,'noTrim',null); }
    _sprClose(); _sprDone(); showToast(b.dataset.c?'후보로 넣었어요 — 원가·발주에는 안 들어갑니다':'넣었어요 — 요척은 아이템 수정에서 적어주세요',3500);
  }; });
  $('#spr-ms').focus();
}
function _sprToggleOk(it,mid){
  var x=_sprMat(it,mid); if(!x)return; var a=(x.kind==='f')?'fabrics':'trims';
  if(x.ok){
    if((it.trimCosts||[]).some(function(t){return t&&t.fabId&&t.fabId===x.m.id;})){ showToast('가공비가 붙은 원단이에요 — 아이템 수정에서 가공비를 먼저 빼주세요',4500); return; }
    if(!confirm('「'+(x.m.name||'이름 미정')+'」을 후보로 돌릴까요?\n\n원가와 발주 계산에서 빠집니다. 다시 「정함」을 누르면 단가·요척까지 그대로 돌아옵니다.'))return;
    it[a]=it[a].filter(function(m){return m!==x.m;}); _sprSet(it,'cand|'+x.m.id,{k:x.kind,m:x.m,at:Date.now()});
  }else{ it[a]=(it[a]||[]).concat([x.m]); _sprSet(it,'cand|'+x.m.id,null); if(x.kind==='t')_sprSet(it,'noTrim',null); }
  _sprDone();
}
function _sprRowOf(id){ return _sprRows().find(function(r){return r.it.id===id;}); }
function _sprClick(e){
  var b=e.target.closest&&e.target.closest('#sprep-body [data-spr]'); if(!b)return; var d=b.dataset, a=d.spr, it=S.items[d.id], r, x, u;
  if(a==='vw'){ _spr.view=d.v; _sprSaveUI(); renderSamplePrep(); return; }
  if(a==='fb'||a==='fs'){ _spr[a==='fb'?'brand':'season']=d.v; _sprSaveUI(); renderSamplePrep(); return; }
  if(a==='flt'){ _spr.flt=d.v; renderSamplePrep(); return; }
  if(a==='tin'||a==='toff'){ var k=a==='tin'?'showIn':'showOff'; _spr[k]=!_spr[k]; renderSamplePrep(); return; }
  if(!it)return;
  if(a==='pic')_sprPick({p:'pic',id:it.id});
  else if(a==='view'){ var v=d.k?_sprD(it)[d.k]:null; u=v?(v.u||v.img):lsSketchOf(it).src; if(u)_sprView(u,(v&&v.u)?{del:function(){ _sprSet(S.items[d.id],d.k,null); _sprDone(); }}:{}); }
  else if(a==='mp'){ x=_sprMat(it,d.m); u=x&&_sprMatImg(it,x); var t={p:'mp',id:it.id,m:d.m}; if(u)_sprView(u,{rep:function(){_sprPick(t);},del:_sprD(it)['mp|'+d.m]?function(){ _sprSet(S.items[d.id],'mp|'+d.m,null); _sprDone(); }:null}); else _sprPick(t); }
  else if(a==='cell')_sprCell(it,d.m,+d.j);
  else if(a==='ok')_sprToggleOk(it,d.m);
  else if(a==='cdel'){ if(confirm('이 후보를 지울까요?')){ _sprSet(it,'cand|'+d.m,null); _sprDone(); } }
  else if(a==='addm')_sprAddMat(it);
  else if(a==='addc')_sprAddColor(it);
  else if(a==='arton'){ _sprSet(it,'art',1); _sprDone(); var ai=document.getElementById('spr-art-'+it.id); if(ai)ai.focus({preventScroll:true}); }
  else if(a==='artoff'){ _sprSet(it,'art',null); _sprDone(); }
  else if(a==='nadd')_sprAdd(it,d.p);
  else if(a==='npic')_sprPick({p:d.p,id:it.id});
  else if(a==='del'){ if(confirm('지울까요?')){ _sprSet(it,d.k,null); _sprDone(); } }
  else if(a==='notrim'){ _sprSet(it,'noTrim',!_sprD(it).noTrim); _sprDone(); }
  else if(a==='jak'){ r=_sprRowOf(it.id); if(r){ var n=_ssRound(r); _sprSet(it,'jak',(+_sprD(it).jak===n)?null:n); _sprDone(); } }   /* 회차 번호로 저장 — 2차 재진행이면 다시 확인 */
  else if(a==='jopen')tpOpen(it.id);
  else if(a==='sc'){ window._scOpen=it.id; window._scR=0; window._sc=window._sc||{}; ['state','season','brand','q'].forEach(function(k){window._sc[k]='';}); switchTab('sccm'); }
  else if(a==='off'){ _sprSet(it,'off',Date.now()); _sprDone(); showToast('준비표에서 뺐어요 — 맨 아래 「뺀 것」에서 되돌릴 수 있어요',3500); }
  else if(a==='on'){ _sprSet(it,'off',null); _sprDone(); }
  else if(a==='inn'){ r=_sprRowOf(it.id); if(!r)return; var c=_sprChecks(it,r), no=SPR_CK.filter(function(p){return !c[p[0]];}).map(function(p){return p[1];});
    if(no.length&&!confirm('아직 안 된 것이 있습니다: '+no.join(', ')+'\n\n그래도 샘플 투입으로 넘길까요?'))return;
    _ssSetActV(r,'samIn',_ssToday()); _sprDone(); showToast('샘플 투입 '+_ssMD(_ssToday())+' — 샘플 스케줄표에도 적었어요',3500); }
  else if(a==='undo'){ r=_sprRowOf(it.id); if(r&&confirm('샘플 투입을 취소할까요? 샘플 스케줄표의 투입 날짜도 지워집니다.')){ _ssSetActV(r,'samIn',''); _sprDone(); } }
}
function _sprBind(){
  if(window._sprBound)return; window._sprBound=true;
  var on=function(){ return typeof activeTab!=='undefined'&&activeTab==='sprep'; }, body=function(){ return document.getElementById('sprep-body'); };
  var mark=function(n){ [].forEach.call(document.querySelectorAll('#sprep-body .drag'),function(z){ if(z!==n)z.classList.remove('drag'); }); if(n)n.classList.add('drag'); };
  body().addEventListener('click',_sprClick);
  body().addEventListener('change',function(e){ var d=e.target.dataset||{}; if(d.fix){ var it=S.items[d.id], v=_sprD(it)[d.fix]; if(v){ _sprSet(it,d.fix,Object.assign({},v,{d:e.target.checked})); _sprDone(); } } });
  body().addEventListener('input',function(e){ if(e.target.id==='spr-q'){ _spr.q=e.target.value; clearTimeout(_spr.qt); _spr.qt=setTimeout(function f(){ if(_spr.ime){ _spr.qt=setTimeout(f,200); return; } renderSamplePrep(); },250); } });
  body().addEventListener('compositionstart',function(){_spr.ime=true;}); body().addEventListener('compositionend',function(){_spr.ime=false;});
  body().addEventListener('keydown',function(e){ var d=e.target.dataset||{}; if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229&&d.add){ e.preventDefault(); var i=S.items[d.id], fid=e.target.id; if(i){ _sprAdd(i,d.add); var n=document.getElementById(fid); if(n)n.focus({preventScroll:true}); } } });
  /* 끌어다 놓기 — 칸 밖에 떨어뜨려도 브라우저가 사진을 열어 버리지 않게 탭 전체에서 막는다 */
  document.addEventListener('dragover',function(e){ if(!on()||[].indexOf.call((e.dataTransfer&&e.dataTransfer.types)||[],'Files')<0)return; e.preventDefault(); var t=_sprTarget(e.target); mark(t&&t.el); });
  document.addEventListener('dragleave',function(e){ if(on()&&!e.relatedTarget)mark(null); });
  document.addEventListener('drop',function(e){ if(!on()||!(e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files.length))return; e.preventDefault(); mark(null); var t=_sprTarget(e.target); if(t)_sprPut(t,e.dataTransfer.files); else showToast('사진 칸 위에 놓아주세요'); });
  /* 붙여넣기 — 마우스를 올려둔 사진 칸에 */
  document.addEventListener('mousemove',function(e){ if(on())_spr.hov=e.target; });
  document.addEventListener('paste',function(e){ if(!on())return; var fs=e.clipboardData&&e.clipboardData.files; if(!fs||!fs.length||!/^image\//.test(fs[0].type))return; var t=_sprTarget(document.activeElement&&document.activeElement.dataset&&document.activeElement.dataset.add?document.activeElement:(_spr.hov&&_spr.hov.isConnected?_spr.hov:null)); if(t){ e.preventDefault(); _sprPut(t,fs); } });
}

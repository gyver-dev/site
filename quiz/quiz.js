(function(){
'use strict';
// All visible text comes from the page's language file (embedded as JSON by the build).
// Everything that decides a score lives here and is shared by every language.
var T=JSON.parse(document.getElementById('i18n').textContent);

// Question structure. Answer values are positional: option k of the question gets VALUES[k].
// kind 'size' and 'hours' are numeric inputs to the hours estimate, 'score' (0 ready, 1 needs work, 2 urgent) feeds an area.
var Q=[
{kind:'size',v:[1,4,8,15,25]},
{kind:'hours',v:[1,3.5,7.5,12]},
{kind:'score',g:'tools',v:[0,1,2]},
{kind:'score',g:'ai',v:[0,1,2]},
{kind:'score',g:'people',v:[0,1,2]},
{kind:'score',g:'people',v:[0,1,2]},
{kind:'score',g:'next',v:[0,1,2]},
{kind:'score',g:'routines',v:[0,1,2]},
{kind:'score',g:'routines',v:[0,1,2]},
{kind:'score',g:'data',v:[0,1,2]},
{kind:'pain',v:[0,1,2,3,4,5,6]}
];
// Area order matches T.areas. Lane order matches T.lanes: consolidate, align, optimize (two areas each).
var AREA_G=['tools','ai','people','next','routines','data'];
var LANE_G=[['tools','ai'],['people','next'],['routines','data']];

var $=function(id){return document.getElementById(id)};
var i=0,ans=[],last={};

function fill(s,o){return s.replace(/\{(\w+)\}/g,function(m,k){return k in o?o[k]:m})}
function plural(o,n){return fill(n===1?o.one:o.other,{n:n})}
function show(id){['intro','ask','result'].forEach(function(s){$(s).hidden=(s!==id)});window.scrollTo(0,0)}
function nice(n){var s=n<100?5:(n<1000?10:100);return Math.max(s,Math.round(n/s)*s)}
// 'always' so Spanish groups 1.100 like 22.000 (es-ES skips grouping for four-digit numbers by default)
function fmt(n){return n.toLocaleString(T.locale,{useGrouping:'always'})}

function render(){
 var q=Q[i],t=T.q[i];
 $('qcount').textContent=fill(T.qcount,{n:i+1,total:Q.length});
 $('qarea').textContent=t.area;
 $('bar').setAttribute('aria-valuenow',i);
 $('barfill').style.width=(i/Q.length*100)+'%';
 $('qtext').textContent=t.t;
 $('qhelp').textContent=t.h;$('qhelp').hidden=!t.h;
 $('back').hidden=(i===0);
 var box=$('opts');box.innerHTML='';
 t.o.forEach(function(label,k){
  var b=document.createElement('button');b.type='button';b.className='opt';
  var kk=document.createElement('span');kk.className='k';kk.textContent=String(k+1);
  var tx=document.createElement('span');tx.textContent=label;
  b.appendChild(kk);b.appendChild(tx);
  b.addEventListener('click',function(){pick(k)});
  box.appendChild(b);
 });
 $('qtext').focus({preventScroll:true});
}
function pick(k){
 ans[i]={k:k,v:Q[i].v[k],label:T.q[i].o[k]};
 if(i<Q.length-1){i++;render()}else{finish()}
}
function rateOf(sum,n){
 if(n===1)return sum;
 return sum<=1?0:(sum<=3?1:2);
}
function finish(){
 $('barfill').style.width='100%';
 var size=ans[0].v,hrs=ans[1].v;
 var weekly=size*hrs,yearly=weekly*46,lo=yearly*0.2,hi=yearly*0.4;
 var sums={},cnt={};
 Q.forEach(function(q,idx){if(q.kind==='score'){sums[q.g]=(sums[q.g]||0)+ans[idx].v;cnt[q.g]=(cnt[q.g]||0)+1}});
 var rated=AREA_G.map(function(g,k){var r=rateOf(sums[g],cnt[g]);return {g:g,n:T.areas[k].n,r:r,t:T.areas[k].w[r]}});
 var u=rated.filter(function(a){return a.r===2}).length,nw=rated.filter(function(a){return a.r===1}).length,rd=rated.filter(function(a){return a.r===0}).length;
 var H=T.head,head;
 if(u>0)head=plural(H.urgent,u)+', '+plural(H.needs,nw)+', '+plural(H.ready,rd)+'.';
 else if(nw>0)head=H.nothingUrgent+' '+plural(H.needsAlone,nw)+', '+plural(H.ready,rd)+'.';
 else head=H.allReady;
 $('rhead').textContent=head;
 last={size:size,hrs:hrs,weekly:weekly,lo:nice(lo),hi:nice(hi),rated:rated,head:head};
 $('rhours').innerHTML='';
 var main=document.createElement('span');main.textContent=fill(T.hoursRange,{lo:fmt(last.lo),hi:fmt(last.hi)});
 var sm=document.createElement('small');sm.textContent=T.hoursUnit;
 $('rhours').appendChild(main);$('rhours').appendChild(sm);
 $('rbase').textContent=fill(T.rbase,{n:fmt(Math.round(weekly))})+(size>=25?T.rbaseBig:'');
 money();
 var box=$('areas');box.innerHTML='';
 rated.forEach(function(a){
  var d=document.createElement('div');d.className='area r'+a.r;
  var n=document.createElement('span');n.className='n';n.textContent=a.n;
  var c=document.createElement('span');c.className='chip';c.textContent=T.lab3[a.r];
  var w=document.createElement('p');w.className='w';w.textContent=a.t;
  d.appendChild(n);d.appendChild(c);d.appendChild(w);box.appendChild(d);
 });
 var sc={};rated.forEach(function(a){sc[a.g]=a.r});
 var ls=LANE_G.map(function(gs){return gs.reduce(function(s,g){return s+sc[g]},0)});
 var key=LANE_G.map(function(gs,k){return ls[k]*3+Math.max.apply(null,gs.map(function(g){return sc[g]}))});
 var mx=Math.max.apply(null,ls);
 var topIdx=-1;
 if(mx>0){var bk=-1;key.forEach(function(v,k){if(v>bk){bk=v;topIdx=k}})}
 last.lanes=[];
 T.lanes.forEach(function(l,k){if(k===topIdx)last.lanes.push(l.n)});
 $('eurbox').hidden=true;$('eurbtn').hidden=false;
 $('copybox').hidden=true;$('copy').textContent=T.copyBtn;
 // The free ask opens the visitor's own email app: subject, their result, and a line for the problem. They write it there.
 $('askmail').href='mailto:set@cooki.me?subject='+encodeURIComponent(T.askSubject)+'&body='+encodeURIComponent(summary());
 show('result');
}
function money(){
 var v=parseFloat($('vph').value);if(!(v>=0))v=0;
 var a=nice(last.lo*v),b=nice(last.hi*v);
 $('reur').textContent=v>0?fill(T.eurline,{a:fmt(a),b:fmt(b)}):T.eurempty;
}
function summary(){
 var S=T.summary;
 var lines=[S.title,fill(S.size,{v:ans[0].label}),fill(S.hours,{v:ans[1].label}),fill(S.year,{lo:last.lo,hi:last.hi}),last.head,fill(S.pain,{v:ans[Q.length-1].label})];
 last.rated.forEach(function(a){lines.push('- '+a.n+': '+T.lab3[a.r])});
 if(last.lanes&&last.lanes.length)lines.push(fill(S.lane,{v:last.lanes.join(', ')}));
 lines.push('',S.situation,'','');
 return lines.join('\n');
}
$('start').addEventListener('click',function(){i=0;ans=[];show('ask');render()});
$('back').addEventListener('click',function(){if(i>0){i--;render()}});
$('again').addEventListener('click',function(){i=0;ans=[];show('intro')});
$('vph').addEventListener('input',money);
$('eurbtn').addEventListener('click',function(){$('eurbox').hidden=false;$('eurbtn').hidden=true;money()});
function copyResult(){
 var txt=summary(),bx=$('copybox');
 bx.value=txt;bx.hidden=false;
 var done=function(){$('copy').textContent=T.copied};
 try{
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(done,function(){bx.focus();bx.select()})}
  else{bx.focus();bx.select()}
 }catch(e){bx.focus();bx.select()}
}
$('copy').addEventListener('click',copyResult);
document.addEventListener('keydown',function(e){
 if($('ask').hidden)return;
 var n=parseInt(e.key,10);
 if(n>=1&&n<=Q[i].v.length&&!e.metaKey&&!e.ctrlKey){pick(n-1)}
});
})();

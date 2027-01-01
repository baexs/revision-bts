/* ==========================================================
   Révision E4 — moteur de l'application (PWA)
   Progression : localStorage « btsE4rev.v1 » (compatible v1)
   ========================================================== */
(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)}, $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function norm(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

var LVL={1:{n:'Échauffement',c:'l1'},2:{n:'Examen',c:'l2'},3:{n:'Hard',c:'l3'}};
var COV={hors:['hors','Pas dans tes cours'],part:['part','En partie dans tes cours'],cours:['cours','Dans tes cours']};
// couleurs des thèmes : inspirées du code couleur des fibres optiques (bleu, orange, vert, marron, ardoise, blanc…)
var TS={ip:['#3d8be0','#3d8be0'],proto:['#e8853d','#e8853d'],sql:['#4cc56f','#4cc56f'],bus:['#b07a45','#b07a45'],sys:['#8fa3b5','#8fa3b5'],uml:['#dfe3e7','#dfe3e7'],secu:['#e5534b','#e5534b'],web:['#f0c93c','#f0c93c'],wifi:['#a78bdb','#a78bdb'],phys:['#e88aa8','#e88aa8'],iot:['#39c5bb','#39c5bb'],prog:['#b7d36a','#b7d36a']};
// teinte d'un pictogramme décoratif ramenée à la couleur de câble la plus proche
var CABLES=['#3d8be0','#e8853d','#4cc56f','#b07a45','#8fa3b5','#dfe3e7','#e5534b','#f0c93c','#a78bdb','#e88aa8','#39c5bb','#b7d36a'];
function cable(hex){var h=String(hex||'').replace('#','');if(h.length!==6)return hex;var rgb=function(x){return [parseInt(x.substr(0,2),16),parseInt(x.substr(2,2),16),parseInt(x.substr(4,2),16)];},a=rgb(h),best=CABLES[0],bd=1e9;
  CABLES.forEach(function(c){var b=rgb(c.slice(1)),d=(a[0]-b[0])*(a[0]-b[0])*2+(a[1]-b[1])*(a[1]-b[1])*4+(a[2]-b[2])*(a[2]-b[2])*3;if(d<bd){bd=d;best=c;}});return best;}

/* ================= état / sauvegarde (même format que la v1) ================= */
var KEY='btsE4rev.v1';
function blank(){return {th:{},ex:{},err:{},quiz:[],qt:{},last:'',timer:{},cible:{t:'all',l:'0',nf:false}};}
/* champs ajoutés en v2 (gamification, flashcards, notes, pomodoro, examens) : complétés sans toucher aux anciens */
function fixState(){
  S.g=Object.assign({xp:0,days:{},goal:50,badges:{},goalHit:{},errOut:0,quizDone:0,quizPerfect:0,fcRev:0,pomoDone:0},S.g||{});
  S.fc=Object.assign({cards:{},newPerDay:15,newDay:{}},S.fc||{});
  S.notes=S.notes||{};
  S.pomo=Object.assign({mode:'work',run:false,end:0,left:1500,today:{}},S.pomo||{});
  S.exams=S.exams||[];
  if(S.examCur===undefined)S.examCur=null;
  S.lab=Object.assign({done:{},att:{},fails:{}},S.lab||{});
  S.plan=Object.assign({dur:90,exam:'blanc',btsDate:''},S.plan||{});
  S.sessHist=S.sessHist||[];if(S.sess===undefined)S.sess=null;
}
var S=blank(),storageOK=true;
try{var raw=localStorage.getItem(KEY);if(raw){var o=JSON.parse(raw);for(var k in o)S[k]=o[k];}}catch(e){storageOK=false;}
fixState();
var saveT=null;
function save(){clearTimeout(saveT);saveT=setTimeout(saveNow,250);}
function saveNow(){clearTimeout(saveT);try{localStorage.setItem(KEY,JSON.stringify(S));if(window.SYNC&&SYNC.changed)SYNC.changed();}catch(e){if(storageOK){storageOK=false;toast('Sauvegarde locale impossible : exporte ta progression');}}}
window.addEventListener('pagehide',saveNow);
function ex(id){return S.ex[id]||(S.ex[id]={})}

/* ================= données ================= */
var TH=REV.order.map(function(id){var t=REV.themes[id];var c=TS[id]||[t.color||'#8b5cf6','#6d28d9'];t.color=c[0];t.c2=c[1];return t;});
var EXI={},EXL=[];
function mkEx(a,id,t,extra){var o={id:id,t:t,lvl:+a[0],title:a[1],ctx:a[2],q:a[3],simple:a[4],hint:a[5],sol:a[6],pts:a[7]||2};for(var k in extra)o[k]=extra[k];EXI[o.id]=o;return o;}
TH.forEach(function(t){t.exs=(t.ex||[]).map(function(a,i){var o=mkEx(a,t.id+'-'+String(i+1).padStart(2,'0'),t.id,{src:'t',docs:t.docs||{}});EXL.push(o);return o;});});
/* thèmes des autres épreuves (U3, U2, oraux) : mêmes vues, mais hors progression / planning / sujets de l'E4 */
var EPT=(REV.epOrder||[]).map(function(id){var t=REV.themes[id];t.c2=t.c2||t.color;return t;}),EPX=[];
EPT.forEach(function(t){t.exs=(t.ex||[]).map(function(a,i){var o=mkEx(a,t.id+'-'+String(i+1).padStart(2,'0'),t.id,{src:'ep',docs:t.docs||{}});EPX.push(o);return o;});});
REV.blancs.forEach(function(b){b.qs=b.q.map(function(a,i){return mkEx(a.slice(1),'b'+b.id+'-'+String(i+1).padStart(2,'0'),a[0],{src:'b',blanc:b.id,docs:b.docs||{}});});});
function theme(id){return REV.themes[id]}
var DIAG={};(REV.diagrams||[]).forEach(function(d){var k=d.t+':'+d.chap;(DIAG[k]=DIAG[k]||[]).push(d);});

/* ================= petits composants ================= */
function ico(n,cls){return '<svg class="i'+(cls?' '+cls:'')+'" aria-hidden="true"><use href="#i-'+n+'"/></svg>';}
function tc(t){return '--tc:'+((t&&t.color)||'#3d8be0')+';--tc2:'+((t&&t.c2)||'#3d8be0');}
function tico(t,size){return '<span class="tico" style="'+tc(t)+(size?';--s:'+size+'px':'')+'"><svg class="i" aria-hidden="true"><use href="#'+(t.ep?'i-'+(t.icon||'book'):'t-'+t.id)+'"/></svg></span>';}
function gico(n,c1,c2,size){c1=cable(c1);return '<span class="tico" style="--tc:'+c1+';--tc2:'+c1+(size?';--s:'+size+'px':'')+'">'+ico(n)+'</span>';}
function covChip(t){var c=COV[t.cov||'cours'];return '<span class="chip '+c[0]+'">'+c[1]+'</span>';}
function lvlChip(l){var L=LVL[l]||LVL[2];return '<span class="chip '+L.c+'"><span class="dot"></span>'+L.n+'</span>';}
function bar(frac,color){return '<div class="bar"'+(color?' style="--tc:'+color+'"':'')+'><i style="--p:'+Math.max(0,Math.min(1,frac)).toFixed(3)+'"></i></div>';}
function ring(p,label,size){return '<div class="ring" style="--p:'+p+(size?';--sz:'+size+'px':'')+'" role="img" aria-label="'+p+' %"><svg viewBox="0 0 100 100"><circle class="bg" cx="50" cy="50" r="45"/><circle class="fg" cx="50" cy="50" r="45"/></svg><b>'+p+'%</b>'+(label?'':'')+'</div>';}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var x=a[i];a[i]=a[j];a[j]=x;}return a;}
function plain(s){return String(s||'').replace(/~~~[\w-]*|\[\[|\]\]|\*\*|==|\{\{[^}]*\}\}|[|#>]/g,' ')}

/* ================= coloration syntaxique ================= */
var KW={
 sql:'SELECT|FROM|WHERE|AND|OR|NOT|IN|IS|NULL|LIKE|BETWEEN|ORDER|BY|GROUP|HAVING|ASC|DESC|LIMIT|AS|INNER|LEFT|RIGHT|FULL|OUTER|JOIN|ON|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|DROP|ALTER|ADD|PRIMARY|FOREIGN|KEY|REFERENCES|UNIQUE|DEFAULT|AUTO_INCREMENT|CONSTRAINT|DISTINCT|COUNT|SUM|AVG|MIN|MAX|INT|INTEGER|VARCHAR|CHAR|TEXT|DATE|DATETIME|FLOAT|DECIMAL|BOOLEAN|TIMESTAMP|CASCADE|IF|EXISTS|DATABASE|USE|COLUMN|MODIFY|TRUNCATE|UNION|ALL|ANY|CASE|WHEN|THEN|ELSE|END|INTERVAL|MONTH',
 cpp:'class|struct|union|public|private|protected|virtual|override|const|static|return|if|else|for|while|do|switch|case|break|continue|new|delete|this|namespace|using|template|typename|try|catch|throw|true|false|nullptr|include|define|enum|sizeof|auto|default|friend|operator|inline|volatile|unsigned|signed|function|let|var',
 cppT:'int|void|char|bool|float|double|long|short|string|vector|uint8_t|uint16_t|uint32_t|uint64_t|int8_t|int16_t|int32_t|size_t|std|cout|cin|endl|byte|String|map',
 py:'def|class|return|if|elif|else|for|while|in|not|and|or|is|import|from|as|with|try|except|finally|raise|pass|break|continue|lambda|None|True|False|self|global|yield|assert|del',
 pyB:'print|len|range|int|str|float|list|dict|set|tuple|bool|input|open|super|isinstance|enumerate|sorted|sum|min|max|abs|round|hex|bin|ord|chr|append|format|__init__|__str__',
 sh:'iptables|ip6tables|ACCEPT|DROP|REJECT|LOG|INPUT|OUTPUT|FORWARD|PREROUTING|POSTROUTING|MASQUERADE|DNAT|SNAT|tcp|udp|icmp|NEW|ESTABLISHED|RELATED|sudo|echo|cd|ls|cat|grep|chmod|chown|apt|systemctl|ping|ip|route|nslookup|dig|curl|ssh|for|do|done|if|then|fi|else|access-list|access-group|permit|deny|any|host|eq|interface|nat|show|enable|configure|terminal|exit|no|shutdown|vlan|switchport|mode|access|trunk|allowed|name|nameif|security-level|in|out|overload|pool|netmask|inside|outside|source|list|extended|encapsulation|address|git|rsync|groupadd|usermod|mkdir'
};
function rx(w,fl){return new RegExp('\\b(?:'+w+')\\b',fl||'')}
var LANGS={
 sql:{f:'gi',r:[['c',/--[^\n]*/],['s',/'(?:[^']|'')*'/],['k',rx(KW.sql)],['f',/\b[A-Za-z_]\w*(?=\s*\()/],['n',/\b\d+(?:\.\d+)?\b/]]},
 cpp:{f:'g',r:[['c',/\/\/[^\n]*|\/\*[\s\S]*?\*\//],['p',/^[ \t]*#\s*\w+/m],['s',/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/],['k',rx(KW.cpp)],['t',rx(KW.cppT)],['f',/\b[A-Za-z_]\w*(?=\s*\()/],['n',/\b0[xXbB][0-9a-fA-F]+\b|\b\d+(?:\.\d+)?[fFuUlL]?\b/],['o',/<<|>>|&&|\|\||[&|^~]/]]},
 py:{f:'g',r:[['c',/#[^\n]*/],['s',/[fbr]?(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')/],['p',/@\w+/],['k',rx(KW.py)],['t',rx(KW.pyB)],['f',/\b[A-Za-z_]\w*(?=\s*\()/],['n',/\b0[xXbBoO][0-9a-fA-F_]+\b|\b\d+(?:\.\d+)?\b/],['o',/<<|>>|[&|^~]/]]},
 sh:{f:'g',r:[['c',/(?:^|\s)#[^\n]*/],['s',/"(?:\\.|[^"\\\n])*"|'[^'\n]*'/],['p',/(?:^|\s)--?[A-Za-z][\w-]*/],['k',rx(KW.sh)],['n',/\b\d{1,3}(?:\.\d{1,3}){3}(?:\/\d{1,2})?\b|\b\d+\b/]]},
 json:{f:'g',r:[['f',/"(?:\\.|[^"\\])*"(?=\s*:)/],['s',/"(?:\\.|[^"\\])*"/],['k',/\b(?:true|false|null)\b/],['n',/-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b/]]},
 http:{f:'gm',r:[['k',/^(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b/],['n',/\bHTTP\/\d(?:\.\d)?\s+\d{3}\b/],['f',/^[A-Za-z-]+(?=:)/],['s',/"(?:\\.|[^"\\])*"/]]},
 uml:{f:'gm',r:[['c',/^[ \t]*'[^\n]*/],['k',/@startuml|@enduml|\b(?:actor|usecase|rectangle|package|participant|node|artifact|database|class|interface|alt|else|opt|loop|par|break|end|note|include|extend|requirement|component|device|block|testCase)\b/],['s',/"[^"\n]*"/],['o',/<\|--|--\|>|\.\.>|-->|->|<--|<-|\*--|\+--/],['n',/\b\d+\b/]]}
};
LANGS.c=LANGS.cpp;LANGS.arduino=LANGS.cpp;LANGS.js=LANGS.cpp;LANGS.python=LANGS.py;LANGS.bash=LANGS.sh;LANGS.iptables=LANGS.sh;LANGS.cisco=LANGS.sh;
function hl(code,lang){var L=LANGS[lang];if(!L)return esc(code);
  var re=new RegExp(L.r.map(function(r){return '('+r[1].source+')'}).join('|'),L.f.indexOf('g')<0?L.f+'g':L.f),out='',last=0,m;
  while((m=re.exec(code))!==null){if(m[0]===''){re.lastIndex++;continue;}out+=esc(code.slice(last,m.index));var cls='';for(var i=1;i<m.length;i++){if(m[i]!==undefined){cls=L.r[i-1][0];break;}}out+='<span class="'+cls+'">'+esc(m[0])+'</span>';last=m.index+m[0].length;}
  return out+esc(code.slice(last));}

/* ================= formules : KaTeX (hors ligne), math.js en secours ================= */
var KX={macros:{'\\degree':'^{\\circ}'},cache:{}};
function mathHtml(t,disp){var key=(disp?'D':'I')+t;if(KX.cache[key])return KX.cache[key];
  var lab=esc(window.TeX?TeX.plain(t):t),out=null;
  if(window.katex){try{out='<span class="mx'+(disp?' mxd':'')+'" role="math" aria-label="'+lab+'">'+katex.renderToString(t,{displayMode:!!disp,throwOnError:true,output:'html',strict:'ignore',trust:false,macros:KX.macros})+'</span>';}catch(e){out=null;}}
  if(!out)out=window.TeX?TeX.mml(t,disp):'<code>'+esc(t)+'</code>';
  return KX.cache[key]=out;}
/* ================= mini-markdown ================= */
function inl(s){var parts=String(s).split(/\[\[([\s\S]+?)\]\]/),o='';
  for(var i=0;i<parts.length;i++){if(i%2){o+='<code>'+esc(parts[i])+'</code>';continue;}
    var mp=(window.katex||window.TeX)&&/\\[([]/.test(parts[i])?parts[i].split(/\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]/):null;
    if(mp&&mp.length>1){for(var k=0;k<mp.length;k+=3){o+=inl(mp[k]);if(mp[k+1]!=null)o+=mathHtml(mp[k+1],false);else if(mp[k+2]!=null)o+='<span class="mblock">'+mathHtml(mp[k+2],true)+'</span>';}continue;}
    o+=esc(parts[i]).replace(/\*\*([\s\S]+?)\*\*/g,'<strong>$1</strong>').replace(/==([\s\S]+?)==/g,'<mark>$1</mark>')
      .replace(/\{\{hors\}\}/g,'<span class="chip hors">Pas dans tes cours</span>').replace(/\{\{cours:([^}]+)\}\}/g,'<span class="chip src">'+ico('book','sm')+'$1</span>');}
  return o;}
function dedent(lines){var min=99;lines.forEach(function(l){if(l.trim()){var m=l.match(/^[ \t]*/)[0].length;if(m<min)min=m;}});return lines.map(function(l){return l.slice(min===99?0:min)});}
function codeBlock(code,lang){return '<pre class="code">'+(lang?'<span class="lang">'+esc(lang)+'</span>':'')+'<code>'+hl(code,lang)+'</code></pre>';}
function table(rows){var cells=function(r){r=r.trim();if(r[0]==='|')r=r.slice(1);if(r[r.length-1]==='|')r=r.slice(0,-1);var keep=[];r=r.replace(/\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\]/g,function(f){keep.push(f);return '\u0000'+(keep.length-1)+'\u0000'});return r.split(/(?<!\\)\|/).map(function(c){return c.trim().replace(/\\\|/g,'|').replace(/\u0000(\d+)\u0000/g,function(_,k){return keep[+k]})})};
  var h='<div class="tw"><table>',st=0;
  if(rows.length>1&&/^\|?\s*:?-{2,}/.test(rows[1].trim())){h+='<thead><tr>'+cells(rows[0]).map(function(c){return '<th>'+inl(c)+'</th>'}).join('')+'</tr></thead>';st=2;}
  h+='<tbody>';for(var i=st;i<rows.length;i++)h+='<tr>'+cells(rows[i]).map(function(c){return '<td>'+inl(c)+'</td>'}).join('')+'</tr>';
  return h+'</tbody></table></div>';}
var BLOCK=/^\s*(?:~~~|\||[-•] |\d+[.)] |> |!! |\+\+ |#{2,4} |@\w+\s*$)/;
function md(src,docs){if(!src)return '';var lines=String(src).replace(/\r/g,'').split('\n'),out='',i=0,m;
  while(i<lines.length){var l=lines[i];if(!l.trim()){i++;continue;}
    if((m=l.match(/^\s*~~~\s*([\w-]*)/))){var lang=m[1],buf=[];i++;while(i<lines.length&&!/^\s*~~~\s*$/.test(lines[i])){buf.push(lines[i]);i++;}i++;out+=codeBlock(dedent(buf).join('\n'),lang);continue;}
    if((m=l.match(/^\s*@(\w+)\s*$/))){out+=docBox(m[1],docs);i++;continue;}
    if(/^\s*\|/.test(l)){var rows=[];while(i<lines.length&&/^\s*\|/.test(lines[i])){if(rows.length>1&&/^\s*\|?\s*:?-{2,}/.test(lines[i+1]||''))break;rows.push(lines[i]);i++;}out+=table(rows);continue;}
    if(/^\s*[-•] /.test(l)){var it=[];while(i<lines.length&&/^\s*[-•] /.test(lines[i])){it.push(lines[i].replace(/^\s*[-•] /,''));i++;}out+='<ul>'+it.map(function(x){return '<li>'+inl(x)+'</li>'}).join('')+'</ul>';continue;}
    if(/^\s*\d+[.)] /.test(l)){var it2=[];while(i<lines.length&&/^\s*\d+[.)] /.test(lines[i])){it2.push(lines[i].replace(/^\s*\d+[.)] /,''));i++;}out+='<ol>'+it2.map(function(x){return '<li>'+inl(x)+'</li>'}).join('')+'</ol>';continue;}
    if((m=l.match(/^\s*(> |!! |\+\+ )/))){var kind=m[1],cb=[];while(i<lines.length&&lines[i].trim().indexOf(kind.trim()+' ')===0){cb.push(lines[i].trim().slice(kind.length));i++;}out+='<div class="call'+(kind==='!! '?' warn':kind==='++ '?' tip':'')+'"><p>'+cb.map(inl).join('<br>')+'</p></div>';continue;}
    if((m=l.match(/^\s*(#{2,4}) (.*)/))){out+='<h4>'+inl(m[2])+'</h4>';i++;continue;}
    var p=[];while(i<lines.length&&lines[i].trim()&&!BLOCK.test(lines[i])){p.push(lines[i].trim());i++;}if(!p.length){p.push(l.trim());i++;}
    out+='<p>'+p.map(inl).join('<br>')+'</p>';}
  return out;}
var ALLDOCS={};REV.order.forEach(function(id){var d=REV.themes[id].docs||{};for(var k in d)if(!ALLDOCS[k])ALLDOCS[k]=d[k];});
function docBox(name,docs){var d=(docs&&docs[name])||ALLDOCS[name];if(!d)return '<div class="call warn"><p>Document introuvable : '+esc(name)+'</p></div>';
  var title=Array.isArray(d)?d[0]:'Document',body=Array.isArray(d)?d[1]:d;
  return '<div class="doc"><div class="dh">'+ico('clip','sm')+esc(title)+'</div><div class="db rt">'+md(body,docs)+'</div></div>';}

/* ================= progression ================= */
function exStats(list){var a=0,ok=0,ko=0,good=0;list.forEach(function(e){var s=S.ex[e.id];if(s&&((s.ok||0)+(s.ko||0))){a++;ok+=s.ok||0;ko+=s.ko||0;if(s.last==='ok')good++;}});return {att:a,ok:ok,ko:ko,good:good,n:list.length,rate:(ok+ko)?Math.round(100*ok/(ok+ko)):null};}
function thProg(t){var st=S.th[t.id]||{},x=exStats(t.exs);return Math.round(100*((st.revu?0.2:0)+(st.mai?0.3:0)+0.5*(x.n?x.good/x.n:0)));}
function globalProg(){if(!TH.length)return 0;var s=0;TH.forEach(function(t){s+=thProg(t)});return Math.round(s/TH.length);}

/* ================= toasts, confettis ================= */
function toast(msg,actLabel,actFn){var box=$('#toasts'),t=document.createElement('div');t.className='toast';t.innerHTML='<span>'+esc(msg)+'</span>'+(actLabel?'<button type="button">'+esc(actLabel)+'</button>':'');
  if(actLabel)t.querySelector('button').onclick=function(){actFn();t.remove();};
  box.appendChild(t);setTimeout(function(){t.classList.add('out');setTimeout(function(){t.remove()},260);},actLabel?8000:2400);}
var CONF=['#3d8be0','#e8853d','#4cc56f','#f0c93c','#dfe3e7','#e5534b','#39c5bb'];
function confetti(x,y,n){if(RM)return;var fx=$('#fx');n=n||46;
  for(var i=0;i<n;i++){var p=document.createElement('i');p.style.left=x+'px';p.style.top=y+'px';p.style.background=CONF[i%CONF.length];if(i%3===0)p.style.borderRadius='50%';fx.appendChild(p);
    var ang=-Math.PI/2+(Math.random()-.5)*Math.PI*1.3,v=180+Math.random()*260,dx=Math.cos(ang)*v,dy=Math.sin(ang)*v,rot=(Math.random()-.5)*720;
    var a=p.animate([{transform:'translate(-50%,-50%) rotate(0deg)',opacity:1},{transform:'translate('+dx+'px,'+dy+'px) rotate('+rot/2+'deg)',opacity:1,offset:.45},{transform:'translate('+dx*1.25+'px,'+(dy+380)+'px) rotate('+rot+'deg)',opacity:0}],{duration:1100+Math.random()*700,easing:'cubic-bezier(.2,.7,.4,1)'});
    a.onfinish=(function(el){return function(){el.remove()}})(p);}}
function centerOf(el){var r=el.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];}

/* ================= apparition au défilement ================= */
var IO=('IntersectionObserver' in window)&&!RM?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');IO.unobserve(e.target);}})},{rootMargin:'0px 0px -6% 0px'}):null;
function reveal(){var els=$$('#view .rv');els.forEach(function(el,i){el.style.setProperty('--d',Math.min(i,8)*0.04+'s');if(IO)IO.observe(el);else el.classList.add('in');});}

/* ================= navigation ================= */
var GROUP={outils:'home',compte:'more',confidentialite:'more',bienvenue:'more',phys:'themes',ep:'themes',mesepreuves:'home',home:'home',today:'home',seance:'home',themes:'themes',t:'themes',ex:'themes',find:'themes',train:'train',blancs:'train',blanc:'train',cible:'train',quiz:'train',prio:'train',flash:'train',pomo:'train',exam:'train',err:'err',more:'more',stats:'more',save:'more',badges:'more',notes:'more',settings:'more',labo:'labo'};
function renderNav(){
  var errN=Object.keys(S.err).length+labFailN(),h='';
  h+='<h6>Tableau de bord</h6>'+navA('home','home','Accueil')+navA('today','target','Aujourd’hui',sessActive()?'<span class="cnt hot">'+(S.sess.i+1)+'/'+S.sess.plan.steps.length+'</span>':'')+navA('prio','star','Priorités')+navA('mesepreuves','clock','Mes épreuves')+navA('outils','calc','Outils rapides');
  h+='<h6>Thèmes</h6>';
  TH.forEach(function(t){h+='<a href="#t/'+t.id+'" data-r="t/'+t.id+'" style="'+tc(t)+'">'+tico(t,28)+'<span class="lbl">'+esc(t.name)+'</span>'+(function(p){return '<span class="mini'+(p>=80?' full':p>0?' on':'')+'" title="'+p+' %"></span>';})(thProg(t))+'</a>';});
  if(EPS.length){h+='<h6>Autres épreuves</h6>';EPS.forEach(function(e){h+='<a href="#ep/'+e.id+'" data-r="ep/'+e.id+'" style="--tc:'+e.color+';--tc2:'+e.color+'"><span class="tico" style="--tc:'+e.color+';--tc2:'+e.color+';--s:28px">'+ico(e.icon)+'</span><span class="lbl">'+esc(e.short+' · '+e.name)+'</span>'+(function(p){return '<span class="mini'+(p>=80?' full':p>0?' on':'')+'" title="'+p+' %"></span>';})(epProg(e.id))+'</a>';});}
  h+='<h6>Entraînement</h6>'+navA('blancs','paper','Sujets blancs')+navA('cible','dice','Révision ciblée')+navA('quiz','bolt','Quiz éclair')+navA('flash','cards','Flashcards',(function(){var d=fcDueCount();return d?'<span class="cnt hot">'+d+'</span>':''})())+navA('pomo','clock','Pomodoro')+navA('err','retry','Mes erreurs','<span class="cnt'+(errN?' hot':'')+'">'+errN+'</span>')+navA('stats','chart','Statistiques');
  h+='<h6>Labo</h6>'+navA('labo','flask','Labo d’entraînement','<span class="cnt">'+labDoneN()+'</span>');
  h+='<h6>Toi</h6>'+navA('badges','trophy','Badges & niveau')+navA('notes','book','Mes notes')+navA('save','sync','Sauvegarde')+navA('settings','gear','Paramètres');
  $('#nav').innerHTML=h;
  $('#tabbar').innerHTML=[['home','home','Accueil'],['themes','grid','Thèmes'],['train','target','S’entraîner'],['labo','flask','Labo'],['err','retry','Erreurs'],['more','dots','Plus']].map(function(x){return '<a href="#'+x[0]+'" data-g="'+x[0]+'">'+ico(x[1])+'<span>'+x[2]+'</span>'+(x[0]==='err'&&errN?'<span class="cnt hot">'+errN+'</span>':'')+'</a>'}).join('');
  var tbi=$('#tbInstall');if(tbi)tbi.hidden=!canInstall();
  $('#sideFoot').innerHTML=installCTA(true)+'<button type="button" class="btn ghost sm keyhint" data-help style="width:100%;margin-top:8px">'+ico('keyboard','sm')+'Raccourcis clavier <kbd>?</kbd></button>';
  updateHud();
  markNav();
}
function navA(r,i,label,extra){return '<a href="#'+r+'" data-r="'+r+'"><span class="tico g">'+ico(i,'sm')+'</span><span class="lbl">'+label+'</span>'+(extra||'')+'</a>';}
function curRoute(){return decodeURIComponent((location.hash||'#home').slice(1))||'home';}
function markNav(){var r=curRoute(),g=GROUP[r.split('/')[0]]||'home';
  $$('#nav a').forEach(function(a){var d=a.getAttribute('data-r');a.classList.toggle('on',r===d||r.indexOf(d+'/')===0);});
  $$('#tabbar a').forEach(function(a){a.classList.toggle('on',a.getAttribute('data-g')===g);});}

var V=$('#view'),first=true;
function setView(html,title){html=String(html).replace(/--tc2?:(#[0-9a-fA-F]{6})/g,function(m,c){return m.slice(0,m.indexOf(':')+1)+cable(c);});V.innerHTML=html;$('#topTitle').textContent=title||'Révision E4';document.title=(title?title+' · ':'')+'Révision E4';reveal();}
function route(){
  var h=curRoute(),p=h.split('/');closeSearch();
  if(h&&['home','save','more','themes','train','outils'].indexOf(p[0])<0){S.last='#'+h;save();}
  var chapScroll=p[0]==='t'&&p[2]==='cours'&&p[4]!=null;
  var run=function(){
    if(p[0]!=='exam')enterExam(false);
    document.body.classList.toggle('labwide',p[0]==='labo'&&p.length>1);if(p[0]!=='labo'&&window.LAB&&LAB.leave)LAB.leave();if(p[0]!=='flash'&&FCS&&FCS.cur){FCS.cur=null;FCS.queue=null;}
    try{switch(p[0]){
      case 'home':vHome();break; case 'today':vToday();break; case 'seance':vSeance();break; case 'themes':vThemes();break; case 'train':vTrain();break; case 'more':vMore();break;
      case 'prio':vPrio();break; case 'compte':vCompte();break; case 'confidentialite':vConfid();break; case 'bienvenue':vMore();welcomeOpen(true);break; case 'phys':vPhysTool(p[1]);break; case 'mesepreuves':vMesEp();break; case 't':vTheme(p[1],p[2]||'cours',+p[3]||1,p[4]);break; case 'ex':vOne(p[1]);break;
      case 'find':vFind(p.slice(1).join('/'));break; case 'blancs':vBlancs();break; case 'blanc':vBlanc(+p[1]);break;
      case 'cible':vCible();break; case 'quiz':vQuiz();break; case 'flash':vFlash();break; case 'pomo':vPomo();break; case 'exam':vExam(+p[1]);break; case 'badges':vBadges();break; case 'notes':vNotes();break; case 'settings':vSettings();break; case 'err':vErr(+p[1]||1);break; case 'stats':vStats();break; case 'save':vSave();break; case 'labo':vLabo(p.slice(1));break; case 'outils':vOutils(p[1]||'calc',p.slice(2).join('/'));break; case 'ep':vEp(p.slice(1));break;
      default:vHome();}}catch(e){console.error(e);setView('<div class="empty"><b>Oups</b>'+esc(e.message)+'</div>');}
    markNav();paintPomo();paintSess();if(!chapScroll)window.scrollTo(0,0);
  };
  if(!first&&!RM&&document.startViewTransition){
    try{var vt=document.startViewTransition(run),noop=function(){};
      ['ready','finished','updateCallbackDone'].forEach(function(k){if(vt[k]&&vt[k].catch)vt[k].catch(noop);});}
    catch(e){run();}
  }else run();
  first=false;
}
window.addEventListener('hashchange',route);

/* ================= LABO (chargé à la demande) ================= */
function labCount(pre){var n=0;for(var k in S.lab.done)if(k.indexOf(pre)===0)n++;return n;}
function labDoneN(){return labCount('net:')+labCount('code:')+labCount('cap:')+labCount('iot:')+labCount('phys:');}
function labFailN(){return Object.keys(S.lab.fails).length;}
// exercice existant ouvrable dans le labo : langage détecté dans la correction
function labKind(e){var s=String(e.sol||'')+'\n'+String(e.q||'');
  if(/~~~sql/.test(s))return 'sql';if(/~~~py/.test(s))return 'python';if(/~~~cpp/.test(s))return 'cpp';if(/~~~c\b/.test(s))return 'c';
  if(/iptables/.test(s)&&/~~~(sh|bash)/.test(s))return 'term';return null;}
// résultat d'un lab / exercice auto-corrigé : progression, XP, erreurs
function labResult(key,title,ok,xp,href){var L=S.lab;L.att[key]=(L.att[key]||0)+1;
  if(ok){var first=!L.done[key];L.done[key]=Date.now();delete L.fails[key];addXP(first?(xp||30):3);renderNav();return first;}
  L.fails[key]={t:Date.now(),title:title,href:href,n:((L.fails[key]||{}).n||0)+1};save();renderNav();return false;}
var labLoading=null;
function labAsset(src){return src+(VERSION&&VERSION!=='dev'?'?v='+VERSION:'');}
function loadLab(){if(window.LAB)return Promise.resolve();if(labLoading)return labLoading;
  labLoading=new Promise(function(res,rej){
    var l=document.createElement('link');l.rel='stylesheet';l.href=labAsset('lab/lab.css');document.head.appendChild(l);
    var sc=document.createElement('script');sc.src=labAsset('lab/core.js');sc.onload=function(){res();};sc.onerror=function(){labLoading=null;rej(new Error('Impossible de charger le labo (lab/core.js). Hors connexion, il faut l’avoir ouvert une fois en ligne — ou utiliser l’application Windows.'));};
    document.head.appendChild(sc);});
  return labLoading;}
function vLabo(args){
  if(!window.LAB)setView('<div class="empty"><b>Chargement du labo…</b>Les outils sont chargés à la demande pour garder une appli rapide.</div>','Labo');
  loadLab().then(function(){if(curRoute().split('/')[0]==='labo')LAB.route(args);}).catch(function(e){setView('<div class="empty"><b>Labo indisponible</b>'+esc(e.message)+'</div>','Labo');});}
window.REVAPI={get S(){return S;},save:save,addXP:addXP,toast:toast,md:md,esc:esc,ico:ico,gico:gico,setView:setView,confetti:confetti,centerOf:centerOf,
  renderNav:renderNav,EXI:EXI,theme:theme,labResult:labResult,labKind:labKind,lvlChip:lvlChip,checkBadges:checkBadges,version:function(){return VERSION;},
  desk:function(){return DESK;},route:function(){return curRoute();},RM:RM,codeBlock:codeBlock};

/* ================= ACCUEIL ================= */
var cdTimer=null;
function vHome(){
  var g=globalProg(),att=exStats(EXL),errN=Object.keys(S.err).length;
  var weak=TH.map(function(t){var x=exStats(t.exs),st=S.th[t.id]||{};return {t:t,x:x,score:(st.mai?2:0)+(st.revu?1:0)+(x.rate==null?0:x.rate/50)};}).sort(function(a,b){return a.score-b.score}).slice(0,4);
  var h='<button type="button" class="qk-home rv" data-opensearch>'+ico('search')+'<span><b>Une question de 10 secondes ?</b><small>Masque, conversion, port, commande, formule, mot d’anglais</small></span></button><section class="hero rv"><div><div class="eyebrow" style="--tc:#f9a8d4">'+ico('flame','sm')+esc(examInfo().label)+' · '+esc(fmtDay(examInfo().date))+'</div><h1>Prêt(e) pour l’E4&nbsp;?</h1><p class="lead">6 h d’écrit : domaine professionnel <b>4 h 30, 70 pts</b> + physique <b>1 h 30, 30 pts</b>. Chaque exercice compte.</p><div class="cd" id="cd"></div>'+examHint(examInfo())+'<div class="row">';
  h+=sessActive()?'<a class="btn pri big" href="#seance">'+ico('play')+'Continuer la séance ('+(S.sess.i+1)+'/'+S.sess.plan.steps.length+')</a>':'<a class="btn pri big" href="#today">'+ico('play')+'Programme du jour ('+hm(S.plan.dur)+')</a>';
  if(!sessActive())h+='<span class="qk-short"><span>Peu de temps ?</span>'+shortBtns()+'</span>';
  if(S.last)h+='<a class="btn" href="'+esc(S.last)+'">'+ico('back')+'Reprendre où j’en étais</a>';
  var fd=fcDueCount();h+='<a class="btn" href="#quiz">'+ico('bolt')+'Quiz éclair</a><a class="btn" href="#flash">'+ico('cards')+'Flashcards'+(fd?' <span class="cnt hot">'+fd+'</span>':'')+'</a></div></div>'+ring(g)+'</section>'+mepBanner()+goalCard();
  h+='<div class="grid g4 keep2" style="margin-top:16px">';
  h+=statCard('pen','#a78bfa','#7c3aed',att.att+'<small>/ '+EXL.length+'</small>','exercices tentés');
  h+=statCard('target','#4ade80','#15803d',(att.rate==null?'—':att.rate+'%'),'taux de réussite');
  h+='<a href="#err">'+statCard('retry','#fb7185','#e11d48',errN,'à refaire')+'</a>';
  h+='<a href="#blancs">'+statCard('paper','#fcd34d','#d97706',REV.blancs.length,'sujets blancs')+'</a>';
  h+='</div>';
  h+=patchPanel();
  h+='<h2 class="rv">À travailler en priorité</h2><div class="hscroll">'+weak.map(function(w){return tCard(w.t,w.x,true)}).join('')+'</div>';
  h+='<h2 class="rv">Ton parcours</h2><div class="grid g3">'+TH.map(function(t){return tCard(t,exStats(t.exs))}).join('')+'</div>';
  h+='<div id="homeInstall" style="margin-top:24px">'+installBanner()+'</div>';
  setView(h,'Accueil');
  tick();clearInterval(cdTimer);cdTimer=setInterval(function(){if($('#cd'))tick();else clearInterval(cdTimer);},1000);
}
// panneau de brassage : un port par thème ; voyant vert = maîtrisé (80 % et plus), ambre = en cours,
// ambre clignotant = au programme d'aujourd'hui, éteint = pas commencé
function patchPanel(){var focus=[];try{focus=todayPlan().focus||[];}catch(e){}
  var on=0,h='<div class="row rv" style="margin:34px 0 0;align-items:baseline"><h2 style="margin:0">Panneau des thèmes</h2><span class="sp"></span><span class="muted small">';
  var ports=TH.map(function(t){var p=thProg(t);if(p>0)on++;var led=p>=80?'g':p>0?'a':'',bl=focus.indexOf(t.id)>=0&&p<80;
    return '<a class="port" href="#t/'+t.id+'" style="'+tc(t)+'" aria-label="'+esc(t.name)+' : '+p+' %'+(bl?', au programme aujourd’hui':'')+'"><i class="led '+(bl?'a blink':led)+'"></i><span class="rj"></span><b>'+esc(t.abbr||t.id)+'</b><small>'+(p?p+' %':'—')+'</small></a>';}).join('');
  h+=on+' port'+(on>1?'s':'')+' actif'+(on>1?'s':'')+' sur '+TH.length+'</span></div><div class="patch rv">'+ports+'</div>';
  h+='<div class="legend"><span><i class="led g"></i>maîtrisé (80 % et plus)</span><span><i class="led a"></i>en cours</span><span><i class="led a blink"></i>cerclé et clignotant : au programme d’aujourd’hui</span><span><i class="led"></i>pas commencé</span></div>';
  return h;}
function statCard(i,c1,c2,val,lbl){return '<div class="card stat rv">'+gico(i,c1,c2,44)+'<div><div class="kpi">'+val+'</div><div class="muted small">'+lbl+'</div></div></div>';}
function tick(){var el=$('#cd');if(!el)return;var d=examInfo().date-new Date();
  if(d<=0){el.innerHTML='<div style="text-align:left;min-width:auto"><b style="font-size:20px">C’est passé&nbsp;!</b><span>Note ta prochaine épreuve dans « Mes épreuves »</span></div>';return;}
  var j=Math.floor(d/864e5),hh=Math.floor(d/36e5)%24,mm=Math.floor(d/6e4)%60,ss=Math.floor(d/1e3)%60;
  el.innerHTML=[[j,'jours'],[hh,'heures'],[mm,'min'],[ss,'sec']].map(function(x){return '<div><b>'+String(x[0]).padStart(2,'0')+'</b><span>'+x[1]+'</span></div>'}).join('');}
function tCard(t,x,why){var st=S.th[t.id]||{},p=thProg(t);
  var reason=why?(!st.revu?'Pas encore revu':x.rate==null?'Aucun exercice tenté':x.rate<60?'Réussite : '+x.rate+' %':!st.mai?'Pas encore maîtrisé':'À consolider'):x.n+' exercices · '+x.att+' tentés';
  return '<a class="tcard rv" href="#t/'+t.id+'" style="'+tc(t)+'"><div class="row">'+tico(t,46)+'<span class="sp"></span>'+(st.mai?'<span class="chip ok">'+ico('check','sm')+'Maîtrisé</span>':st.revu?'<span class="chip">Revu</span>':'')+'</div><h3>'+esc(t.name)+'</h3><div class="muted small" style="margin-bottom:12px">'+esc(reason)+'</div>'+bar(p/100)+'</a>';}

/* ================= AUJOURD'HUI : planning automatique et séance enchaînée ================= */
// Labs du simulateur proposés par le planning (le module du labo n'est chargé qu'à l'ouverture)
var PLAN_LABS=[['adressage','Adresser deux PC','ip'],['vlan','Créer des VLAN','proto'],['trunk','Relier deux switchs par un trunk','proto'],['inter-vlan','Routage inter-VLAN','proto'],['statique','Routage statique','ip'],['dhcp','Serveur DHCP sur le routeur','proto'],['pat','Accès Internet avec PAT','ip'],['acl-standard','ACL standard','secu'],['acl-etendue','ACL étendue : Wi-Fi invités','secu'],['ssh','Sécuriser l’accès au routeur (SSH)','secu'],['dmz','DMZ derrière un pare-feu','secu'],['ipv6-base','IPv6 : adresser et pinguer','ip'],['ospf-base','OSPF zone 0','ip'],['stp-boucle','Boucle et Spanning Tree','proto'],['wifi-ssid-vlan','Wi-Fi : un SSID par VLAN','wifi'],['sujet-aquarium','VLAN IoT de l’aquarium','iot']];
function examInfo(){return Planner.target(S.plan,S.mesep,Date.now());}
// tant que la vraie date n'est pas notée : le dire, et y emmener
function examHint(E){return E.exact?'':'<p class="muted small exhint">'+ico('alert','sm')+' Repère : premier jour des écrits communs. La date de <b>ton E4</b> est sur ta convocation. <a href="#mesepreuves">Noter ma date</a></p>';}
function fmtDay(d){return d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});}
function planInput(){var prioN={};REV.prio.forEach(function(p){prioN[p.t]=(prioN[p.t]||0)+1;});
  return {now:Date.now(),exam:examInfo().date,minutes:S.plan.dur,
    themes:TH.map(function(t){var x=exStats(t.exs),qt=S.qt[t.id]||{ok:0,ko:0},tot=x.ok+x.ko+qt.ok+qt.ko;return {id:t.id,name:t.name,rate:tot?Math.round(100*(x.ok+qt.ok)/tot):null,prog:thProg(t),prio:prioN[t.id]||0};}),
    exercises:EXL.map(function(e){var s=S.ex[e.id]||{};return {id:e.id,t:e.t,lvl:e.lvl,last:s.last};}),
    errors:Object.keys(S.err).filter(function(id){return EXI[id];}).map(function(id){return {id:id,t:EXI[id].t,lvl:EXI[id].lvl,d:S.err[id].d};}),
    fcDue:fcDueCount(),fcNew:Math.min(fcNewLeft(),fcNewList('all').length),
    labs:PLAN_LABS.map(function(l){return {id:l[0],title:l[1],theme:l[2],href:'#labo/net/'+l[0],done:!!S.lab.done['net:'+l[0]]};})};}
function todayPlan(){return Planner.plan(planInput());}
var KIND={err:['retry','#fb7185','#e11d48','Erreurs'],ex:['pen','#60a5fa','#2563eb','Exercices'],flash:['cards','#c4b5fd','#6d28d9','Flashcards'],quiz:['bolt','#fcd34d','#d97706','Quiz'],lab:['flask','#34d399','#047857','Labo']};
function sessActive(){return S.sess&&!S.sess.over&&S.sess.day===dayKey();}
function hm(m){return m>=60?Math.floor(m/60)+' h'+(m%60?' '+String(m%60).padStart(2,'0'):''):m+' min';}
function vToday(){var P=todayPlan(),E=examInfo(),run=sessActive();
  var h='<div class="eyebrow" style="--tc:#60a5fa">'+ico('target','sm')+esc(P.phase.label)+'</div><h1>Aujourd’hui</h1>';
  h+='<p class="lead">'+esc(fmtDay(new Date()).replace(/^./,function(c){return c.toUpperCase();}))+'. '+(P.daysLeft>0?esc(E.label)+' dans <b>'+P.daysLeft+' jour'+(P.daysLeft>1?'s':'')+'</b> ('+esc(fmtDay(E.date))+').':P.daysLeft===0?esc(E.label)+' <b>aujourd’hui</b> : bonne chance !':esc(E.label)+' : c’est passé.')+' '+esc(P.phase.why)+'</p>'+examHint(E);
  h+='<div class="card row" style="margin:20px 0"><label class="row" style="gap:8px">Durée de la séance <select class="inp" id="pdur">'+[30,45,60,90,120,150,180].map(function(v){return '<option value="'+v+'"'+(v===S.plan.dur?' selected':'')+'>'+hm(v)+'</option>'}).join('')+'</select></label>';
  // date notée dans « Mes épreuves » : c'est là qu'elle se change, pas à deux endroits
  h+=E.own?'<span class="row" style="gap:8px">Date visée : <b>'+esc(fmtDay(E.date))+'</b> <a class="btn sm" href="#mesepreuves">Modifier</a></span>':'<label class="row" style="gap:8px">Date de ton E4 <input class="inp" type="date" id="pbts" value="'+esc(E.iso)+'"></label>';
  h+='</div>';
  if(!run)h+='<div class="card row" style="margin:0 0 20px"><div style="flex:1;min-width:200px"><b>Peu de temps ?</b><br><span class="muted small">Une séance courte, faisable au téléphone : elle démarre tout de suite.</span></div>'+shortBtns()+'</div>';
  h+='<div class="card rv"><div class="row"><h3 style="margin:0">Programme du jour</h3><span class="sp"></span><span class="chip">'+P.steps.length+' étapes · '+hm(P.total)+'</span></div><ol class="plan">';
  P.steps.forEach(function(s,i){var k=KIND[s.kind],dn=run&&S.sess.doneSteps[i];h+='<li class="'+(dn?'done':'')+(run&&S.sess.i===i?' cur':'')+'">'+gico(k[0],k[1],k[2],40)+'<div><b>'+esc(s.title)+'</b><small>'+esc(s.why)+'</small></div><span class="min">'+s.min+' min</span></li>';});
  h+='</ol>';
  if(!P.steps.length)h+='<p class="muted">Rien à planifier : tout est à jour. Profite d’un sujet blanc complet !</p>';
  h+='<div class="row" style="margin-top:16px">'+(run?'<a class="btn pri big" href="#seance">'+ico('play')+'Reprendre la séance (étape '+(S.sess.i+1)+'/'+S.sess.plan.steps.length+')</a><button type="button" class="btn" id="pstop">Abandonner la séance</button>':'<button type="button" class="btn pri big" id="pgo"'+(P.steps.length?'':' disabled')+'>'+ico('play')+'Commencer la séance</button>')+'</div></div>';
  var hist=(S.sessHist||[]).slice(-6).reverse();
  if(hist.length){h+='<h2>Dernières séances</h2><div class="card">'+hist.map(function(x){return '<div class="statrow"><span class="muted small">'+new Date(x.d).toLocaleDateString('fr-FR',{weekday:'short',day:'2-digit',month:'2-digit'})+'</span><span>'+x.min+' min · '+x.ok+' réussi'+(x.ok>1?'s':'')+' / '+(x.ok+x.ko)+' · '+x.fc+' carte'+(x.fc>1?'s':'')+'</span><b style="text-align:right">+'+x.xp+' XP</b></div>'}).join('')+'</div>';}
  setView(h,'Aujourd’hui');
  $('#pdur').onchange=function(){S.plan.dur=+this.value;save();vToday();};
  var pb=$('#pbts');if(pb)pb.onchange=function(){if(this.value===''||/^\d{4}-\d{2}-\d{2}$/.test(this.value)){S.plan.btsDate=this.value;save();vToday();}};
  var g=$('#pgo');if(g)g.onclick=function(){sessStart(P);};
  var st=$('#pstop');if(st)st.onclick=function(){if(confirm('Abandonner la séance en cours ? Ce que tu as fait reste enregistré.')){S.sess=null;save();vToday();paintSess();}};}
function sessStart(P){S.sess={day:dayKey(),plan:P,i:0,t0:Date.now(),xp0:S.g.xp,log:{ok:0,ko:0,fc:0,errOut:0},doneSteps:{}};save();sessOpen();}
// séance courte : cartes et quiz s'ouvrent tout seuls, sans écran intermédiaire
function sessOpen(){var s=S.sess,st=s.plan.steps[s.i];if(!s.over&&s.plan.short&&st&&(st.kind==='flash'||st.kind==='quiz')){sessLaunch(st);return;}if(curRoute()==='seance')vSeance();else location.hash='#seance';}
function shortBtns(){return [5,15].map(function(m){return '<button type="button" class="btn" data-short="'+m+'">'+ico('clock')+m+' min</button>';}).join('');}
document.addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('[data-short]');if(!b)return;var P=Planner.short(planInput(),+b.getAttribute('data-short'));if(!P.steps.length){toast('Rien à revoir pour l’instant : tout est à jour');return;}sessStart(P);});
function sessNext(){var s=S.sess;if(!s)return;s.doneSteps[s.i]=1;s.i++;if(s.i>=s.plan.steps.length){s.over=true;s.xpEnd=S.g.xp;var r=Planner.summary(s,Date.now());S.sessHist=(S.sessHist||[]).concat([{d:Date.now(),min:r.min,ok:r.ok,ko:r.ko,fc:r.fc,xp:r.xp,steps:r.steps}]).slice(-40);s.result=r;}save();sessOpen();}
function vSeance(){var s=S.sess;
  if(!s||s.day!==dayKey()){setView('<div class="empty">'+gico('target','#60a5fa','#2563eb',64)+'<b>Pas de séance en cours</b>Le programme du jour t’attend dans « Aujourd’hui ».<br><a class="btn pri" href="#today" style="margin-top:14px">Voir le programme</a></div>','Séance');return;}
  if(s.over){var r=s.result||Planner.summary(s,Date.now());
    var h='<div class="eyebrow" style="--tc:#4ade80">'+ico('trophy','sm')+'Bilan de la séance</div><h1>Séance terminée</h1><p class="lead">'+esc(r.advice)+'</p>';
    h+='<div class="grid g4 keep2" style="margin-top:20px">'+statCard('clock','#7dd3fc','#0369a1',r.min+'<small> min</small>','prévu : '+r.planned+' min')+(s.plan.steps.some(function(x){return x.kind==='ex'||x.kind==='err'})?statCard('check','#4ade80','#15803d',r.ok+'<small>/ '+(r.ok+r.ko)+'</small>','exercices réussis'):statCard('bolt','#fcd34d','#d97706',r.quiz||'—','quiz'))+statCard('cards','#c4b5fd','#6d28d9',r.fc,'flashcards révisées')+statCard('sparkle','#fcd34d','#d97706','+'+r.xp,'XP gagnés')+'</div>';
    h+='<div class="card rv" style="margin-top:16px"><h3 style="margin:0 0 10px">Détail</h3><ol class="plan">'+s.plan.steps.map(function(x,i){var k=KIND[x.kind];return '<li class="'+(s.doneSteps[i]?'done':'')+'">'+gico(k[0],k[1],k[2],36)+'<div><b>'+esc(x.title)+'</b><small>'+(s.doneSteps[i]?'Fait':'Passé')+'</small></div><span class="min">'+x.min+' min</span></li>';}).join('')+'</ol>'+(r.quiz?'<p class="muted small">Quiz : '+r.quiz+'</p>':'')+(r.errOut?'<p class="muted small">'+r.errOut+' exercice(s) sorti(s) de « Mes erreurs ».</p>':'')+'</div>';
    h+='<div class="row" style="margin-top:18px"><a class="btn pri" href="#today">'+ico('back')+'Retour à Aujourd’hui</a>'+(s.plan.short?'<button type="button" class="btn" data-short="5">'+ico('clock')+'Encore 5 min</button>':'')+'<a class="btn" href="#err">Mes erreurs</a></div>';
    setView(h,'Bilan de la séance');if(!s.cele&&r.ok>=r.ko){s.cele=1;save();confetti(innerWidth/2,innerHeight/3,80);}paintSess();return;}
  var st=s.plan.steps[s.i],k=KIND[st.kind],n=s.plan.steps.length,el=Math.round((Date.now()-s.t0)/60000);
  var h2='<div class="sesshead">'+gico(k[0],k[1],k[2],44)+'<div style="flex:1;min-width:0"><div class="muted small">Étape '+(s.i+1)+' sur '+n+' · '+st.min+' min prévues · '+el+' min écoulées</div><h1 style="margin:2px 0 0">'+esc(st.title)+'</h1></div></div>'+bar(s.i/n)+'<p class="lead" style="margin-top:12px">'+esc(st.why)+'</p>';
  if(st.kind==='err'||st.kind==='ex'){var L=(st.ids||[]).map(function(id){return EXI[id]}).filter(Boolean);
    h2+='<p class="muted small">Fais chaque exercice, ouvre la correction, puis indique si tu as réussi : c’est ce qui alimente le bilan et « Mes erreurs ».</p><div style="margin-top:14px">'+L.map(function(e){return exCard(e)}).join('')+'</div>';}
  else if(st.kind==='flash')h2+='<div class="card" style="margin-top:16px"><p>'+st.n+' carte(s) : retourne chaque carte, puis dis si c’était facile.</p><button type="button" class="btn pri big" id="sgo">'+ico('cards')+'Lancer les flashcards</button></div>';
  else if(st.kind==='quiz')h2+='<div class="card" style="margin-top:16px"><p>'+(st.n||10)+' questions sur les thèmes travaillés aujourd’hui.</p><button type="button" class="btn pri big" id="sgo">'+ico('bolt')+'Lancer le quiz</button></div>';
  else if(st.kind==='lab')h2+='<div class="card" style="margin-top:16px"><p>Le lab s’ouvre dans le simulateur ; reviens ici avec la barre « Séance en cours » quand tu as cliqué « Vérifier ».</p><a class="btn pri big" href="'+esc(st.href)+'">'+ico('flask')+'Ouvrir le lab</a></div>';
  h2+='<div class="row" style="margin-top:20px"><a class="btn ghost" href="#today">'+ico('back','sm')+'Programme</a><span class="sp"></span><button type="button" class="btn" id="sskip">Passer cette étape</button><button type="button" class="btn pri" id="snext">'+(s.i+1<n?'Étape suivante'+ico('arrow'):'Terminer et voir le bilan')+'</button></div>';
  setView(h2,'Séance');
  $('#snext').onclick=sessNext;$('#sskip').onclick=function(){S.sess.i++;if(S.sess.i>=n){S.sess.i--;sessNext();return;}save();vSeance();window.scrollTo(0,0);};
  var g=$('#sgo');if(g)g.onclick=function(){sessLaunch(st);};}
function sessLaunch(st){var s=S.sess;
    if(st.kind==='flash'){var due=fcDueList('all').slice(0,st.due||st.n).map(function(c){return c.id}),nw=shuffle(fcNewList('all')).slice(0,Math.min(fcNewLeft(),st.fresh||0)).map(function(c){return c.id});FCS={th:'all',queue:due.concat(nw),done:0,sess:true};if(!FCS.queue.length){toast('Plus de carte à revoir : étape validée');sessNext();return;}fcNext();location.hash='#flash';}
    else{var foc=s.plan.focus||[],pool=REV.quiz.filter(function(q){return foc.indexOf(q[0])>=0});if(pool.length<10)pool=REV.quiz.slice();QZ={list:shuffle(pool).slice(0,st.n||10),i:0,score:0,res:[],done:false,sess:true};if(curRoute()==='quiz')vQuiz();else location.hash='#quiz';}}
function sessBackBtn(){return sessActive()?'<button type="button" class="btn pri" data-sessnext>'+ico('play')+'Continuer la séance</button>':'';}
document.addEventListener('click',function(ev){if(ev.target.closest('[data-sessnext]')){if(FCS)FCS.sess=false;if(QZ)QZ.sess=false;sessNext();}});
function paintSess(){var b=$('#sessBar'),on=sessActive()&&curRoute()!=='seance'&&curRoute()!=='today'&&!document.body.classList.contains('exam');
  if(!on){if(b)b.remove();return;}
  if(!b){b=document.createElement('a');b.id='sessBar';b.className='sessbar';b.href='#seance';document.body.appendChild(b);}
  var s=S.sess,st=s.plan.steps[s.i];b.innerHTML=ico('play','sm')+'<span><b>Séance en cours</b> · étape '+(s.i+1)+'/'+s.plan.steps.length+(st?' : '+esc(st.title):'')+'</span>';}

function vThemes(){
  setView('<div class="eyebrow">'+ico('grid','sm')+TH.length+' thèmes</div><h1>Thèmes</h1><p class="lead">Chaque thème contient une fiche en mots simples, ce qui est demandé à l’examen, des pièges et une série d’exercices corrigés.</p><div class="grid g3" style="margin-top:22px">'+TH.map(function(t){return tCard(t,exStats(t.exs))}).join('')+'</div>'+(EPS.length?'<h2 style="margin-top:34px">Autres épreuves du BTS</h2><div class="grid g3">'+EPS.map(epCard).join('')+'</div>':''),'Thèmes');}
function modeCard(href,i,c1,c2,title,desc,extra){return '<a class="mode rv" href="'+href+'">'+gico(i,c1,c2,52)+'<div style="flex:1;min-width:0"><h3>'+title+'</h3><p>'+desc+'</p></div>'+(extra||ico('arrow'))+'</a>';}
function vTrain(){var errN=Object.keys(S.err).length;
  setView('<div class="eyebrow">'+ico('target','sm')+'Entraînement</div><h1>S’entraîner</h1><p class="lead">Choisis ton mode : sujet complet chronométré, exercices au hasard, quiz express ou rattrapage de tes erreurs.</p><div class="grid g2" style="margin-top:22px">'+
    modeCard('#blancs','paper','#fcd34d','#d97706','Sujets blancs',REV.blancs.length+' sujets complets style E4, avec chrono')+
    modeCard('#blancs','trophy','#fdba74','#ea580c','Mode examen','Plein écran, sans indice, note sur 20 et bilan par thème')+
    modeCard('#flash','cards','#c4b5fd','#6d28d9','Flashcards',fcDueCount()+' carte(s) à revoir · répétition espacée')+
    modeCard('#pomo','clock','#fb7185','#be123c','Pomodoro','25 min de focus, 5 min de pause')+
    modeCard('#quiz','bolt','#a78bfa','#7c3aed','Quiz éclair','10 questions rapides, score immédiat')+
    modeCard('#cible','dice','#60a5fa','#2563eb','Révision ciblée','Un thème, un niveau, tirage au hasard')+
    modeCard('#labo','flask','#34d399','#047857','Labo d’entraînement','Simulateur réseau, code Python / SQL / C++, terminal Linux, outils')+
    modeCard('#err','retry','#fb7185','#e11d48','Mes erreurs',errN+' exercice(s) à refaire')+
    modeCard('#prio','star','#f472b6','#be185d','Priorités','Tes 16 points faibles expliqués en 30 secondes')+
    '</div>','S’entraîner');}
function vMore(){setView('<div class="eyebrow">'+ico('dots','sm')+'Plus</div><h1>Plus</h1>'+installBanner()+'<div class="grid g2" style="margin-top:22px">'+
    modeCard('#mesepreuves','clock','#f0a92c','#d97706','Mes épreuves','Dates, heures et salles de tes épreuves, compte à rebours')+
    modeCard('#outils','calc','#34d399','#047857','Outils rapides','Masques, conversions, ports, commandes, formules, glossaire')+
    modeCard('#compte','sync','#7dd3fc','#0369a1','Compte (facultatif)','Retrouver ta progression sur tous tes appareils')+
    modeCard('#confidentialite','eye','#a5b4fc','#4f46e5','Confidentialité','Ce qui est stocké, où, pourquoi, comment tout supprimer')+
    modeCard('#bienvenue','sparkle','#fcd34d','#d97706','Bienvenue dans la 2.x','Revoir la présentation des nouveautés')+
    modeCard('#settings','gear','#94a3b8','#475569','Paramètres','Version '+VERSION+', mises à jour, réglages')+
    modeCard('#badges','trophy','#fcd34d','#d97706','Badges & niveau','XP, série de jours, objectif du jour')+
    modeCard('#notes','book','#a78bfa','#7c3aed','Mes notes','Tes notes personnelles par thème')+
    modeCard('#stats','chart','#4ade80','#15803d','Statistiques','Réussite par thème, nombre d’exercices')+
    '<button type="button" class="mode rv" data-help style="text-align:left;width:100%;font:inherit;color:inherit">'+gico('keyboard','#94a3b8','#475569',52)+'<div style="flex:1"><h3>Raccourcis clavier</h3><p>Pour aller plus vite sur PC</p></div>'+ico('arrow')+'</button>'+
    modeCard('#save','sync','#7dd3fc','#0369a1','Sauvegarde','Exporter / importer ta progression')+
    modeCard('#prio','star','#f472b6','#be185d','Priorités','Tes points faibles')+
    '</div><p class="muted small" style="margin-top:26px">Révision E4 v'+VERSION+' · '+envName()+' · '+EXL.length+' exercices · '+REV.quiz.length+' questions de quiz · fonctionne hors connexion · <a href="https://baexs.github.io/revision-bts/confidentialite.html" target="_blank" rel="noopener noreferrer" style="text-decoration:underline">Confidentialité</a></p>','Plus');}

/* ================= PRIORITÉS ================= */
function vPrio(){
  var h='<div class="eyebrow" style="--tc:#f9a8d4">'+ico('star','sm')+'Tes points faibles</div><h1>Priorités</h1><p class="lead">Lis l’explication en 30 secondes, puis entraîne-toi avec les exercices liés.</p><div class="grid g2" style="margin-top:22px">';
  REV.prio.forEach(function(p,i){var t=theme(p.t)||{};h+='<div class="card prio rv" style="'+tc(t)+'"><div class="row">'+tico(t,30)+'<span class="chip th">'+esc(t.abbr||'')+'</span><span class="sp"></span><span class="muted small">#'+(i+1)+'</span></div><h3 style="margin:12px 0 4px">'+esc(p.title)+'</h3><div class="rt">'+md(p.body)+'</div><div class="row" style="margin-top:10px"><a class="btn sm" href="#t/'+p.t+'/cours/1/'+(p.chap||0)+'">'+ico('book','sm')+'Fiche</a><a class="btn sm pri" href="#find/'+encodeURIComponent(p.q)+'">'+ico('pen','sm')+'Exercices liés ('+findEx(p.q).length+')</a></div></div>';});
  setView(h+'</div>','Priorités');}

/* ================= THÈME ================= */
var SECS=[['simple','chat','En mots simples'],['exam','target','Comment c’est demandé à l’examen'],['memo','pin','Fiche mémo'],['pieges','alert','Pièges fréquents'],['exemples','flask','Exemples tirés de tes cours']];
var filt={lvl:0,st:'all'};
function toggle(act,id,on,label){return '<label class="toggle'+(on?' on':'')+'"><input type="checkbox" data-act="'+act+'" data-t="'+id+'"'+(on?' checked':'')+'><span class="box">'+ico('check')+'</span>'+label+'</label>';}
function vTheme(id,tab,page,chap){
  var t=theme(id);if(!t)return vHome();var st=S.th[id]||{},x=exStats(t.exs);
  var EPi=t.ep&&epOf(t.ep),EPl=EPi?epThemes(t.ep):null;
  var h=(EPi?'<a class="btn sm ghost" href="#ep/'+EPi.id+'" style="margin-bottom:12px">'+ico('back','sm')+esc(EPi.short+' — '+EPi.name)+'</a>':'')+'<header class="thead" style="'+tc(t)+'">'+tico(t,62)+'<div class="eyebrow">'+esc(t.abbr)+(EPi?' · '+esc(EPi.short)+' · chapitre '+(EPl.indexOf(t)+1)+'/'+EPl.length:' · thème '+(REV.order.indexOf(id)+1)+'/'+TH.length)+' '+covChip(t)+'</div><h1>'+esc(t.name)+'</h1><p class="lead" style="margin-bottom:18px">'+esc(t.desc||'')+'</p>';
  h+='<div class="row">'+toggle('revu',id,st.revu,'Revu')+toggle('mai',id,st.mai,'Maîtrisé')+'<span class="sp"></span><span class="muted small">'+x.att+'/'+x.n+' tentés · réussite '+(x.rate==null?'—':x.rate+' %')+'</span></div><div style="margin-top:14px">'+bar(thProg(t)/100)+'</div></header>';
  if(t.banner||t.tools)h+='<section class="card thtools" style="'+tc(t)+'">'+(t.banner?'<div class="rt">'+md(t.banner)+'</div>':'')+(t.tools?'<div class="grid g2 keep2" style="margin-top:12px">'+t.tools.map(function(x){return modeCard(x[0],x[1],t.color,t.color2||t.color,x[2],x[3])}).join('')+'</div>':'')+'</section>';
  h+='<div class="seg" style="'+tc(t)+';margin-bottom:22px"><a href="#t/'+id+'" class="'+(tab==='cours'?'on':'')+'">'+'Cours</a><a href="#t/'+id+'/ex" class="'+(tab==='ex'?'on':'')+'">Exercices ('+t.exs.length+')</a><a href="#t/'+id+'/notes" class="'+(tab==='notes'?'on':'')+'">Mes notes'+((S.notes[id]||'').trim()?' •':'')+'</a></div>';
  if(tab==='notes')h+=notesPane(id);
  else if(tab==='ex')h+=exList(t.exs,page,'#t/'+id+'/ex/',true);
  else{var ch=t.fiche||[];
    if(ch.length>1)h+='<nav class="toc">'+ch.map(function(c,i){return '<a href="#t/'+id+'/cours/1/'+i+'">'+(i+1)+'. '+esc(c.h)+'</a>'}).join('')+'</nav>';
    ch.forEach(function(c,i){h+='<section class="chap" id="chap'+i+'" style="'+tc(t)+'"><h2><span class="n">'+String(i+1).padStart(2,'0')+'</span>'+esc(c.h)+(c.cov?' '+covChip({cov:c.cov}):'')+'</h2>';
      SECS.forEach(function(s,k){if(!c[s[0]])return;h+='<details class="sec '+s[0]+'"'+(k<3?' open':'')+'><summary><span class="si">'+ico(s[1])+'</span>'+s[2]+ico('arrow','sm chev')+'</summary><div class="body rt">'+md(c[s[0]],t.docs)+'</div></details>';
        if(k===0)(DIAG[id+':'+i]||[]).forEach(function(d){h+='<figure class="diag rv"><figcaption>'+ico('sparkle','sm')+esc(d.title)+'</figcaption>'+d.svg+'</figure>';});});
      h+='</section>';});
    h+='<div class="row" style="margin-top:30px"><a class="btn pri big" href="#t/'+id+'/ex">'+ico('pen')+'Passer aux exercices ('+t.exs.length+')</a></div>';}
  setView(h,t.name);
  if(tab==='cours'&&chap!=null){var el=$('#chap'+chap);if(el)setTimeout(function(){el.scrollIntoView({behavior:RM?'auto':'smooth'})},60);}
}
function exList(list,page,base,filters){
  var L=list.filter(function(e){if(filt.lvl&&e.lvl!==filt.lvl)return false;var s=S.ex[e.id]||{};if(filt.st==='todo'&&(s.ok||s.ko))return false;if(filt.st==='ko'&&s.last!=='ko')return false;return true;});
  var per=8,pages=Math.max(1,Math.ceil(L.length/per));page=Math.min(Math.max(1,page),pages);var h='';
  if(filters){var c=[0,0,0,0];list.forEach(function(e){c[e.lvl]++});
    h+='<div class="row" style="margin-bottom:18px"><div class="seg">'+[[0,'Tous ('+list.length+')'],[1,'Échauffement ('+c[1]+')'],[2,'Examen ('+c[2]+')'],[3,'Hard ('+c[3]+')']].map(function(a){return '<button type="button" class="'+(filt.lvl===a[0]?'on':'')+'" data-act="flvl" data-v="'+a[0]+'">'+a[1]+'</button>'}).join('')+'</div><div class="seg">'+[['all','Tous'],['todo','Pas faits'],['ko','Ratés']].map(function(a){return '<button type="button" class="'+(filt.st===a[0]?'on':'')+'" data-act="fst" data-v="'+a[0]+'">'+a[1]+'</button>'}).join('')+'</div></div>';}
  if(!L.length)return h+'<div class="empty">'+gico('sparkle','#a78bfa','#7c3aed',64)+'<b>Rien ici</b>Aucun exercice ne correspond à ce filtre.</div>';
  L.slice((page-1)*per,page*per).forEach(function(e){h+=exCard(e)});
  if(pages>1){h+='<nav class="pager" aria-label="Pages">';for(var i=1;i<=pages;i++)h+='<button type="button" class="'+(i===page?'on':'')+'" data-act="page" data-href="'+base+i+'"'+(i===page?' aria-current="page"':'')+'>'+i+'</button>';h+='</nav>';}
  return h;}
function exCard(e,opt){opt=opt||{};var t=theme(e.t)||{},s=S.ex[e.id]||{},inErr=!!S.err[e.id];
  var h='<article class="ex'+(s.last==='ok'?' done-ok':s.last==='ko'?' done-ko':'')+'" id="x-'+e.id+'" data-id="'+e.id+'" style="'+tc(t)+'">';
  h+='<div class="eh">'+lvlChip(e.lvl)+'<span class="chip pts">'+e.pts+' pt'+(e.pts>1?'s':'')+'</span><span class="chip th">'+esc(t.abbr||'')+'</span>'+(inErr?'<span class="chip ko">'+ico('retry','sm')+(S.err[e.id].n||0)+'/2</span>':'')+(s.last==='ok'?'<span class="chip ok">'+ico('check','sm')+'réussi</span>':s.last==='ko'?'<span class="chip ko">à revoir</span>':'')+'<span class="id">'+e.id+'</span></div>';
  h+='<h3>'+esc(e.title)+'</h3>';
  if(e.ctx)h+='<div class="rt">'+md(e.ctx,e.docs)+'</div>';
  h+='<div class="q rt">'+md(e.q,e.docs)+'</div>';
  if(e.simple)h+='<div class="simplebox"><span class="si">'+ico('chat','sm')+'</span><div class="rt"><b class="h">Ce qu’on te demande en mots simples</b>'+md(e.simple)+'</div></div>';
  h+='<textarea class="ans" data-act="ans" aria-label="Ta réponse" placeholder="Écris ta réponse ici (sauvegarde automatique)…" spellcheck="false">'+esc(s.a||'')+'</textarea>';
  var lk=labKind(e);
  h+='<div class="eact"><button type="button" class="btn" data-act="coach" aria-expanded="false">'+ico('chat')+'Je ne comprends pas</button><button type="button" class="btn" data-act="hint">'+ico('bulb')+'Indice</button><button type="button" class="btn" data-act="sol">'+ico('eye')+'Correction</button>'+(lk?'<a class="btn" href="#labo/ex/'+e.id+'">'+ico('flask')+'Ouvrir dans le labo</a>':'')+(opt.next?'<span class="sp"></span><button type="button" class="btn pri" data-act="next">Suivant'+ico('arrow')+'</button>':'')+'</div>';
  return h+'<div class="slot-c"></div><div class="slot-h"></div><div class="slot-s"></div></article>';}
/* « Je ne comprends pas l'énoncé » : une aide à la fois, la correction en dernier */
function coachSteps(e){var C=window.Coach,t=theme(e.t)||{},out=[],docs=C.documents(e),giv=C.given(e.ctx,e.q),w=C.wants(e.q,e.sol).reduce(function(a,x){var l=a[a.length-1];if(l&&x.part&&l.what===x.what&&l.verb===x.verb)l.part+=' '+x.part;else a.push({part:x.part,verb:x.verb,what:x.what});return a;},[]);
  out.push(['Ce qu’on attend de toi','<ul class="co-w">'+w.map(function(x){return '<li>'+(x.part?'<b class="co-p">'+esc(x.part)+'</b> ':'')+(x.verb?'<b>'+esc(x.verb)+'</b> : ':'')+inl(x.what)+'</li>';}).join('')+'</ul>'+(docs.length?'<p><b>À lire d’abord :</b> '+docs.map(esc).join(' · ')+'</p>':'')+(giv.length?'<p><b>Données repérées</b> <span class="muted small">(vérifie qu’il n’en manque pas)</span></p><p class="co-d">'+giv.map(function(x){return '<code>'+esc(x)+'</code>';}).join(' ')+'</p>':'')]);
  var c=C.chapter(e,t.fiche),f=c&&t.fiche[c.i];
  if(f)out.push(['Le cours le plus proche','<p><b>'+esc(f.h)+'</b></p>'+md(String(f.simple||'').split('\n').map(function(x){return x.replace(/\{\{[^}]*\}\}/g,'').trim();}).filter(function(x){return x.length>25&&!/^(?:~~~|[|>!@])/.test(x);})[0]||'')+'<p><a class="btn sm" href="#t/'+e.t+'/cours/1/'+c.i+'">'+ico('book','sm')+'Ouvrir ce chapitre</a></p>']);
  if(e.hint)out.push(['Un indice',md(e.hint,e.docs)]);
  var b=C.start(e.sol);if(b)out.push(['Le début de la correction','<p class="muted small">Lis-le, puis essaie de finir seul.</p>'+md(b,e.docs)]);
  return out;}
function coachHTML(e,n){var L=coachSteps(e),h='<div class="reveal hint coach'+(n>1?' still':'')+'" role="status"><div class="rh">'+ico('chat','sm')+'Aide par étapes · '+n+' sur '+L.length+'</div>';
  L.slice(0,n).forEach(function(s,i){h+='<section class="co-s"><h4>'+(i+1)+'. '+s[0]+'</h4><div class="rt">'+s[1]+'</div></section>';});
  return h+'<div class="row">'+(n<L.length?'<button type="button" class="btn pri" data-act="coachnext" data-n="'+(n+1)+'">Toujours bloqué ? Étape suivante</button>':'<span class="muted small">C’était la dernière aide. Essaie d’écrire une réponse, même incomplète, avant d’ouvrir la correction.</span>')+'</div></div>';}
function solHTML(e){return '<div class="reveal sol"><div class="rh">'+ico('check','sm')+'Correction détaillée</div><div class="rt">'+md(e.sol,e.docs)+'</div><p class="muted small" style="margin:10px 0 0">'+ico('trophy','sm')+' Barème indicatif : <b>'+e.pts+' point'+(e.pts>1?'s':'')+'</b></p></div><div class="selfeval"><span class="muted small">Ta réponse était…</span><button type="button" class="btn ok" data-act="ok">'+ico('check')+'J’ai réussi</button><button type="button" class="btn bad" data-act="ko">'+ico('x')+'Je me suis trompé</button></div>';}
function vOne(id){var e=EXI[id];if(!e)return vHome();var t=theme(e.t)||{};setView('<a class="btn sm ghost" href="#t/'+e.t+'/ex" style="margin-bottom:14px">'+ico('back','sm')+esc(t.name||'')+'</a>'+exCard(e),e.title);}

/* ================= OUTILS RAPIDES : une question de 10 secondes ================= */
var QK=window.Quick,QKS=[['calc','Calculer'],['masques','Masques'],['ports','Ports et HTTP'],['commandes','Commandes'],['formules','Formules'],['glossaire','Glossaire']];
var QEX=['192.168.10.77/26','60 machines','202 en binaire','port 443','25 Mo à 10 Mbit/s','20 dBm','enable secret','fréquence de coupure'];
if(QK)QK.setLexicon(REV.vocab||[]);
var QT={port:['ports','Port'],http:['ports','Code HTTP'],cmd:['commandes','Commande'],for:['formules','Formule'],sig:['glossaire','Sigle'],mot:['glossaire','Anglais']};
function qkHref(r){return r.type==='outil'?r.d[2]:'#outils/'+QT[r.type][0]+'/'+encodeURIComponent(r.type==='cmd'?r.d[2]:r.type==='for'?r.d.id:String(r.d[0]===undefined?r.d.en:r.d[0]));}
// carte de calcul : chaque valeur se copie d'un appui, la méthode se déplie
function qkCard(c,o){o=o||{};var t=o.href?'<a class="it qk-t" href="'+esc(o.href)+'"><b>'+esc(c.title)+'</b>'+ico('arrow','sm')+'</a>':'<h3>'+esc(c.title)+'</h3>';
  return '<section class="qk">'+t+(c.rows.length?'<dl>'+c.rows.map(function(r){return '<div><dt>'+esc(r[0])+'</dt><dd><button type="button" data-copy="'+esc(r[1])+'" title="Copier">'+esc(r[1])+'</button></dd></div>';}).join('')+'</dl>':'')+(c.note?'<p class="qk-n">'+inl(c.note)+'</p>':'')+(c.how&&c.how.length?'<details'+(o.open?' open':'')+'><summary>La méthode à écrire</summary><ol>'+c.how.map(function(h){return '<li>'+inl(h)+'</li>';}).join('')+'</ol></details>':'')+(c.href?'<a class="qk-l" href="'+esc(c.href)+'">'+esc(c.link)+ico('arrow','sm')+'</a>':'')+'</section>';}
function qkRef(r){var d=r.d,a,b,c;
  if(r.type==='port'){a='<b class="m">'+d[0]+'</b>';b=esc(d[2]+' ('+d[1]+')');c=esc(d[3]);}
  else if(r.type==='http'){a='<b class="m">'+d[0]+'</b>';b=esc(d[1]);c=esc(d[2]);}
  else if(r.type==='cmd'){a='';b='<code>'+esc(d[2])+'</code>';c=esc(d[3]+' · '+QK.SYS[d[0]]+(QK.MODE[d[1]]?', '+QK.MODE[d[1]]:''));}
  else if(r.type==='for'){a='';b=esc(d.n);c=mathHtml(d.f,false);}
  else if(r.type==='sig'){a='<b class="m">'+esc(d[0])+'</b>';b=esc(d[1]);c=esc(d[2]);}
  else if(r.type==='mot'){a='';b=esc(d.en)+' : '+esc(d.fr);c='<i lang="en">'+esc(d.ex||'')+'</i>';}
  else{a='';b=esc(d[0]);c=esc(d[1]);}
  return '<a class="it qk-r" href="'+esc(qkHref(r))+'"><span><b>'+a+(a?' ':'')+b+'</b><small>'+c+'</small></span></a>';}
function qkAnswer(q,max,open){if(!QK)return {h:'',n:0};var A=QK.answer(q,max),e=encodeURIComponent(q.slice(0,200)),
  cards=A.cards.map(function(c){return qkCard(c,{href:open?'':'#outils/calc/'+e,open:open});}).join(''),
  refs=A.refs.length?'<div class="qk-rs">'+A.refs.map(qkRef).join('')+(A.more&&!open?'<a class="it qk-m" href="#outils/calc/'+e+'">'+A.more+' autre'+(A.more>1?'s':'')+' réponse'+(A.more>1?'s':'')+ico('arrow','sm')+'</a>':'')+'</div>':'';
  return {h:A.refFirst?refs+cards:cards+refs,n:A.cards.length+A.refs.length};}
function qkChips(list){return '<div class="qk-ex">'+list.map(function(x){return '<button type="button" data-qk="'+esc(x)+'">'+esc(x)+'</button>';}).join('')+'</div>';}
function qkTable(head,rows){return '<div class="tw"><table><thead><tr>'+head.map(function(h){return '<th>'+h+'</th>';}).join('')+'</tr></thead><tbody>'+rows.map(function(r){return '<tr>'+r.map(function(c){return '<td>'+c+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table></div>';}
function qkNone(q){return '<div class="call"><p>Rien pour « '+esc(q)+' ». Essaie un mot plus court, ou <button type="button" class="qk-link" data-qksearch="'+esc(q)+'">cherche-le dans les cours</button>.</p></div>';}
var QSYS='cisco';
function qkBody(sec,q){var hit=function(types){if(!q)return null;return QK.find(q).filter(function(r){return types.indexOf(r.type)>=0;});},R=QK.REF,h='',L;
  if(sec==='calc'){if(!q)return '<p class="muted">Quelques exemples à essayer :</p>'+qkChips(QEX.concat(['192.168.1.0/24 en 4','/20','-5','2,4 GHz','c0 a8 0a 0a','404']));var A=qkAnswer(q,30,true);return A.n?A.h:qkNone(q);}
  if(sec==='masques'){var n=String(q||'').replace(/\D/g,'');L=QK.masks().filter(function(m){return !q||String(m.len)===n||m.mask.indexOf(q)>=0||m.wild.indexOf(q)>=0;});
    return L.length?qkTable(['Préfixe','Masque','Masque générique','Machines'],L.map(function(m){return ['<b>/'+m.len+'</b>',esc(m.mask),esc(m.wild),esc(QK.nf(m.hosts))];}))+'<div class="call tip"><p>À savoir refaire sans cette table : machines = 2<sup>32 − préfixe</sup> − 2, et masque générique = 255 − chaque nombre du masque.</p></div>':qkNone(q);}
  if(sec==='ports'){L=hit(['port','http']);var P=L?L.filter(function(r){return r.type==='port';}).map(function(r){return r.d;}):R.PORTS,H=L?L.filter(function(r){return r.type==='http';}).map(function(r){return r.d;}):R.HTTP;
    if(P.length)h+=qkTable(['Port','Service','À quoi ça sert'],P.map(function(p){return ['<b>'+p[0]+'</b><br><small class="muted">'+esc(p[1])+'</small>',esc(p[2]),esc(p[3])];}));
    if(H.length)h+='<h2>Codes de réponse HTTP</h2><p class="muted">2xx : réussi. 3xx : va voir ailleurs. 4xx : erreur du client. 5xx : erreur du serveur.</p>'+qkTable(['Code','Nom','Ce que ça veut dire'],H.map(function(p){return ['<b>'+p[0]+'</b>',esc(p[1]),esc(p[2])];}));
    return h||qkNone(q);}
  if(sec==='commandes'){L=hit(['cmd']);L=L?L.map(function(r){return r.d;}):R.CMDS.filter(function(c){return c[0]===QSYS;});
    if(!q)h+='<div class="seg" role="group" aria-label="Système">'+Object.keys(QK.SYS).map(function(k){return '<button type="button" data-qsys="'+k+'"'+(k===QSYS?' class="on" aria-pressed="true"':' aria-pressed="false"')+'>'+QK.SYS[k]+'</button>';}).join('')+'</div>';
    return L.length?h+'<ul class="qk-c">'+L.map(function(c){var m=QK.MODE[c[1]];return '<li><div>'+(q||m?'<small>'+esc((q?QK.SYS[c[0]]:'')+(q&&m?' · ':'')+(m||''))+'</small>':'')+'<code>'+esc(c[2])+'</code><p>'+esc(c[3])+'</p></div><button type="button" class="btn sm" data-copy="'+esc(c[2])+'" aria-label="Copier la commande '+esc(c[2])+'">Copier</button></li>';}).join('')+'</ul>':qkNone(q);}
  if(sec==='formules'){var ex=R.FORMULAS.filter(function(f){return f.id===q;});L=ex.length?ex:q?hit(['for']).map(function(r){return r.d;}):R.FORMULAS;
    return L.length?(q?'':'<p class="muted">Ouvre une formule, remplis ce que tu connais et <b>laisse vide ce que tu cherches</b>. Tu peux écrire 4,7k, 100n ou 20 mA.</p>')+L.map(function(f){return '<details class="qk-f" data-f="'+f.id+'"'+(L.length===1?' open':'')+'><summary><span>'+esc(f.n)+'</span>'+mathHtml(f.f,false)+'</summary><div class="qk-in">'+f.v.map(function(v){return '<label><span>'+esc(v[1])+(v[2]?' <small>('+esc(v[2])+')</small>':'')+'</span><input class="inp" data-v="'+v[0]+'" autocomplete="off" autocapitalize="none" spellcheck="false"'+(f.s[v[0]]?' placeholder="vide = à calculer"':'')+'></label>';}).join('')+'</div><p class="qk-o" aria-live="polite"></p><div class="row"><button type="button" class="btn sm" data-qfex>Voir un exemple</button><button type="button" class="btn sm ghost" data-qfclr>Effacer</button></div>'+(f.note?'<p class="qk-n">'+inl(f.note)+'</p>':'')+'</details>';}).join(''):qkNone(q);}
  L=hit(['sig','mot']);var G=L?L.filter(function(r){return r.type==='sig';}).map(function(r){return r.d;}):R.SIGLES.slice().sort(function(a,b){return a[0].localeCompare(b[0],'fr');}),M=L?L.filter(function(r){return r.type==='mot';}).map(function(r){return r.d;}):[];
  if(G.length)h+='<dl class="qk-g">'+G.map(function(s){return '<div><dt>'+esc(s[0])+'</dt><dd><b>'+esc(s[1])+'</b><p>'+esc(s[2])+'</p></dd></div>';}).join('')+'</dl>';
  if(M.length)h+='<h2>Mots d’anglais</h2>'+qkTable(['Anglais','Français','Exemple'],M.map(function(m){return ['<b lang="en">'+esc(m.en)+'</b>',esc(m.fr),'<i lang="en">'+esc(m.ex||'')+'</i>'];}));
  return h||qkNone(q);}
var QPH={calc:'192.168.10.77/26, 0xCA, port 443, vlan…',masques:'26 ou 255.255.255.192',ports:'ssh, 1883, 404…',commandes:'vlan, droits, sauvegarder…',formules:'antenne, courant, filtre…',glossaire:'VLAN, throughput, débit…'};
function vOutils(sec,q){if(!QK)return vHome();if(!QKS.some(function(x){return x[0]===sec;})){sec='calc';q='';}
  var fid=sec==='formules'&&QK.REF.FORMULAS.filter(function(f){return f.id===q;})[0];
  setView('<div class="eyebrow">'+ico('calc','sm')+'Réponse immédiate</div><h1>Outils rapides</h1><p class="lead">Tape ce que tu cherches : adresse, nombre, port, commande, formule, sigle ou mot d’anglais.</p>'+
    '<nav class="seg qk-tabs" aria-label="Outils">'+QKS.map(function(x){return '<a href="#outils/'+x[0]+'"'+(x[0]===sec?' class="on" aria-current="page"':'')+'>'+x[1]+'</a>';}).join('')+'</nav>'+
    '<input id="qkq" class="inp qk-q" type="search" data-sec="'+sec+'" value="'+esc(fid?fid.n:q||'')+'" placeholder="'+esc(QPH[sec])+'" aria-label="'+(sec==='calc'?'Ta question':'Filtrer')+'" autocomplete="off" autocapitalize="none" spellcheck="false">'+
    '<div id="qkb" class="rt">'+qkBody(sec,q)+'</div>','Outils rapides');
  if(sec==='calc'&&!q&&window.matchMedia&&matchMedia('(hover:hover)').matches)$('#qkq').focus();}
function qkSolve(box){var inp={},o=$('.qk-o',box),n=0;$$('input[data-v]',box).forEach(function(i){inp[i.getAttribute('data-v')]=i.value;if(i.value.trim())n++;});if(!n){o.innerHTML='';return;}
  var r=QK.solve(box.getAttribute('data-f'),inp);o.innerHTML=r.err?'<span class="muted">'+esc(r.err)+'</span>':esc(r.name)+' = <button type="button" data-copy="'+esc(r.text)+'" title="Copier">'+esc(r.text)+'</button><small>avec '+esc(r.used)+'</small>';}
function copyText(t){t=String(t).replace(/\u202f/g,' ');var ok=function(){toast('Copié : '+(t.length>40?t.slice(0,40)+'…':t));},old=function(){var a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();var d=false;try{d=document.execCommand('copy');}catch(e){}a.remove();if(d)ok();else toast('Copie impossible : sélectionne le texte à la main');};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,old);else old();}
document.addEventListener('input',function(ev){var t=ev.target;if(t.id==='qkq')$('#qkb').innerHTML=qkBody(t.getAttribute('data-sec'),t.value.trim());else if(t.matches&&t.matches('.qk-f input[data-v]'))qkSolve(t.closest('.qk-f'));});
document.addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('[data-copy],[data-qk],[data-qksearch],[data-qsys],[data-qfex],[data-qfclr]');if(!b)return;
  if(b.hasAttribute('data-copy'))copyText(b.getAttribute('data-copy'));
  else if(b.hasAttribute('data-qk')){var v=b.getAttribute('data-qk'),pal=!$('#palette').hidden,i=pal?$('#q'):$('#qkq');i.value=v;if(pal)doSearch();else $('#qkb').innerHTML=qkBody(i.getAttribute('data-sec'),v);}
  else if(b.hasAttribute('data-qksearch')){$('#q').value=b.getAttribute('data-qksearch');openSearch();}
  else if(b.hasAttribute('data-qsys')){QSYS=b.getAttribute('data-qsys');$('#qkb').innerHTML=qkBody('commandes','');}
  else{var box=b.closest('.qk-f'),f=QK.REF.FORMULAS.filter(function(x){return x.id===box.getAttribute('data-f');})[0],un=Object.keys(f.s)[0];
    $$('input[data-v]',box).forEach(function(i){var k=i.getAttribute('data-v'),u=f.v.filter(function(y){return y[0]===k;})[0][2];i.value=b.hasAttribute('data-qfclr')||k===un?'':QK.si(f.ex[k],u).replace(/\u202f/g,' ');});qkSolve(box);}});

/* ================= RECHERCHE ================= */
var IDX=null;
function buildIdx(){IDX=[];
  TH.concat(EPT).forEach(function(t){(t.fiche||[]).forEach(function(c,i){var txt=c.h+' '+SECS.map(function(s){return plain(c[s[0]])}).join(' ');IDX.push({k:'f',t:t,i:i,title:c.h,raw:txt,n:norm(txt),nt:norm(c.h)});});});
  EXL.concat(EPX,[].concat.apply([],REV.blancs.map(function(b){return b.qs}))).forEach(function(e){var docTxt='',d=e.docs||{};String(e.ctx||'').replace(/@(\w+)/g,function(_,n){var x=d[n];if(x)docTxt+=' '+(Array.isArray(x)?x.join(' '):x);});
    var txt=e.title+' '+plain(e.q)+' '+plain(e.ctx)+' '+plain(docTxt)+' '+plain(e.simple),extra=' '+plain(e.hint)+' '+plain(e.sol);
    IDX.push({k:'e',e:e,t:theme(e.t)||{},title:e.title,raw:txt+extra,n:norm(txt+extra),nt:norm(e.title),nq:norm(txt)});});}
function terms(q){return norm(q).split(/\s+/).filter(function(w){return w.length>1||/\d/.test(w)});}
function match(q){if(!IDX)buildIdx();var w=terms(q);if(!w.length)return [];
  return IDX.filter(function(r){return w.every(function(x){return r.n.indexOf(x)>=0})}).map(function(r){var sc=0;w.forEach(function(x){if(r.nt.indexOf(x)>=0)sc+=5;if(r.nq&&r.nq.indexOf(x)>=0)sc+=2;});return {r:r,sc:sc+(r.k==='f'?3:0)};}).sort(function(a,b){return b.sc-a.sc}).map(function(x){return x.r});}
function findEx(q){return match(q).filter(function(r){return r.k==='e'}).map(function(r){return r.e});}
function snip(r,q){var w=terms(q)[0]||'',i=r.n.indexOf(w),s=Math.max(0,i-50),txt=r.raw.replace(/\s+/g,' ');return esc((s>0?'…':'')+txt.slice(s,s+140)+'…');}
var sIdx=-1;
function doSearch(){var q=$('#q').value.trim(),box=$('#sres');
  if(q.length<2){box.innerHTML='<div class="hint">Un cours, un exercice… ou une question de 10 secondes :'+(QK?qkChips(QEX):'')+'<a class="qk-l it" href="#outils">Tous les outils rapides'+ico('arrow','sm')+'</a></div>';sIdx=-1;return;}
  var res=match(q),f=res.filter(function(r){return r.k==='f'}).slice(0,8),e=res.filter(function(r){return r.k==='e'}),A=qkAnswer(q,4),h=A.n?'<h6>Réponse rapide</h6>'+A.h:'';
  if(!res.length&&!A.n)h='<div class="hint"><b>Aucun résultat.</b> Essaie « masque », « JOIN », « FORWARD »…</div>';
  if(f.length)h+='<h6>Cours</h6>'+f.map(function(r){return '<a class="it" href="#t/'+r.t.id+'/cours/1/'+r.i+'">'+tico(r.t,30)+'<span><b>'+esc(r.title)+'</b><small>'+snip(r,q)+'</small></span></a>'}).join('');
  if(e.length){h+='<h6>Exercices · '+e.length+'</h6>'+e.slice(0,12).map(function(r){return '<a class="it" href="#ex/'+r.e.id+'">'+tico(r.t,30)+'<span><b>'+esc(r.title)+'</b> <span class="muted small">'+LVL[r.e.lvl].n+' · '+r.e.id+'</span><small>'+snip(r,q)+'</small></span></a>'}).join('');
    if(e.length>12)h+='<a class="it" href="#find/'+encodeURIComponent(q)+'"><b>Voir les '+e.length+' exercices'+ico('arrow','sm')+'</b></a>';}
  box.innerHTML=h;sIdx=-1;}
function openSearch(){var p=$('#palette');p.hidden=false;var q=$('#q');setTimeout(function(){q.focus();q.select();},30);doSearch();}
function closeSearch(){$('#palette').hidden=true;}
var sT=null;$('#q').addEventListener('input',function(){clearTimeout(sT);sT=setTimeout(doSearch,120);});
$('#q').addEventListener('keydown',function(ev){var its=$$('#sres .it');
  if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){ev.preventDefault();if(!its.length)return;sIdx=(sIdx+(ev.key==='ArrowDown'?1:-1)+its.length)%its.length;its.forEach(function(a,i){a.classList.toggle('act',i===sIdx)});its[sIdx].scrollIntoView({block:'nearest'});}
  else if(ev.key==='Enter'){var a=its[sIdx>=0?sIdx:0];if(a)location.hash=a.getAttribute('href');else if(this.value.trim())location.hash='#find/'+encodeURIComponent(this.value.trim());closeSearch();}});
$('#palette').addEventListener('click',function(ev){if(ev.target===this||ev.target.closest('#closeSearch'))closeSearch();else if(ev.target.closest('.it'))closeSearch();});
document.addEventListener('click',function(ev){if(ev.target.closest&&ev.target.closest('[data-opensearch]'))openSearch();});
$('#openSearch').onclick=openSearch;$('#openSearch2').onclick=openSearch;
document.addEventListener('keydown',function(ev){var tag=document.activeElement&&document.activeElement.tagName;
  if(ev.key==='Escape'&&!$('#palette').hidden){closeSearch();return;}
  if((ev.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(tag)&&!(document.activeElement&&document.activeElement.isContentEditable)&&curRoute().indexOf('labo/')!==0)||((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='k')){ev.preventDefault();openSearch();}});
function vFind(q){var pm=q.match(/\/p(\d+)$/),page=pm?+pm[1]:1;q=q.replace(/\/p\d+$/,'');var L=findEx(q);
  setView('<div class="eyebrow">'+ico('search','sm')+'Recherche</div><h1>« '+esc(q)+' »</h1><p class="lead">'+L.length+' exercice(s) correspondant(s).</p><div style="margin-top:20px">'+exList(L,page,'#find/'+encodeURIComponent(q)+'/p',false)+'</div>','Recherche');}

/* ================= SUJETS BLANCS ================= */
var tmTimer=null;
function vBlancs(){
  var h='<div class="eyebrow">'+ico('paper','sm')+'Mode examen</div><h1>Sujets blancs</h1><p class="lead">Une entreprise, un dossier technique, puis 25 à 30 questions qui mélangent tous les thèmes. Choisis ta durée et lance le chrono.</p><div class="grid g2" style="margin-top:22px">';
  REV.blancs.forEach(function(b){var x=exStats(b.qs),pts=b.qs.reduce(function(s,e){return s+e.pts},0);var c=b.color||'#a78bfa';
    h+='<a class="tcard rv" href="#blanc/'+b.id+'" style="--tc:'+c+';--tc2:'+c+'"><div class="row">'+gico('paper',c,'#1e1b4b',46)+'<span class="sp"></span><span class="chip pts">'+b.qs.length+' questions · '+pts+' pts</span></div><h3 style="margin-top:4px">Sujet '+b.id+' — '+esc(b.title)+'</h3><p class="muted small" style="margin:6px 0 12px">'+esc(b.pitch||'')+'</p>'+bar(x.n?x.att/x.n:0)+'<div class="muted small" style="margin-top:8px">'+x.att+'/'+x.n+' traitées · réussite '+(x.rate==null?'—':x.rate+' %')+'</div></a>';});
  setView(h+'</div>','Sujets blancs');}
function vBlanc(id){var b=REV.blancs.filter(function(x){return x.id===id})[0];if(!b)return vBlancs();
  var T=S.timer[id]||(S.timer[id]={dur:16200,left:16200,run:false,at:0}),pts=b.qs.reduce(function(s,e){return s+e.pts},0),c=b.color||'#a78bfa';
  var h='<div class="timer">'+ico('clock')+'<span class="clock" id="clock">--:--:--</span><select class="inp" id="tdur" aria-label="Durée"><option value="3600">1 h</option><option value="7200">2 h</option><option value="16200">4 h 30</option></select><button type="button" class="btn sm pri" id="tgo"></button><button type="button" class="btn sm ghost" id="treset">'+ico('reset','sm')+'Réinitialiser</button><span class="sp"></span><span class="muted small">'+b.qs.length+' questions · '+pts+' pts</span></div>';
  h+='<a class="btn sm ghost" href="#blancs" style="margin-bottom:10px">'+ico('back','sm')+'Sujets blancs</a><div class="eyebrow" style="--tc:'+c+'">Sujet '+b.id+' · entraînement libre</div><h1>'+esc(b.title)+'</h1><div class="banner" style="margin-top:16px">'+gico('trophy','#fdba74','#ea580c',44)+'<div style="flex:1"><b>Envie de conditions réelles ?</b><div class="muted small">Plein écran, chrono, sans indice ni correction, puis note sur 20.</div></div><a class="btn pri" href="#exam/'+b.id+'">Mode examen</a></div>';
  h+='<div class="card rt rv" style="margin:20px 0 8px"><h3>Présentation de l’entreprise et du projet</h3>'+md(b.ctx,b.docs)+'</div>';
  if(b.docOrder&&b.docOrder.length){h+='<h2>Dossier technique</h2>';b.docOrder.forEach(function(d){h+=docBox(d,b.docs)});}
  b.qs.forEach(function(e,i){var part=b.parts&&b.parts[i+1];if(part)h+='<h2>'+esc(part)+'</h2>';h+=exCard(e)});
  setView(h,'Sujet blanc '+id);$('#tdur').value=String(T.dur);
  function paint(){var c2=$('#clock');if(!c2){clearInterval(tmTimer);return;}var left=T.run?Math.max(0,T.left-(Date.now()-T.at)/1000):T.left,s=Math.round(left);
    c2.textContent=[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(function(n){return String(n).padStart(2,'0')}).join(':');c2.classList.toggle('low',s<600);
    $('#tgo').innerHTML=T.run?ico('pause','sm')+'Pause':ico('play','sm')+(T.left<T.dur?'Reprendre':'Démarrer');
    if(T.run&&left<=0){T.run=false;T.left=0;save();toast('Temps écoulé ! Pose ton stylo.');}}
  $('#tgo').onclick=function(){if(T.run){T.left=Math.max(0,T.left-(Date.now()-T.at)/1000);T.run=false;}else{if(T.left<=0)T.left=T.dur;T.run=true;T.at=Date.now();}save();paint();};
  $('#treset').onclick=function(){T.run=false;T.left=T.dur;save();paint();};
  $('#tdur').onchange=function(){T.dur=+this.value;T.left=T.dur;T.run=false;save();paint();};
  clearInterval(tmTimer);tmTimer=setInterval(paint,1000);paint();}

/* ================= RÉVISION CIBLÉE ================= */
var cq=[];
function vCible(){var c=S.cible;
  var h='<div class="eyebrow">'+ico('dice','sm')+'Entraînement</div><h1>Révision ciblée</h1><p class="lead">Choisis un thème et un niveau : les exercices sont tirés au hasard, un par un.</p>';
  h+='<div class="card row" style="margin:22px 0"><select class="inp" id="ct" aria-label="Thème">'+thOptions(c.t,'Tous les thèmes de l’E4')+'<option value="blancs">Questions des sujets blancs</option></select><select class="inp" id="cl" aria-label="Niveau"><option value="0">Tous niveaux</option><option value="1">Échauffement</option><option value="2">Examen</option><option value="3">Hard</option></select>'+toggle('cnf','',c.nf,'Pas encore faits')+'<span class="sp"></span><button type="button" class="btn pri" id="cgo">'+ico('dice')+'Tirer un exercice</button></div><div id="cbox"></div>';
  setView(h,'Révision ciblée');$('#ct').value=c.t;$('#cl').value=c.l;
  ['ct','cl'].forEach(function(i){$('#'+i).onchange=function(){c.t=$('#ct').value;c.l=$('#cl').value;cq=[];save();}});
  $('#cgo').onclick=nextCible;}
function poolCible(){var c=S.cible,src=c.t==='all'?EXL:c.t.indexOf('ep:')===0?[].concat.apply([],epThemes(c.t.slice(3)).map(function(t){return t.exs})):c.t==='blancs'?[].concat.apply([],REV.blancs.map(function(b){return b.qs})):(theme(c.t)||{exs:[]}).exs;
  return src.filter(function(e){if(+c.l&&e.lvl!==+c.l)return false;if(c.nf){var s=S.ex[e.id];if(s&&(s.ok||s.ko))return false;}return true;});}
function nextCible(){if(!cq.length)cq=shuffle(poolCible());var box=$('#cbox');if(!box)return;
  if(!cq.length){box.innerHTML='<div class="empty">'+gico('trophy','#fcd34d','#d97706',64)+'<b>Bravo !</b>Plus aucun exercice ne correspond à ces critères.</div>';return;}
  var cur=cq.shift();box.innerHTML='<p class="muted small">Encore '+cq.length+' exercice(s) dans ce tirage.</p>'+exCard(cur,{next:true});}

/* ================= QUIZ ÉCLAIR ================= */
var QZ=null,QTH='all';
function vQuiz(){
  if(!QZ||QZ.done){var hist=S.quiz.slice(-8).reverse();
    var h='<div class="eyebrow">'+ico('bolt','sm')+'Mode rapide</div><h1>Quiz éclair</h1><p class="lead">10 questions tirées au hasard ('+REV.quiz.length+' dans la banque). Réponse immédiate et explication.</p>';
    if(QZ&&QZ.done){var pc=Math.round(100*QZ.score/QZ.list.length);h+='<div class="card rv" style="margin:22px 0;display:flex;gap:24px;align-items:center;flex-wrap:wrap">'+ring(pc)+'<div><div class="kpi">'+QZ.score+'<small>/ '+QZ.list.length+'</small></div><p class="muted" style="margin:6px 0 0">'+(pc>=90?'Excellent, tu es prêt(e) !':pc>=70?'Bien joué, encore un petit effort.':pc>=50?'Moyen : relis les explications.':'Courage : relis les fiches puis recommence.')+'</p></div>'+(QZ.sess?'<span class="sp"></span>'+sessBackBtn():'')+'</div>';}
    h+='<div class="card row" style="margin:22px 0"><select class="inp" id="qth" aria-label="Thème du quiz">'+thOptions(QTH||'all','Tout le programme E4')+'</select><span class="sp"></span><button type="button" class="btn pri big" id="qgo">'+ico('bolt')+(QZ?'Nouveau quiz':'Lancer le quiz')+'</button></div>';
    if(hist.length)h+='<h2>Derniers scores</h2><div class="card">'+hist.map(function(q){return '<div class="statrow"><span class="muted small">'+new Date(q.d).toLocaleString('fr-FR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+'</span>'+bar(q.s/q.n,q.s/q.n>=.7?'#22c55e':q.s/q.n>=.5?'#fbbf24':'#f43f5e')+'<b style="text-align:right">'+q.s+'/'+q.n+'</b></div>'}).join('')+'</div>';
    setView(h,'Quiz éclair');
    if(QZ&&QZ.done&&QZ.score>=.7*QZ.list.length&&!QZ.celebrated){QZ.celebrated=true;setTimeout(function(){confetti(innerWidth/2,innerHeight/3,80)},250);}
    $('#qgo').onclick=function(){var th=$('#qth').value,pool=REV.quiz.filter(function(q){return thSel(th,q[0])});QTH=th;if(!pool.length){toast('Pas de questions pour ce thème');return;}QZ={list:shuffle(pool).slice(0,10),i:0,score:0,res:[],done:false};vQuiz();};
    return;}
  var q=QZ.list[QZ.i],t=theme(q[0])||{},order=shuffle(q[2].map(function(o,i){return i}));
  var h='<div class="eyebrow">'+ico('bolt','sm')+'Question '+(QZ.i+1)+' / '+QZ.list.length+'</div><div class="qprog">'+QZ.list.map(function(x,i){return '<i class="'+(i<QZ.i?(QZ.res[i]?'ok':'ko'):i===QZ.i?'cur':'')+'"></i>'}).join('')+'</div>';
  h+='<div class="card" style="'+tc(t)+'"><div class="row">'+tico(t,30)+'<span class="chip th">'+esc(t.name||'')+'</span></div><div class="rt" style="font-size:19px;font-weight:600;margin:14px 0 6px">'+md(q[1])+'</div>'+order.map(function(i,k){return '<button type="button" class="opt" data-act="qopt" data-i="'+i+'"><span class="k">'+'ABCD'[k]+'</span><span>'+inl(q[2][i])+'</span></button>'}).join('')+'<div id="qex"></div></div>';
  setView(h,'Quiz éclair');}

/* ================= MES ERREURS / STATS / SAUVEGARDE ================= */
function vErr(page){var L=Object.keys(S.err).map(function(id){return EXI[id]}).filter(Boolean);
  var h='<div class="eyebrow" style="--tc:#fb7185">'+ico('retry','sm')+'Rattrapage</div><h1>Mes erreurs</h1><p class="lead">Chaque exercice marqué « Je me suis trompé » arrive ici. Il en sort quand tu l’as réussi <b>2 fois</b>.</p><div style="margin-top:22px">';
  var LF=Object.keys(S.lab.fails).map(function(k){var f=S.lab.fails[k];return '<a class="mode rv" href="'+esc(f.href||'#labo')+'">'+gico('flask','#fb7185','#e11d48',44)+'<div style="flex:1;min-width:0"><h3>'+esc(f.title||k)+'</h3><p>'+(f.n||1)+' tentative(s) non validée(s) — à reprendre dans le labo</p></div>'+ico('arrow')+'</a>';});
  if(LF.length)h+='<h2>Labos à reprendre</h2><div class="grid g2" style="margin-bottom:22px">'+LF.join('')+'</div>'+(L.length?'<h2>Exercices</h2>':'');
  h+=L.length?exList(L,page,'#err/',false):(LF.length?'':'<div class="empty">'+gico('trophy','#4ade80','#15803d',64)+'<b>Liste vide</b>Aucun exercice à refaire pour l’instant.</div>');
  setView(h+'</div>','Mes erreurs');}
function vStats(){
  var h='<div class="eyebrow">'+ico('chart','sm')+'Analyse</div><h1>Statistiques</h1><p class="lead">Taux de réussite par thème (exercices + quiz). Les barres rouges indiquent où bosser.</p><div class="card" style="margin-top:22px">';
  TH.map(function(t){var x=exStats(t.exs),qt=S.qt[t.id]||{ok:0,ko:0},tot=x.ok+x.ko+qt.ok+qt.ko;return {t:t,x:x,rate:tot?Math.round(100*(x.ok+qt.ok)/tot):null,tot:tot};})
   .sort(function(a,b){return (a.rate==null?101:a.rate)-(b.rate==null?101:b.rate)})
   .forEach(function(r){var col=r.rate==null?'#3a4170':r.rate>=75?'#22c55e':r.rate>=50?'#fbbf24':'#f43f5e';h+='<div class="statrow"><a href="#t/'+r.t.id+'/ex" class="row" style="gap:10px;flex-wrap:nowrap;min-width:0">'+tico(r.t,28)+'<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(r.t.name)+'</span></a><div>'+bar((r.rate||0)/100,col)+'<span class="muted small">'+r.x.att+'/'+r.x.n+' tentés · '+r.tot+' réponses</span></div><b style="text-align:right">'+(r.rate==null?'—':r.rate+'%')+'</b></div>';});
  h+='</div><h2>Exercices par thème et par niveau</h2><div class="card" style="overflow-x:auto"><table class="tbl"><thead><tr><th>Thème</th><th>Échauff.</th><th>Examen</th><th>Hard</th><th>Total</th></tr></thead><tbody>';
  var T=[0,0,0,0];TH.forEach(function(t){var c=[0,0,0,0];t.exs.forEach(function(e){c[e.lvl]++;T[e.lvl]++;});h+='<tr><td>'+esc(t.name)+'</td><td>'+c[1]+'</td><td>'+c[2]+'</td><td>'+c[3]+'</td><td><b>'+t.exs.length+'</b></td></tr>';});
  var B=[0,0,0,0],bn=0;REV.blancs.forEach(function(b){b.qs.forEach(function(e){B[e.lvl]++;bn++;})});
  h+='<tr><td><b>Total thèmes</b></td><td>'+T[1]+'</td><td>'+T[2]+'</td><td>'+T[3]+'</td><td><b>'+EXL.length+'</b></td></tr><tr><td>Questions des '+REV.blancs.length+' sujets blancs</td><td>'+B[1]+'</td><td>'+B[2]+'</td><td>'+B[3]+'</td><td><b>'+bn+'</b></td></tr><tr><td>Quiz éclair</td><td colspan="3"></td><td><b>'+REV.quiz.length+'</b></td></tr></tbody></table></div>';
  setView(h,'Statistiques');}
function vSave(){
  var h='<div class="eyebrow">'+ico('sync','sm')+'Données</div><h1>Sauvegarde</h1><p class="lead">Ta progression est enregistrée automatiquement sur cet appareil'+(storageOK?'':' — <b style="color:var(--badt)">stockage indisponible, exporte-la !</b>')+'. Exporte-la pour la transférer entre ton téléphone et ton PC.</p>';
  h+='<div class="grid g3" style="margin-top:22px"><div class="card rv">'+gico('install','#4ade80','#15803d',44)+'<h3 style="margin:12px 0 6px">Exporter</h3><p class="muted small">Fichier .json avec réponses, statistiques, erreurs et cases cochées.</p><button type="button" class="btn pri" id="exp">Exporter</button></div>';
  h+='<div class="card rv">'+gico('sync','#7dd3fc','#0369a1',44)+'<h3 style="margin:12px 0 6px">Importer</h3><p class="muted small">Recharge un fichier exporté (remplace la progression actuelle).</p><label class="btn">Choisir un fichier<input type="file" id="imp" accept=".json,application/json" hidden></label></div>';
  h+='<div class="card rv">'+gico('reset','#fb7185','#e11d48',44)+'<h3 style="margin:12px 0 6px">Tout effacer</h3><p class="muted small">Remet l’application à zéro.</p><button type="button" class="btn bad" id="rst">Réinitialiser</button></div></div>';
  setView(h,'Sauvegarde');
  $('#exp').onclick=function(){var blob=new Blob([JSON.stringify({app:'btsE4rev',v:1,date:new Date().toISOString(),data:S},null,1)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='progression-E4-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},500);toast('Progression exportée');};
  $('#imp').onchange=function(){var f=this.files[0];if(!f)return;var r=new FileReader();r.onload=function(){try{var o=JSON.parse(r.result),d=o.data||o;if(typeof d!=='object'||!d.ex)throw new Error('format');S=Object.assign(blank(),d);fixState();save();renderNav();toast('Progression importée');}catch(e){toast('Fichier invalide');}};r.readAsText(f);};
  $('#rst').onclick=function(){if(confirm(window.SYNC&&SYNC.user?'Effacer toute ta progression, sur cet appareil ET sur ton compte (synchronisé) ? (action définitive)':'Effacer toute ta progression ? (action définitive)')){S=blank();fixState();save();renderNav();toast('Progression effacée');}};}

/* ================= AUTRES ÉPREUVES : U3 maths, U2 anglais, oraux E5/E6 ================= */
var EPS=REV.epreuves||[];
function epOf(id){return EPS.filter(function(x){return x.id===id})[0];}
function epThemes(e){return EPT.filter(function(t){return t.ep===e});}
function isE4(tid){var t=REV.themes[tid];return !!t&&!t.ep;}
// sélecteur de thème : 'all' = programme E4, 'ep:u3' = toute une épreuve, sinon un thème
function thSel(sel,tid){if(!sel||sel==='all')return isE4(tid);if(sel.indexOf('ep:')===0){var t=REV.themes[tid];return !!t&&t.ep===sel.slice(3);}return tid===sel;}
function epProg(e){var L=epThemes(e);if(!L.length)return 0;var s=0;L.forEach(function(t){s+=thProg(t)});return Math.round(s/L.length);}
function thOptions(sel,allLabel){
  var o='<option value="all"'+(sel==='all'?' selected':'')+'>'+esc(allLabel)+'</option><optgroup label="E4 · Étude et conception de réseaux">'+TH.map(function(t){return '<option value="'+t.id+'"'+(t.id===sel?' selected':'')+'>'+esc(t.name)+'</option>'}).join('')+'</optgroup>';
  EPS.forEach(function(e){o+='<optgroup label="'+esc(e.short+' · '+e.name)+'"><option value="ep:'+e.id+'"'+(sel==='ep:'+e.id?' selected':'')+'>'+esc(e.short)+' : toute l’épreuve</option>'+epThemes(e.id).map(function(t){return '<option value="'+t.id+'"'+(t.id===sel?' selected':'')+'>'+esc(t.name)+'</option>'}).join('')+'</optgroup>';});
  return o;}
/* ---------- synthèse vocale (prononciation anglaise, hors ligne si le système a des voix) ---------- */
var VOICES=[];
function canSpeak(){return ('speechSynthesis' in window)&&('SpeechSynthesisUtterance' in window);}
function loadVoices(){try{VOICES=window.speechSynthesis.getVoices()||[];}catch(e){VOICES=[];}}
if(canSpeak()){loadVoices();try{window.speechSynthesis.addEventListener('voiceschanged',loadVoices);}catch(e){}}
function enVoice(){var pref=(S.tts&&S.tts.voice)||'';var en=VOICES.filter(function(v){return /^en[-_]/i.test(v.lang||'')});
  return en.filter(function(v){return v.name===pref})[0]||en.filter(function(v){return /en[-_]GB/i.test(v.lang)})[0]||en[0]||null;}
function speak(text){if(!canSpeak()){toast('Synthèse vocale indisponible sur ce navigateur');return;}
  try{window.speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(String(text).replace(/\*\*|==|\[\[|\]\]/g,''));var v=enVoice();u.lang=v?v.lang:'en-GB';if(v)u.voice=v;u.rate=(S.tts&&S.tts.rate)||0.9;window.speechSynthesis.speak(u);}catch(e){toast('Lecture impossible');}}
function sayBtn(text,label){if(!canSpeak())return '';return '<button type="button" class="btn sm say" data-act="say" data-say="'+esc(text)+'" aria-label="Écouter la prononciation de « '+esc(text)+' »">🔊 '+(label||'Écouter')+'</button>';}
/* ---------- accueil des épreuves ---------- */
function epCard(e){var p=epProg(e.id),n=epThemes(e.id).length;
  return '<a class="tcard rv" href="#ep/'+e.id+'" style="--tc:'+e.color+';--tc2:'+e.color+'"><div class="row">'+gico(e.icon,e.color,e.color,46)+'<span class="sp"></span><span class="chip th">'+esc(e.short)+'</span></div><h3 style="margin-top:6px">'+esc(e.name)+'</h3><p class="muted small" style="margin:6px 0 12px">'+esc(e.pitch)+'</p>'+bar(p/100)+'<div class="muted small" style="margin-top:8px">'+n+' chapitre'+(n>1?'s':'')+' · progression '+p+' %</div></a>';}
function vEp(p){
  var id=p[0],e=epOf(id);
  if(!e){setView('<div class="eyebrow">'+ico('paper','sm')+'BTS CIEL option A</div><h1>Autres épreuves</h1><p class="lead">L’E4 n’est qu’une partie du BTS. Ces espaces suivent le même format : cours en mots simples, fiche mémo, pièges, exercices corrigés pas à pas, flashcards et quiz.</p><div class="grid g3" style="margin-top:22px">'+EPS.map(epCard).join('')+'</div><p class="muted small" style="margin-top:18px">'+ico('alert','sm')+' Modalités (ponctuel ou CCF, durées, coefficients) : vérifie-les sur ta convocation et auprès de ton établissement, elles dépendent de ton statut.</p>','Autres épreuves');return;}
  if(p[1]==='gen')return vGen(e,p[2]);
  if(p[1]==='vocab')return vVocab(e,p[2]);
  if(p[1]==='grille')return vGrille(e,id==='u3'?'moral':'oral');
  if(p[1]==='chrono')return vChrono(e,id==='cge'?'cge':'oral');
  if(p[1]==='simu')return vChrono(e,'moral');
  if(p[1]==='sujet'&&REV.msujet)return vSujet(e,p[2]);
  var L=epThemes(id),LO=L.filter(function(t){return t.group}),LC=L.filter(function(t){return !t.group});
  var h='<header class="thead" style="--tc:'+e.color+';--tc2:'+e.color+'">'+gico(e.icon,e.color,e.color,62)+'<div class="eyebrow">'+esc(e.short)+' · '+esc(e.kind)+'</div><h1>'+esc(e.name)+'</h1><div class="rt lead" style="margin-bottom:12px">'+md(e.intro)+'</div>'+bar(epProg(id)/100)+'</header>';
  if(e.feature&&LO.length){var F=e.feature;h+='<section class="feat card" style="--tc:'+e.color+'"><div class="eyebrow">'+ico(F.icon||'star','sm')+esc(F.kicker||'')+'</div><h2 style="margin-top:4px">'+esc(F.title)+'</h2><div class="rt">'+md(F.intro||'')+'</div><div class="grid g3 keep2" style="margin:14px 0">'+(F.tools||[]).map(function(t){return modeCard(t[0],t[1],e.color,e.color,t[2],t[3])}).join('')+'</div><div class="grid g3">'+LO.map(function(t){return '<a class="tcard rv" href="#t/'+t.id+'" style="'+tc(t)+'"><div class="row">'+tico(t,36)+'<span class="sp"></span><span class="chip pts">'+t.exs.length+' ex.</span></div><h3 style="margin-top:6px">'+esc(t.name)+'</h3><p class="muted small" style="margin:6px 0 0">'+esc(t.desc||'')+'</p></a>'}).join('')+'</div></section>';}
  h+='<div class="grid g3 keep2" style="margin:20px 0">'+(e.tools||[]).map(function(t){return modeCard(t[0],t[1],e.color,e.color,t[2],t[3])}).join('')+'</div>';
  h+='<h2>Chapitres</h2><div class="grid g2">'+(e.feature?LC:L).map(function(t){var x=exStats(t.exs),pr=thProg(t);return '<a class="tcard rv" href="#t/'+t.id+'" style="'+tc(t)+'"><div class="row">'+tico(t,40)+'<span class="sp"></span><span class="chip pts">'+t.exs.length+' exercices</span></div><h3 style="margin-top:6px">'+esc(t.name)+'</h3><p class="muted small" style="margin:6px 0 12px">'+esc(t.desc||'')+'</p>'+bar(pr/100)+'<div class="muted small" style="margin-top:8px">'+x.att+'/'+x.n+' tentés · '+pr+' %</div></a>'}).join('')+'</div>';
  if(e.format)h+='<h2>L’épreuve</h2><div class="card rt">'+md(e.format)+'</div>';
  setView(h,e.short+' — '+e.name);}
/* ---------- physique E4 : générateur et chrono rattachés au thème ---------- */
function vPhysTool(what){var t=theme('phys');var PE={id:'phys',short:'E4',name:t?t.name:'Physique',color:t?t.color:'#14b8a6',back:'#t/phys'};if(what==='chrono')return vChrono(PE,'phys');return vGen(PE,'phys');}
/* ---------- U3 : générateur infini d'exercices corrigés ---------- */
var rng=REV.gen?REV.gen.tools.rng:function(){return Math.random};
var GENS=(REV.gen&&REV.gen.types)||[],GS=null;
function genMake(type,seed){var g=GENS.filter(function(x){return x.id===type})[0]||GENS[0];var r=rng(seed);var o=g.make(r,REV.gen.tools);o.g=g;o.seed=seed;return o;}
function vGen(e,ch){
  S.gen=Object.assign({n:0,ok:0,by:{},type:'random'},S.gen||{});
  if(!GS)GS={type:S.gen.type};
  if(ch&&GS.type!=='ch:'+ch&&!GENS.some(function(g){return g.id===GS.type&&g.ch===ch})){GS.type='ch:'+ch;GS.cur=null;}
  var h='<a class="btn sm ghost" href="'+(e.back||'#ep/'+e.id)+'" style="margin-bottom:12px">'+ico('back','sm')+esc(e.short+' — '+e.name)+'</a><div class="eyebrow" style="--tc:'+e.color+'">'+ico('dice','sm')+'Exercices à volonté</div><h1>Générateur d’exercices de calcul</h1><p class="lead">Un exercice nouveau à chaque clic, avec la correction pas à pas. Tape ta réponse : elle est vérifiée automatiquement.</p>';
  h+='<div class="card row" style="margin:20px 0"><select class="inp" id="gtype" aria-label="Type d’exercice"><option value="random">Au hasard (tout le programme)</option>'+(REV.gen.chapters||[]).map(function(c){return '<optgroup label="'+esc(c[1])+'"><option value="ch:'+c[0]+'"'+(GS.type==='ch:'+c[0]?' selected':'')+'>Au hasard : '+esc(c[1])+'</option>'+GENS.filter(function(g){return g.ch===c[0]}).map(function(g){return '<option value="'+g.id+'"'+(GS.type===g.id?' selected':'')+'>'+esc(g.name)+'</option>'}).join('')+'</optgroup>'}).join('')+'</select><span class="sp"></span><span class="muted small">'+S.gen.ok+' réussi(s) sur '+S.gen.n+'</span><button type="button" class="btn pri" data-act="gnew">'+ico('dice')+'Nouvel exercice</button></div><div id="gbox"></div>';
  setView(h,'Générateur d’exercices');
  $('#gtype').value=GS.type;$('#gtype').onchange=function(){GS.type=S.gen.type=this.value;save();genNext();};
  if(GS.cur)genPaint();else genNext();}
function genNext(){var pool=GS.type==='random'?GENS:GS.type.indexOf('ch:')===0?GENS.filter(function(g){return 'ch:'+g.ch===GS.type}):null;var t=pool&&pool.length?pool[Math.floor(Math.random()*pool.length)].id:GS.type;GS.cur=genMake(t,Math.floor(Math.random()*1e9));GS.state=null;genPaint();}
function genPaint(){var box=$('#gbox');if(!box)return;var o=GS.cur,g=o.g;
  var h='<article class="ex" style="--tc:#3d8be0;--tc2:#3d8be0"><div class="eh">'+lvlChip(g.lvl||2)+'<span class="chip th">'+esc(((REV.gen.chapters||[]).filter(function(c){return c[0]===g.ch})[0]||['',''])[1])+'</span><span class="id">n° '+o.seed+'</span></div><h3>'+esc(g.name)+'</h3><div class="q rt">'+md(o.q)+'</div>';
  if(o.simple)h+='<div class="simplebox"><span class="si">'+ico('chat','sm')+'</span><div class="rt"><b class="h">Ce qu’on te demande en mots simples</b>'+md(o.simple)+'</div></div>';
  h+='<div class="row" style="margin-top:12px"><label class="muted small" for="gans">Ta réponse'+(o.unit?' ('+esc(o.unit)+')':'')+'</label><input class="inp" id="gans" autocomplete="off" spellcheck="false" style="flex:1;min-width:140px" placeholder="'+esc(o.ph||'ex : 12,5')+'"><button type="button" class="btn pri" data-act="gcheck">'+ico('check')+'Vérifier</button><button type="button" class="btn" data-act="gsol">'+ico('eye')+'Correction</button></div><div id="gres" aria-live="polite"></div></article>';
  box.innerHTML=h;var inp=$('#gans');if(inp){inp.onkeydown=function(ev){if(ev.key==='Enter'){ev.preventDefault();genCheck();}};}}
function genOk(o,ans){return REV.gen.tools.check(o,ans);}
function genCheck(){var o=GS.cur,ans=$('#gans').value;if(!ans.trim()){toast('Écris d’abord ta réponse');return;}var good=genOk(o,ans);
  if(!GS.state){S.gen.n++;if(good)S.gen.ok++;var b=S.gen.by[o.g.id]||(S.gen.by[o.g.id]={n:0,ok:0});b.n++;if(good)b.ok++;save();GS.state=good?'ok':'ko';if(good){var el=$('[data-act=gcheck]');var c=centerOf(el);confetti(c[0],c[1],30);addXP(4,el);}}
  $('#gres').innerHTML='<div class="reveal '+(good?'sol':'hint')+'"><div class="rh">'+(good?ico('check','sm')+'Exact !':ico('x','sm')+'Pas encore : vérifie ton calcul ou ouvre la correction')+'</div>'+(good?'<div class="rt">'+md(o.sol)+'</div>':'')+'</div>';}
function genSol(){var o=GS.cur;if(!GS.state){S.gen.n++;var b=S.gen.by[o.g.id]||(S.gen.by[o.g.id]={n:0,ok:0});b.n++;save();GS.state='vu';}
  $('#gres').innerHTML='<div class="reveal sol"><div class="rh">'+ico('check','sm')+'Correction pas à pas</div><div class="rt">'+md(o.sol)+'</div></div>';}
/* ---------- U2 : vocabulaire avec prononciation ---------- */
function vVocab(e,th){var L=REV.vocab||[];var ths=epThemes(e.id).filter(function(t){return L.some(function(v){return v[0]===t.id})});th=th||'all';
  var list=L.filter(function(v){return th==='all'||v[0]===th});
  var h='<a class="btn sm ghost" href="#ep/'+e.id+'" style="margin-bottom:12px">'+ico('back','sm')+esc(e.short+' — '+e.name)+'</a><div class="eyebrow" style="--tc:'+e.color+'">🔊 Prononciation</div><h1>Lexique anglais ↔ français</h1><p class="lead">'+L.length+' mots et expressions techniques. Clique sur 🔊 pour entendre la prononciation (voix anglaise de ton système, hors connexion).</p>';
  if(!canSpeak())h+='<div class="call warn"><p>La synthèse vocale n’est pas disponible sur ce navigateur : le lexique reste consultable.</p></div>';
  else if(!enVoice())h+='<div class="call warn"><p>Aucune voix anglaise trouvée : la lecture utilisera la voix par défaut. Sous Windows : Paramètres → Heure et langue → Voix → ajouter une voix anglaise.</p></div>';
  h+='<div class="card row" style="margin:18px 0"><select class="inp" id="vth" aria-label="Thème du lexique"><option value="all">Tous les thèmes ('+L.length+')</option>'+ths.map(function(t){return '<option value="'+t.id+'"'+(t.id===th?' selected':'')+'>'+esc(t.name)+'</option>'}).join('')+'</select><input class="inp" id="vq" placeholder="Filtrer…" aria-label="Filtrer le lexique" style="flex:1;min-width:120px"><a class="btn pri" href="#flash" data-act="vflash" data-th="'+(th==='all'?'ep:'+e.id:th)+'">'+ico('cards')+'Réviser en flashcards</a></div>';
  h+='<div class="tw"><table class="vocab"><thead><tr><th>Anglais</th><th>Français</th><th>Exemple</th><th><span class="sr-only">Écouter</span></th></tr></thead><tbody>'+list.map(function(v){return '<tr data-v="'+esc((v[1]+' '+v[2]).toLowerCase())+'"><td><b lang="en">'+esc(v[1])+'</b></td><td>'+esc(v[2])+'</td><td class="muted small" lang="en">'+esc(v[3]||'')+'</td><td>'+sayBtn(v[1]+(v[3]?'. '+v[3]:''),'')+'</td></tr>'}).join('')+'</tbody></table></div>';
  setView(h,'Lexique anglais');
  $('#vth').onchange=function(){location.hash='#ep/'+e.id+'/vocab/'+this.value;};
  $('#vq').oninput=function(){var q=this.value.toLowerCase().trim();$$('.vocab tbody tr').forEach(function(r){r.hidden=q&&r.getAttribute('data-v').indexOf(q)<0;});};}
/* ---------- grilles d'auto-évaluation (oraux E5/E6, oral de maths) ---------- */
var GRX=null;
function grCtx(key){
  if(key==='moral'){var M=REV.moral||{};S.moral=Object.assign({evals:[],cur:{},chk:{}},S.moral||{});
    return {key:'moral',st:S.moral,grid:(M.grid||[]).map(function(g){return [g[0],g[1],g[2],null,g[3]]}),levels:(M.levels||[]).map(function(l){return l[0]+' · '+l[1]}),pts:(M.levels||[]).map(function(l){return l[2]}),
      title:'Grille d’auto-évaluation de l’oral de maths',lead:'Après chaque sujet travaillé (idéalement présenté à voix haute), place-toi honnêtement sur chacune des 5 compétences. '+(M.note||''),checklist:M.checklist||[]};}
  S.oral=Object.assign({evals:[],cur:{}},S.oral||{});
  return {key:'oral',st:S.oral,grid:(REV.oral&&REV.oral.grid)||[],levels:['Insuffisant','Fragile','Satisfaisant','Très bien'],pts:null,
    title:'Grille d’auto-évaluation de l’oral',lead:'Après chaque répétition (idéalement filmée ou devant quelqu’un), note-toi honnêtement sur chaque critère. La note sur 20 est indicative : elle sert à voir tes progrès d’une répétition à l’autre.',checklist:[]};}
function grTotal(G,cur,pts){if(!Object.keys(cur).length)return null;var t=0,m=0;
  G.forEach(function(g,i){if(pts){m+=g[1];if(cur[i]!=null)t+=pts[cur[i]];}else{m+=g[1];if(cur[i]!=null)t+=g[1]*cur[i]/3;}});
  return Math.round(20*t/m*10)/10;}
function chkHtml(X){if(!X.checklist.length)return '';var c=X.st.chk||(X.st.chk={}),n=X.checklist.filter(function(_,i){return c[i]}).length;
  return '<h2 id="chk">Avant de conclure : 10 contrôles</h2><div class="card chklist"><p class="muted small" style="margin:0 0 10px">À passer en revue pendant les 5 dernières minutes de préparation. <b id="chkn">'+n+'/'+X.checklist.length+'</b></p>'+X.checklist.map(function(t,i){return '<label class="chki'+(c[i]?' on':'')+'"><input type="checkbox" data-act="chki" data-k="'+X.key+'" data-i="'+i+'"'+(c[i]?' checked':'')+'><span class="box">'+ico('check')+'</span><span class="rt">'+inl(t)+'</span></label>'}).join('')+'<div class="row" style="margin-top:10px"><span class="sp"></span><button type="button" class="btn sm ghost" data-act="chkclear" data-k="'+X.key+'">'+ico('reset','sm')+'Tout décocher</button></div></div>';}
function vGrille(e,key){var X=GRX=grCtx(key),G=X.grid,cur=X.st.cur;
  var h='<a class="btn sm ghost" href="#ep/'+e.id+'" style="margin-bottom:12px">'+ico('back','sm')+esc(e.short+' — '+e.name)+'</a><div class="eyebrow" style="--tc:'+e.color+'">'+ico('check','sm')+'Auto-évaluation</div><h1>'+esc(X.title)+'</h1><p class="lead">'+esc(X.lead)+'</p>';
  h+='<form id="grform">';G.forEach(function(g,i){h+='<fieldset class="card grc"><legend><b>'+esc(g[0])+'</b> <span class="muted small">('+g[1]+' pts)</span></legend><p class="muted small" style="margin:2px 0 8px">'+esc(g[2])+'</p><div class="seg">'+X.levels.map(function(l,k){return '<label class="'+(cur[i]===k?'on':'')+'"><input type="radio" name="g'+i+'" value="'+k+'"'+(cur[i]===k?' checked':'')+'> '+esc(l)+(X.pts?' <span class="muted">('+X.pts[k]+' pt'+(X.pts[k]>1?'s':'')+')</span>':'')+'</label>'}).join('')+'</div>'+
    (g[3]?'<details class="muted small" style="margin-top:6px"><summary>Ce que le jury attend</summary><div class="rt">'+md(g[3])+'</div></details>':'')+
    (g[4]?'<details class="muted small" style="margin-top:6px"><summary>Ce que veut dire chaque niveau</summary><ul class="lvls">'+g[4].map(function(d,k){return '<li><b>'+esc(X.levels[k])+'</b> : '+esc(d)+'</li>'}).join('')+'</ul></details>':'')+'</fieldset>';});
  var tot=grTotal(G,cur,X.pts);
  h+='</form><div class="card row grbar"><b style="font-size:20px" id="grtot">'+(tot==null?'— / 20':tot.toFixed(1).replace('.',',')+' / 20')+'</b><span class="muted small" id="grn">'+Object.keys(cur).length+'/'+G.length+' critères notés</span><span class="sp"></span><button type="button" class="btn" data-act="grclear">'+ico('reset','sm')+'Effacer</button><button type="button" class="btn pri" data-act="grsave">'+ico('check')+'Enregistrer</button></div>';
  if(X.st.evals.length)h+='<h2>Historique</h2><div class="card">'+X.st.evals.slice(-12).reverse().map(function(x){return '<div class="statrow"><span class="muted small">'+new Date(x.d).toLocaleString('fr-FR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+(x.s?' · sujet n° '+x.s:'')+'</span>'+bar(x.t/20,x.t>=14?'#4cc56f':x.t>=10?'#f0a92c':'#e5534b')+'<b style="text-align:right">'+x.t.toFixed(1).replace('.',',')+'/20</b></div>'}).join('')+'</div>';
  h+=chkHtml(X);
  setView(h,'Grille d’auto-évaluation');
  $('#grform').onchange=function(ev){var m=ev.target.name.match(/^g(\d+)$/);if(!m)return;cur[+m[1]]=+ev.target.value;save();$$('label',ev.target.closest('.seg')).forEach(function(l){l.classList.toggle('on',l.querySelector('input').checked)});var t2=grTotal(G,cur,X.pts);$('#grtot').textContent=t2==null?'— / 20':t2.toFixed(1).replace('.',',')+' / 20';$('#grn').textContent=Object.keys(cur).length+'/'+G.length+' critères notés';};}
function grSave(b){var X=GRX;if(!X)return;var t=grTotal(X.grid,X.st.cur,X.pts);if(t==null||Object.keys(X.st.cur).length<X.grid.length){toast('Note tous les critères avant d’enregistrer');return;}
  X.st.evals.push({d:Date.now(),t:t,c:Object.assign({},X.st.cur),s:X.key==='moral'&&MS&&MS.cur?MS.cur.seed:undefined});if(X.st.evals.length>40)X.st.evals=X.st.evals.slice(-40);addXP(15,b);save();toast('Enregistré : '+t.toFixed(1).replace('.',',')+' / 20');route();}
/* ---------- chronos d'entraînement (oraux, oral de maths, CGE) ---------- */
var CH={run:false,t0:0,acc:0,phase:0,fired:{},raf:null,key:null};
var CHX={oral:{src:function(){return (REV.oral&&REV.oral.presets)||[]},title:'Chrono d’entraînement oral',eye:'Répétition chronométrée',lead:'Lance le chrono et parle comme devant le jury. Des repères s’affichent (et sonnent doucement) pour te dire où tu devrais en être.'},
  moral:{src:function(){return (REV.moral&&REV.moral.presets)||[]},title:'Simulation de l’oral de maths',eye:'Conditions réelles',lead:'Tire un sujet, lance le chrono et travaille comme le jour J : 1 h de préparation avec des repères, puis l’exposé et l’entretien. Tu peux régler leurs durées, car elles changent d’un centre à l’autre.',link:['#ep/u3/sujet','dice','Tirer un sujet d’oral']},
  phys:{src:function(){return (REV.physE4&&REV.physE4.presets)||[]},title:'Chrono de l’épreuve E4',eye:'Physique 1 h 30',lead:'L’E4 dure 6 h : la partie physique est conseillée en 1 h 30 et notée sur 30 points, le domaine professionnel en 4 h 30 sur 70 points. Entraîne-toi à tenir ce rythme.',link:['#phys/gen','dice','Exercices de physique à volonté']},
  cge:{src:function(){return (REV.cge&&REV.cge.presets)||[]},title:'Chrono de l’épreuve de CGE',eye:'Épreuve écrite',lead:'Le chrono enchaîne les étapes de l’épreuve et sonne à chaque changement d’étape.'}};
function chState(){var k=CH.key||'oral';S.chr=S.chr||{};var st=S.chr[k]||(S.chr[k]={preset:0,mins:{}});
  if(k==='oral'&&S.oral&&S.oral.preset!=null&&st.preset===0&&!st.mig){st.preset=S.oral.preset;st.mig=1;}return st;}
function chPresets(){return CHX[CH.key||'oral'].src();}
function chMarks(ph){var d=ph.min;if(ph.at)return ph.at.map(function(m){var t=m[0]<0?d+m[0]:m[0];return [t/d,m[1]]}).filter(function(m){return m[0]>0&&m[0]<1});return ph.marks||[];}
function chCur(){var P=chPresets(),st=chState(),pi=Math.min(st.preset||0,P.length-1),p=P[pi];if(!p)return null;
  if(p.custom){S.oral=Object.assign({custom:[10,20]},S.oral||{});return {name:p.name,phases:[{name:'Présentation',min:Math.max(1,+S.oral.custom[0]||10),marks:p.phases[0].marks},{name:'Entretien avec le jury',min:+S.oral.custom[1]||0,marks:[]}].filter(function(x){return x.min>0})};}
  return {name:p.name,note:p.note,auto:p.auto,phases:p.phases.map(function(ph,i){var m=ph.adj&&st.mins[pi+':'+i]!=null?st.mins[pi+':'+i]:ph.min;var o=Object.assign({},ph,{min:m,i:i});o.marks=chMarks(o);return o;}).filter(function(x){return x.min>0})};}
function vChrono(e,key){key=key||'oral';if(CH.key!==key){CH.run=false;CH.acc=0;CH.phase=0;CH.fired={};}CH.key=key;var C=CHX[key],P=chPresets(),st=chState(),pi=Math.min(st.preset||0,P.length-1),raw=P[pi],p=chCur();
  var h='<a class="btn sm ghost" href="'+(e.back||'#ep/'+e.id)+'" style="margin-bottom:12px">'+ico('back','sm')+esc(e.short+' — '+e.name)+'</a><div class="eyebrow" style="--tc:'+e.color+'">'+ico('clock','sm')+esc(C.eye)+'</div><h1>'+esc(C.title)+'</h1><p class="lead">'+esc(C.lead)+'</p>';
  var adj='';if(raw&&raw.custom){S.oral=Object.assign({custom:[10,20]},S.oral||{});adj='<label class="muted small">Présentation <input class="inp" data-chm="c0" type="number" min="1" max="60" value="'+S.oral.custom[0]+'" style="width:70px"> min</label><label class="muted small">Entretien <input class="inp" data-chm="c1" type="number" min="0" max="60" value="'+S.oral.custom[1]+'" style="width:70px"> min</label>';}
  else if(raw)raw.phases.forEach(function(ph,i){if(ph.adj){var v=st.mins[pi+':'+i]!=null?st.mins[pi+':'+i]:ph.min;adj+='<label class="muted small">'+esc(ph.name)+' <input class="inp" data-chm="'+pi+':'+i+'" type="number" min="0" max="'+(ph.max||120)+'" value="'+v+'" style="width:70px"> min</label>';}});
  h+='<div class="card row" style="margin:18px 0"><select class="inp" id="chp" aria-label="Format">'+P.map(function(x,i){return '<option value="'+i+'"'+(i===pi?' selected':'')+'>'+esc(x.name)+'</option>'}).join('')+'</select>'+adj+'<span class="sp"></span>'+toggle('chsnd','',!(S.oral&&S.oral.snd===false),'Signal sonore')+'</div>';
  h+='<div class="chrono card"><div class="ch-phase" id="chph"></div><div class="ch-time" id="cht" role="timer" aria-live="off">00:00</div><div class="ch-left muted" id="chl"></div><div class="ch-track" id="chtr" aria-hidden="true"></div><div class="ch-mark" id="chm" aria-live="assertive"></div><div class="row" style="justify-content:center;margin-top:14px"><button type="button" class="btn pri big" data-act="chgo"></button><button type="button" class="btn" data-act="chnext">Phase suivante'+ico('arrow','sm')+'</button><button type="button" class="btn ghost" data-act="chreset">'+ico('reset','sm')+'Remise à zéro</button></div></div>';
  if(C.link)h+='<div class="row" style="margin-top:12px"><a class="btn" href="'+C.link[0]+'">'+ico(C.link[1])+esc(C.link[2])+'</a></div>';
  h+='<h2>Repères de ce format</h2><div class="card rt">'+(p?p.phases.map(function(ph){return '<h4>'+esc(ph.name)+' — '+ph.min+' min</h4>'+(ph.marks&&ph.marks.length?'<ul>'+ph.marks.map(function(m){return '<li><b>'+chFmt(Math.round(ph.min*60*m[0]))+'</b> · '+esc(m[1])+'</li>'}).join('')+'</ul>':'<p class="muted">Pas de repère : écoute la question, prends 2 secondes, réponds en 3 temps (réponse, justification, exemple).</p>')}).join(''):'')+(p&&p.note?'<p class="muted small">'+esc(p.note)+'</p>':'')+'</div>';
  setView(h,C.title);
  $('#chp').onchange=function(){st.preset=+this.value;if(key==='oral'&&S.oral)S.oral.preset=st.preset;save();chReset();vChrono(e,key);};
  $$('[data-chm]',V).forEach(function(el){el.onchange=function(){var k=el.getAttribute('data-chm'),v=Math.max(0,Math.min(+el.max||120,Math.round(+el.value||0)));if(k==='c0'||k==='c1'){S.oral.custom[k==='c0'?0:1]=k==='c0'?Math.max(1,v):v;}else st.mins[k]=v;save();chReset();vChrono(e,key);};});
  chPaint();}
function chFmt(s){s=Math.max(0,Math.round(s));var hh=Math.floor(s/3600),mm=Math.floor(s%3600/60),ss=s%60;return (hh?hh+':'+String(mm).padStart(2,'0'):String(mm).padStart(2,'0'))+':'+String(ss).padStart(2,'0');}
function chElapsed(){return CH.acc+(CH.run?(Date.now()-CH.t0)/1000:0);}
function chBeep(){if(S.oral&&S.oral.snd===false)return;try{var A=window.AudioContext||window.webkitAudioContext;if(!A)return;var c=chBeep.c||(chBeep.c=new A()),o=c.createOscillator(),g=c.createGain();o.frequency.value=880;g.gain.value=0.0001;o.connect(g);g.connect(c.destination);var n=c.currentTime;g.gain.exponentialRampToValueAtTime(0.18,n+0.02);g.gain.exponentialRampToValueAtTime(0.0001,n+0.35);o.start(n);o.stop(n+0.4);}catch(e){}}
function chPaint(){var p=chCur();var tEl=$('#cht');if(!tEl){clearTimeout(CH.raf);CH.raf=null;return;}if(!p||!p.phases.length)return;
  var ph=p.phases[CH.phase]||p.phases[p.phases.length-1],dur=ph.min*60,el=chElapsed(),left=dur-el;
  if(p.auto&&CH.run&&left<=0&&CH.phase<p.phases.length-1){CH.fired[CH.phase+':end']=1;CH.phase++;CH.acc=-left;CH.t0=Date.now();$('#chm').textContent='Étape suivante : '+p.phases[CH.phase].name;chBeep();setTimeout(chBeep,300);setTimeout(chBeep,600);return chPaint();}
  tEl.textContent=chFmt(el);tEl.classList.toggle('over',left<0);$('#chph').textContent='Phase '+(CH.phase+1)+'/'+p.phases.length+' · '+ph.name;
  $('#chl').textContent=left>=0?'reste '+chFmt(left)+' sur '+ph.min+' min':'dépassement de '+chFmt(-left)+' — conclus !';
  var tr=$('#chtr');tr.innerHTML='<i style="--p:'+Math.min(1,el/Math.max(1,dur)).toFixed(4)+'"></i>'+(ph.marks||[]).map(function(m){return '<b style="left:'+(m[0]*100).toFixed(2)+'%" title="'+esc(m[1])+'"></b>'}).join('');
  (ph.marks||[]).forEach(function(m,k){var key=CH.phase+':'+k;if(!CH.fired[key]&&el>=dur*m[0]&&CH.run){CH.fired[key]=1;$('#chm').textContent=chFmt(dur*m[0])+' · '+m[1];chBeep();}});
  var endKey=CH.phase+':end';if(!CH.fired[endKey]&&left<=0&&CH.run){CH.fired[endKey]=1;$('#chm').textContent='Temps écoulé pour « '+ph.name+' »';chBeep();setTimeout(chBeep,450);}
  var go=$('[data-act=chgo]');if(go)go.innerHTML=CH.run?ico('pause')+'Pause':ico('play')+(el>0?'Reprendre':'Démarrer');
  if(CH.run){clearTimeout(CH.raf);CH.raf=setTimeout(chPaint,250);}}
function chToggle(){if(CH.run){CH.acc=chElapsed();CH.run=false;}else{CH.t0=Date.now();CH.run=true;}chPaint();}
function chReset(){CH.run=false;CH.acc=0;CH.phase=0;CH.fired={};var m=$('#chm');if(m)m.textContent='';chPaint();}
function chNext(){var p=chCur();if(!p)return;if(CH.phase<p.phases.length-1){CH.phase++;CH.acc=0;CH.t0=Date.now();var m=$('#chm');if(m)m.textContent='';}chPaint();}
/* ---------- U3 : sujets d'oral générés, correction en 7 étapes ---------- */
var MS=null;
function vSujet(e,seed){S.msujet=Object.assign({n:0,ok:0},S.msujet||{});
  var sd=+seed;if(!MS||!MS.cur||(sd&&MS.cur.seed!==sd)){MS={cur:REV.msujet.make(sd||Math.floor(Math.random()*9e8)+1),shown:0,chosen:null,done:false};}
  var o=MS.cur;
  var h='<a class="btn sm ghost" href="#ep/'+e.id+'" style="margin-bottom:12px">'+ico('back','sm')+esc(e.short+' — '+e.name)+'</a><div class="eyebrow" style="--tc:'+e.color+'">'+ico('dice','sm')+'Oral de maths</div><h1>Sujet d’oral</h1><p class="lead">Un sujet inventé qui mélange deux thèmes et se termine par une décision. Prépare-le comme le jour J (au brouillon, sans regarder la correction), choisis ta décision, puis révèle la correction étape par étape.</p>';
  h+='<div class="card row" style="margin:18px 0"><span class="chip th">'+esc(o.themes[0])+'</span><span class="chip th">'+esc(o.themes[1])+'</span><span class="sp"></span><span class="muted small">'+S.msujet.ok+' bonne(s) décision(s) sur '+S.msujet.n+'</span><a class="btn" href="#ep/u3/simu">'+ico('clock')+'Chrono 1 h</a><button type="button" class="btn pri" data-act="msnew">'+ico('dice')+'Nouveau sujet</button></div>';
  h+='<article class="ex" style="--tc:'+e.color+';--tc2:'+e.color+'"><div class="eh"><span class="chip th">Sujet</span><span class="id">n° '+o.seed+'</span></div><div class="q rt"><p>'+inl(o.intro)+'</p>'+o.parts.map(function(p,i){return '<h4>Partie '+'AB'[i]+' — '+esc(p.theme)+'</h4>'+md(p.text)}).join('')+'<h4>Décision</h4><p>'+inl(o.question)+'</p></div>';
  h+='<div class="simplebox"><span class="si">'+ico('chat','sm')+'</span><div class="rt"><b class="h">Ce qu’on te demande en mots simples</b>'+md(o.simple)+'</div></div>';
  h+='<div class="msopts" role="radiogroup" aria-label="Décision">'+o.options.map(function(x,i){var cls=MS.done?(x.ok?' good':(MS.chosen===i?' wrong':'')):(MS.chosen===i?' sel':'');return '<label class="opt'+cls+'"><input type="radio" name="msopt" value="'+i+'"'+(MS.chosen===i?' checked':'')+(MS.done?' disabled':'')+'><span class="k">'+'ABCD'[i]+'</span><span>'+esc(x.label)+'</span></label>'}).join('')+'</div>';
  h+='<div class="row" style="margin-top:12px"><button type="button" class="btn pri" data-act="mscheck"'+(MS.done?' disabled':'')+'>'+ico('check')+'Valider ma décision</button><span class="sp"></span><button type="button" class="btn" data-act="msstep">'+ico('eye')+(MS.shown<7?'Révéler l’étape '+(MS.shown+1)+' / 7':'Correction complète')+'</button><button type="button" class="btn ghost" data-act="msall">Tout révéler</button></div><div id="msres" aria-live="polite">'+msRes()+'</div>';
  h+='<div id="mssteps">'+msSteps()+'</div></article>';
  h+=chkHtml(grCtx('moral'));
  h+='<div class="row" style="margin-top:14px"><a class="btn" href="#ep/u3/grille">'+ico('check')+'M’auto-évaluer sur ce sujet</a><a class="btn ghost" href="#t/m-oral">'+ico('book')+'Revoir la méthode</a></div>';
  setView(h,'Sujet d’oral n° '+o.seed);
  if(!seed||+seed!==o.seed)try{history.replaceState(null,'','#ep/u3/sujet/'+o.seed);}catch(err){}
  $$('input[name=msopt]',V).forEach(function(r){r.onchange=function(){MS.chosen=+r.value;$$('.msopts .opt',V).forEach(function(l,k){l.classList.toggle('sel',k===MS.chosen)});};});}
function msRes(){if(!MS.done)return '';var good=MS.cur.options[MS.chosen]&&MS.cur.options[MS.chosen].ok;
  return '<div class="reveal '+(good?'sol':'hint')+'"><div class="rh">'+(good?ico('check','sm')+'Bonne décision : tous les critères sont respectés':ico('x','sm')+'Ce n’est pas la bonne décision : la bonne est en vert. Révèle la correction pour voir quel critère t’a échappé.')+'</div></div>';}
function msSteps(){var o=MS.cur,h='';for(var i=0;i<MS.shown;i++)h+='<div class="msstep"><div class="msn">'+(i+1)+'</div><div class="rt" style="flex:1;min-width:0"><b class="h">'+esc(o.stepNames[i])+'</b>'+md(o.steps[i])+'</div></div>';
  if(MS.shown>=7)h+='<div class="simplebox"><span class="si">'+ico('chat','sm')+'</span><div class="rt"><b class="h">Présentation orale possible</b><p>« '+inl(o.oral)+' »</p></div></div>';return h;}
function msPaint(){var s=$('#mssteps');if(s)s.innerHTML=msSteps();var b=$('[data-act=msstep]');if(b)b.innerHTML=ico('eye')+(MS.shown<7?'Révéler l’étape '+(MS.shown+1)+' / 7':'Correction complète');}

/* ---------- Mes épreuves : planning personnel (fait partie de la progression : sur l'appareil, et dans le compte si l'élève en a un) ---------- */
var MEP=[['e4','E4 — Domaine professionnel (écrit)','#blancs','paper'],['phys','E4 — Physique appliquée','#t/phys','flask'],['u3','U3 — Mathématiques','#ep/u3','chart'],['u3o','U3 — Oral de maths','#ep/u3/sujet','chat'],['u2','U2 — Anglais','#ep/u2','chat'],['cge','CGE — Culture générale et expression','#ep/cge','pen'],['e5','E5 — Oral (exploitation et maintenance)','#ep/oral','trophy'],['e6','E6 — Projet','#ep/oral','trophy'],['autre','Autre épreuve','#home','clip']];
var meTimer=null;
function mepKind(k){return MEP.filter(function(x){return x[0]===k})[0]||MEP[MEP.length-1];}
function mepList(){S.mesep=Array.isArray(S.mesep)?S.mesep:[];return S.mesep.slice().sort(function(a,b){return mepTime(a)-mepTime(b)});}
function mepTime(x){var d=String(x.d||'').split('-'),h=String(x.h||'08:00').split(':');return new Date(+d[0],(+d[1]||1)-1,+d[2]||1,+h[0]||0,+h[1]||0,0).getTime();}
function mepNext(){var now=Date.now();return mepList().filter(function(x){return mepTime(x)>now})[0]||null;}
function mepLeft(ms){if(ms<=0)return 'maintenant';var m=Math.floor(ms/60000),j=Math.floor(m/1440),h=Math.floor(m%1440/60),mi=m%60;return 'dans '+(j?j+' j ':'')+(j||h?h+' h ':'')+(j?'':mi+' min');}
function mepWhen(x){var t=new Date(mepTime(x));return fmtDay(t)+' à '+String(t.getHours()).padStart(2,'0')+' h '+String(t.getMinutes()).padStart(2,'0');}
function mepBanner(){var n=mepNext();if(!n)return (S.mesep&&S.mesep.length)?'':'<a class="card row mepban rv" href="#mesepreuves">'+gico('clock','#f0a92c','#d97706',40)+'<div style="flex:1;min-width:0"><b>Mes épreuves</b><div class="muted small">Note la date, l’heure et la salle de tes épreuves : compte à rebours et révision ciblée.</div></div>'+ico('arrow')+'</a>';var K=mepKind(n.k);return '<a class="card row mepban rv" href="#mesepreuves">'+gico(K[3],'#f0a92c','#d97706',40)+'<div style="flex:1;min-width:0"><div class="muted small">Prochaine épreuve</div><b>'+esc(n.l||K[1])+'</b><div class="muted small">'+esc(mepWhen(n))+(n.s?' · salle '+esc(n.s):'')+' · '+esc(mepLeft(mepTime(n)-Date.now()))+'</div></div>'+ico('arrow')+'</a>';}
function vMesEp(){var L=mepList(),n=mepNext(),now=Date.now();
  var h='<div class="eyebrow">'+ico('clock','sm')+'Mon planning</div><h1>Mes épreuves</h1><p class="lead">Saisis tes épreuves (BTS ou examen blanc) avec la date, l’heure et la salle. Le compte à rebours te montre la prochaine, et un lien t’emmène directement à la bonne partie de l’appli pour réviser.</p><p class="muted small">'+ico('alert','sm')+' Sans compte, ces informations restent <b>uniquement sur cet appareil</b>. Avec un compte, elles te suivent sur tes appareils, comme ta progression. Personne d’autre ne les voit.</p>';
  if(n){var K=mepKind(n.k);h+='<section class="hero rv mephero"><div><div class="eyebrow" style="--tc:#f9a8d4">'+ico('flame','sm')+'Prochaine épreuve</div><h2 style="margin:4px 0">'+esc(n.l||K[1])+'</h2><p class="lead" style="margin:0 0 6px">'+esc(mepWhen(n))+(n.s?' · salle <b>'+esc(n.s)+'</b>':'')+'</p><div class="cd" id="mecd"></div><div class="row"><a class="btn pri big" href="'+K[2]+'">'+ico(K[3])+'Réviser cette épreuve</a></div></div></section>';}
  h+='<h2>Ajouter une épreuve</h2><form class="card mepform" id="mepform"><label>Épreuve<select class="inp" id="mek">'+MEP.map(function(x){return '<option value="'+x[0]+'">'+esc(x[1])+'</option>'}).join('')+'</select></label><label>Date<input class="inp" id="med" type="date" required></label><label>Heure<input class="inp" id="meh" type="time" value="08:00" required></label><label>Salle<input class="inp" id="mes" maxlength="30" placeholder="ex : B12" autocomplete="off"></label><label class="mewide">Intitulé (facultatif)<input class="inp" id="mel" maxlength="60" placeholder="ex : Maths — sujet 2" autocomplete="off"></label><button class="btn pri" type="submit">'+ico('check')+'Ajouter</button></form>';
  h+='<h2>Mes épreuves</h2>'+(L.length?'<div class="card meplist">'+L.map(function(x){var K=mepKind(x.k),t=mepTime(x),past=t<now;return '<div class="meprow'+(past?' past':'')+(n&&x.id===n.id?' next':'')+'">'+gico(K[3],'#3d8be0','#2563eb',34)+'<div style="flex:1;min-width:0"><b>'+esc(x.l||K[1])+'</b><div class="muted small">'+esc(mepWhen(x))+(x.s?' · salle '+esc(x.s):'')+' · '+(past?'passée':esc(mepLeft(t-now)))+'</div></div><a class="btn sm" href="'+K[2]+'">'+ico(K[3],'sm')+'Réviser</a><button type="button" class="btn sm ghost" data-act="medel" data-id="'+esc(String(x.id))+'" aria-label="Supprimer '+esc(x.l||K[1])+'">'+ico('x','sm')+'</button></div>'}).join('')+'</div>':'<div class="card muted">Aucune épreuve pour l’instant : ajoute la première ci-dessus.</div>');
  setView(h,'Mes épreuves');
  $('#mepform').onsubmit=function(ev){ev.preventDefault();var d=$('#med').value,hh=$('#meh').value;if(!d||!hh){toast('Indique la date et l’heure');return;}
    S.mesep=Array.isArray(S.mesep)?S.mesep:[];S.mesep.push({id:Date.now(),k:$('#mek').value,d:d,h:hh,s:$('#mes').value.trim().slice(0,30),l:$('#mel').value.trim().slice(0,60)});save();toast('Épreuve ajoutée');vMesEp();};
  function tk(){var el=$('#mecd'),nx=mepNext();if(!el||!nx)return;var ms=Math.max(0,mepTime(nx)-Date.now()),s=Math.floor(ms/1000);
    el.innerHTML=[[Math.floor(s/86400),'jours'],[Math.floor(s%86400/3600),'heures'],[Math.floor(s%3600/60),'min'],[s%60,'sec']].map(function(p){return '<div><b>'+p[0]+'</b><span>'+p[1]+'</span></div>'}).join('');}
  tk();clearInterval(meTimer);meTimer=setInterval(function(){if($('#mecd'))tk();else clearInterval(meTimer);},1000);}

/* ================= COMPTE FACULTATIF ET SYNCHRONISATION ================= */
var SYNC_TXT={off:'',out:'Non connecté',syncing:'Synchronisation…',ok:'Synchronisé',offline:'Hors ligne',error:'Erreur de synchro'};
function readLab(){try{return JSON.parse(localStorage.getItem('btsE4lab.v1')||'{}')||{};}catch(e){return {};}}
function writeLab(o){try{var s=JSON.stringify(o||{});if(s!==localStorage.getItem('btsE4lab.v1')){localStorage.setItem('btsE4lab.v1',s);if(window.LAB)toast('Labos mis à jour : ils seront à jour au prochain démarrage');}}catch(e){}}
// compte affiché : logo du fournisseur (SVG intégré), e-mail ou pseudo GitHub, heure de la dernière synchro
function provName(p){return p==='github'?'GitHub':p==='google'?'Google':'';}
function provLogo(p){return window.Welcome&&Welcome.LOGO[p]?Welcome.LOGO[p]:ico('sync','sm');}
function acctLabel(u){return u?(u.email||(u.name?'@'+u.name:'')||'Compte connecté'):'';}
function syncWhen(ms){if(!ms)return 'jamais';var d=new Date(ms),n=new Date(),hm=d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
  return d.toDateString()===n.toDateString()?'à '+hm:'le '+d.toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit'})+' à '+hm;}
function syncLine(st){var Y=window.SYNC||{},t=SYNC_TXT[st]||'';return st==='ok'&&Y.last?t+' '+syncWhen(Y.last):t;}
function syncPaint(st){var t=SYNC_TXT[st]||'',Y=window.SYNC||{},u=Y.user;
  var full=u?'Compte '+provName(u.provider)+' : '+acctLabel(u)+' · '+syncLine(st):'Compte : '+t;
  ['tbSync','sideSync'].forEach(function(id){var el=document.getElementById(id);if(!el)return;el.hidden=!t;el.setAttribute('aria-label',full);el.title=full;
    if(id==='tbSync'){el.className=(u?'syncav':'syncdot')+' s-'+st;el.innerHTML=u?provLogo(u.provider)+'<i aria-hidden="true"></i>':'';}
    else{el.className='syncchip'+(u?' acct':'')+' s-'+st;
      el.innerHTML=u?provLogo(u.provider)+'<span class="sc-t"><b>'+esc(acctLabel(u))+'</b><small><i aria-hidden="true"></i>'+esc(syncLine(st))+'</small></span>':'<i aria-hidden="true"></i><span>'+esc(t)+'</span>';}});
  if(curRoute()==='compte'&&!document.querySelector('#acct [data-busy]'))vCompte();}
function syncAsk(st){return new Promise(function(res){var d=document.createElement('div');d.className='palette';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Fusion des progressions');
  d.innerHTML='<div class="pal-box askbox"><h2 style="margin-top:0">Deux progressions différentes</h2><p>Cet appareil et ton compte ont chacun une progression, et elles sont assez différentes : <b>'+st.onlyA+'</b> élément(s) seulement ici, <b>'+st.onlyB+'</b> seulement sur le compte, <b>'+st.conflicts+'</b> modifié(s) des deux côtés.</p><p class="muted small">Quel que soit ton choix, une copie des deux est gardée sur cet appareil (Sauvegarde → Exporter).</p><div class="askopts"><button type="button" class="btn pri" data-c="merge">Tout réunir (recommandé)</button><button type="button" class="btn" data-c="local">Garder cet appareil</button><button type="button" class="btn" data-c="remote">Garder le compte</button><button type="button" class="btn ghost" data-c="cancel">Annuler la connexion</button></div><p class="muted small">« Tout réunir » garde, pour chaque exercice, carte ou réglage, la version la plus récente : rien n’est perdu.</p></div>';
  document.body.appendChild(d);d.hidden=false;var f=d.querySelector('[data-c=merge]');if(f)f.focus();
  d.addEventListener('click',function(ev){var b=ev.target.closest('[data-c]');if(!b)return;var c=b.getAttribute('data-c');d.remove();res(c);});
  d.addEventListener('keydown',function(ev){if(ev.key==='Escape'){ev.stopPropagation();d.remove();res('cancel');}});});}
var WAITBOX=null;
function syncWait(on){if(WAITBOX){WAITBOX.remove();WAITBOX=null;}if(!on)return;var d=document.createElement('div');d.className='palette';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Connexion en cours');
  d.innerHTML='<div class="pal-box askbox"><h2 style="margin-top:0">Connexion en cours</h2><p>Termine la connexion dans la fenêtre qui vient de s’ouvrir : cette page se mettra à jour toute seule.</p><p class="muted small">Si la connexion se termine dans Safari au lieu de l’appli : sur iPhone, Safari et l’appli de l’écran d’accueil ne partagent pas leurs données. Recommence alors depuis cette page, ou utilise ton compte dans Safari (l’appli de l’écran d’accueil restera sans compte).</p><div class="askopts"><button type="button" class="btn" data-c="close">Fermer</button></div></div>';
  d.addEventListener('click',function(ev){if(ev.target.closest('[data-c=close]'))syncWait(false);});d.addEventListener('keydown',function(ev){if(ev.key==='Escape')syncWait(false);});
  document.body.appendChild(d);d.hidden=false;WAITBOX=d;var f=d.querySelector('button');if(f)f.focus();}
var WEL=null;
function welcomeOpen(manual){if(!window.Welcome||WEL)return;var prev=document.activeElement,st={step:0};
  Welcome.markSeen(function(k,v){localStorage.setItem(k,v);});            // une seule fois par appareil, même si l'onglet est fermé en route
  var d=document.createElement('div');d.className='palette wel';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-labelledby','welT');
  function render(){var Y=window.SYNC||{};d.innerHTML='<div class="pal-box wb">'+Welcome.html(st.step,{ico:ico,configured:!!(Y.configured&&Y.redirectTo&&Y.redirectTo()),desktop:!!Y.desktop})+'</div>';
    var f=d.querySelector('[data-autofocus]')||d.querySelector('.wb-choice')||d.querySelector('button');if(f)f.focus();}
  function close(){if(!WEL)return;d.remove();WEL=null;if(manual&&curRoute()==='bienvenue')location.hash='#more';else if(prev&&prev.focus&&document.contains(prev)){try{prev.focus();}catch(e){}}}
  var deps={render:render,close:close,seen:function(){Welcome.markSeen(function(k,v){localStorage.setItem(k,v);});},
    login:function(p){SYNC.login(p).catch(function(e){toast(e.message||'Connexion impossible');});},go:function(h){location.hash=h;}};
  d.addEventListener('click',function(ev){var b=ev.target.closest('[data-w]');if(!b||!d.contains(b))return;ev.preventDefault();Welcome.act(b.getAttribute('data-w'),st,deps);});
  d.addEventListener('keydown',function(ev){if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();Welcome.act('skip',st,deps);return;}
    if(ev.key==='Tab'){var f=[].slice.call(d.querySelectorAll('button,a[href]'));if(!f.length)return;var a=f[0],z=f[f.length-1];
      if(ev.shiftKey&&document.activeElement===a){ev.preventDefault();z.focus();}else if(!ev.shiftKey&&document.activeElement===z){ev.preventDefault();a.focus();}}});
  document.body.appendChild(d);d.hidden=false;WEL=d;render();}
// première ouverture depuis la 2.x : une fois par appareil, jamais si l'appareil est déjà connecté
function checkWelcome(){if(!window.Welcome)return false;var connected=false;try{connected=!!localStorage.getItem('btsE4auth');}catch(e){}
  if(!Welcome.shouldShow(function(k){return localStorage.getItem(k);},connected))return false;welcomeOpen(false);return true;}
function syncInit(){if(!window.SYNC)return;
  SYNC.attach({get:function(){return {state:S,lab:readLab()};},
    set:function(doc){S=Object.assign(blank(),doc.state||{});fixState();try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}writeLab(doc.lab);renderNav();route();toast('Progression synchronisée');},
    flush:function(){saveNow();},toast:toast,ask:syncAsk,wait:syncWait});
  SYNC.onStatus(syncPaint);}
function vCompte(){var Y=window.SYNC||{status:'off'},h='<div class="eyebrow">'+ico('sync','sm')+'Facultatif</div><h1>Compte et synchronisation</h1><p class="lead">Sans compte, l’appli marche exactement pareil : ta progression reste sur cet appareil. Avec un compte, tu la retrouves sur ton téléphone, ton PC et l’appli Windows.</p><div id="acct">';
  if(!Y.configured){h+='<div class="card"><p>La connexion n’est pas encore activée dans cette version de l’appli.'+(location.protocol==='file:'?' Elle n’existe pas dans la version « un seul fichier ».':'')+'</p><p class="muted small">Ta progression est enregistrée sur cet appareil ; tu peux l’exporter depuis Plus → Sauvegarde.</p></div>';}
  else if(!Y.user){var can=!!Y.redirectTo();
    h+=(Y.notice?'<p class="call warn" role="status">'+esc(Y.notice)+'</p>':'')+'<div class="card"><h2 style="margin-top:0">Se connecter</h2><p class="muted">Avec un compte Google ou GitHub que tu as déjà : <b>aucun mot de passe</b> n’est créé ni stocké par l’appli.</p>'+(can?'<div class="row" style="gap:10px;flex-wrap:wrap"><button type="button" class="btn prov" data-act="login" data-p="google">'+provLogo('google')+'Continuer avec Google</button><button type="button" class="btn prov" data-act="login" data-p="github">'+provLogo('github')+'Continuer avec GitHub</button></div>':'<p class="call warn">La connexion n’est possible que depuis l’adresse officielle de l’appli ou l’appli Windows.</p>')+
      '<p class="muted small" style="margin-top:12px">'+(Y.desktop?'La connexion s’ouvre dans ton navigateur habituel, puis te ramène dans l’appli.':'Tu reviens automatiquement ici après la connexion.')+' Seuls ton identifiant de compte et ta progression sont enregistrés. <a href="#confidentialite">Tout savoir sur tes données</a>.</p></div>';}
  else{var u=Y.user,pn=provName(u.provider)||esc(u.provider||'—');
    h+='<div class="card"><div class="acct-id">'+provLogo(u.provider)+'<div><span class="muted small">Connecté avec '+pn+'</span><b>'+esc(acctLabel(u))+'</b>'+(u.provider==='github'&&u.name&&u.email?'<span class="muted small">@'+esc(u.name)+'</span>':'')+'</div></div>'+
      '<div class="row" style="gap:12px;flex-wrap:wrap;margin-top:12px"><span class="syncchip s-'+esc(Y.status)+'"><i aria-hidden="true"></i><span>'+esc(SYNC_TXT[Y.status]||'')+'</span></span><span class="muted small">Dernière synchronisation : '+esc(syncWhen(Y.last))+'</span></div>'+(Y.error?'<p class="call warn">'+esc(Y.error)+'</p>':'')+
      '<div class="row" style="gap:10px;flex-wrap:wrap;margin-top:12px"><button type="button" class="btn pri" data-act="syncnow">'+ico('sync')+'Synchroniser maintenant</button><button type="button" class="btn" data-act="acctexport">'+ico('install')+'Exporter mes données</button><button type="button" class="btn" data-act="acctswitch" data-p="'+esc(u.provider)+'">Changer de compte</button><button type="button" class="btn" data-act="logout">Se déconnecter</button></div>'+
      '<p class="muted small" style="margin-top:10px">« Changer de compte » te déconnecte puis te laisse choisir un autre compte '+pn+'. Pour passer à '+(u.provider==='github'?'Google':'GitHub')+', déconnecte-toi puis choisis l’autre bouton.</p></div>'+
      '<div class="card dangerzone"><h3 style="margin-top:0">Supprimer mon compte et mes données</h3><p class="muted small">Efface définitivement ton compte et ta progression enregistrée en ligne. La progression de <b>cet appareil</b> est conservée (tu peux la remettre à zéro dans Plus → Sauvegarde).</p><button type="button" class="btn bad" data-act="acctdelete">Supprimer mon compte et mes données</button></div>';}
  h+='</div><p class="muted small" style="margin-top:16px"><a href="#confidentialite">Confidentialité : ce qui est stocké, où, pourquoi, comment tout supprimer</a></p>';
  setView(h,'Compte');}
function vConfid(){var h='<div class="eyebrow">'+ico('eye','sm')+'Tes données</div><h1>Confidentialité</h1><p class="lead">En mots simples : ce que l’appli garde sur toi, où, pourquoi, combien de temps, et comment tout récupérer ou tout effacer.</p>'+
  '<div class="card rt">'+md(R`## Sans compte (par défaut)
- Ta progression (exercices, flashcards, notes, réglages, labos, planning d’examen) est enregistrée **uniquement dans ton navigateur ou dans l’appli Windows**, sur ton appareil.
- Rien n’est envoyé sur Internet. Personne d’autre que toi n’y a accès.
- Ces données restent sur ton appareil tant que tu ne les effaces pas.
- Pour tout effacer : Plus → Sauvegarde → Réinitialiser (ou efface les données du site dans ton navigateur, ou désinstalle l’appli Windows).

## Avec un compte (facultatif)
| Ce qui est stocké | Où | Pourquoi | Combien de temps |
|---|---|---|---|
| L’**identifiant de ton compte**, l’adresse e-mail, le nom et le lien vers la photo de profil fournis par Google ou GitHub, le service utilisé et les dates de connexion | Supabase (authentification et base de données), serveurs en **Irlande (Union européenne)** | Te reconnaître quand tu te connectes (l’appli n’affiche que ton e-mail, ici) | Jusqu’à la suppression de ton compte |
| Ta **progression** (le même contenu que sur l’appareil) | Une seule ligne dans la base Supabase (Irlande, Union européenne), liée à ton identifiant | La retrouver sur tes autres appareils | Jusqu’à la suppression de ton compte |
| Pour chaque appareil connecté : adresse IP et type de navigateur de la session | Supabase | Garder ta session ouverte et la sécuriser | Jusqu’à la déconnexion ou la suppression du compte |
| Journaux techniques du service | Supabase | Faire fonctionner et protéger le service | 1 jour |
- **Aucun mot de passe** n’est créé : la connexion passe par Google ou GitHub. L’appli ne demande que l’accès de base au profil et à l’e-mail, **jamais** à tes dépôts GitHub, à ton Drive ou à tes contacts.
- Les données du compte sont hébergées **dans l’Union européenne** (Irlande, région « West EU » de Supabase) : elles restent protégées par le RGPD.
- Une règle de sécurité dans la base (« Row Level Security ») garantit que **chaque compte ne peut lire, modifier ou supprimer que sa propre ligne**.
- Rien n’est vendu, partagé ou utilisé pour de la publicité. Il n’y a ni traceur ni statistique d’usage.
- Si l’application s’arrête un jour, le projet Supabase et toutes ses données seront supprimés.

## Tes droits (RGPD)
- **Voir et récupérer** tes données : Compte → Exporter mes données (fichier JSON). Sans compte : Plus → Sauvegarde → Exporter.
- **Tout supprimer** : Compte → Supprimer mon compte et mes données. La suppression est **réelle et immédiate** sur le serveur (compte et progression).
- **Arrêter** : Se déconnecter coupe la synchronisation ; ta progression reste sur l’appareil. Sur un ordinateur partagé, déconnecte-toi puis fais Plus → Sauvegarde → Réinitialiser.
- Tu peux aussi retirer l’accès de l’appli depuis ton compte Google (Sécurité → Applications tierces) ou GitHub (Settings → Applications → Authorized OAuth Apps).
- Si tu penses que tes droits ne sont pas respectés, tu peux adresser une réclamation à la CNIL.`)+'</div>'+
  '<div class="card rt" style="margin-top:16px"><h2 style="margin-top:0">Contact</h2><p>Pour toute question sur tes données : rejoins le serveur Discord <a href="https://discord.gg/s5RPFCD8uy" target="_blank" rel="noopener noreferrer" style="text-decoration:underline">Révision E4</a> et envoie un <strong>message privé</strong> à l’administrateur. N’écris jamais d’informations personnelles dans un salon public.</p><p class="muted small">Version publique de cette page : <a href="https://baexs.github.io/revision-bts/confidentialite.html" target="_blank" rel="noopener noreferrer" style="text-decoration:underline">baexs.github.io/revision-bts/confidentialite.html</a></p></div>';
  setView(h,'Confidentialité');}

/* ================= événements ================= */
V.addEventListener('click',function(ev){var b=ev.target.closest('[data-act]');if(!b||b.tagName==='INPUT'||b.tagName==='TEXTAREA')return;
  var act=b.getAttribute('data-act'),card=b.closest('.ex'),id=card&&card.getAttribute('data-id'),e=id&&EXI[id];
  if(act==='hint'&&e){var sl=$('.slot-h',card);if(sl.innerHTML){sl.innerHTML='';return;}sl.innerHTML='<div class="reveal hint"><div class="rh">'+ico('bulb','sm')+'Indice</div><div class="rt">'+md(e.hint,e.docs)+'</div></div>';ex(id).h=1;save();}
  else if(act==='coach'&&e){var sc=$('.slot-c',card),on=!sc.innerHTML;sc.innerHTML=on?coachHTML(e,1):'';b.setAttribute('aria-expanded',on);}
  else if(act==='coachnext'&&e){var n=+b.getAttribute('data-n')||1,cs=$('.slot-c',card);cs.innerHTML=coachHTML(e,n);if(coachSteps(e)[n-1][0]==='Un indice'){ex(id).h=1;save();}var nb=$('[data-act="coachnext"]',cs)||$('[data-act="coach"]',card);nb.focus({preventScroll:true});}
  else if(act==='sol'&&e){var ss=$('.slot-s',card);if(ss.innerHTML){ss.innerHTML='';return;}ss.innerHTML=solHTML(e);ex(id).s=1;save();}
  else if((act==='ok'||act==='ko')&&e){var s=ex(id);s[act]=(s[act]||0)+1;s.last=act;
    if(sessActive()&&curRoute()==='seance'){S.sess.log[act]=(S.sess.log[act]||0)+1;}
    if(act==='ko'){S.err[id]={n:0,d:Date.now()};toast('Ajouté à « Mes erreurs »');addXP(2,b);}
    else{var c=centerOf(b);confetti(c[0],c[1]);addXP(s.ok===1?[0,10,20,30][e.lvl]:3,b);if(S.err[id]){S.err[id].n=(S.err[id].n||0)+1;if(S.err[id].n>=2){delete S.err[id];S.g.errOut++;if(sessActive())S.sess.log.errOut=(S.sess.log.errOut||0)+1;toast('Sorti de « Mes erreurs » !');}else toast('Encore 1 réussite pour le sortir de « Mes erreurs »');}else toast('Bien joué !');}
    save();card.classList.toggle('done-ok',act==='ok');card.classList.toggle('done-ko',act==='ko');
    var se=$('.selfeval',card);if(se)se.innerHTML='<span class="chip '+(act==='ok'?'ok':'ko')+'">'+(act==='ok'?ico('check','sm')+'Noté comme réussi':ico('retry','sm')+'Noté comme raté — il est dans « Mes erreurs »')+'</span>';renderNav();}
  else if(act==='next'){nextCible();window.scrollTo({top:0,behavior:RM?'auto':'smooth'});}
  else if(act==='page'){location.hash=b.getAttribute('data-href');}
  else if(act==='flvl'){filt.lvl=+b.getAttribute('data-v');route();}
  else if(act==='fst'){filt.st=b.getAttribute('data-v');route();}
  else if(act==='qopt'){if(QZ.answered)return;QZ.answered=true;var q=QZ.list[QZ.i],i=+b.getAttribute('data-i'),good=i===q[3];
    QZ.res[QZ.i]=good;if(good){QZ.score++;var cc=centerOf(b);confetti(cc[0],cc[1],24);addXP(5,b);}var qt=S.qt[q[0]]||(S.qt[q[0]]={ok:0,ko:0});qt[good?'ok':'ko']++;save();
    $$('.opt',V).forEach(function(o){var k=+o.getAttribute('data-i');if(k===q[3])o.classList.add('good');else if(k===i)o.classList.add('wrong');});
    $('#qex').innerHTML='<div class="reveal '+(good?'sol':'hint')+'"><div class="rh">'+(good?ico('check','sm')+'Bonne réponse':ico('x','sm')+'Raté — la bonne réponse est en vert')+'</div><div class="rt">'+md(q[4]||'')+'</div></div><div class="row" style="margin-top:14px"><span class="sp"></span><button type="button" class="btn pri" data-act="qnext">'+(QZ.i+1<QZ.list.length?'Question suivante':'Voir mon score')+ico('arrow')+'</button></div>';}
  else if(act==='say'){ev.stopPropagation();speak(b.getAttribute('data-say'));}
  else if(act==='fcflip'){fcFlip();}
  else if(act==='gnew'){genNext();}
  else if(act==='gcheck'){genCheck();}
  else if(act==='gsol'){genSol();}
  else if(act==='grclear'){if(GRX){GRX.st.cur={};save();route();}}
  else if(act==='grsave'){grSave(b);}
  else if(act==='chgo'){chToggle();}
  else if(act==='chnext'){chNext();}
  else if(act==='chreset'){chReset();}
  else if(act==='msnew'){MS=null;location.hash='#ep/u3/sujet';}
  else if(act==='mscheck'){if(MS.chosen==null){toast('Choisis d’abord une décision');return;}if(!MS.done){MS.done=true;S.msujet.n++;var okm=MS.cur.options[MS.chosen].ok;if(okm){S.msujet.ok++;addXP(10,b);var cm=centerOf(b);confetti(cm[0],cm[1],30);}save();}route();}
  else if(act==='msstep'){if(MS.shown<7){MS.shown++;msPaint();var st7=$$('.msstep',V);if(st7.length)st7[st7.length-1].scrollIntoView({behavior:RM?'auto':'smooth',block:'nearest'});}}
  else if(act==='msall'){MS.shown=7;msPaint();}
  else if(act==='login'){b.setAttribute('data-busy','1');SYNC.login(b.getAttribute('data-p')).catch(function(e){b.removeAttribute('data-busy');toast(e.message||'Connexion impossible');});}
  else if(act==='acctswitch'){b.setAttribute('data-busy','1');SYNC.switchAccount(b.getAttribute('data-p')).catch(function(e){b.removeAttribute('data-busy');toast(e.message||'Connexion impossible');});}
  else if(act==='logout'){SYNC.logout().then(function(){toast('Déconnecté : ta progression reste sur cet appareil');vCompte();});}
  else if(act==='syncnow'){SYNC.syncNow({force:true}).then(function(ok){toast(ok?'Synchronisé':'Synchronisation impossible pour le moment');});}
  else if(act==='acctexport'){SYNC.exportData().then(function(o){var blob=new Blob([JSON.stringify(o,null,1)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='mes-donnees-revision-E4-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},50);});}
  else if(act==='acctdelete'){if(confirm('Supprimer définitivement ton compte et ta progression enregistrée en ligne ?\n\nLa progression de cet appareil est conservée.')&&confirm('Dernière confirmation : la suppression est immédiate et ne peut pas être annulée.')){b.disabled=true;SYNC.deleteAccount().then(function(){toast('Compte et données en ligne supprimés');vCompte();},function(e){b.disabled=false;toast('Suppression impossible : '+(e.message||'erreur'));});}}
  else if(act==='medel'){var mid=b.getAttribute('data-id');S.mesep=(S.mesep||[]).filter(function(x){return String(x.id)!==mid});save();toast('Épreuve supprimée');vMesEp();}
  else if(act==='chkclear'){var Xc=grCtx(b.getAttribute('data-k'));Xc.st.chk={};save();route();}
  else if(act==='vflash'){ev.preventDefault();FCS={th:b.getAttribute('data-th')};location.hash='#flash';}
  else if(act==='fcrate'){fcRate(+b.getAttribute('data-v'),b);}
  else if(act==='fcquit'){FCS.cur=null;FCS.end=true;FCS.queue=null;vFlash();}
  else if(act==='pmode'){pomoMode(b.getAttribute('data-pm'));}
  else if(act==='pgo'){pomoToggle();}
  else if(act==='preset'){pomoReset();}
  else if(act==='estart'){var eid=+b.getAttribute('data-id');S.examCur={id:eid,dur:+$('#edur').value,start:Date.now(),phase:'run',ans:{},grade:{}};save();try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(function(){});}catch(e2){}route();}
  else if(act==='efs'){try{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(function(){});}catch(e3){}}
  else if(act==='efinish'){if(confirm('Terminer l’épreuve maintenant ? Tu passeras à la correction.')){S.examCur.phase='grade';S.examCur.endAt=Date.now();save();exitFS();route();}}
  else if(act==='egrade'){var E=S.examCur,gi=+b.getAttribute('data-i');E.grade[gi]=+b.getAttribute('data-v');save();$$('[data-act=egrade][data-i="'+gi+'"]',V).forEach(function(x){x.classList.toggle('sel',x===b)});var nG=Object.keys(E.grade).length,tot=REV.blancs.filter(function(x){return x.id===E.id})[0].qs.length;$('#egcount').innerHTML='<b>'+nG+'</b> / '+tot+' corrigées';$('#eres').disabled=nG<tot;var nxt=$('[data-eg="'+(gi+1)+'"]');if(nxt&&E.grade[gi+1]===undefined)nxt.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'});}
  else if(act==='eresult'){examResult();}
  else if(act==='eagain'){S.examCur=null;save();route();}
  else if(act==='updcheck'){checkUpdatesNow();}
  else if(act==='whatsnew'){loadChangelog().then(function(l){showWhatsNew(l,'Historique des versions');});}
  else if(act==='qnext'){QZ.answered=false;QZ.i++;if(QZ.i>=QZ.list.length){QZ.done=true;S.g.quizDone++;if(QZ.score===QZ.list.length&&QZ.list.length>=10)S.g.quizPerfect++;if(QZ.sess&&sessActive())S.sess.log.quiz=QZ.score+'/'+QZ.list.length;addXP(10);S.quiz.push({d:Date.now(),s:QZ.score,n:QZ.list.length});if(S.quiz.length>60)S.quiz=S.quiz.slice(-60);save();}vQuiz();}
});
V.addEventListener('change',function(ev){var b=ev.target,act=b.getAttribute('data-act');
  if(act==='revu'||act==='mai'){var t=b.getAttribute('data-t'),st=S.th[t]||(S.th[t]={});var was=!!st[act];st[act]=b.checked;if(act==='mai'&&b.checked)st.revu=true;if(b.checked&&!was&&!(st['xp_'+act])){st['xp_'+act]=1;addXP(act==='mai'?50:20,b.closest('.toggle'));}save();
    b.closest('.toggle').classList.toggle('on',b.checked);if(b.checked){var c=centerOf(b.closest('.toggle'));confetti(c[0],c[1],act==='mai'?50:18);}setTimeout(function(){renderNav();route();},act==='mai'&&b.checked?450:0);}
  else if(act==='chki'){var Xk=grCtx(b.getAttribute('data-k'));Xk.st.chk=Xk.st.chk||{};if(b.checked)Xk.st.chk[b.getAttribute('data-i')]=1;else delete Xk.st.chk[b.getAttribute('data-i')];save();b.closest('.chki').classList.toggle('on',b.checked);var nk=$('#chkn');if(nk)nk.textContent=Object.keys(Xk.st.chk).length+'/'+Xk.checklist.length;}
  else if(act==='chsnd'){S.oral.snd=b.checked;save();b.closest('.toggle').classList.toggle('on',b.checked);}
  else if(act==='cnf'){S.cible.nf=b.checked;cq=[];save();b.closest('.toggle').classList.toggle('on',b.checked);}
  else if(b.id==='goalSel'){S.g.goal=+b.value;save();if(curRoute()==='settings')toast('Objectif enregistré');else route();}});
var nT=null;V.addEventListener('input',function(ev){var b=ev.target,a=b.getAttribute('data-act');
  if(a==='eans'&&S.examCur){S.examCur.ans[b.getAttribute('data-i')]=b.value;clearTimeout(nT);nT=setTimeout(save,400);}
  else if(a==='note'){var tid=b.getAttribute('data-t');S.notes[tid]=b.value;var ns=$('#nsaved');if(ns)ns.textContent='…';clearTimeout(nT);nT=setTimeout(function(){save();if($('#nsaved'))$('#nsaved').textContent='Enregistré';var pv=$('#nprev');if(pv)pv.innerHTML=md(b.value);checkBadges();},500);}});
var aT=null;V.addEventListener('input',function(ev){var b=ev.target;if(b.getAttribute('data-act')!=='ans')return;var id=b.closest('.ex').getAttribute('data-id');clearTimeout(aT);aT=setTimeout(function(){ex(id).a=b.value;save();},300);});

/* ================= GAMIFICATION : XP, niveaux, série, objectif, badges ================= */
function dayKey(d){d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
var LNAMES=['Débutant·e','Apprenti·e','Technicien·ne','Technicien·ne confirmé·e','Expert·e réseau','Architecte','Maître CIEL'];
function lvlInfo(xp){var l=1,base=0,need=100;while(xp>=base+need){base+=need;l++;need=100+(l-1)*50;}return {l:l,base:base,need:need,cur:xp-base};}
function lvlName(l){return LNAMES[Math.min(Math.floor((l-1)/2),LNAMES.length-1)];}
function streak(){var d=new Date(),n=0;if(!(S.g.days[dayKey(d)]>0))d.setDate(d.getDate()-1);while(S.g.days[dayKey(d)]>0){n++;d.setDate(d.getDate()-1);}return n;}
function todayXP(){return S.g.days[dayKey()]||0;}
function floatXP(n,el){if(RM)return;var x=innerWidth-90,y=innerHeight-120;if(el&&el.getBoundingClientRect){var c=centerOf(el);x=c[0];y=c[1]-20;}
  var f=document.createElement('span');f.className='xpf';f.textContent='+'+n+' XP';f.style.left=x+'px';f.style.top=y+'px';$('#fx').appendChild(f);
  f.animate([{transform:'translate(-50%,0) scale(.8)',opacity:0},{transform:'translate(-50%,-18px) scale(1.1)',opacity:1,offset:.25},{transform:'translate(-50%,-70px) scale(1)',opacity:0}],{duration:1200,easing:'cubic-bezier(.2,.8,.2,1)'}).onfinish=function(){f.remove()};}
function addXP(n,el){if(!n)return;var before=lvlInfo(S.g.xp).l,k=dayKey(),prev=S.g.days[k]||0;S.g.xp+=n;S.g.days[k]=prev+n;floatXP(n,el);
  var after=lvlInfo(S.g.xp).l;if(after>before)setTimeout(function(){toast('Niveau '+after+' : '+lvlName(after)+' !');confetti(innerWidth/2,innerHeight/3,90);},500);
  if(prev<S.g.goal&&prev+n>=S.g.goal&&!S.g.goalHit[k]){S.g.goalHit[k]=1;setTimeout(function(){toast('Objectif du jour atteint !');confetti(innerWidth/2,innerHeight/2,70);},900);}
  save();checkBadges();updateHud();}
function okCount(lvl){var n=0;for(var id in S.ex){var s=S.ex[id];if(s.ok>0&&EXI[id]&&(!lvl||EXI[id].lvl===lvl))n++;}return n;}
var BADGES=[
 ['first','Premier pas','Réussir un premier exercice','check',function(b){return b.ok>=1}],
 ['ex10','Lancé·e','10 exercices réussis','pen',function(b){return b.ok>=10}],
 ['ex50','Régulier·e','50 exercices réussis','pen',function(b){return b.ok>=50}],
 ['ex100','Centurion','100 exercices réussis','trophy',function(b){return b.ok>=100}],
 ['ex250','Machine à exos','250 exercices réussis','trophy',function(b){return b.ok>=250}],
 ['hard10','Mode Hard','10 exercices Hard réussis','flame',function(b){return b.hard>=10}],
 ['s3','Sur la lancée','Série de 3 jours','flame',function(b){return b.streak>=3}],
 ['s7','Une semaine','Série de 7 jours','flame',function(b){return b.streak>=7}],
 ['s14','Inarrêtable','Série de 14 jours','flame',function(b){return b.streak>=14}],
 ['quiz5','Réflexes','5 quiz éclair terminés','bolt',function(b){return b.quiz>=5}],
 ['quiz10','Sans faute','Un quiz éclair à 10/10','star',function(b){return b.perfect>=1}],
 ['exam1','Premier examen','Terminer un sujet en mode examen','paper',function(b){return b.exams>=1}],
 ['exam14','Mention bien','Obtenir 14/20 ou plus en mode examen','trophy',function(b){return b.best>=14}],
 ['fc50','Mémoire vive','50 flashcards révisées','cards',function(b){return b.fc>=50}],
 ['fc200','Mémoire d’éléphant','200 flashcards révisées','cards',function(b){return b.fc>=200}],
 ['pomo4','Concentration','4 pomodoros terminés','clock',function(b){return b.pomo>=4}],
 ['err10','Ardoise propre','Sortir 10 exercices de « Mes erreurs »','retry',function(b){return b.errOut>=10}],
 ['revu','Tour complet','Marquer les '+TH.length+' thèmes « Revu »','grid',function(b){return b.revu>=TH.length}],
 ['mai5','Spécialiste','5 thèmes « Maîtrisé »','star',function(b){return b.mai>=5}],
 ['notes3','Prise de notes','Écrire des notes dans 3 thèmes','book',function(b){return b.notes>=3}],
 ['lvl5','Niveau 5','Atteindre le niveau 5','sparkle',function(b){return b.lvl>=5}],
  ['lvl10','Niveau 10','Atteindre le niveau 10','sparkle',function(b){return b.lvl>=10}],
  ['lab1','Premier labo','Réussir un premier lab réseau','flask',function(b){return b.net>=1}],
  ['lab5','Technicien·ne réseau','Réussir 5 labs réseau','flask',function(b){return b.net>=5}],
  ['lab15','Architecte réseau','Réussir 15 labs réseau','trophy',function(b){return b.net>=15}],
  ['code5','Ça compile !','Réussir 5 exercices de code auto-corrigés','pen',function(b){return b.code>=5}],
  ['code15','Développeur·se','Réussir 15 exercices de code auto-corrigés','pen',function(b){return b.code>=15}],
  ['gen20','Calcul mental','Réussir 20 exercices générés','dice',function(b){return b.gen>=20}]];
function bStats(){var revu=0,mai=0;TH.forEach(function(t){var s=S.th[t.id]||{};if(s.revu)revu++;if(s.mai)mai++;});
  var best=0;S.exams.forEach(function(e){if(e.note>best)best=e.note;});
  return {ok:okCount(),hard:okCount(3),streak:streak(),quiz:S.g.quizDone,perfect:S.g.quizPerfect,exams:S.exams.length,best:best,fc:S.g.fcRev,pomo:S.g.pomoDone,errOut:S.g.errOut,revu:revu,mai:mai,notes:Object.keys(S.notes).filter(function(k){return (S.notes[k]||'').trim().length>10}).length,lvl:lvlInfo(S.g.xp).l,net:labCount('net:'),code:labCount('code:'),gen:S.lab.gen||0};}
function checkBadges(){var b=bStats(),got=[];BADGES.forEach(function(x){if(!S.g.badges[x[0]]&&x[4](b)){S.g.badges[x[0]]=Date.now();got.push(x);}});
  if(got.length){save();got.slice(0,2).forEach(function(x,i){setTimeout(function(){toast('Badge débloqué : '+x[1]);confetti(innerWidth/2,innerHeight/2.5,60);},1200+i*1400);});}}
function hudHTML(){var L=lvlInfo(S.g.xp),st=streak(),td=todayXP();
  return '<a class="hud" href="#badges"><span class="lvl">'+L.l+'</span><span class="hud-m"><b>'+lvlName(L.l)+'</b><span class="bar sm"><i style="--p:'+(L.cur/L.need).toFixed(3)+'"></i></span><small>'+L.cur+' / '+L.need+' XP</small></span><span class="flame'+(td>0?' on':'')+'" title="Série de jours">'+ico('flame','sm')+st+'</span></a>';}
function updateHud(){var h=$('#hud');if(h)h.innerHTML=hudHTML();var t=$('#tbStreak');if(t){t.innerHTML=ico('flame','sm')+streak();t.classList.toggle('on',todayXP()>0);}}
function goalCard(){var td=todayXP(),g=S.g.goal,p=Math.min(100,Math.round(100*td/g)),L=lvlInfo(S.g.xp),st=streak();
  return '<div class="grid g3 keep2" style="margin-top:16px">'+
   '<div class="card rv goal">'+ring(p,0,92)+'<div><div class="muted small">Objectif du jour</div><div class="kpi">'+td+'<small>/ '+g+' XP</small></div><select class="inp sm" id="goalSel" aria-label="Objectif quotidien">'+[30,50,100,150,200].map(function(v){return '<option value="'+v+'"'+(v===g?' selected':'')+'>'+v+' XP / jour</option>'}).join('')+'</select></div></div>'+
   '<a class="card rv stat" href="#badges">'+gico('flame','#fdba74','#ea580c',44)+'<div><div class="kpi">'+st+'<small>jour'+(st>1?'s':'')+'</small></div><div class="muted small">série en cours'+(todayXP()?'':' — révise aujourd’hui pour la garder !')+'</div></div></a>'+
   '<a class="card rv stat" href="#badges"><span class="lvlbig">'+L.l+'</span><div style="flex:1"><div class="kpi" style="font-size:20px">'+lvlName(L.l)+'</div>'+bar(L.cur/L.need)+'<div class="muted small" style="margin-top:4px">'+S.g.xp+' XP · '+Object.keys(S.g.badges).length+'/'+BADGES.length+' badges</div></div></a></div>';}
function vBadges(){var b=bStats(),L=lvlInfo(S.g.xp);
  var h='<div class="eyebrow" style="--tc:#fcd34d">'+ico('trophy','sm')+'Progression</div><h1>Niveau '+L.l+' · '+lvlName(L.l)+'</h1><p class="lead">'+S.g.xp+' XP au total. Encore <b>'+(L.need-L.cur)+' XP</b> pour le niveau '+(L.l+1)+'.</p>'+goalCard();
  h+='<div class="card rv" style="margin-top:16px"><h3>Comment gagner de l’XP</h3><div class="xprules"><span>Exercice réussi : <b>10 / 20 / 30</b> selon le niveau (3 si déjà réussi)</span><span>Exercice raté : <b>2</b> (l’effort compte)</span><span>Bonne réponse au quiz : <b>5</b> · quiz terminé : <b>10</b></span><span>Flashcard : <b>3 à 5</b></span><span>Pomodoro terminé : <b>15</b></span><span>Mode examen : <b>50 + 5 × la note</b></span><span>Thème revu / maîtrisé : <b>20 / 50</b></span></div></div>';
  h+='<h2>Badges · '+Object.keys(S.g.badges).length+'/'+BADGES.length+'</h2><div class="badges">';
  BADGES.forEach(function(x){var got=S.g.badges[x[0]];h+='<div class="badge rv'+(got?' got':'')+'"><span class="bico">'+ico(x[3])+'</span><b>'+x[1]+'</b><small>'+x[2]+'</small>'+(got?'<em>'+new Date(got).toLocaleDateString('fr-FR')+'</em>':'<em>verrouillé</em>')+'</div>';});
  h+='</div><h2>Activité des 28 derniers jours</h2><div class="card rv heat">';
  var d=new Date();d.setDate(d.getDate()-27);for(var i=0;i<28;i++){var k=dayKey(d),v=S.g.days[k]||0,lv=v===0?0:v<S.g.goal/2?1:v<S.g.goal?2:3;h+='<span class="hc l'+lv+'" title="'+d.toLocaleDateString('fr-FR')+' : '+v+' XP"></span>';d.setDate(d.getDate()+1);}
  h+='<div class="muted small" style="grid-column:1/-1;margin-top:8px">Une case = un jour. Plus elle est vive, plus tu as gagné d’XP ce jour-là.</div></div>';
  setView(h,'Badges');}

/* ================= FLASHCARDS (répétition espacée) ================= */
var FC=[];
REV.quiz.forEach(function(q,i){FC.push({id:'q'+i,t:q[0],f:q[1],b:'**'+q[2][q[3]]+'**\n'+(q[4]||'')});});
REV.prio.forEach(function(p,i){FC.push({id:'p'+i,t:p.t,f:'**'+p.title+'** — explique-le avec tes mots, puis retourne la carte.',b:p.body});});
(REV.flash||[]).forEach(function(c,i){FC.push({id:'f'+i,t:c[0],f:c[1],b:c[2]});});
(REV.vocab||[]).forEach(function(v){var en=v[1],fr=v[2],x=v[3]?'\n« '+v[3]+' »':'';FC.push({id:'v:'+en,t:v[0],f:'**'+en+'**'+x,b:fr,sf:en});FC.push({id:'w:'+en,t:v[0],f:'**'+fr+'**\n(en anglais ?)',b:'**'+en+'**'+x,sb:en});});
var FCI={};FC.forEach(function(c){FCI[c.id]=c;});
function fcDueList(th){var now=Date.now();return FC.filter(function(c){var s=S.fc.cards[c.id];return s&&s.due<=now&&thSel(th,c.t);}).sort(function(a,b){return S.fc.cards[a.id].due-S.fc.cards[b.id].due});}
function fcNewList(th){return FC.filter(function(c){return !S.fc.cards[c.id]&&thSel(th,c.t);});}
function fcNewLeft(){return Math.max(0,S.fc.newPerDay-(S.fc.newDay[dayKey()]||0));}
function fcDueCount(){return fcDueList('all').length;}
function fcSched(id,r){var s=S.fc.cards[id],isNew=!s;s=s||{r:0,i:0,e:2.5,lapses:0};var now=Date.now(),days;
  if(r===1){s.lapses++;s.e=Math.max(1.3,s.e-0.2);s.r=0;s.i=0;s.due=now+10*60000;}
  else{if(r===2){days=Math.max(1,Math.round((s.i||1)*1.2));s.e=Math.max(1.3,s.e-0.15);}
    else if(r===3){days=s.r===0?1:s.r===1?3:Math.round(s.i*s.e);}
    else{days=s.r===0?3:Math.round(Math.max(s.i,1)*s.e*1.3);s.e+=0.15;}
    s.i=days;s.r++;s.due=now+days*864e5;}
  S.fc.cards[id]=s;if(isNew){var k=dayKey();S.fc.newDay[k]=(S.fc.newDay[k]||0)+1;}return s;}
function fcPreview(id,r){var s=S.fc.cards[id]||{r:0,i:0,e:2.5};if(r===1)return '10 min';var d=r===2?Math.max(1,Math.round((s.i||1)*1.2)):r===3?(s.r===0?1:s.r===1?3:Math.round(s.i*s.e)):(s.r===0?3:Math.round(Math.max(s.i,1)*s.e*1.3));return d<31?d+' j':Math.round(d/30)+' mois';}
var FCS=null;
function vFlash(){
  if(FCS&&FCS.queue&&FCS.cur){return fcPaint();}
  var th=(FCS&&FCS.th)||'all',due=fcDueList(th).length,nw=Math.min(fcNewLeft(),fcNewList(th).length);
  var h='<div class="eyebrow" style="--tc:#c4b5fd">'+ico('cards','sm')+'Répétition espacée</div><h1>Flashcards</h1><p class="lead">'+FC.length+' cartes. Une carte ratée revient dans 10 minutes ; une carte réussie revient de plus en plus tard (1 j, 3 j, 1 semaine…). C’est la méthode la plus efficace pour mémoriser.</p>';
  if(FCS&&FCS.end)h+='<div class="card rv" style="margin-top:20px;display:flex;gap:18px;align-items:center">'+gico('trophy','#fcd34d','#d97706',52)+'<div><b style="font-size:18px">Session terminée : '+FCS.done+' carte(s) révisée(s)</b><div class="muted small">Reviens demain pour les cartes programmées.</div></div><span class="sp"></span>'+(FCS.sess?sessBackBtn():'')+'</div>';
  h+='<div class="grid g3 keep2" style="margin-top:20px">'+statCard('retry','#fb7185','#e11d48',due,'à revoir maintenant')+statCard('sparkle','#a78bfa','#7c3aed',nw,'nouvelles aujourd’hui')+statCard('cards','#7dd3fc','#0369a1',Object.keys(S.fc.cards).length+'<small>/ '+FC.length+'</small>','cartes déjà vues')+'</div>';
  h+='<div class="card row" style="margin:20px 0"><select class="inp" id="fth" aria-label="Thème">'+thOptions(th,'Tous les thèmes de l’E4')+'</select><select class="inp" id="fnew" aria-label="Nouvelles cartes par jour">'+[5,10,15,20,30].map(function(v){return '<option value="'+v+'"'+(v===S.fc.newPerDay?' selected':'')+'>'+v+' nouvelles / jour</option>'}).join('')+'</select><span class="sp"></span><button type="button" class="btn pri big" id="fgo"'+(due+nw?'':' disabled')+'>'+ico('play')+'Commencer ('+(due+nw)+')</button></div>';
  if(!(due+nw))h+='<p class="muted">Rien à réviser pour l’instant dans ce thème. Augmente le nombre de nouvelles cartes ou choisis un autre thème.</p>';
  setView(h,'Flashcards');
  $('#fth').onchange=function(){FCS={th:this.value};vFlash();};
  $('#fnew').onchange=function(){S.fc.newPerDay=+this.value;save();vFlash();};
  $('#fgo').onclick=function(){var th2=$('#fth').value,q=fcDueList(th2).map(function(c){return c.id}).concat(shuffle(fcNewList(th2)).slice(0,fcNewLeft()).map(function(c){return c.id}));FCS={th:th2,queue:q,done:0,total:q.length};fcNext();};}
function fcNext(){if(!FCS.queue.length){FCS.cur=null;FCS.end=true;vFlash();return;}FCS.cur=FCS.queue.shift();FCS.flip=false;fcPaint();}
function fcPaint(){var c=FCI[FCS.cur],t=theme(c.t)||{},isNew=!S.fc.cards[c.id];
  var h='<div class="row" style="margin-bottom:10px"><button type="button" class="btn sm ghost" data-act="fcquit">'+ico('back','sm')+'Terminer</button><span class="sp"></span><span class="muted small">'+FCS.done+' révisée(s) · '+(FCS.queue.length+1)+' restante(s)</span></div>'+bar(FCS.done/Math.max(1,FCS.done+FCS.queue.length+1));
  h+='<div class="fc'+(FCS.flip?' flip':'')+'" style="'+tc(t)+'" data-act="fcflip" tabindex="0" role="button" aria-label="Retourner la carte"><div class="fc-in"><div class="fc-face front"><div class="row">'+tico(t,30)+'<span class="chip th">'+esc(t.name||'')+'</span>'+(isNew?'<span class="chip l1">nouvelle</span>':'')+(c.sf?'<span class="sp"></span>'+sayBtn(c.sf):'')+'</div><div class="rt fc-q"'+(c.sf?' lang="en"':'')+'>'+md(c.f)+'</div><div class="muted small fc-tip">'+ico('retry','sm')+' Touche la carte ou appuie sur Espace pour la retourner</div></div><div class="fc-face back"><div class="row"><div class="eyebrow">Réponse</div>'+(c.sb?'<span class="sp"></span>'+sayBtn(c.sb):'')+'</div><div class="rt"'+(c.sb?' lang="en"':'')+'>'+md(c.b)+'</div></div></div></div>';
  h+='<div class="fc-rate'+(FCS.flip?' on':'')+'">'+[[1,'Encore','bad'],[2,'Difficile',''],[3,'Bien','ok'],[4,'Facile','pri']].map(function(r){return '<button type="button" class="btn '+r[2]+'" data-act="fcrate" data-v="'+r[0]+'"'+(FCS.flip?'':' tabindex="-1"')+'><span>'+r[1]+'</span><small>'+fcPreview(c.id,r[0])+'</small></button>'}).join('')+'</div>';
  setView(h,'Flashcards');}
function fcFlip(){if(!FCS||!FCS.cur)return;FCS.flip=!FCS.flip;var el=$('.fc');if(el)el.classList.toggle('flip',FCS.flip);var r=$('.fc-rate');if(r){r.classList.toggle('on',FCS.flip);$$('button',r).forEach(function(b){b.tabIndex=FCS.flip?0:-1});}}
function fcRate(r,el){if(!FCS||!FCS.cur||!FCS.flip)return;var id=FCS.cur;fcSched(id,r);S.g.fcRev++;FCS.done++;if(FCS.sess&&sessActive())S.sess.log.fc=(S.sess.log.fc||0)+1;
  if(r===1)FCS.queue.splice(Math.min(3,FCS.queue.length),0,id);
  addXP(r>=3?5:3,el);fcNext();}

/* ================= POMODORO ================= */
var PD={work:25*60,brk:5*60};
function pomoLeft(){var p=S.pomo;return p.run?Math.max(0,Math.round((p.end-Date.now())/1000)):p.left;}
function pomoFull(){return S.pomo.mode==='work'?PD.work:PD.brk;}
function mmss(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}
function askNotif(){try{if('Notification' in window&&Notification.permission==='default')Notification.requestPermission();}catch(e){}}
function notify(title,body){try{if('Notification' in window&&Notification.permission==='granted'){if(navigator.serviceWorker&&navigator.serviceWorker.controller)navigator.serviceWorker.ready.then(function(r){r.showNotification(title,{body:body,icon:'icons/icon-192.png',badge:'icons/icon-192.png'});});else new Notification(title,{body:body,icon:'icons/icon-192.png'});}}catch(e){}
  try{var A=window.AudioContext||window.webkitAudioContext,ctx=new A();[0,.25,.5].forEach(function(t){var o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=880;o.connect(g);g.connect(ctx.destination);g.gain.setValueAtTime(.0001,ctx.currentTime+t);g.gain.exponentialRampToValueAtTime(.25,ctx.currentTime+t+.02);g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+t+.2);o.start(ctx.currentTime+t);o.stop(ctx.currentTime+t+.22);});}catch(e){}
  try{navigator.vibrate&&navigator.vibrate([200,100,200]);}catch(e){}}
function pomoToggle(){var p=S.pomo;if(p.run){p.left=pomoLeft();p.run=false;}else{if(p.left<=0)p.left=pomoFull();p.end=Date.now()+p.left*1000;p.run=true;askNotif();}save();paintPomo();}
function pomoReset(){S.pomo.run=false;S.pomo.left=pomoFull();save();paintPomo();}
function pomoMode(m){S.pomo.mode=m;S.pomo.run=false;S.pomo.left=pomoFull();save();paintPomo();}
function pomoTick(){var p=S.pomo;if(p.run&&pomoLeft()<=0){p.run=false;
    if(p.mode==='work'){var k=dayKey();p.today[k]=(p.today[k]||0)+1;S.g.pomoDone++;addXP(15);notify('Pomodoro terminé !','Prends 5 minutes de pause.');p.mode='brk';p.left=PD.brk;toast('Pomodoro terminé : pause de 5 min','Démarrer',pomoToggle);}
    else{notify('Pause terminée','On reprend : 25 minutes de concentration.');p.mode='work';p.left=PD.work;toast('Pause terminée','Reprendre',pomoToggle);}
    save();}
  paintPomo();}
function paintPomo(){var fab=$('#pomoFab'),s=pomoLeft(),full=pomoFull(),active=S.pomo.run||s<full;
  if(fab){fab.hidden=!active||curRoute()==='pomo'||document.body.classList.contains('exam');fab.innerHTML=ico(S.pomo.run?'clock':'pause','sm')+'<b>'+mmss(s)+'</b><span>'+(S.pomo.mode==='work'?'Focus':'Pause')+'</span>';fab.classList.toggle('brk',S.pomo.mode!=='work');}
  var c=$('#pomoClock');if(c){c.textContent=mmss(s);var rg=$('#pomoRing');if(rg)rg.style.setProperty('--p',Math.round(100*(full-s)/full));var b=$('#pomoGo');if(b)b.innerHTML=S.pomo.run?ico('pause')+'Pause':ico('play')+(s<full?'Reprendre':'Démarrer');
    $$('[data-pm]').forEach(function(x){x.classList.toggle('on',x.getAttribute('data-pm')===S.pomo.mode)});}}
function vPomo(){var td=S.pomo.today[dayKey()]||0;
  var h='<div class="eyebrow" style="--tc:#fb7185">'+ico('clock','sm')+'Concentration</div><h1>Pomodoro</h1><p class="lead">25 minutes de travail sans distraction, puis 5 minutes de pause. Le minuteur continue même si tu changes d’écran.</p>';
  h+='<div class="card pomo rv"><div class="seg"><button type="button" data-pm="work" data-act="pmode">Travail 25 min</button><button type="button" data-pm="brk" data-act="pmode">Pause 5 min</button></div>';
  h+='<div class="ring pomo-ring" id="pomoRing" style="--p:0;--sz:240px"><svg viewBox="0 0 100 100"><circle class="bg" cx="50" cy="50" r="45"/><circle class="fg" cx="50" cy="50" r="45" style="animation:none"/></svg><b id="pomoClock">25:00</b></div>';
  h+='<div class="row" style="justify-content:center"><button type="button" class="btn pri big" id="pomoGo" data-act="pgo"></button><button type="button" class="btn big" data-act="preset">'+ico('reset')+'Réinitialiser</button></div>';
  h+='<p class="muted small" style="text-align:center;margin-top:16px">Aujourd’hui : <b>'+td+'</b> pomodoro'+(td>1?'s':'')+' · Total : <b>'+S.g.pomoDone+'</b> · Raccourci <kbd>P</kbd></p></div>';
  setView(h,'Pomodoro');paintPomo();}

/* ================= MODE EXAMEN ================= */
function examQ(b,i){return b.qs[i];}
function enterExam(on){document.body.classList.toggle('exam',!!on);paintPomo();}
function vExam(id){var b=REV.blancs.filter(function(x){return x.id===id})[0];if(!b)return vBlancs();var E=S.examCur&&S.examCur.id===id?S.examCur:null;
  var pts=b.qs.reduce(function(s,e){return s+e.pts},0);
  if(!E){enterExam(false);
    var h='<a class="btn sm ghost" href="#blanc/'+id+'" style="margin-bottom:10px">'+ico('back','sm')+'Sujet '+id+'</a><div class="eyebrow" style="--tc:#fcd34d">'+ico('paper','sm')+'Mode examen</div><h1>'+esc(b.title)+'</h1><p class="lead">'+b.qs.length+' questions · '+pts+' points. Conditions réelles : chrono, plein écran, ni indice ni correction pendant l’épreuve.</p>';
    h+='<div class="card rv" style="margin-top:20px"><h3>Règles</h3><ol class="rt" style="margin:8px 0 0"><li>Tu réponds dans les cadres, l’application enregistre au fur et à mesure.</li><li>Quand le temps est écoulé (ou si tu cliques sur « Terminer »), l’épreuve se ferme.</li><li>Tu corriges ensuite <b>toi-même</b> chaque question avec le corrigé : réussie, partielle ou ratée.</li><li>Tu obtiens ta <b>note sur 20</b> et un <b>bilan par thème</b>. Les questions ratées vont dans « Mes erreurs ».</li></ol>';
    h+='<div class="row" style="margin-top:18px"><select class="inp" id="edur" aria-label="Durée"><option value="3600">1 h</option><option value="7200">2 h</option><option value="16200" selected>4 h 30</option></select><span class="sp"></span><button type="button" class="btn pri big" data-act="estart" data-id="'+id+'">'+ico('play')+'Commencer l’épreuve</button></div></div>';
    if(S.exams.filter(function(x){return x.id===id}).length)h+='<h2>Tes passages précédents</h2><div class="card">'+S.exams.filter(function(x){return x.id===id}).slice(-5).reverse().map(function(x){return '<div class="statrow"><span class="muted small">'+new Date(x.d).toLocaleDateString('fr-FR')+'</span>'+bar(x.note/20,x.note>=10?'#22c55e':'#f43f5e')+'<b style="text-align:right">'+x.note.toFixed(1)+'/20</b></div>'}).join('')+'</div>';
    return setView(h,'Mode examen');}
  if(E.phase==='run'){enterExam(true);
    var h2='<div class="timer exam-bar">'+ico('clock')+'<span class="clock" id="eclock">--:--:--</span><span class="muted small" id="ecount"></span><span class="sp"></span><button type="button" class="btn sm" data-act="efs">'+ico('expand','sm')+'Plein écran</button><button type="button" class="btn sm bad" data-act="efinish">Terminer l’épreuve</button></div>';
    h2+='<div class="eyebrow" style="--tc:#fcd34d">Mode examen · Sujet '+id+'</div><h1>'+esc(b.title)+'</h1><div class="card rt" style="margin:18px 0">'+md(b.ctx,b.docs)+'</div>';
    if(b.docOrder)b.docOrder.forEach(function(d){h2+=docBox(d,b.docs)});
    b.qs.forEach(function(e,i){var part=b.parts&&b.parts[i+1];if(part)h2+='<h2>'+esc(part)+'</h2>';var t=theme(e.t)||{};
      h2+='<article class="ex" style="'+tc(t)+'" data-eq="'+i+'"><div class="eh">'+lvlChip(e.lvl)+'<span class="chip pts">'+e.pts+' pt'+(e.pts>1?'s':'')+'</span><span class="chip th">'+esc(t.abbr||'')+'</span></div><h3>'+esc(e.title)+'</h3>'+(e.ctx?'<div class="rt">'+md(e.ctx,e.docs)+'</div>':'')+'<div class="rt">'+md(e.q,e.docs)+'</div>'+(e.simple?'<div class="simplebox"><span class="si">'+ico('chat','sm')+'</span><div class="rt"><b class="h">Ce qu’on te demande en mots simples</b>'+md(e.simple)+'</div></div>':'')+'<textarea class="ans" data-act="eans" data-i="'+i+'" aria-label="Ta réponse" placeholder="Ta réponse…">'+esc(E.ans[i]||'')+'</textarea></article>';});
    h2+='<div class="row" style="justify-content:center;margin:30px 0"><button type="button" class="btn bad big" data-act="efinish">Terminer l’épreuve</button></div>';
    setView(h2,'Examen en cours');examTick();return;}
  enterExam(false);
  if(E.phase==='grade'){var nG=Object.keys(E.grade).length;
    var h3='<div class="eyebrow" style="--tc:#fcd34d">Correction · Sujet '+id+'</div><h1>Corrige ta copie</h1><p class="lead">Pour chaque question, compare ta réponse au corrigé, puis choisis : <b>réussie</b> (tous les points), <b>partielle</b> (la moitié) ou <b>ratée</b>.</p><div class="timer"><span id="egcount"><b>'+nG+'</b> / '+b.qs.length+' corrigées</span><span class="sp"></span><button type="button" class="btn pri" data-act="eresult" id="eres"'+(nG<b.qs.length?' disabled':'')+'>Voir ma note'+ico('arrow')+'</button></div>';
    b.qs.forEach(function(e,i){var t=theme(e.t)||{},g=E.grade[i];
      h3+='<article class="ex" style="'+tc(t)+'" data-eg="'+i+'"><div class="eh">'+lvlChip(e.lvl)+'<span class="chip pts">'+e.pts+' pt'+(e.pts>1?'s':'')+'</span><span class="chip th">'+esc(t.abbr||'')+'</span><span class="id">Q'+(i+1)+'</span></div><h3>'+esc(e.title)+'</h3><div class="rt">'+md(e.q,e.docs)+'</div><div class="doc"><div class="dh">'+ico('pen','sm')+'Ta réponse</div><div class="db"><pre class="mine">'+esc(E.ans[i]||'(pas de réponse)')+'</pre></div></div><div class="reveal sol" style="animation:none"><div class="rh">'+ico('check','sm')+'Corrigé</div><div class="rt">'+md(e.sol,e.docs)+'</div></div><div class="selfeval">'+[[1,'Réussie','ok'],[0.5,'Partielle',''],[0,'Ratée','bad']].map(function(x){return '<button type="button" class="btn '+x[2]+(g===x[0]?' sel':'')+'" data-act="egrade" data-i="'+i+'" data-v="'+x[0]+'">'+x[1]+'</button>'}).join('')+'</div></article>';});
    return setView(h3,'Correction');}
  /* phase done : résultat */
  var R=E.result,note=R.note,col=note>=14?'#22c55e':note>=10?'#fbbf24':'#f43f5e';
  var h4='<div class="eyebrow" style="--tc:#fcd34d">Résultat · Sujet '+id+'</div><h1>'+esc(b.title)+'</h1><div class="card rv result" style="margin-top:20px"><div class="note" style="--c:'+col+'"><b>'+note.toFixed(1)+'</b><span>/ 20</span></div><div><div class="kpi" style="font-size:22px">'+(note>=16?'Très bien':note>=14?'Bien':note>=12?'Assez bien':note>=10?'Passable':'Insuffisant')+'</div><p class="muted" style="margin:6px 0 0">'+R.got.toFixed(1)+' / '+R.tot+' points · durée '+Math.round(R.dur/60)+' min</p><p class="muted small">+'+R.xp+' XP</p></div></div>';
  h4+='<h2>Bilan par thème</h2><div class="card">';
  Object.keys(R.per).map(function(k){return [k,R.per[k]]}).sort(function(a,b){return a[1][0]/a[1][1]-b[1][0]/b[1][1]}).forEach(function(x){var t=theme(x[0])||{},pc=x[1][0]/x[1][1];h4+='<div class="statrow"><a href="#t/'+x[0]+'" class="row" style="gap:10px;flex-wrap:nowrap;min-width:0">'+tico(t,28)+'<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(t.name||x[0])+'</span></a>'+bar(pc,pc>=.7?'#22c55e':pc>=.5?'#fbbf24':'#f43f5e')+'<b style="text-align:right">'+x[1][0].toFixed(1)+'/'+x[1][1]+'</b></div>';});
  var weak=Object.keys(R.per).filter(function(k){return R.per[k][0]/R.per[k][1]<0.5});
  h4+='</div>'+(weak.length?'<p class="lead" style="margin-top:16px">À retravailler en priorité : '+weak.map(function(k){var t=theme(k)||{};return '<a class="chip th" style="'+tc(t)+'" href="#t/'+k+'">'+esc(t.name||k)+'</a>'}).join(' ')+'</p>':'');
  h4+='<div class="row" style="margin-top:22px"><a class="btn" href="#err">'+ico('retry')+'Refaire mes erreurs</a><button type="button" class="btn pri" data-act="eagain" data-id="'+id+'">'+ico('reset')+'Repasser ce sujet</button></div>';
  setView(h4,'Résultat');
  if(!R.cele){R.cele=1;save();if(note>=10)setTimeout(function(){confetti(innerWidth/2,innerHeight/3,note>=14?120:70)},300);}}
function examLeft(){var E=S.examCur;return Math.max(0,Math.round((E.start+E.dur*1000-Date.now())/1000));}
function examTick(){var E=S.examCur;if(!E||E.phase!=='run')return;var c=$('#eclock');var s=examLeft();
  if(c){c.textContent=[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(function(n){return String(n).padStart(2,'0')}).join(':');c.classList.toggle('low',s<600);var b=REV.blancs.filter(function(x){return x.id===E.id})[0],n=Object.keys(E.ans).filter(function(k){return (E.ans[k]||'').trim()}).length;var ct=$('#ecount');if(ct)ct.textContent=n+' / '+b.qs.length+' répondues';}
  if(s<=0){E.phase='grade';E.endAt=Date.now();save();toast('Temps écoulé : passe à la correction');exitFS();if(curRoute().indexOf('exam/')===0)route();}}
setInterval(examTick,1000);
function exitFS(){try{if(document.fullscreenElement)document.exitFullscreen();}catch(e){}}
function examResult(){var E=S.examCur,b=REV.blancs.filter(function(x){return x.id===E.id})[0],got=0,tot=0,per={};
  b.qs.forEach(function(e,i){var g=E.grade[i]||0;got+=g*e.pts;tot+=e.pts;var p=per[e.t]||(per[e.t]=[0,0]);p[0]+=g*e.pts;p[1]+=e.pts;
    var s=ex(e.id);if(g===1){s.ok=(s.ok||0)+1;s.last='ok';}else{s.ko=(s.ko||0)+1;s.last='ko';S.err[e.id]={n:0,d:Date.now()};}});
  var note=Math.round(200*got/tot)/10,xp=50+Math.round(note*5);
  E.result={note:note,got:got,tot:tot,per:per,dur:Math.round(((E.endAt||Date.now())-E.start)/1000),xp:xp};E.phase='done';
  S.exams.push({id:E.id,d:Date.now(),note:note,per:per});addXP(xp);renderNav();route();}

/* ================= NOTES PERSONNELLES ================= */
function notesPane(id){var t=theme(id),v=S.notes[id]||'';
  return '<div class="card notes"><div class="row"><b>'+ico('pen','sm')+' Mes notes — '+esc(t.name)+'</b><span class="sp"></span><span class="muted small" id="nsaved">'+(v?'Enregistré':'')+'</span></div><textarea class="ans notes-area" data-act="note" data-t="'+id+'" aria-label="Mes notes" placeholder="Tes astuces, tes erreurs à ne pas refaire, tes formules… Syntaxe : **gras**, - liste, [[code]]">'+esc(v)+'</textarea><div class="muted small" style="margin-top:6px">Sauvegarde automatique · aperçu ci-dessous</div><div class="rt notes-prev" id="nprev">'+md(v)+'</div></div>';}
function vNotes(){var ids=TH.filter(function(t){return (S.notes[t.id]||'').trim()});
  var h='<div class="eyebrow">'+ico('book','sm')+'Carnet</div><h1>Mes notes</h1><p class="lead">Tes notes personnelles, thème par thème (onglet « Mes notes » de chaque thème).</p>';
  h+=ids.length?ids.map(function(t){return '<a class="card rv" href="#t/'+t.id+'/notes" style="display:block;margin-top:14px;'+tc(t)+'"><div class="row">'+tico(t,32)+'<b>'+esc(t.name)+'</b></div><div class="rt">'+md(S.notes[t.id].slice(0,400)+(S.notes[t.id].length>400?' …':''))+'</div></a>'}).join(''):'<div class="empty">'+gico('pen','#a78bfa','#7c3aed',64)+'<b>Aucune note pour l’instant</b>Ouvre un thème puis l’onglet « Mes notes ».</div>';
  h+='<div class="grid g3" style="margin-top:22px">'+TH.map(function(t){return '<a class="btn" href="#t/'+t.id+'/notes" style="'+tc(t)+'">'+tico(t,24)+esc(t.abbr)+'</a>'}).join('')+'</div>';
  setView(h,'Mes notes');}

/* ================= RACCOURCIS CLAVIER ================= */
var KEYS=[['/ ou Ctrl+K','Rechercher'],['?','Afficher cette aide'],['H','Accueil'],['T','Thèmes'],['X','S’entraîner'],['F','Flashcards'],['Q','Quiz éclair'],['E','Mes erreurs'],['B','Badges et niveau'],['N','Mes notes'],['P','Démarrer / mettre en pause le Pomodoro'],['I','Indice de l’exercice affiché'],['C','Correction de l’exercice affiché'],['R / Z','J’ai réussi / Je me suis trompé'],['← →','Page précédente / suivante'],['1 à 4 ou A à D','Répondre au quiz'],['Espace','Retourner une flashcard'],['1 à 4','Noter une flashcard (Encore → Facile)'],['Entrée','Question / carte suivante'],['Échap','Fermer une fenêtre']];
function helpOpen(){var d=$('#help');if(!d){d=document.createElement('div');d.id='help';d.className='palette';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Raccourcis clavier');document.body.appendChild(d);
    d.addEventListener('click',function(ev){if(ev.target===d||ev.target.closest('[data-close]'))d.hidden=true;});}
  d.innerHTML='<div class="pal-box" style="max-width:560px"><div class="pal-in"><b style="flex:1">'+ico('keyboard')+' Raccourcis clavier</b><button class="iconbtn" type="button" data-close aria-label="Fermer">'+ico('x')+'</button></div><div class="pal-res"><table class="tbl keys">'+KEYS.map(function(k){return '<tr><td>'+k[0].split(' ou ').map(function(x){return '<kbd>'+esc(x)+'</kbd>'}).join(' ou ')+'</td><td style="text-align:left">'+esc(k[1])+'</td></tr>'}).join('')+'</table></div></div>';
  d.hidden=false;}
function visibleCard(){var best=null,bv=0;$$('#view .ex[data-id]').forEach(function(c){var r=c.getBoundingClientRect(),v=Math.min(r.bottom,innerHeight)-Math.max(r.top,0);if(v>bv){bv=v;best=c;}});return best;}
document.addEventListener('keydown',function(ev){
  var tag=document.activeElement&&document.activeElement.tagName,typing=/INPUT|TEXTAREA|SELECT/.test(tag)||!!(document.activeElement&&document.activeElement.isContentEditable)||curRoute().indexOf('labo/')===0;
  if(ev.key==='Escape'){var hp=$('#help');if(hp&&!hp.hidden){hp.hidden=true;return;}}
  if(typing||ev.ctrlKey||ev.metaKey||ev.altKey||!$('#palette').hidden)return;
  var k=ev.key,r=curRoute();
  if(r==='flash'&&FCS&&FCS.cur){if(k===' '||k==='Enter'){ev.preventDefault();if(!FCS.flip)fcFlip();return;}if(/^[1-4]$/.test(k)&&FCS.flip){fcRate(+k);return;}}
  if(r==='quiz'&&QZ&&!QZ.done){var idx='1234abcd'.indexOf(k.toLowerCase());if(idx>=0&&!QZ.answered){var opts=$$('.opt',V);var o=opts[idx%4];if(o){o.click();}return;}if(k==='Enter'&&QZ.answered){var nb=$('[data-act=qnext]');if(nb)nb.click();return;}}
  if(k==='?'){helpOpen();return;}
  var go={h:'#home',t:'#themes',x:'#train',f:'#flash',q:'#quiz',e:'#err',b:'#badges'}[k.toLowerCase()];
  if(go&&!(k.toLowerCase()==='e'&&r.indexOf('exam')===0)){location.hash=go;return;}
  if(k.toLowerCase()==='n'){var p=r.split('/');location.hash=p[0]==='t'?'#t/'+p[1]+'/notes':'#notes';return;}
  if(k.toLowerCase()==='p'){pomoToggle();toast(S.pomo.run?'Pomodoro lancé':'Pomodoro en pause');return;}
  var card=visibleCard(),map={i:'hint',c:'sol',r:'ok',z:'ko'};
  if(card&&map[k.toLowerCase()]){var a=map[k.toLowerCase()];if((a==='ok'||a==='ko')&&!$('[data-act='+a+']',card)){var sb=$('[data-act=sol]',card);if(sb)sb.click();}var btn=$('[data-act='+a+']',card);if(btn){btn.click();btn.scrollIntoView({block:'nearest'});}return;}
  if(k==='ArrowRight'||k==='ArrowLeft'){var on=$('.pager button.on');if(on){var nx=k==='ArrowRight'?on.nextElementSibling:on.previousElementSibling;if(nx)nx.click();}}
});

/* ================= VERSION, PARAMÈTRES, MISES À JOUR, QUOI DE NEUF ================= */
var VERSION=window.APP_VERSION||'dev',DESK=window.desktop||null,UPD={state:'idle'};
function cmpVer(a,b){var x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);for(var i=0;i<3;i++){if((x[i]||0)!==(y[i]||0))return (x[i]||0)-(y[i]||0);}return 0;}
function envName(){return DESK?'Application Windows':isStandalone()?'Application installée (PWA)':'Navigateur web';}
function loadChangelog(){return fetch('changelog.json',{cache:'no-cache'}).then(function(r){return r.json()}).catch(function(){return [];});}
function showModal(id,html){var d=$('#'+id);if(!d){d=document.createElement('div');d.id=id;d.className='palette';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');document.body.appendChild(d);
    d.addEventListener('click',function(ev){if(ev.target===d||ev.target.closest('[data-close]'))d.hidden=true;});}
  d.innerHTML=html;d.hidden=false;var f=d.querySelector('button');if(f)f.focus();}
function showWhatsNew(list,title){
  var h='<div class="pal-box" style="max-width:600px"><div class="pal-in"><b style="flex:1">'+ico('sparkle')+' '+esc(title)+'</b><button class="iconbtn" type="button" data-close aria-label="Fermer">'+ico('x')+'</button></div><div class="pal-res" style="padding:10px 18px 18px">';
  if(!list.length)h+='<p class="muted">Aucune note de version pour l’instant.</p>';
  list.forEach(function(e){h+='<h3 style="margin:14px 0 4px">Version '+esc(e.version)+' <span class="muted small" style="font-weight:600">· '+esc(e.date||'')+'</span></h3><ul class="rt">'+(e.notes||[]).map(function(n){return '<li>'+inl(n)+'</li>'}).join('')+'</ul>';});
  h+='<div class="row" style="justify-content:flex-end;margin-top:12px"><button type="button" class="btn pri" data-close>C’est parti !</button></div></div></div>';
  showModal('whatsnew',h);}
function checkWhatsNew(){var prev=S.ver;if(prev===VERSION||VERSION==='dev')return;S.ver=VERSION;save();if(!prev)return;
  loadChangelog().then(function(list){var nw=list.filter(function(e){return cmpVer(e.version,prev)>0&&cmpVer(e.version,VERSION)<=0;});
    if(nw.length)setTimeout(function(){showWhatsNew(nw,'Quoi de neuf dans la version '+VERSION);if(!RM)confetti(innerWidth/2,innerHeight/3,60);},900);});}
function updText(s){switch(s.state){
  case 'checking':return 'Recherche de mises à jour…';
  case 'downloading':return 'Téléchargement de la version '+(s.version||'')+(s.percent?' ('+s.percent+' %)':'')+'…';
  case 'ready':return 'La mise à jour '+s.version+' est prête à être installée.';
  case 'uptodate':return 'Tu as la dernière version ('+VERSION+').';
  case 'error':return 'Vérification impossible (hors connexion ?) : '+(s.message||'');
  case 'dev':return 'Mode développement : mises à jour désactivées.';
  case 'webnew':return 'Nouvelle version téléchargée : elle s’installera au prochain lancement.';
  default:return 'Aucune vérification pour l’instant.';}}
function onUpd(s){UPD=s||UPD;var el=$('#updStatus');if(el)el.textContent=updText(UPD);var ib=$('#updInstall');if(ib)ib.hidden=UPD.state!=='ready';if(UPD.state==='ready')showUpdateBanner(UPD.version);}
function showUpdateBanner(v){if($('#updBanner')||sessionStorage.getItem('updLater')===v)return;
  var b=document.createElement('div');b.id='updBanner';b.className='updbanner';b.setAttribute('role','status');
  b.innerHTML='<span class="tico" style="--tc:#4ade80;--tc2:#15803d;--s:40px">'+ico('install')+'</span><div style="flex:1;min-width:0"><b>Mise à jour v'+esc(v)+' prête</b><small>Elle s’installe en quelques secondes, ta progression est conservée.</small></div><div class="row"><button type="button" class="btn pri sm" data-upd="install">Redémarrer maintenant</button><button type="button" class="btn sm ghost" data-upd="later">Plus tard</button></div>';
  document.body.appendChild(b);}
document.addEventListener('click',function(ev){var b=ev.target.closest('[data-upd]');if(!b)return;var a=b.getAttribute('data-upd'),bn=$('#updBanner');
  if(a==='install'&&DESK){b.disabled=true;b.textContent='Redémarrage…';DESK.installUpdate();}
  else if(a==='later'){sessionStorage.setItem('updLater',UPD.version||'');if(bn)bn.remove();toast('Elle sera installée à la fermeture de l’application');}});
if(DESK){DESK.onUpdateStatus(onUpd);DESK.updateStatus().then(onUpd);}
function checkUpdatesNow(){
  if(DESK){onUpd({state:'checking'});DESK.checkForUpdates().then(onUpd);return;}
  if(!('serviceWorker' in navigator)||!/^https?:$/.test(location.protocol)){onUpd({state:'error',message:'mises à jour automatiques indisponibles dans ce mode'});return;}
  onUpd({state:'checking'});
  navigator.serviceWorker.getRegistration().then(function(reg){if(!reg){onUpd({state:'error',message:'service worker absent'});return;}
    return reg.update().then(function(){setTimeout(function(){onUpd(reg.installing||reg.waiting?{state:'webnew'}:{state:'uptodate'});},1500);});}).catch(function(e){onUpd({state:'error',message:e.message});});}
function vSettings(){
  var h='<div class="eyebrow">'+ico('gear','sm')+'Paramètres</div><h1>Paramètres</h1><p class="lead">Version de l’application, mises à jour et réglages.</p>';
  h+='<div class="grid g2" style="margin-top:22px"><div class="card rv"><div class="row">'+gico('install','#4ade80','#15803d',44)+'<div><h3 style="margin:0">Révision E4 <span class="chip">v'+esc(VERSION)+'</span></h3><div class="muted small">'+envName()+'</div></div></div>';
  h+='<p class="small" id="updStatus" style="margin:14px 0">'+esc(updText(UPD))+'</p><div class="row"><button type="button" class="btn pri" data-act="updcheck">'+ico('retry')+'Rechercher des mises à jour</button><button type="button" class="btn ok" id="updInstall" data-upd="install"'+(UPD.state==='ready'?'':' hidden')+'>Redémarrer et installer</button><button type="button" class="btn" data-act="whatsnew">'+ico('sparkle')+'Quoi de neuf</button></div></div>';
  h+='<div class="card rv"><h3 style="margin:0 0 10px">Réglages</h3><label class="row" style="justify-content:space-between">Apparence <select class="inp" id="themeSel" aria-label="Apparence (thème)">'+[['auto','Automatique (comme le système)'],['dark','Sombre : baie graphite'],['light','Clair : baie grise']].map(function(o){return '<option value="'+o[0]+'"'+(o[0]===themeMode()?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select></label><label class="row" style="justify-content:space-between;margin-top:10px">Objectif quotidien <select class="inp" id="goalSel">'+[30,50,100,150,200].map(function(v){return '<option value="'+v+'"'+(v===S.g.goal?' selected':'')+'>'+v+' XP / jour</option>'}).join('')+'</select></label><label class="row" style="justify-content:space-between;margin-top:10px">Nouvelles flashcards par jour <select class="inp" id="fnewSet">'+[5,10,15,20,30].map(function(v){return '<option value="'+v+'"'+(v===S.fc.newPerDay?' selected':'')+'>'+v+'</option>'}).join('')+'</select></label><div class="row" style="margin-top:16px"><a class="btn" href="#save">'+ico('sync')+'Sauvegarde / export</a><button type="button" class="btn" data-help>'+ico('keyboard')+'Raccourcis</button></div></div></div>';
  setView(h,'Paramètres');
  var fs=$('#fnewSet');if(fs)fs.onchange=function(){S.fc.newPerDay=+this.value;save();toast('Réglage enregistré');};
  var ts=$('#themeSel');if(ts)ts.onchange=function(){setTheme(this.value);toast(this.value==='light'?'Mode clair':this.value==='dark'?'Mode sombre':'Apparence automatique');};}
/* ================= apparence : sombre (baie graphite) ou clair (baie grise) ================= */
function themeMode(){try{return localStorage.getItem('btsE4theme')||'auto';}catch(e){return 'auto';}}
function applyTheme(){var m=themeMode(),d=m==='light'||m==='dark'?m:(window.matchMedia&&matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');
  document.documentElement.setAttribute('data-theme',d);var mt=document.querySelector('meta[name=theme-color]');if(mt)mt.setAttribute('content',d==='light'?'#cfd4d9':'#1d2125');}
function setTheme(m){try{localStorage.setItem('btsE4theme',m);}catch(e){}applyTheme();}
if(window.matchMedia){var mqL=matchMedia('(prefers-color-scheme: light)');if(mqL.addEventListener)mqL.addEventListener('change',function(){if(themeMode()==='auto')applyTheme();});}
applyTheme();

/* ================= installation (PWA) ================= */
var deferredPrompt=null;
var isStandalone=function(){return (window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;};
var isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function canInstall(){return !isStandalone()&&(deferredPrompt||isIOS);}
function installCTA(side){if(!canInstall())return '';return '<button type="button" class="btn '+(side?'':'pri ')+'" data-install style="width:'+(side?'100%':'auto')+'">'+ico('install')+'Installer l’appli</button>';}
function installBanner(){if(!canInstall())return '';return '<div class="banner rv" style="margin-bottom:18px"><img src="icons/icon-192.png" width="44" height="44" alt="" style="border-radius:12px"><div style="flex:1"><b>Installe Révision E4</b><div class="muted small">Plein écran, hors connexion, une icône sur ton '+(isIOS?'iPhone':'appareil')+'.</div></div>'+installCTA(false)+'</div>';}
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();deferredPrompt=e;renderNav();var hi=$('#homeInstall');if(hi)hi.innerHTML=installBanner();});
window.addEventListener('appinstalled',function(){deferredPrompt=null;renderNav();toast('Application installée !');});
document.addEventListener('click',function(ev){if(!ev.target.closest('[data-install]'))return;
  if(deferredPrompt){deferredPrompt.prompt();deferredPrompt.userChoice.then(function(){deferredPrompt=null;renderNav();});}
  else if(isIOS)toast('Sur iPhone : touche Partager puis « Sur l’écran d’accueil »');});

/* ================= service worker ================= */
// Une nouvelle version s'installe en entier dans son propre cache, prend la main tout de suite
// (skipWaiting + clients.claim) et la page se recharge : jamais de mélange ancien / nouveau.
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){
  window.addEventListener('load',function(){
    // updateViaCache 'none' : sw.js est toujours vérifié sur le réseau, jamais dans le cache HTTP
    navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(function(reg){
      var check=function(){reg.update().catch(function(){});};
      setInterval(check,30*60*1000);
      document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')check();});
      reg.addEventListener('updatefound',function(){var nw=reg.installing;if(!nw)return;nw.addEventListener('statechange',function(){
        if(nw.state==='installed'&&navigator.serviceWorker.controller)toast('Mise à jour en cours d’installation…');});});
    }).catch(function(e){console.warn('Service worker non enregistré',e);});});
  var hadCtrl=!!navigator.serviceWorker.controller,reloading=false;
  navigator.serviceWorker.addEventListener('controllerchange',function(){
    if(reloading||!hadCtrl)return;reloading=true;
    // on enregistre tout avant de recharger : progression, code du Labo en cours d'édition
    try{if(window.LAB&&LAB.leave)LAB.leave();}catch(e){}
    saveNow();location.reload();});
}

/* ================= démarrage ================= */
document.addEventListener('click',function(ev){if(ev.target.closest('[data-help]')){ev.preventDefault();helpOpen();}});
$('#pomoFab').onclick=function(){location.hash='#pomo';};
setInterval(pomoTick,1000);
document.addEventListener('fullscreenchange',function(){var b=$('[data-act=efs]');if(b)b.innerHTML=ico('expand','sm')+(document.fullscreenElement?'Quitter le plein écran':'Plein écran');});
renderNav();route();checkBadges();if(checkWelcome()){S.ver=VERSION;save();}else checkWhatsNew();syncInit();
var sp=$('#splash');if(sp){requestAnimationFrame(function(){setTimeout(function(){sp.classList.add('hide');setTimeout(function(){sp.remove()},450);},RM?0:350);});}
window.__REV_CHECK=function(){return {epreuves:EPS.length,epThemes:EPT.length,epEx:EPX.length,vocab:(REV.vocab||[]).length,gens:GENS.length,themes:TH.length,ex:EXL.length,blancs:REV.blancs.length,quiz:REV.quiz.length,diagrams:(REV.diagrams||[]).length};};
})();

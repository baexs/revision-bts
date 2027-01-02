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

var LVL={1:{n:'Échauffement',c:'l1'},2:{n:'Examen',c:'l2'},3:{n:'Difficile',c:'l3'}};
var COV={hors:['hors','Pas dans tes cours'],part:['part','En partie dans tes cours'],cours:['cours','Dans tes cours']};
// couleurs des thèmes : inspirées du code couleur des fibres optiques (bleu, orange, vert, marron, ardoise, blanc…)
// teinte d'un pictogramme décoratif ramenée à la couleur de câble la plus proche
// couleurs des thèmes : code couleur des fibres optiques (TIA-598). Une seule source : les jetons --f-… d'app.css,
// qui changent entre le mode clair et le mode sombre.
var FIBRES={bleu:'#3d8be0',orange:'#e8853d',vert:'#4cc56f',marron:'#b07a45',ardoise:'#8fa3b5',encre:'#dfe3e7',rouge:'#e5534b',jaune:'#f0c93c',violet:'#a78bdb',rose:'#e88aa8',aqua:'#39c5bb',citron:'#b7d36a'};
// une couleur des données (#rrggbb) devient la fibre la plus proche
var TS={ip:'bleu',proto:'orange',sql:'vert',bus:'marron',sys:'ardoise',uml:'encre',secu:'rouge',web:'jaune',wifi:'violet',phys:'rose',iot:'aqua',prog:'citron'};
// noms courts : menu, fil de l'accueil et programme du jour
var NOM={uml:'UML et SysML',sql:'SQL',ip:'Adressage IPv4',proto:'Protocoles',wifi:'Wi-Fi',iot:'Objets connectés',secu:'Cybersécurité',web:'Web et API',prog:'Programmation',bus:'Bus série',phys:'Physique',sys:'Systèmes',u3:'Maths',u2:'Anglais',oral:'Oraux',cge:'Culture générale'};
function court(t){return t?NOM[t.id]||t.name:'';}
function cable(hex){var h=String(hex||'');if(h.indexOf('var(')===0)return h;h=h.replace('#','');if(h.length!==6)return 'var(--f-bleu)';var rgb=function(x){return [parseInt(x.substr(0,2),16),parseInt(x.substr(2,2),16),parseInt(x.substr(4,2),16)];},a=rgb(h),best='bleu',bd=1e9;
  for(var k in FIBRES){var b=rgb(FIBRES[k].slice(1)),d=(a[0]-b[0])*(a[0]-b[0])*2+(a[1]-b[1])*(a[1]-b[1])*4+(a[2]-b[2])*(a[2]-b[2])*3;if(d<bd){bd=d;best=k;}}return 'var(--f-'+best+')';}

function F(n){return 'var(--f-'+n+')';}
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
  S.lu=S.lu||{};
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
REV.order.concat(REV.epOrder||[]).forEach(function(id){var t=REV.themes[id];t.name=typo(t.name);(t.fiche||[]).forEach(function(c){c.h=typo(c.h);});});
REV.blancs.forEach(function(b){b.title=typo(b.title);});
var TH=REV.order.map(function(id){var t=REV.themes[id];t.color=F(TS[id]||'bleu');return t;});
var EXI={},EXL=[];
function mkEx(a,id,t,extra){var o={id:id,t:t,lvl:+a[0],title:typo(a[1]),ctx:a[2],q:a[3],simple:a[4],hint:a[5],sol:a[6],pts:a[7]||2};for(var k in extra)o[k]=extra[k];EXI[o.id]=o;return o;}
TH.forEach(function(t){t.exs=(t.ex||[]).map(function(a,i){var o=mkEx(a,t.id+'-'+String(i+1).padStart(2,'0'),t.id,{src:'t',docs:t.docs||{}});EXL.push(o);return o;});});
/* thèmes des autres épreuves (U3, U2, oraux) : mêmes vues, mais hors progression / planning / sujets de l'E4 */
var EPT=(REV.epOrder||[]).map(function(id){var t=REV.themes[id];t.c2=t.c2||t.color;return t;}),EPX=[];
EPT.forEach(function(t){t.exs=(t.ex||[]).map(function(a,i){var o=mkEx(a,t.id+'-'+String(i+1).padStart(2,'0'),t.id,{src:'ep',docs:t.docs||{}});EPX.push(o);return o;});});
REV.blancs.forEach(function(b){b.qs=b.q.map(function(a,i){return mkEx(a.slice(1),'b'+b.id+'-'+String(i+1).padStart(2,'0'),a[0],{src:'b',blanc:b.id,docs:b.docs||{}});});});
function theme(id){return REV.themes[id]}
var DIAG={};(REV.diagrams||[]).forEach(function(d){var k=d.t+':'+d.chap;(DIAG[k]=DIAG[k]||[]).push(d);});

/* ================= petits composants ================= */
// espaces insécables du français : un « » ou un deux-points ne se retrouve jamais seul en début de ligne
function typo(s){return String(s==null?'':s).replace(/« /g,'«\u00a0').replace(/ ([»:;?!%])/g,'\u00a0$1');}
function ico(n,cls){return '<svg class="i'+(cls?' '+cls:'')+'" aria-hidden="true"><use href="#i-'+n+'"/></svg>';}
function tc(t){return '--tc:'+cable(t&&t.color);}
function tico(t,size){return '<span class="tico" style="'+tc(t)+(size?';--s:'+size+'px':'')+'"><svg class="i" aria-hidden="true"><use href="#'+(t.ep?'i-'+(t.icon||'book'):'t-'+t.id)+'"/></svg></span>';}
function gico(n,c1,c2,size){return '<span class="tico" style="--tc:'+cable(c1)+(size?';--s:'+size+'px':'')+'">'+ico(n)+'</span>';}
function covChip(t){var c=COV[t.cov||'cours'];return t.cov&&t.cov!=='cours'?'<span class="chip '+c[0]+'">'+c[1]+'</span>':'';}
function lvlChip(l){var L=LVL[l]||LVL[2];return '<span class="chip '+L.c+'">'+L.n+'</span>';}
function bar(frac,color){return '<div class="bar"'+(color?' style="--tc:'+color+'"':'')+'><i style="--p:'+Math.max(0,Math.min(1,frac)).toFixed(3)+'"></i></div>';}
function ring(p,label,size){return '<div class="ring" style="--p:'+p+(size?';--sz:'+size+'px':'')+'" role="img" aria-label="'+p+' %"><svg viewBox="0 0 100 100"><circle class="bg" cx="50" cy="50" r="45"/><circle class="fg" cx="50" cy="50" r="45"/></svg><b>'+p+'%</b></div>';}
// une station du fil : vide (pas commencé), cerclée (en cours), pleine (acquis)
function noeud(cls,ic){return '<i class="noeud'+(cls?' '+cls:'')+'">'+(ic?ico(ic):'')+'</i>';}
function station(p){return p>=80?noeud('plein','check'):noeud(p>0?'':'vide');}
function tete(titre,lead){return '<header class="tete"><h1>'+typo(titre)+'</h1>'+(lead?'<p class="lead">'+typo(lead)+'</p>':'')+'</header>';}
// la ligne, brique de toutes les listes. titre et sub sont déjà du HTML sûr. o = {ic, n, tc, v, attr, btn, cls, fixe}
function lig(href,titre,sub,o){o=o||{};var b=o.btn;
  return '<'+(b?'button type="button"':o.fixe?'div':'a href="'+esc(href)+'"')+' class="lig'+(o.cls?' '+o.cls:'')+'"'+(o.tc?' style="--tc:'+o.tc+'"':'')+(o.attr?' '+o.attr:'')+'>'+(o.ic?'<span class="ic">'+ico(o.ic)+'</span>':o.n||noeud())+'<span class="lt"><b>'+typo(titre)+'</b>'+(sub?'<small>'+typo(sub)+'</small>':'')+'</span>'+(o.v?'<span class="lv">'+o.v+'</span>':'')+(o.fixe?'':ico('chev','chv'))+'</'+(b?'button':o.fixe?'div':'a')+'>';}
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
function inl(s){var keep=[],garde=function(h){keep.push(h);return '\u0001'+(keep.length-1)+'\u0001';};
  // code et formules mis de côté d'abord : le gras peut alors les entourer
  s=String(s).replace(/\u0001/g,'').replace(/\[\[([\s\S]+?)\]\]/g,function(_,c){return garde('<code>'+esc(c)+'</code>');}).replace(/`([^`\n]+)`/g,function(_,c){return garde('<code>'+esc(c)+'</code>');});
  if(window.katex||window.TeX)s=s.replace(/\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]/g,function(_,a,b){return garde(a!=null?mathHtml(a,false):'<span class="mblock">'+mathHtml(b,true)+'</span>');});
  s=s.replace(/\s*(\{\{(?:hors|cours:[^}]+)\}\})\s*([.,])(?=\s|$)/g,'$2 $1'); // le point reste collé à sa phrase, l'étiquette vient après
  return typo(esc(s)).replace(/\*\*([\s\S]+?)\*\*(?!\*)/g,'<strong>$1</strong>').replace(/(^|[\s(«’'>;\/])\*([A-Za-zÀ-ÿ«](?:[^*\n<]{0,160}?[^\s*<])?)\*(?=[\s).,;:!?»<&\/]|$)/g,'$1<em>$2</em>').replace(/==([\s\S]+?)==/g,'<mark>$1</mark>')
    .replace(/[✔✘]/g,function(c){return '<span class="'+(c==='✔'?'vrai':'faux')+'" role="img" aria-label="'+(c==='✔'?'oui':'non')+'">'+ico(c==='✔'?'check':'x','sm')+'</span>';})
    .replace(/\{\{hors\}\}/g,'<span class="chip hors">Pas dans tes cours</span>').replace(/\{\{cours:([^}]+)\}\}/g,'<span class="chip src">'+ico('book','sm')+'$1</span>')
    .replace(/\u0001(\d+)\u0001/g,function(_,k){return keep[k];});}
function dedent(lines){var min=99;lines.forEach(function(l){if(l.trim()){var m=l.match(/^[ \t]*/)[0].length;if(m<min)min=m;}});return lines.map(function(l){return l.slice(min===99?0:min)});}
function codeBlock(code,lang){return '<pre class="code">'+(lang&&lang!=='text'?'<span class="lang">'+esc(lang)+'</span>':'')+'<code>'+hl(code,lang)+'</code></pre>';}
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
function thProg(t){var st=S.th[t.id]||{},x=exStats(t.exs),f=t.fiche||[],lus=f.filter(function(_,i){return coursLu(t.id,i);}).length;return Math.round(100*(0.2*(st.revu?1:f.length?lus/f.length:0)+(st.mai?0.3:0)+0.5*(x.n?x.good/x.n:0)));}
function globalProg(){if(!TH.length)return 0;var s=0;TH.forEach(function(t){s+=thProg(t)});return Math.round(s/TH.length);}

/* ================= toasts, confettis ================= */
function toast(msg,actLabel,actFn){var box=$('#toasts'),t=document.createElement('div');t.className='toast';t.innerHTML='<span>'+esc(msg)+'</span>'+(actLabel?'<button type="button">'+esc(actLabel)+'</button>':'');
  if(actLabel)t.querySelector('button').onclick=function(){actFn();t.remove();};
  box.appendChild(t);setTimeout(function(){t.classList.add('out');setTimeout(function(){t.remove()},260);},actLabel?8000:2400);}
function confetti(x,y,n){if(RM)return;var fx=$('#fx'),cs=['vert','bleu','orange','jaune','violet','aqua'],N=Math.min(28,Math.max(10,Math.round((n||46)/3)));
  var o=document.createElement('i');o.className='onde';o.style.left=x+'px';o.style.top=y+'px';fx.appendChild(o);
  o.animate([{transform:'scale(.4)',opacity:1},{transform:'scale(2.6)',opacity:0}],{duration:520,easing:'cubic-bezier(.2,.8,.2,1)'}).onfinish=function(){o.remove();};
  for(var i=0;i<N;i++)(function(i){var p=document.createElement('i'),a=i/N*360+Math.random()*10,d=46+Math.random()*(n>50?130:54);p.style.left=x+'px';p.style.top=y+'px';p.style.background=F(cs[i%cs.length]);fx.appendChild(p);
    p.animate([{transform:'rotate('+a+'deg) translateY(-14px) scaleY(.2)',opacity:1},{transform:'rotate('+a+'deg) translateY(-'+d+'px) scaleY(1)',opacity:1,offset:.5},{transform:'rotate('+a+'deg) translateY(-'+d*1.35+'px) scaleY(.1)',opacity:0}],{duration:560+Math.random()*260,easing:'cubic-bezier(.2,.8,.2,1)'}).onfinish=function(){p.remove();};})(i);
  try{if(navigator.vibrate)navigator.vibrate(12);}catch(e){}}
var TABS=[['home','jour','Aujourd’hui'],['themes','cours','Cours'],['train','exos','S’exercer'],['labo','flask','Labo'],['more','moi','Moi']];
function centerOf(el){var r=el.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];}

/* ================= navigation ================= */
var GROUP={home:'home',today:'home',seance:'home',mesepreuves:'home',prio:'home',outils:'home',themes:'themes',t:'themes',ex:'themes',find:'themes',ep:'themes',phys:'themes',train:'train',blancs:'train',blanc:'train',exam:'train',cible:'train',quiz:'train',flash:'train',err:'train',pomo:'train',labo:'labo',schema:'labo',more:'more',stats:'more',save:'more',reseau:'home',badges:'more',notes:'more',settings:'more',compte:'more',confidentialite:'more',bienvenue:'more'};
// écran où ramène le bouton Retour quand on est arrivé directement ici
function parentDe(r){var p=r.split('/'),t,e;switch(p[0]){
  case 'home':case 'themes':case 'train':case 'more':return null;
  case 'labo':if(p[2]==='app'&&p[3])return 'ex/'+p[3];return p.length<2?null:p.length>3?(p[1]==='phys'?'labo':p.slice(0,3).join('/')):p.length===3&&/^(linux|capture)$/.test(p[1])?'labo/'+p[1]:p.length===3&&p[1]==='net'&&p[2]!=='labs'?'labo/net/labs':'labo';
  case 't':t=theme(p[1]);if(t&&p[4]!=null)return 't/'+p[1];return t&&t.ep?'ep/'+t.ep:'themes';
  case 'ex':e=EXI[p[1]];t=e&&baieDe(e.t,0,e.id);return !e?'themes':e.blanc?'blanc/'+e.blanc:t?t.h:'t/'+e.t+'/ex';
  case 'ep':return p.length>2?'ep/'+p[1]:'themes';
  case 'phys':return 't/phys';
  case 'flash':case 'quiz':t=p[1]&&baieDe(p[1],p[2]==null?-1:+p[2]);return t?t.h:p[1]?'t/'+p[1]:'train';
  case 'blanc':return 'blancs';
  case 'exam':return 'blanc/'+p[1];
  case 'seance':return 'today';
  case 'reseau':return p.length>2?'reseau/'+p[1]:p.length>1?'reseau':'stats';}
  return GROUP[p[0]]||'home';}
function renderNav(){
  var g=GROUP[curRoute().split('/')[0]]||'home',errN=Object.keys(S.err).length+labFailN(),fd=fcDueCount(),n=function(x){return x?'<span class="cnt">'+x+'</span>':'';},point=function(c,p){return noeud(p>=80?'plein':p>0?'':'vide');};
  var sous={home:function(){return navA('today','Programme du jour')+navA('mesepreuves','Mes épreuves')+navA('prio','Priorités')+navA('outils','Outils rapides');},
    themes:function(){return TH.map(function(t){return navA('t/'+t.id,esc(court(t)),tc(t),'',point(t,thProg(t)));}).join('')+EPS.map(function(e){return navA('ep/'+e.id,esc(court(e)),'--tc:'+cable(e.color),'',point(e,epProg(e.id)));}).join('');},
    train:function(){return navA('err','Mes erreurs','',n(errN))+navA('flash','Cartes','',n(fd))+navA('quiz','Quiz éclair')+navA('cible','Révision ciblée')+navA('blancs','Sujets blancs')+navA('pomo','Pomodoro');},
    labo:function(){return navA('labo/net','Simulateur réseau')+navA('labo/capture','Analyse de trames')+navA('labo/code/ex','Programmation')+navA('labo/terminal','Terminal Linux')+navA('labo/iot','Objets connectés')+navA('labo/phys','Physique');},
    more:function(){return navA('stats','Progression')+navA('badges','Niveau et badges')+navA('notes','Mes notes')+navA('compte','Compte')+navA('settings','Réglages');}};
  $('#nav').innerHTML=TABS.map(function(x){return '<a href="#'+x[0]+'" data-g="'+x[0]+'">'+ico(x[1])+'<span>'+x[2]+'</span></a>'+(x[0]===g?'<div class="sous">'+sous[g]()+'</div>':'');}).join('');
  $('#tabbar').innerHTML=TABS.map(function(x){return '<a href="#'+x[0]+'" data-g="'+x[0]+'">'+ico(x[1])+'<span>'+x[2]+'</span></a>';}).join('');
  markNav();}
function navA(r,label,style,extra,pt){return '<a href="#'+r+'" data-r="'+r+'"'+(style?' style="'+style+'"':'')+'>'+(pt||noeud('vide'))+'<span>'+label+'</span>'+(extra||'')+'</a>';}
function curRoute(){return decodeURIComponent((location.hash||'#home').slice(1))||'home';}
function markNav(){var r=curRoute(),g=GROUP[r.split('/')[0]]||'home';
  $$('#nav a[data-r]').forEach(function(a){var d=a.getAttribute('data-r'),on=r===d||r.indexOf(d+'/')===0;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  $$('#nav>a,#tabbar a').forEach(function(a){var on=a.getAttribute('data-g')===g;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');});railSol();}

var V=$('#view'),first=true,BARRE=$('#barre'),RET=null,STK=[],POS={},SRC=null,VT=null,REMPL='',VUE='',NG='';
var OBS=('IntersectionObserver' in window)?new IntersectionObserver(function(L){BARRE.classList.toggle('petit',!L[L.length-1].isIntersecting);},{rootMargin:'-64px 0px 0px 0px'}):null;
// o = {immersif, dock, retour} : écran plein (sans onglets), actions sous le pouce, bouton Retour propre à l'écran
function setView(html,title,o){o=o||{};var r=curRoute(),B=document.body.classList;
  html=String(html).replace(/--tc2?:(#[0-9a-fA-F]{6})/g,function(m,c){return m.slice(0,m.indexOf(':')+1)+cable(c);});
  V.innerHTML=html;V.classList.remove('etabli');VUE=r;RET=o.retour||null;if(r.indexOf('labo/')===0&&title&&title!=='Labo')S.lastT=title;
  $('#topTitle').textContent=title||'Révision E4';document.title=(title?title+' · ':'')+'Révision E4';
  B.toggle('immersif',!!o.immersif);B.toggle('avecdock',!!o.dock);B.toggle('accueil',r==='home');if(r!=='home')B.remove('surpage');teinte();
  var b=$('#tbBack'),p=RET||parentDe(r);b.hidden=!p;BARRE.classList.toggle('avecretour',!!p);
  $('#tbDate').textContent=r==='home'?fmtDay(new Date()).replace(/^./,function(c){return c.toUpperCase();}):'';
  var h=$('h1',V);if(OBS){OBS.disconnect();if(h)OBS.observe(h);}BARRE.classList.toggle('petit',!h);
  $$('.apercu .vue',V).forEach(function(b){fixe(b);});defile(V);}
function retour(){if(RET){RET();return;}var p=parentDe(curRoute())||'home';if(STK.length>1)history.back();else{REMPL='retour';location.replace('#'+p);}}
// passe à un écran voisin sans empiler l'historique (exercice suivant, précédent)
function voisin(h,sens){REMPL=sens||'avant';location.replace(h);}
function enVue(el){if(!el||!document.contains(el))return false;var r=el.getBoundingClientRect();return r.width>0&&r.top>50&&r.bottom<innerHeight;}
var LEARN=['t','ex','ep','phys','blanc','exam','cible','flash','labo'];
document.addEventListener('pointerdown',function(){if(VT)VT.skipTransition();},true);
// le titre touché dans une liste devient le titre de la page : on retient d'où l'on part
document.addEventListener('click',function(ev){var a=ev.target.closest&&ev.target.closest('a[href^="#"],[data-etape]'),b=a&&!a.closest('.rail,.tabbar,.feuille')&&a.querySelector('b');SRC=b?{el:b,t:Date.now()}:null;},true);
function route(){
  var h=curRoute(),p=h.split('/'),av=STK[STK.length-1],racine=TABS.some(function(x){return x[0]===h;}),sens='avant';closeSearch();if(window.UI)UI.ferme({nav:true,vite:true});
  if(av!==undefined&&av!==h)POS[av]=window.scrollY;
  if(REMPL){sens=REMPL;STK.pop();STK.push(h);}
  else if(STK.length>1&&STK[STK.length-2]===h){STK.pop();sens='retour';}
  else if(racine){STK=[h];sens='plat';}
  else if(av!==h)STK.push(h);
  REMPL='';
  if(LEARN.indexOf(p[0])>=0&&!(p[0]==='labo'&&p.length<2)){S.last='#'+h;save();}
  var salle=(p[0]==='reseau'&&!RZKO&&rzLu().vue!=='liste')||RZP;
  var run=function(){
    if(p[0]!=='exam')enterExam(false);rzRoute(p);
    document.body.classList.toggle('labwide',p[0]==='labo'&&p.length>1);if(p[0]!=='labo'&&window.LAB&&LAB.leave)LAB.leave();if(p[0]!=='flash'&&FCS&&FCS.cur){FCS.cur=null;FCS.queue=null;}
    try{switch(p[0]){
      case 'home':vHome();break; case 'today':vToday();break; case 'seance':vSeance();break; case 'themes':vThemes();break; case 'train':vTrain();break; case 'more':vMore();break;
      case 'prio':vPrio();break; case 'compte':vCompte();break; case 'confidentialite':vConfid();break; case 'bienvenue':vMore();welcomeOpen(true);break; case 'phys':vPhysTool(p[1]);break; case 'mesepreuves':vMesEp();break; case 't':vTheme(p[1],p[2]||'cours',+p[3]||1,p[4]);break; case 'ex':vOne(p[1]);break;
      case 'find':vFind(p.slice(1).join('/'));break; case 'blancs':vBlancs();break; case 'blanc':vBlanc(+p[1]);break;
      case 'cible':vCible();break; case 'quiz':if(p[1])quizBaie(p[1],p[2]);else if(QZ&&QZ.baie)QZ=null;vQuiz();break; case 'flash':if(p[1])cartesBaie(p[1],p[2]);else if(FCS&&FCS.baie)FCS=null;vFlash();break; case 'pomo':vPomo();break; case 'exam':vExam(+p[1]);break; case 'badges':vBadges();break; case 'notes':vNotes();break; case 'settings':vSettings();break; case 'err':vErr(+p[1]||1);break; case 'stats':vStats();break; case 'reseau':vReseau(p);break; case 'schema':if(!SchemasVue.page(p[1]))vHome();break; case 'save':vSave();break; case 'labo':vLabo(p.slice(1));break; case 'outils':vOutils(p[1]||'calc',p.slice(2).join('/'));break; case 'ep':vEp(p.slice(1));break;
      default:vHome();}}catch(e){console.error(e);setView(vide('Cet écran ne s’est pas ouvert',esc(e.message),'<a class="btn pri" href="#home">Revenir à l’accueil</a>'),'Erreur');}
    var g=GROUP[p[0]]||'home';if(g!==NG){NG=g;renderNav();}else markNav();paintPomo();paintSess();
    window.scrollTo(0,sens==='retour'?POS[h]||0:0);
  };
  var src=SRC&&Date.now()-SRC.t<900&&enVue(SRC.el)?SRC.el:null;SRC=null;
  if(!first&&!RM&&!salle&&document.startViewTransition&&!document.hidden){
    if(VT)VT.skipTransition();
    document.documentElement.dataset.sens=sens;
    var h1=$('h1',V),mv=[];
    if(sens==='avant'&&src){src.style.viewTransitionName='titre';mv.push(src);}else if(sens==='retour'&&enVue(h1)){h1.style.viewTransitionName='titre';mv.push(h1);}
    var relie=mv.length>0;
    try{var vt=VT=document.startViewTransition(function(){mv.forEach(function(x){x.style.viewTransitionName='';});run();if(!relie)return;
        var c=sens==='retour'?$$('a',V).filter(function(a){return a.getAttribute('href')==='#'+av;}).map(function(a){return $('b',a);})[0]:$('h1',V);if(c&&enVue(c)){c.style.viewTransitionName='titre';mv.push(c);}}),
      noop=function(){},fini=function(){mv.forEach(function(x){x.style.viewTransitionName='';});if(VT===vt)VT=null;};
      vt.ready.catch(noop);vt.updateCallbackDone.catch(noop);vt.finished.then(fini,fini);}
    catch(e){VT=null;run();}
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
    var sc=document.createElement('script');sc.src=labAsset('lab/core.js');sc.onload=function(){res();};sc.onerror=function(){labLoading=null;rej(new Error('Hors connexion, il faut avoir déjà ouvert l’appli une fois en ligne. L’application Windows, elle, contient tout.'));};
    document.head.appendChild(sc);});
  return labLoading;}
function vLabo(args){
  if(!window.LAB)setView('<div class="empty" role="status"><span class="charge" aria-hidden="true"></span><h1>Le labo s’ouvre</h1></div>','Labo');
  loadLab().then(function(){if(curRoute().split('/')[0]==='labo')LAB.route(args);}).catch(function(e){setView(vide('Le labo ne s’est pas chargé',esc(e.message),'<button type="button" class="btn pri big" id="labre">Réessayer</button>'),'Labo');$('#labre').onclick=route;});}
window.REVAPI={get S(){return S;},save:save,addXP:addXP,toast:toast,md:md,esc:esc,ico:ico,gico:gico,setView:setView,confetti:confetti,centerOf:centerOf,
  renderNav:renderNav,EXI:EXI,theme:theme,labResult:labResult,labKind:labKind,lvlChip:lvlChip,checkBadges:checkBadges,version:function(){return VERSION;},
  desk:function(){return DESK;},route:function(){return curRoute();},RM:RM,codeBlock:codeBlock,lig:lig,noeud:noeud,tete:tete,typo:typo,F:F,demande:demande,demandeTexte:demandeTexte};

/* ================= ACCUEIL ================= */
function blancOf(id){return REV.blancs.filter(function(x){return x.id===+id;})[0];}
// où reprendre : épreuve blanche, séance du jour, puis le dernier exercice, chapitre ou labo ouvert
function reprise(){var E=S.examCur,b=E&&blancOf(E.id);
  if(b&&(E.phase==='run'||E.phase==='grade'))return {h:'#exam/'+b.id,t:b.title,l:E.phase==='run'?'Ton épreuve blanche est en cours.':'Il te reste à corriger ta copie.',c:cable(b.color),a:'Continuer'};
  if(sessActive()){var s=S.sess,st=s.plan.steps[s.i];return {h:'#seance',t:st.title,l:'Étape '+(s.i+1)+' sur '+s.plan.steps.length+' de ta séance, '+st.min+' min.',c:KIND[st.kind][1],a:'Continuer'};}
  var p=String(S.last||'').replace(/^#/,'').split('/'),t,e;
  if(p[0]==='ex'&&(e=EXI[p[1]])){t=theme(e.t)||{};var se=S.ex[e.id]||{};
    if(se.last==='ok'&&!e.blanc){var bx=baieDe(e.t,0,e.id),B=bx?bx.b.ex:[],k=B.indexOf(e.id),sv=B.slice(k+1).concat(B.slice(0,k)).filter(function(i){return rzEtat(i)!==2;})[0],ch=bx&&!sv&&bx.b.chap>=0?bx.b.chap+1:-1,fs=(t.fiche||[])[ch];
      // on reste dans la baie tant qu'il y reste un exercice, puis on passe au cours suivant
      if(sv)return {h:'#ex/'+sv,t:EXI[sv].title,l:'L’exercice suivant.',c:cable(t.color),a:'Continuer'};if(fs&&!coursLu(t.id,ch))return {h:coursH(t.id,ch),t:fs.h,l:'Le chapitre suivant.',c:cable(t.color),a:'Continuer'};
      var L=t.exs||[],nx=L.slice(L.indexOf(e)+1).filter(function(x){return !(S.ex[x.id]||{}).ok;})[0];if(!nx)return null;return {h:'#ex/'+nx.id,t:nx.title,l:'L’exercice suivant en '+t.name+'.',c:cable(t.color),a:'Continuer'};}
    return {h:'#ex/'+e.id,t:e.title,l:(se.a?'Ta réponse est commencée. ':'')+t.name+', niveau '+LVL[e.lvl].n.toLowerCase()+'.',c:cable(t.color),a:'Continuer'};}
  if(p[0]==='t'&&(t=theme(p[1]))){var f=(t.fiche||[])[+p[4]];
    if(p[2]==='cours'&&f)return {h:S.last,t:f.h,l:'Chapitre '+(+p[4]+1)+' sur '+t.fiche.length+' du cours '+t.name+'.',c:cable(t.color),a:'Continuer'};
    return {h:S.last,t:t.name,l:p[2]==='ex'?'Tu étais dans les exercices.':p[2]==='notes'?'Tu écrivais tes notes.':'Tu lisais le cours.',c:cable(t.color),a:'Continuer'};}
  if(p[0]==='blanc'&&(b=blancOf(p[1]))){var x=exStats(b.qs);return {h:S.last,t:b.title,l:'Sujet blanc, '+x.att+' question'+(x.att>1?'s':'')+' sur '+x.n+' traitée'+(x.att>1?'s':'')+'.',c:cable(b.color),a:'Continuer'};}
  if(p[0]==='labo'&&p.length>1&&S.lastT)return {h:S.last,t:S.lastT,l:'Tu étais au labo.',c:F('aqua'),a:'Continuer'};
  return null;}
function mois(d){return d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});}
// les épreuves au bout du fil : celles de l'élève, sinon les dates officielles communes
function auBout(){var now=Date.now(),own=mepList().filter(function(x){return mepTime(x)>now;}).slice(0,3).map(function(x){return {t:x.l||mepKind(x.k)[1].split(' — ')[0],s:mois(new Date(mepTime(x))),k:x.k,d:mepTime(x)};});
  if(own.length)return own;
  var E=examInfo(),L=Planner.OFFICIAL.map(function(o){var d=Planner.at(o.d,o.h);return {t:o.court,a:o.a,s:mois(d),d:+d};}).filter(function(o){return o.d>now;});
  L.push({t:'E4',a:'l’E4',s:E.exact?mois(E.date):'Note ta date',d:E.exact?+E.date:9e15});
  return L.filter(function(o){return o.d>now;}).sort(function(a,b){return a.d-b.d;}).slice(0,3);}
/* ---------- accueil : la salle, et trois choses par-dessus (les jours sur le cœur, le prochain exercice, « Continuer ») ---------- */
// le prochain exercice : celui de la séance en cours, celui qu'on a laissé, sinon le premier du jour
function cible(R){var st,id=null,o={a:Object.keys(S.ex).length?'Continuer':'Commencer'},m=/^#ex\/(.+)$/.exec((R||{}).h||'');
  if(R&&/^#exam\//.test(R.h))return {t:R.t.split(/\s:\s/)[0],l:R.l,h:R.h,a:R.a};
  if(sessActive()){st=S.sess.plan.steps[S.sess.i]||{};o.h='#seance';o.a='Continuer';if(st.ids&&(st.kind==='ex'||st.kind==='err'))id=st.ids[Math.min(S.sess.k||0,st.ids.length-1)];if(!EXI[id])return {t:st.title,l:R?R.l:'',h:o.h,a:o.a};o.l='Étape '+(S.sess.i+1)+' sur '+S.sess.plan.steps.length+' de ta séance';}
  else{var d=/^#t\/([^/]+)\/cours\/1\/(\d+)$/.exec((R||{}).h||''),f=d&&((theme(d[1])||{}).fiche||[])[+d[2]],neuf=!Object.keys(S.ex).length&&!Object.keys(S.lu).length,x1,b1;
    if(f&&!coursLu(d[1],+d[2]))return cibleCours(d[1],+d[2],'Continuer');
    id=m&&EXI[m[1]]?m[1]:f?exChap(d[1],+d[2]).filter(function(i){return rzEtat(i)!==2;})[0]:null;id=id||rzJour().premier;
    if(neuf&&id&&(x1=baieDe(EXI[id].t,0,id))){b1={t:x1.b.t,chap:0};if(b1.t&&coursCle(b1))return cibleCours(b1.t,b1.chap,'Commencer');}}
  var e=EXI[id];if(!e)return {t:'Tout est à jour',l:'C’est le bon moment pour un sujet blanc complet',h:'#blancs',a:'Choisir un sujet'};
  var x=S.ex[id]||{},t=theme(e.t)||{};o.id=id;o.t=e.title;o.h=o.h||'#ex/'+id;
  o.l=o.l||(t.name?t.name+', ':'')+(rzEtat(id)===1?'à revoir':x.a&&!x.last?'ta réponse est commencée':'niveau '+LVL[e.lvl].n.toLowerCase());var bx=baieDe(e.t,0,id);if(bx&&coursCle(bx.b))o.b=[coursLu(bx.b.t,bx.b.chap)?'Revoir le cours':'Voir le cours',coursH(bx.b.t,bx.b.chap),coursCle(bx.b)];return o;}
function cibleCours(t,c,a){var f=theme(t).fiche[c],e=exChap(t,c).filter(function(i){return rzEtat(i)!==2;})[0];return {t:f.h,l:'Cours, '+court(theme(t)),h:coursH(t,c),a:a,id:'cours/'+t+'/'+c,b:e?['S’exercer','#ex/'+e,e]:null};}
function vHome(){var run=sessActive(),P=run?S.sess.plan:todayPlan(),R=reprise(),C=cible(R),de=run?S.sess.i:0;
  var L=P.steps.slice(de,de+3),B=auBout(),j=B[0]?Planner.daysUntil(Date.now(),new Date(B[0].d)):null,J=rzJours(),T=rzTous(),n=T.filter(function(i){return rzEtat(i)===2;}).length,col=function(i){return L[i]?KIND[L[i].kind][1]:'var(--l1)';};
  // « 5 exercices : SQL » : le sujet d'abord, la quantité dessous
  var et=function(s){var p=/^(.+?) \((.+)\)$/.exec(s.title),m=p?[0,p[2],p[1]]:/^(.+?) : (.+)$/.exec(s.title)||[0,'',s.title];return '<b>'+esc(m[2])+'</b><small>'+(m[1]?esc(m[1]==='Lab'?'Labo':m[1])+', ':'')+s.min+'&nbsp;min</small>';};
  var h='<div class="acc"><section class="sal" id="sal"><div class="sal-f" aria-hidden="true"></div><a class="sal-x" href="#reseau" draggable="false"><span class="sr">Explorer le réseau, '+(n?pl(n,'voyant allumé','voyants allumés')+' sur '+T.length:T.length+' voyants à allumer')+'</span></a>'+
    '<div class="sal-t"><p class="sr">'+esc(J.phrase)+'</p><h1>'+esc(C.t)+'</h1><p>'+esc(C.l)+'</p><div class="sal-b"><a class="btn pri big" href="'+esc(C.h)+'"'+(C.id?' data-plonge="'+esc(C.id)+'"':'')+'>'+C.a+'</a>'+(C.b?'<a class="btn big sec2" href="'+esc(C.b[1])+'" data-plonge="'+esc(C.b[2])+'">'+C.b[0]+'</a>':'')+'</div></div></section>';
  h+='<div class="acc-b">'+(run?'':'<div class="qk-short"><span>Peu de temps ?</span>'+shortBtns()+'</div>')+'<button type="button" class="champq" data-opensearch>'+ico('search')+'<span>Un masque, un port, une formule…</span><kbd>Ctrl K</kbd></button><ol class="voie">';
  // un cours, un labo ou un sujet blanc laissé ouvert se reprend ici
  if(R&&R.h&&R.h!==C.h&&!/^#(ex|exam|seance)(\/|$)/.test(R.h))h+='<li class="rep" style="--tc:'+R.c+';--nx:'+col(0)+'">'+noeud()+'<a href="'+esc(R.h)+'"><b>'+esc(R.t)+'</b><small>'+esc(R.l)+'</small></a></li>';
  L.forEach(function(s,i){h+='<li style="--tc:'+col(i)+';--nx:'+col(i+1)+'">'+noeud()+'<a href="#today" data-etape="'+(de+i)+'">'+et(s)+'</a></li>';});
  if(j>0)h+='<li class="jours" style="--j:'+j+';--m:'+Math.max(1,j/28).toFixed(2)+'"><span><b>'+j+'</b> jour'+(j>1?'s':'')+' avant '+esc(B[0].a||B[0].t)+'</span></li>';
  else if(j===0)h+='<li class="jours" style="--j:0;--m:1"><span><b>Aujourd’hui</b> '+esc(B[0].t)+'</span></li>';
  B.forEach(function(x){h+='<li class="epr">'+noeud('fin')+'<a href="#mesepreuves"><b>'+esc(x.t)+'</b><small>'+esc(x.s)+'</small></a></li>';});
  setView(h+'</ol><div id="homeInstall">'+installBanner()+'</div></div>','Aujourd’hui');salOuvre();}
/* ---------- la salle de l'accueil : l'image fixe d'abord, la vraie salle ensuite, rien pendant qu'on défile ---------- */
var FXM=null,FXP=null,SALT=0,SALD=null;
function loadFixe(){return FXM?Promise.resolve(FXM):window.FIXE?Promise.resolve(FXM=window.FIXE):import('./reseau/fixe.js'+(VERSION&&VERSION!=='dev'?'?v='+VERSION:'')).then(function(m){return FXM=m;});}
function fixe(boite,vague,fin){return loadFixe().then(function(m){return m.peindre(boite,{secteurs:rzSect(),etat:rzEtat,lu:RZAPI.lu,jour:rzJour(),jours:rzJours(),vague:vague,fin:fin});}).catch(function(e){console.warn(e);return false;});}
// la 3D ne remplace l'image que si l'appareil suit, et si l'élève n'a pas demandé la liste ou des animations réduites
function salle3D(){var s=rzLu();return !RM&&!RZKO&&!window.FIXE&&s.vue!=='liste'&&!(s.faible&&Date.now()-s.faible<2592e6)&&!(navigator.deviceMemory&&navigator.deviceMemory<=2);}
function salOuvre(){var s=$('#sal'),f=$('.sal-f',s),neuf=!RM&&rzLu().jour!==dayKey(),vit=RZ&&salle3D();if(neuf)rzNote('jour',dayKey());salDefile();
  if(vit){s.classList.add('vivante');if(RZ.chez()){RZ.ajuster(s.offsetHeight);RZ.relire();}else RZ.accueillir(s.offsetHeight);FXP=null;fixe(f);return;}
  FXP=fixe(f,neuf,function(){if(salle3D())(window.requestIdleCallback||setTimeout)(salVivante,{timeout:900});});}
function salVivante(){if(curRoute()!=='home'||!salle3D()||document.hidden&&!RZ)return;
  loadReseau().then(function(m){if(!m.possible())throw new Error('3D');return m.monter(rzHote(),RZAPI);}).then(function(z){return z.pret().then(function(){return z;});}).then(function(z){var s=$('#sal');RZ=z;if(curRoute()!=='home'||!s||z.chez())return;if(s.querySelector(':active')){setTimeout(salVivante,400);return;}z.accueillir(s.offsetHeight,function(){s.classList.add('vivante');salDefile();});}).catch(function(e){console.warn(e);});}
function salFaible(){rzNote('faible',Date.now());var s=$('#sal');if(s)s.classList.remove('vivante');setTimeout(function(){if(curRoute()==='home'){rzFermer();if(RZM)RZM.jeter();RZ=null;}},600);}
// en haut de page, tout est de nuit : la barre du téléphone et les boutons de la fenêtre suivent
function salDefile(){var s=$('#sal'),y=window.scrollY,h=s?s.offsetHeight:0,B=document.body.classList;B.toggle('surpage',!!s&&y>h-90);teinte();railSol();if(!s||!RZ||!RZ.chez())return;if(y!==SALD){SALD=y;RZ.pause(true);}clearTimeout(SALT);SALT=setTimeout(function(){if(RZ&&RZ.chez())RZ.pause(window.scrollY>h*.5);},150);}
// PC, thème clair : ce qui est au-dessus de la salle est blanc, ce qui est au-dessus de la page est noir.
// La bascule se fait dans le fondu (.sal::after, 270 px), là où blanc et noir se lisent aussi bien l'un que l'autre ; autour, couleurs franches.
function railSol(){var s=$('#sal');if(!s||document.documentElement.getAttribute('data-theme')!=='light')return;var l=s.getBoundingClientRect().bottom-184;
  $$('.rail .marque,.rail #nav a,.rail #nav a>*,#sideSync,#railGo').map(function(e){var r=e.getBoundingClientRect();return [e,l-(r.top+r.bottom)/2];}).forEach(function(x){x[0].classList.toggle('nuit',x[1]>0);x[0].classList.toggle('seuil',Math.abs(x[1])<80);});}
window.addEventListener('scroll',function(){if(curRoute()==='home')salDefile();},{passive:true});
window.addEventListener('resize',function(){var s=$('#sal');if(!s)return;clearTimeout(SALT);if(RZ&&RZ.chez())RZ.ajuster(s.offsetHeight);SALT=setTimeout(function(){var b=$('.sal-f',s);if(b)fixe(b);salDefile();},120);});
document.addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('[data-plonge]');if(!b||ev.ctrlKey||ev.metaKey||ev.shiftKey)return;var id=b.getAttribute('data-plonge'),h=b.getAttribute('href'),J=rzJour().ids,ids=J.indexOf(id)>=0?J:null;
  if(!$('.sal.vivante')||!RZ||!RZ.chez()||window.scrollY>40){if(ids&&/^#ex/.test(h))LX.ids=ids.slice();return;}ev.preventDefault();rzQuitte();if(!RZ.plonger(id,ids||undefined,h)){document.documentElement.classList.remove('quitte');location.hash=h;}});
// le reste de la page s'efface pendant que la caméra part
function rzQuitte(){var R=document.documentElement;R.classList.add('quitte');setTimeout(function(){R.classList.remove('quitte');},420);}
// glisser sur la salle : on y entre, et le geste continue dedans
var SALG=null;document.addEventListener('pointerdown',function(ev){SALG=ev.target.closest&&ev.target.closest('.sal-x')&&!ev.button?{id:ev.pointerId,x:ev.clientX,y:ev.clientY,type:ev.pointerType}:null;});
document.addEventListener('pointermove',function(ev){var g=SALG;if(!g||g.va||ev.pointerId!==g.id)return;var dx=Math.abs(ev.clientX-g.x),dy=Math.abs(ev.clientY-g.y);if(dx<9||dx<dy*1.4)return;if(!RZ||!RZ.chez()){SALG=null;return;}g.va=1;g.x=ev.clientX;g.y=ev.clientY;g.t=ev.timeStamp;location.hash='#reseau';});
['pointerup','pointercancel'].forEach(function(t){document.addEventListener(t,function(){SALG=null;});});
// panneau de brassage : un port par thème ; voyant vert = maîtrisé (80 % et plus), ambre = en cours,
// ambre clignotant = au programme d'aujourd'hui, éteint = pas commencé
/* ================= LE RÉSEAU : tout le programme dans une salle qu'on explore =================
   La salle (reseau/) et Three.js ne sont chargés qu'à l'ouverture. « Liste » montre et fait la même chose sans 3D :
   c'est aussi ce qui s'affiche si l'appareil ne sait pas dessiner la salle ou si les animations sont réduites.
   Adresses : #reseau, #reseau/<zone>, #reseau/<zone>/<baie>. L'exercice garde la sienne : #ex/<id>. */
var RZM=null,RZ=null,RZKO='',RZX=null,RZP=false,RZS=null,RZT=null,RZK='btsE4reseau.v1';
function rzLu(){try{return JSON.parse(localStorage.getItem(RZK))||{};}catch(e){return {};}}
function rzNote(k,v){var s=rzLu();s[k]=v;try{localStorage.setItem(RZK,JSON.stringify(s));}catch(e){}}
function rzSect(){return RZS||(RZS=Reseau.secteurs(REV,court));}
function rzEtat(id){return Reseau.etat(S.ex[id]);}
function rzZone(id){var r=null;rzSect().forEach(function(s){s.zones.forEach(function(z){if(z.id===id)r=z;});});return r;}
// les exercices du jour : ceux du programme (ou de la séance en cours), et par lequel commencer
function rzJour(){var P=sessActive()?S.sess.plan:todayPlan(),ids=[],R=reprise(),m=R&&/^#ex\/(.+)$/.exec(R.h||'');(P.steps||[]).forEach(function(s){if(s.kind==='err'||s.kind==='ex')(s.ids||[]).forEach(function(i){if(EXI[i]&&ids.indexOf(i)<0)ids.push(i);});});
  ids=ids.slice(0,14);if(m&&EXI[m[1]]&&rzEtat(m[1])!==2&&ids.indexOf(m[1])<0)ids.unshift(m[1]);
  var p=ids.filter(function(i){return rzEtat(i)!==2;})[0]||null;if(!p)rzSect().some(function(s){return s.zones.some(function(z){return z.baies.some(function(b){return b.ex.some(function(i){if(rzEtat(i)!==2){p=i;return true;}});});});});
  return {ids:ids,premier:p};}
function rzJours(){var x=auBout()[0],j=x&&x.d<8e15?Planner.daysUntil(Date.now(),new Date(x.d)):null;if(j==null||j<0){var n=rzTous().filter(function(i){return rzEtat(i)===2;}).length;return {n:String(n),mot:n>1?'réussis':'réussi',phrase:'Note la date de tes épreuves'};}
  return {n:String(j),mot:j>1?'jours':'jour',phrase:j>0?pl(j,'jour')+' avant '+(x.a||x.t):'C’est aujourd’hui : '+x.t};}
function rzTitre(id){return (EXI[id]||{}).title||id;}
function rzRetour(){var p=curRoute().split('/'),h=p.length>2?'reseau/'+p[1]:p.length>1?'reseau':'';if(!h){for(var i=STK.length-2;i>=0&&STK[i].indexOf('reseau')===0;)i--;if(i<0||i===STK.length-2)return retour();var n=STK.length-1-i;STK=STK.slice(0,i+1).concat('reseau');return history.go(-n);}if(STK.length>1&&STK[STK.length-2]===h)history.back();else voisin('#'+h,'retour');}
var RZAPI={cleCours:coursCle,lu:function(b){return !!coursCle(b)&&coursLu(b.t,b.chap);},actions:baieActions,labos:labosFeuille,page:function(b,k){return baieActions(b).filter(function(a){return a.k===k;})[0].h;},
  calme:RM,faible:salFaible,secteurs:rzSect,etat:rzEtat,titre:rzTitre,jour:rzJour,jours:rzJours,ico:function(n){return ico({prec:'retour',suiv:'chev'}[n]||n);},retour:rzRetour,
  niveau:function(v){if(v===undefined){var q=rzLu().q;return q&&Date.now()-q.d<6048e5?q.n:1;}rzNote('q',{n:v,d:Date.now()});},
  aller:function(h,sens){if(sens)voisin('#'+h,sens>0?'avant':'retour');else location.hash='#'+h;},
  // la page de l'exercice se met en place sous la salle, pendant que l'écran du serveur s'ouvre
  ouvrir:function(id,ids,page){var m=/^#t\/(.+)\/cours\/1\/(\d+)$/.exec(page||'');if(ids)LX.ids=ids.slice();RZX=id||(m?'cours/'+m[1]+'/'+m[2]:null);RZP=true;rzInerte(false);location.hash=page||'#ex/'+id;},
  revenu:function(){if(curRoute().indexOf('reseau')===0)rzDessous();},allume:function(){},
  liste:function(){rzNote('vue','liste');rzFermer();vReseau(curRoute().split('/'));window.scrollTo(0,0);},
  lent:function(){toast('La salle est trop lourde pour cet appareil ?','Voir en liste',RZAPI.liste);},
  perdu:function(){RZ=null;},
  intrus:function(id){return [SECRETS[id].n,(rzLu().vus||{})[id]?'Déjà trouvé':'Que fait-'+SECRETS[id].p+' ici ?'];},secret:rzSecret,
  panne:function(m){RZKO=m;rzFermer();if(RZM)RZM.jeter();RZ=null;if(curRoute().indexOf('reseau')===0)vReseau(curRoute().split('/'));}};
function rzHote(){var h=$('#rz');if(!h){h=document.createElement('section');h.id='rz';h.className='rz';h.hidden=true;h.setAttribute('aria-label','Le réseau');document.body.appendChild(h);}return h;}
function rzInerte(on){$$('body>*').forEach(function(e){if(e.id!=='rz'&&e.id!=='toasts'&&e.id!=='fx'&&e.id!=='splash'&&!/^(SCRIPT|STYLE)$/.test(e.tagName)&&!e.classList.contains('feuille')&&!e.classList.contains('voile'))e.toggleAttribute('inert',on);});document.documentElement.classList.toggle('enreseau',on);teinte();}
function rzDessous(){setView('<h1 class="sr">Le réseau</h1>','Le réseau');rzInerte(true);}
function rzFermer(){if(RZ)RZ.cacher();else{var h=$('#rz');if(h)h.hidden=true;}rzInerte(false);}
// à chaque changement d'écran : la salle se range, sauf si elle vient d'ouvrir elle-même l'exercice
function rzRoute(p){if(p[0]==='reseau')return;if(p[0]==='home'&&RZ&&salle3D()){RZX=null;rzInerte(false);return;}if(p[0]==='ex'){if(RZX)RZX=p[1];}else if(p[0]==='t'&&p[4]!=null){if(RZX)RZX='cours/'+p[1]+'/'+p[4];}else RZX=null;if(RZP){RZP=false;return;}if(RZ||$('#rz')){rzFermer();if(RZM)RZM.oublier(RZX?9e5:9e4);}}
function rzTous(){return rzSect().reduce(function(a,s){return s.zones.reduce(function(b,z){return b.concat(rzIds(z));},a);},[]);}
// la salle en petit, avec la vraie progression : dans Progression
function rzApercu(cl){var T=rzTous(),n=T.filter(function(i){return rzEtat(i)===2;}).length;
  return '<a class="apercu '+(cl||'')+'" href="#reseau"><span class="vue" aria-hidden="true"></span><span class="lt"><b>Le réseau</b><small>'+(n?pl(n,'voyant allumé','voyants allumés')+' sur '+T.length:T.length+' voyants à allumer')+'</small></span></a>';}
function loadReseau(){return RZM?Promise.resolve(RZM):import('./reseau/reseau.js'+(VERSION&&VERSION!=='dev'?'?v='+VERSION:'')).then(function(m){return RZM=m;});}
function vReseau(p){var vue=rzLu().vue;if(RZKO||(vue?vue==='liste':RM))return vReseauListe(p);
  var h=rzHote(),ex=RZX;RZX=null;if(RZM&&RZM.instance()){RZ=RZM.instance();var maison=RZ.chez()&&$('#sal');if(maison){rzQuitte();setTimeout(function(){if(curRoute().indexOf('reseau')===0)rzDessous();},240);}else if(!ex||!h.hidden)rzDessous();try{RZ.montrer(p[1],p[2],ex);if(maison&&SALG&&SALG.va)RZ.saisir(SALG);}catch(e){console.error(e);RZAPI.panne('La salle s’est arrêtée.');}if(ex&&h.hidden===false&&!RZ.etat().trou)rzDessous();teinte();return;}
  rzDessous();h.hidden=false;h.innerHTML='<div class="rz-att" role="status"><span class="charge" aria-hidden="true"></span><span>La salle s’ouvre</span></div>';
  loadReseau().then(function(m){if(!m.possible())throw new Error('Cet appareil n’affiche pas la 3D.');return m.monter(h,RZAPI);}).then(function(z){RZ=z;var q=curRoute().split('/');if(q[0]!=='reseau'){z.cacher();return;}z.montrer(q[1],q[2]);rzInerte(true);h.classList.add('pret');}).catch(function(e){console.warn(e);RZAPI.panne(/3D/.test(e.message)?e.message:'La salle n’a pas pu se charger.');});}
/* les intrus de la salle : chacun apprend une notion, rien d'indispensable n'est caché (la liste les donne tous) */
function rzTab(L){return '<table><tbody>'+L.map(function(l){return '<tr><td><b>'+l[0]+'</b></td><td>'+l[1]+'</td></tr>';}).join('')+'</tbody></table>';}
var SECRETS={
  theiere:{n:'Une théière',p:'elle',t:'La théière a répondu 418',lien:['#t/web','Revoir le web et les API'],h:'<p>Tu lui as demandé un café. Elle a répondu <code>418 I’m a teapot</code> : « je suis une théière ». Ce code vient d’un poisson d’avril de 1998, la RFC 2324. Il est encore réservé aujourd’hui, à cause de cette blague.</p><p><strong>Le premier chiffre dit déjà presque tout :</strong></p>'+rzTab([['2xx','C’est fait : 200 OK, 201 créé'],['3xx','C’est ailleurs : 301 déplacé'],['4xx','La requête a un problème : 404 introuvable'],['5xx','Le serveur a un problème : 500 erreur interne']])+'<p>À ne pas confondre : <strong>401</strong>, tu n’es pas authentifié ; <strong>403</strong>, le serveur a compris mais te refuse l’accès.</p>'},
  canard:{n:'Un canard en plastique',p:'il',t:'Explique-lui ton code',lien:['#t/prog','Revoir la programmation'],h:'<p>C’est une vraie méthode de débogage, racontée dans un livre de 1999, <i>The Pragmatic Programmer</i>. Quand un programme ne marche pas, explique-le à voix haute au canard, <strong>ligne par ligne</strong> : ce que la ligne doit faire, puis ce qu’elle fait vraiment.</p><p>L’erreur est souvent là où les deux ne disent pas la même chose :</p><pre><code>for (int i = 0; i &lt;= 5; i++)  // tableau de 5 cases</code></pre><p>« Je parcours les 5 cases, de 0 à… 5. » Cela fait 6 tours : la case 5 n’existe pas, il fallait écrire <code>i &lt; 5</code>.</p><p>Ça marche aussi en oral : explique ton projet au canard avant de l’expliquer au jury.</p>'},
  cable:{n:'Un câble débranché',p:'il',t:'Toujours commencer par la couche 1',lien:['#t/proto','Revoir les protocoles'],h:'<p>Avant de soupçonner le DNS, le pare-feu ou la table de routage, vérifie que le câble est branché. On dépanne <strong>de bas en haut</strong>, dans l’ordre du modèle OSI :</p>'+rzTab([['Couche 1','Câble, voyant du port, interface active'],['Couche 2','VLAN, table MAC, ARP'],['Couche 3','Adresse, masque, passerelle : ping'],['Couches 4 à 7','Port ouvert, service lancé, DNS']])+'<p>Ce que disent les machines quand rien n’est branché :</p>'+rzTab([['Linux','<code>ip link</code> affiche <code>NO-CARRIER</code>'],['Switch Cisco','<code>show interfaces</code> affiche <code>down, line protocol is down (notconnect)</code>']])+'<p>Autre cas : <code>administratively down</code> veut dire que le port est éteint par la configuration. Il faut <code>no shutdown</code>, pas un nouveau câble.</p>'},
  chat:{n:'Un chat endormi',p:'il',t:'Il a choisi l’endroit le plus chaud',lien:['#t/sys','Revoir les systèmes'],h:'<p>Presque toute l’électricité qu’un serveur consomme ressort en <strong>chaleur</strong>. Une baie de 5 kW chauffe comme cinq radiateurs de 1 000 W, jour et nuit : il faut donc la refroidir sans arrêt.</p>'+rzTab([['18 à 27 °C','Température d’air recommandée à l’entrée des serveurs (guide ASHRAE)'],['Allée froide, allée chaude','L’air frais arrive devant, l’air chaud repart derrière, et ils ne se mélangent pas'],['PUE','Énergie totale du site ÷ énergie des serveurs. L’idéal est 1']])+'<p>Exemple : un site consomme 150 kWh, dont 100 kWh pour ses serveurs. Son PUE vaut 150 ÷ 100 = <strong>1,5</strong> : pour 1 kWh de calcul, il dépense 0,5 kWh en plus, surtout en froid.</p>'}};
function rzSecret(id){var s=SECRETS[id],d=rzLu().vus||{},neuf=!d[id];if(!s)return;if(neuf){d[id]=Date.now();rzNote('vus',d);}var n=Object.keys(SECRETS).filter(function(k){return d[k];}).length,T=Object.keys(SECRETS).length;
  UI.feuille({titre:s.t,html:'<div class="rt">'+s.h+'</div><div class="row" style="margin-top:var(--e5)"><a class="btn" href="'+s.lien[0]+'">'+s.lien[1]+'</a><span class="muted small">'+(n===T?'Les '+T+' intrus sont trouvés.':pl(n,'intrus trouvé','intrus trouvés')+' sur '+T+'.')+'</span></div>'});}
/* la même chose, en liste : mêmes zones, mêmes baies, mêmes états, mêmes adresses */
function rzCompte(ids){var n=[0,0,0];ids.forEach(function(i){n[rzEtat(i)]++;});return (n[2]?n[2]+' réussi'+(n[2]>1?'s':'')+', ':'')+(n[1]?n[1]+' à revoir, ':'')+(n[0]===ids.length?pl(ids.length,'exercice')+' à faire':'sur '+ids.length);}
function rzIds(z){return z.baies.reduce(function(a,b){return a.concat(b.ex);},[]);}
function rzNoeud(ids){var ok=ids.filter(function(i){return rzEtat(i)===2;}).length,v=ids.every(function(i){return !rzEtat(i);});return noeud(ok===ids.length?'plein':v?'vide':'',ok===ids.length?'check':'');}
function vReseauListe(p){var z=p[1]&&rzZone(p[1]),b=z&&p[2]&&z.baies[p[2]-1],J=rzJour(),h='<div class="etroit">',bas=/n’affiche pas/.test(RZKO)?'':'<p style="margin-top:var(--e6)"><button type="button" class="btn" data-rz="salle">'+(RZKO?'Réessayer la salle en 3D':'Voir la salle en 3D')+'</button></p>';rzInerte(false);
  if(b){LX={ids:b.ex.slice()};var bx=baieDeH('reseau/'+z.id+'/'+p[2]);h+=bandeau(bx,{h:esc(b.nom)})+baieBtns(bx)+'<h2>Exercices</h2><div class="liste">'+b.ex.map(function(i){return exRow(EXI[i]);}).join('')+'</div>';
    var n=+p[2];h+='<nav class="row" aria-label="Baies voisines" style="margin-top:var(--e5)">'+(n>1?'<a class="btn ghost" href="#reseau/'+z.id+'/'+(n-1)+'">Chapitre précédent</a>':'')+'<span class="sp"></span>'+(n<z.baies.length?'<a class="btn ghost" href="#reseau/'+z.id+'/'+(n+1)+'">Chapitre suivant</a>':'')+'</nav>';}
  else if(z)h+=tete(z.nom,rzCompte(rzIds(z))+'.')+'<div class="liste chl">'+z.baies.map(function(b,i){return lig('#reseau/'+z.id+'/'+(i+1),esc(b.nom),rzCompte(b.ex)+(b.ex.some(function(x){return J.ids.indexOf(x)>=0&&rzEtat(x)!==2;})?', au programme du jour':''),{n:coursCle(b)?'<i class="bdm'+(coursLu(b.t,b.chap)?' lu':'')+'"></i>':rzNoeud(b.ex)});}).join('')+'</div>';
  else{h+=tete('Le réseau',(RZKO?esc(RZKO)+' Voici la même chose en liste. ':'')+esc(rzJours().phrase)+'.');if(J.premier)h+='<div class="row"><a class="btn pri big" href="#ex/'+J.premier+'">Suivre le fil : '+esc(rzTitre(J.premier))+'</a></div>';
    rzSect().forEach(function(s){h+='<h2>'+esc(s.court)+', '+esc(s.nom.charAt(0).toLowerCase()+s.nom.slice(1))+'</h2><div class="liste">'+s.zones.map(function(z){var I=rzIds(z);return lig('#reseau/'+z.id,esc(z.nom),rzCompte(I),{n:rzNoeud(I)});}).join('')+'</div>';});}
  if(!z)h+='<h2>Les intrus de la salle</h2><div class="liste">'+Object.keys(SECRETS).map(function(k){var v=(rzLu().vus||{})[k];return lig('',SECRETS[k].n,SECRETS[k].t,{btn:1,n:noeud(v?'plein':'vide',v?'check':''),attr:'data-rz="secret" data-id="'+k+'"'});}).join('')+'</div>';
  setView(h+bas+'</div>',b?b.court:z?z.nom:'Le réseau');}
document.addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('[data-rz]');if(!b)return;var a=b.getAttribute('data-rz');if(a==='salle'){RZKO='';rzNote('vue','salle');rzNote('faible',0);RZAPI.calme=RM;vReseau(curRoute().split('/'));}else if(a==='voyant'){var vx=baieDe('',0,curRoute().split('/')[1]);if(vx)versBaie(vx.h);else retour();}else if(a==='secret')rzSecret(b.getAttribute('data-id'));});

/* ================= UNE BAIE, UN CHAPITRE : cours, exercices, cartes, quiz et labos se répondent =================
   La même liste d'actions sert devant la baie (3D), dans la liste, à la fin d'un cours, des cartes et d'un quiz.
   S.lu garde les cours lus : « thème:chapitre » → date, ou 0 si l'élève a retiré la marque. */
var BAIES=null,CHAPQ=null;
function baies(){if(BAIES)return BAIES;BAIES=[];rzSect().forEach(function(s){s.zones.forEach(function(z){z.baies.forEach(function(b,i){BAIES.push({b:b,z:z,n:i+1,h:'reseau/'+z.id+'/'+(i+1)});});});});return BAIES;}
function baieDe(t,c,id){var L=baies(),m=id&&L.filter(function(x){return x.b.ex.indexOf(id)>=0;})[0];return m||L.filter(function(x){return x.b.t===t&&x.b.chap===c;})[0]||null;}
// les exercices d'un chapitre, même s'il occupe deux baies
function exChap(t,c){return baies().reduce(function(a,x){return x.b.t===t&&x.b.chap===c?a.concat(x.b.ex):a;},[]);}
function coursCle(b){return b&&b.t&&b.chap>=0&&((theme(b.t)||{}).fiche||[])[b.chap]?'cours/'+b.t+'/'+b.chap:'';}
function coursH(t,c){return '#t/'+t+'/cours/1/'+c;}
function coursLu(t,c){var k=t+':'+c;return k in S.lu?!!S.lu[k]:!!(S.th[t]||{}).revu;}
function coursMarque(t,c,v,el){var k=t+':'+c,neuf=!(k in S.lu);S.lu[k]=v?Date.now():0;if(v&&neuf)addXP(5,el);save();}
function cartesDe(t,c){var L=Reseau.cartes(t,c).map(function(i){return FCI[i];}).filter(Boolean);return c<=0?L.concat(FC.filter(function(x){return x.t===t&&/^[vw]:/.test(x.id);})):L;}
function quizDe(t,c){return Reseau.cartes(t,c).filter(function(i){return i[0]==='q';}).map(function(i){return REV.quiz[+i.slice(1)];}).filter(Boolean);}
// le chapitre d'une question de quiz : pour relire le bon cours après une erreur
function chapQuiz(q){if(!CHAPQ){CHAPQ={};Object.keys(Reseau.CARTES).forEach(function(t){Reseau.CARTES[t].forEach(function(l,c){l.split(' ').forEach(function(i){CHAPQ[i]=[t,c];});});});}var c=CHAPQ['q'+REV.quiz.indexOf(q)];return c?coursH(c[0],c[1]):'#t/'+q[0];}
/* ce qu'on peut faire ici, et par quoi commencer : le cours tant qu'il n'est pas lu, puis les exercices, puis les cartes à revoir */
function baieActions(b){var A=[],cle=coursCle(b),lu=cle&&coursLu(b.t,b.chap),reste=b.ex.filter(function(i){return rzEtat(i)!==2;}),s=b.chap>=0?'/'+b.chap:'',C=b.t?cartesDe(b.t,b.chap):[],now=Date.now(),L=b.t?Reseau.labos(b.t,b.chap):[],pri;
  if(cle)A.push({k:'cours',t:lu?'Relire le cours':'Lire le cours',h:coursH(b.t,b.chap)});
  if(b.ex.length)A.push({k:'ex',t:'S’exercer',h:'#ex/'+(reste[0]||b.ex[0])});
  if(b.blanc)A.push({k:'sujet',t:'Voir le sujet',h:'#blanc/'+b.blanc});
  if(C.length)A.push({k:'cartes',t:'Cartes',h:'#flash/'+b.t+s});
  if(b.t&&quizDe(b.t,b.chap).length>2)A.push({k:'quiz',t:'Quiz',h:'#quiz/'+b.t+s});
  if(L.length)A.push({k:'labo',t:L.length>1?'Labos':'Labo',h:L.length>1?'':L[0].h});
  pri=cle&&!lu?'cours':reste.length||!C.some(function(c){var x=S.fc.cards[c.id];return x&&x.due<=now;})?'ex':'cartes';
  A.forEach(function(a){a.pri=a.k===pri;});return A;}
function baieBtns(x,sauf){var A=baieActions(x.b).filter(function(a){return a.k!==sauf;});if(!A.some(function(a){return a.pri;})&&A[0])A[0].pri=true;
  return '<div class="actes">'+A.map(function(a){var c=' class="btn big'+(a.pri?' pri':'')+'"';return a.h?'<a'+c+' href="'+a.h+'" data-lx="'+x.h+'">'+a.t+'</a>':'<button type="button"'+c+' data-labos="'+x.h+'">'+a.t+'</button>';}).join('')+'</div>';}
function baieDeH(h){return baies().filter(function(x){return x.h===h;})[0]||null;}
function labosFeuille(b){var L=Reseau.labos(b.t,b.chap);if(L.length===1){location.hash=L[0].h;return;}UI.feuille({titre:'Labos',html:'<p class="muted" style="margin-top:0">'+esc(b.nom)+'</p><div class="liste">'+Reseau.labos(b.t,b.chap).map(function(l){var f=l.cle&&S.lab.done[l.cle];return lig(l.h,esc(l.t),l.cle?(f?'Réussi':'À faire'):'Outil libre',{tc:f?'var(--ok)':'',n:noeud(f?'plein':'vide',f?'check':'')});}).join('')+'</div>'});}
/* le bandeau : la même plaque que dans la salle. Allumé quand le cours est lu ; dessous, un voyant par exercice.
   o = {h: titre en h1, ici: exercice ouvert, sous: phrase} */
function voyants(ids,ici){return '<ol class="leds'+(ids.length>10?' long':'')+'" style="--n:'+ids.length+';--m:'+Math.ceil(ids.length/2)+'" aria-label="Exercices">'+ids.map(function(i){var e=rzEtat(i);return '<li><a href="#ex/'+i+'" class="'+['non','ko','ok'][e]+(i===ici?' ici" aria-current="true':'')+'" aria-label="'+esc(rzTitre(i))+', '+['pas encore fait','à revoir','réussi'][e]+'" title="'+esc(rzTitre(i))+'"></a></li>';}).join('')+'</ol>';}
function bandeau(x,o){o=o||{};var b=x.b,cle=coursCle(b),lu=cle&&coursLu(b.t,b.chap);
  return '<header class="bandeau'+(lu?' lu':'')+(o.h?'':' mince')+'"><a class="bd-z" href="#'+x.h+'" data-baie="'+x.h+'">'+ico('retour','sm')+'<span>'+esc(x.z.nom)+'</span><span class="bd-n">baie '+x.n+'</span></a>'+(o.h?'<h1>'+o.h+'</h1>':'<a class="bd-c" href="'+(cle?coursH(b.t,b.chap):'#'+x.h)+'">'+esc(b.court)+'</a>')+(o.sous?'<p>'+o.sous+'</p>':'')+(o.ids&&!o.ids.length?'':voyants(o.ids||b.ex,o.ici))+'</header>';}
// revenir devant la baie d'où l'on vient : en arrière si elle est déjà dans le parcours, sinon on y va
function versBaie(h){var i=STK.lastIndexOf(h),p=curRoute().split('/');RZX=p[0]==='ex'?p[1]:p[0]==='t'&&p[4]!=null?'cours/'+p[1]+'/'+p[4]:RZX;if(i>=0&&i<STK.length-1){var n=STK.length-1-i;if(n>1)STK=STK.slice(0,i+1).concat('·');history.go(-n);}else location.hash='#'+h;}
document.addEventListener('click',function(ev){var a=ev.target.closest&&ev.target.closest('[data-baie],[data-lx],[data-labos],[data-lu]');if(!a||ev.ctrlKey||ev.metaKey||ev.shiftKey)return;var x;
  if(a.hasAttribute('data-baie')){ev.preventDefault();versBaie(a.getAttribute('data-baie'));}
  else if(a.hasAttribute('data-lx')){x=baieDeH(a.getAttribute('data-lx'));if(x)LX.ids=x.b.ex.slice();}
  else if(a.hasAttribute('data-labos')){x=baieDeH(a.getAttribute('data-labos'));if(x)labosFeuille(x.b);}
  else{x=a.getAttribute('data-lu').split(':');luBascule(x[0],+x[1],!coursLu(x[0],+x[1]),a);}});
/* ---------- la page d'un chapitre ---------- */
function vChapitre(t,i){var c=t.fiche[i],L=t.fiche,ids=exChap(t.id,i),x=baieDe(t.id,i),n=L.length,h='<article class="lecon" style="'+tc(t)+'">';
  h+=x?bandeau(x,{h:esc(c.h),ids:ids}):'<header class="bandeau'+(coursLu(t.id,i)?' lu':'')+'"><a class="bd-z" href="#t/'+t.id+'">'+ico('retour','sm')+'<span>'+esc(t.name)+'</span></a><h1>'+esc(c.h)+'</h1></header>';
  h+='<div class="cours-g"><nav class="somm" aria-label="Chapitres"><b>'+esc(t.name)+'</b><ol>'+L.map(function(f,k){return '<li><a href="'+coursH(t.id,k)+'" data-remplace'+(k===i?' class="ici" aria-current="page"':'')+'><i class="bdm'+(coursLu(t.id,k)?' lu':'')+'"></i><span>'+esc(f.h)+'</span></a></li>';}).join('')+'</ol></nav><div class="chaps"><section class="chap" id="chap'+i+'">'+(c.cov&&c.cov!=='cours'&&!/^\s*\{\{hors\}\}/.test(c.simple||'')?'<p>'+covChip({cov:c.cov})+'</p>':'');
  SECS.forEach(function(s,k){if(!c[s[0]])return;h+='<details class="sec '+s[0]+'"'+(k===0||s[0]==='memo'?' open':'')+'><summary><span class="si">'+ico(s[1])+'</span>'+s[2]+ico('chev','chev')+'</summary><div class="body rt">'+md(c[s[0]],t.docs)+'</div></details>';
    if(k===0)(DIAG[t.id+':'+i]||[]).forEach(function(d){h+='<figure class="diag"><figcaption>'+esc(d.title)+'</figcaption><div class="dv" tabindex="0" role="group" aria-label="Schéma : '+esc(d.title)+'">'+d.svg+'</div></figure>';});if(k===0&&window.SchemasVue)h+=Schemas.pour(t.id,i).map(SchemasVue.figure).join('');});
  h+='</section><section class="suite" id="finchap"><button type="button" class="lumarque'+(coursLu(t.id,i)?' on':'')+'" data-lu="'+t.id+':'+i+'" aria-pressed="'+coursLu(t.id,i)+'"><i class="bdm"></i><span>'+(coursLu(t.id,i)?'Cours lu':'Marquer ce cours comme lu')+'</span></button>'+
    (x?'<h2>Et maintenant</h2>'+baieBtns(x,'cours'):'')+'</section><nav class="voisins" aria-label="Chapitres voisins">'+(i>0?'<a href="'+coursH(t.id,i-1)+'" data-remplace="retour"><small>Chapitre précédent</small><b>'+esc(L[i-1].h)+'</b></a>':'<a href="#t/'+t.id+'"><small>Tous les chapitres</small><b>'+esc(t.name)+'</b></a>')+(i<n-1?'<a class="apres" href="'+coursH(t.id,i+1)+'" data-remplace><small>Chapitre suivant</small><b>'+esc(L[i+1].h)+'</b></a>':'')+'</nav></div></div></article>';
  setView(h,'Chapitre '+(i+1)+' sur '+n);if(window.SchemasVue)SchemasVue.monte(V);var ici=$('.somm .ici');if(ici)ici.scrollIntoView({block:'nearest'});suitLecture(t.id,i);}
// un cours est lu quand sa fin est restée à l'écran, et pas avant le temps qu'il faut pour le parcourir
var LEC=null,LECT=null;
function suitLecture(t,i){if(LEC)LEC.disconnect();clearTimeout(LECT);if(coursLu(t,i)||!('IntersectionObserver' in window))return;var r=curRoute(),t0=Date.now(),f=$('#finchap'),min=Math.min(25000,6000+($('.chap',V).textContent.length/110)*1000);
  LEC=new IntersectionObserver(function(L){var v=L[L.length-1].isIntersecting;clearTimeout(LECT);if(v)LECT=setTimeout(function(){if(curRoute()===r&&!document.hidden&&!coursLu(t,i))luBascule(t,i,true);},Math.max(900,t0+min-Date.now()));},{rootMargin:'0px 0px -60px 0px'});LEC.observe(f);}
function luBascule(t,i,v,el){var b=$('.lumarque',V);coursMarque(t,i,v,el||b);clearTimeout(LECT);if(LEC)LEC.disconnect();var B=$('.bandeau',V);if(B)B.classList.toggle('lu',v);if(b){b.classList.toggle('on',v);b.setAttribute('aria-pressed',v);$('span',b).textContent=v?'Cours lu':'Marquer ce cours comme lu';}$$('.somm .ici .bdm,.lig[data-c="'+t+':'+i+'"] .bdm',V).forEach(function(e){e.classList.toggle('lu',v);});}
document.addEventListener('click',function(ev){var a=ev.target.closest&&ev.target.closest('a[data-remplace]');if(!a||ev.ctrlKey||ev.metaKey||ev.shiftKey)return;ev.preventDefault();voisin(a.getAttribute('href'),a.getAttribute('data-remplace')||'avant');});
/* ---------- cartes et quiz d'une baie ---------- */
function cartesBaie(t,c){c=c==null||c===''?-1:+c;var L=cartesDe(t,c),now=Date.now(),du=L.filter(function(x){var s=S.fc.cards[x.id];return s&&s.due<=now;}),nv=L.filter(function(x){return !S.fc.cards[x.id];}).slice(0,20),libre=!du.length&&!nv.length,q=libre?shuffle(L).slice(0,20):du.concat(nv),x=baieDe(t,c);
  FCS={th:t,queue:q.map(function(y){return y.id;}),done:0,flip:false,libre:libre,baie:x&&x.h};if(q.length)FCS.cur=FCS.queue.shift();else FCS.end=true;}
function quizBaie(t,c){c=c==null||c===''?-1:+c;var L=quizDe(t,c),x=baieDe(t,c);if(!L.length){QZ=null;QTH=t;return;}QZ={list:shuffle(L).slice(0,10),i:0,score:0,res:[],done:false,baie:x&&x.h};}
function suiteBaie(h,sauf){var x=h&&baieDeH(h);return x?'<h2>Et maintenant</h2>'+baieBtns(x,sauf)+'<p><a class="lien" href="#'+x.h+'" data-baie="'+x.h+'">Revenir devant la baie</a></p>':'';}

/* ================= AUJOURD'HUI : planning automatique et séance enchaînée ================= */
// Labs du simulateur proposés par le planning (le module du labo n'est chargé qu'à l'ouverture)
var PLAN_LABS=[['adressage','Adresser deux PC','ip'],['vlan','Créer des VLAN','proto'],['trunk','Relier deux switchs par un trunk','proto'],['inter-vlan','Routage inter-VLAN','proto'],['statique','Routage statique','ip'],['dhcp','Serveur DHCP sur le routeur','proto'],['pat','Accès Internet avec PAT','ip'],['acl-standard','ACL standard','secu'],['acl-etendue','ACL étendue : Wi-Fi invités','secu'],['ssh','Sécuriser l’accès au routeur (SSH)','secu'],['dmz','DMZ derrière un pare-feu','secu'],['ipv6-base','IPv6 : adresser et pinguer','ip'],['ospf-base','OSPF zone 0','ip'],['stp-boucle','Boucle et Spanning Tree','proto'],['wifi-ssid-vlan','Wi-Fi : un SSID par VLAN','wifi'],['sujet-aquarium','VLAN IoT de l’aquarium','iot']];
function examInfo(){return Planner.target(S.plan,S.mesep,Date.now());}
// tant que la vraie date n'est pas notée : le dire, et y emmener
function examHint(E){return E.exact?'':'<p class="muted small exhint">Ce compte à rebours vise le premier jour des écrits communs. La date de <b>ton E4</b> est sur ta convocation : <a class="lien" href="#mesepreuves">note-la ici</a>.</p>';}
function planHTML(st,faits,cur){return '<ol class="fil plan">'+st.map(function(s,i){var k=KIND[s.kind],d=faits&&faits[i],nx=st[i+1]?KIND[st[i+1].kind][1]:'';return '<li class="'+(d?'done':'')+(cur===i?' cur':'')+'" style="--tc:'+k[1]+';--nx:'+(nx||'var(--l1)')+'">'+noeud(d?'plein':'',d?'check':'')+'<div><b>'+esc(s.title)+'</b><small>'+esc(faits===undefined||cur!==undefined?s.why:d?'Fait':'Passé')+'</small></div><span class="min">'+s.min+' min</span></li>';}).join('')+'</ol>';}
function fmtDay(d){return d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});}
function planInput(){var prioN={};REV.prio.forEach(function(p){prioN[p.t]=(prioN[p.t]||0)+1;});
  return {now:Date.now(),exam:examInfo().date,minutes:S.plan.dur,
    themes:TH.map(function(t){var x=exStats(t.exs),qt=S.qt[t.id]||{ok:0,ko:0},tot=x.ok+x.ko+qt.ok+qt.ko;return {id:t.id,name:court(t),rate:tot?Math.round(100*(x.ok+qt.ok)/tot):null,prog:thProg(t),prio:prioN[t.id]||0};}),
    exercises:EXL.map(function(e){var s=S.ex[e.id]||{};return {id:e.id,t:e.t,lvl:e.lvl,last:s.last};}),
    errors:Object.keys(S.err).filter(function(id){return EXI[id];}).map(function(id){var e=EXI[id],t=theme(e.t);return {id:id,t:e.t,n:t?court(t):'Sujets blancs',lvl:e.lvl,d:S.err[id].d};}),
    fcDue:fcDueCount(),fcNew:Math.min(fcNewLeft(),fcNewList('all').length),
    labs:PLAN_LABS.map(function(l){return {id:l[0],title:l[1],theme:l[2],href:'#labo/net/'+l[0],done:!!S.lab.done['net:'+l[0]]};})};}
function todayPlan(){return Planner.plan(planInput());}
var KIND={err:['retry','var(--bad)','Erreurs'],ex:['pen',F('bleu'),'Exercices'],flash:['cards',F('violet'),'Cartes'],quiz:['bolt',F('orange'),'Quiz'],lab:['flask',F('aqua'),'Labo']};
function sessActive(){return S.sess&&!S.sess.over&&S.sess.day===dayKey();}
function hm(m){return m>=60?Math.floor(m/60)+' h'+(m%60?' '+String(m%60).padStart(2,'0'):''):m+' min';}
function vToday(){var run=sessActive(),P=run?S.sess.plan:todayPlan(),E=examInfo(),d=Planner.daysUntil(Date.now(),E.date);
  var h='<div class="etroit">'+tete('Programme du jour',(d>0?esc(E.label)+' dans <b>'+pl(d,'jour')+'</b>, le '+esc(fmtDay(E.date))+'. ':d===0?esc(E.label)+' <b>aujourd’hui</b> : bonne chance. ':esc(E.label)+' : c’est passé. ')+esc((P.phase||{}).why||''))+examHint(E);
  if(!run)h+='<div class="row" style="margin:var(--e5) 0"><label class="champ">Durée de la séance<select class="inp" id="pdur">'+[30,45,60,90,120,150,180].map(function(v){return '<option value="'+v+'"'+(v===S.plan.dur?' selected':'')+'>'+hm(v)+'</option>'}).join('')+'</select></label>'+(E.own?'<div class="champ">Date visée<a class="btn" href="#mesepreuves">'+esc(fmtDay(E.date))+'</a></div>':'<label class="champ">Date de ton E4<input class="inp" type="date" id="pbts" value="'+esc(E.iso)+'"></label>')+'</div>';
  h+='<h2>'+(run?'Séance en cours':pl(P.steps.length,'étape')+', '+hm(P.total))+'</h2>';
  h+=P.steps.length?planHTML(P.steps,run?S.sess.doneSteps:null,run?S.sess.i:-1):'<p class="muted">Rien à planifier : tout est à jour. Un sujet blanc complet serait une bonne idée.</p>';
  h+='<div class="row" style="margin-top:var(--e4)">'+(run?'<a class="btn pri big" href="#seance">Reprendre à l’étape '+(S.sess.i+1)+'</a><button type="button" class="btn ghost" id="pstop">Abandonner la séance</button>':'<button type="button" class="btn pri big" id="pgo"'+(P.steps.length?'':' disabled')+'>Commencer la séance</button>')+'</div>';
  if(!run)h+='<h2>Peu de temps ?</h2><p class="muted">Une séance courte, faisable au téléphone : elle démarre tout de suite.</p><div class="row">'+shortBtns()+'</div>';
  var hist=(S.sessHist||[]).slice(-6).reverse();
  if(hist.length)h+='<h2>Dernières séances</h2><div class="liste">'+hist.map(function(x){return lig('',esc(new Date(x.d).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})).replace(/^./,function(c){return c.toUpperCase();}),x.min+' min, '+x.ok+' exercice'+(x.ok>1?'s':'')+' réussi'+(x.ok>1?'s':'')+' sur '+(x.ok+x.ko)+', '+pl(x.fc,'carte'),{fixe:1,n:noeud('plein','check'),tc:'var(--ok)',v:'+'+x.xp+' XP'});}).join('')+'</div>';
  setView(h+'</div>','Programme du jour');
  var pd=$('#pdur');if(pd)pd.onchange=function(){S.plan.dur=+this.value;save();vToday();};
  var pb=$('#pbts');if(pb)pb.onchange=function(){if(this.value===''||/^\d{4}-\d{2}-\d{2}$/.test(this.value)){S.plan.btsDate=this.value;save();vToday();}};
  var g=$('#pgo');if(g)g.onclick=function(){sessStart(P);};
  var st=$('#pstop');if(st)st.onclick=function(){demande('Abandonner la séance ?','Ce que tu as déjà fait reste enregistré.','Abandonner').then(function(o){if(o){S.sess=null;save();vToday();paintSess();}});};}
function sessStart(P,i){S.sess={day:dayKey(),plan:P,i:i||0,k:0,t0:Date.now(),xp0:S.g.xp,log:{ok:0,ko:0,fc:0,errOut:0},doneSteps:{}};save();sessOpen();}
// séance courte : cartes et quiz s'ouvrent tout seuls, sans écran intermédiaire
function sessOpen(){var s=S.sess,st=s.plan.steps[s.i];if(!s.over&&s.plan.short&&st&&(st.kind==='flash'||st.kind==='quiz')){sessLaunch(st);return;}if(curRoute()==='seance')vSeance();else location.hash='#seance';}
function shortBtns(){return [5,15].map(function(m){return '<button type="button" class="btn" data-short="'+m+'">'+m+' min</button>';}).join('');}
// une étape choisie sur le fil : la séance démarre (ou continue) à cet endroit
document.addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('[data-etape]');if(!b)return;ev.preventDefault();var i=+b.getAttribute('data-etape');
  if(sessActive()){S.sess.i=Math.min(i,S.sess.plan.steps.length-1);S.sess.k=0;save();sessOpen();}else{var P=todayPlan();if(P.steps[i])sessStart(P,i);}});
document.addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('[data-short]');if(!b)return;var P=Planner.short(planInput(),+b.getAttribute('data-short'));if(!P.steps.length){toast('Rien à revoir pour l’instant : tout est à jour');return;}sessStart(P);});
function sessNext(){var s=S.sess;if(!s)return;s.doneSteps[s.i]=1;s.i++;s.k=0;if(s.i>=s.plan.steps.length){s.over=true;s.xpEnd=S.g.xp;var r=Planner.summary(s,Date.now());S.sessHist=(S.sessHist||[]).concat([{d:Date.now(),min:r.min,ok:r.ok,ko:r.ko,fc:r.fc,xp:r.xp,steps:r.steps}]).slice(-40);s.result=r;}save();sessOpen();}
function sessFil(s){return '<div class="qfil" role="img" aria-label="Étape '+(s.i+1)+' sur '+s.plan.steps.length+'">'+s.plan.steps.map(function(x,i){return '<i class="'+(s.doneSteps[i]?'ok':i===s.i&&!s.over?'cur':'')+'" style="--tc:'+KIND[x.kind][1]+'"></i>';}).join('')+'</div>';}
function vSeance(){var s=S.sess;
  if(!s||s.day!==dayKey()){setView(vide('Pas de séance en cours','Le programme du jour t’attend : il s’adapte à ce que tu as déjà fait.','<a class="btn pri big" href="#today">Voir le programme</a>'),'Séance');return;}
  if(s.over){var r=s.result||Planner.summary(s,Date.now()),xs=s.plan.steps.some(function(x){return x.kind==='ex'||x.kind==='err';});
    var h='<div class="etroit">'+sessFil(s)+tete('Séance terminée',esc(r.advice));
    h+=nombres([[r.min+'<small>min</small>','prévu : '+r.planned+' min'],xs?[r.ok+'<small>sur '+(r.ok+r.ko)+'</small>','exercices réussis']:[r.quiz||'0','au quiz'],[r.fc,'cartes révisées'],['<span data-monte="'+r.xp+'" style="all:unset">'+r.xp+'</span><small>XP</small>','gagnés']]);
    h+='<h2>Ce que tu as fait</h2>'+planHTML(s.plan.steps,s.doneSteps)+(r.quiz&&xs?'<p class="muted">Quiz : '+r.quiz+'.</p>':'')+(r.errOut?'<p class="muted">'+pl(r.errOut,'exercice sorti','exercices sortis')+' de « Mes erreurs ».</p>':'');
    h+='<div class="row" style="margin-top:var(--e4)"><a class="btn pri big" href="#home">Terminer</a>'+(s.plan.short?'<button type="button" class="btn big" data-short="5">Encore 5 min</button>':'')+(Object.keys(S.err).length?'<a class="btn big" href="#err">Mes erreurs</a>':'')+'</div></div>';
    setView(h,'Bilan de la séance');var mx=$('[data-monte]',V);if(mx)UI.monte(mx,r.xp);if(!s.cele&&r.ok>=r.ko){s.cele=1;save();setTimeout(function(){var n=$('.qfil i:last-child',V);if(n){var c=n.getBoundingClientRect();confetti(c.right,c.top+c.height/2,80);}},250);}paintSess();return;}
  var st=s.plan.steps[s.i],n=s.plan.steps.length,tcS='--tc:'+KIND[st.kind][1],fin=s.i+1<n?'Étape suivante':'Terminer et voir le bilan',bas='<div class="row" style="margin-top:var(--e5)"><button type="button" class="btn ghost" id="sskip">Passer cette étape</button><span class="sp"></span><button type="button" class="btn" id="snext">'+fin+'</button></div>';
  if(st.kind==='err'||st.kind==='ex'){var L=(st.ids||[]).map(function(id){return EXI[id];}).filter(Boolean),k=Math.min(s.k||0,L.length-1),e=L[k];
    if(!e){sessNext();return;}
    setView(sessFil(s)+exCard(e,{duo:1,suite:'seance',note:'Exercice '+(k+1)+' sur '+L.length+' de cette étape'})+bas,'Étape '+(s.i+1)+' sur '+n,{immersif:1,dock:1});}
  else{var g=st.kind==='flash'?[pl(st.n,'carte')+' : retourne chaque carte, puis dis si c’était facile.','Lancer les cartes']:st.kind==='quiz'?[(st.n||10)+' questions sur les thèmes travaillés aujourd’hui.','Lancer le quiz']:['Le lab s’ouvre dans le simulateur. Quand tu as cliqué sur « Vérifier », reviens ici avec la barre « Séance en cours ».','Ouvrir le lab'];
    setView('<div class="etroit" style="'+tcS+'">'+sessFil(s)+tete(esc(st.title),esc(st.why))+'<p>'+g[0]+'</p>'+(st.kind==='lab'?'<a class="btn pri big" href="'+esc(st.href)+'">'+g[1]+'</a>':'<button type="button" class="btn pri big" id="sgo">'+g[1]+'</button>')+bas+'</div>','Étape '+(s.i+1)+' sur '+n,{immersif:1});}
  $('#snext').onclick=sessNext;$('#sskip').onclick=function(){S.sess.i++;S.sess.k=0;if(S.sess.i>=n){S.sess.i--;sessNext();return;}save();vSeance();window.scrollTo(0,0);};
  var go=$('#sgo');if(go)go.onclick=function(){sessLaunch(st);};}
function sessLaunch(st){var s=S.sess;
    if(st.kind==='flash'){var due=fcDueList('all').slice(0,st.due||st.n).map(function(c){return c.id}),nw=shuffle(fcNewList('all')).slice(0,Math.min(fcNewLeft(),st.fresh||0)).map(function(c){return c.id});FCS={th:'all',queue:due.concat(nw),done:0,sess:true};if(!FCS.queue.length){toast('Plus de carte à revoir : étape validée');sessNext();return;}fcNext();location.hash='#flash';}
    else{var foc=s.plan.focus||[],pool=REV.quiz.filter(function(q){return foc.indexOf(q[0])>=0});if(pool.length<10)pool=REV.quiz.slice();QZ={list:shuffle(pool).slice(0,st.n||10),i:0,score:0,res:[],done:false,sess:true};if(curRoute()==='quiz')vQuiz();else location.hash='#quiz';}}
function sessBackBtn(){return sessActive()?'<button type="button" class="btn pri big" data-sessnext>Continuer la séance</button>':'';}
document.addEventListener('click',function(ev){if(ev.target.closest('[data-sessnext]')){if(FCS)FCS.sess=false;if(QZ)QZ.sess=false;sessNext();}});
function paintSess(){var b=$('#sessBar'),on=sessActive()&&['seance','today','home'].indexOf(curRoute())<0&&!document.body.classList.contains('exam');
  if(!on){if(b)b.remove();return;}
  if(!b){b=document.createElement('a');b.id='sessBar';b.className='sessbar';b.href='#seance';document.body.insertBefore(b,$('#pomoFab'));}
  var s=S.sess,st=s.plan.steps[s.i];b.innerHTML=ico('play','sm')+'<span><b>Séance en cours</b>, étape '+(s.i+1)+' sur '+s.plan.steps.length+(st?' : '+esc(st.title):'')+'</span>';}

/* ================= COURS, S'EXERCER, MOI ================= */
function thRow(t){var p=thProg(t),n=(t.fiche||[]).length;return lig('#t/'+t.id,esc(t.name),pl(n,'chapitre')+', '+pl((t.exs||[]).length,'exercice'),{tc:cable(t.color),n:station(p),v:p?p+' %':''});}
function vThemes(){
  setView(tete('Cours','Douze thèmes pour l’E4. Chaque chapitre commence par une explication en mots simples.')+'<div class="liste cols">'+TH.map(thRow).join('')+'</div>'+(EPS.length?'<h2>Les autres épreuves</h2><div class="liste cols">'+EPS.map(epCard).join('')+'</div>':''),'Cours');}
function modeCard(href,i,c1,c2,title,desc,v){return lig(href,title,desc,{ic:i,v:v||''});}
function nombres(L){return '<div class="nombres">'+L.map(function(x){return (x[2]?'<a href="'+x[2]+'">':'<div>')+'<b>'+x[0]+'</b><span>'+x[1]+'</span>'+(x[2]?'</a>':'</div>');}).join('')+'</div>';}
function seg(attr,L,on){return '<div class="seg" role="group">'+L.map(function(a){var s=String(a[0])===String(on);return '<button type="button"'+(s?' class="on"':'')+' aria-pressed="'+s+'" '+attr+' data-v="'+esc(a[0])+'">'+a[1]+'</button>';}).join('')+'</div>';}
function vide(titre,txt,bouton){return '<div class="empty"><b>'+titre+'</b><span>'+txt+'</span>'+(bouton||'')+'</div>';}
function pl(n,mot,pluriel){return n+' '+(n>1?(pluriel||mot+'s'):mot);}
function quand(ms){return new Date(ms).toLocaleString('fr-FR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});}
// une question importante : feuille qui remplace la boîte grise du navigateur. Renvoie une promesse de vrai ou faux.
function demande(titre,texte,oui,danger){return new Promise(function(res){var ok=false,f=UI.feuille({titre:titre,html:'<p class="muted">'+texte+'</p><div class="askopts"><button type="button" class="btn big '+(danger?'danger':'pri')+'" data-oui>'+oui+'</button><button type="button" class="btn big" data-ferme data-autofocus>Annuler</button></div>',fermee:function(){res(ok);}});
  f.corps.querySelector('[data-oui]').onclick=function(){ok=true;f.ferme();};});}
// une question qui attend un mot (nom d'un fichier, d'une topologie…)
function demandeTexte(titre,label,valeur,oui){return new Promise(function(res){var v=null,f=UI.feuille({titre:titre,html:'<form><label class="champ">'+esc(label)+'<input class="inp" maxlength="60" autocomplete="off" data-autofocus></label><div class="askopts"><button type="submit" class="btn big pri">'+esc(oui)+'</button><button type="button" class="btn big" data-ferme>Annuler</button></div></form>',fermee:function(){res(v);}}),i=f.corps.querySelector('input');
  i.value=valeur||'';i.select();f.corps.querySelector('form').onsubmit=function(e){e.preventDefault();v=i.value.trim()||null;f.ferme();};});}
// typographie française : « : ; ! ? » » ne passent jamais seuls à la ligne (espace insécable), sauf dans le code et les formules
function insecables(r){if(!r||!document.createTreeWalker)return;var w=document.createTreeWalker(r,NodeFilter.SHOW_TEXT,{acceptNode:function(n){var v=n.nodeValue;return (/ [:;!?»]|« |Wi-Fi/.test(v)&&!n.parentElement.closest('code,pre,textarea,svg,select,.mx,.mono,.lb-term,.cm-editor,[contenteditable]'))?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_SKIP;}}),n;
  while((n=w.nextNode()))n.nodeValue=n.nodeValue.replace(/ ([:;!?»])/g,'\u00a0$1').replace(/« /g,'«\u00a0').replace(/Wi-Fi/g,'Wi-\u2060Fi');}
// tableau plus large que l'écran : il défile dans son cadre, la première colonne reste en vue
function defile(r){insecables(r);requestAnimationFrame(function(){var L=$$('.tw',r).map(function(w){var t=$('table',w),n=t&&t.rows[0]?t.rows[0].cells.length:0;return [w,w.clientWidth>0&&(w.scrollWidth>w.clientWidth+2||(n>=4&&w.clientWidth<560))];});L.forEach(function(x){if(x[1]&&!x[0].classList.contains('defile')){x[0].classList.add('defile');x[0].tabIndex=0;}});});}
function vTrain(){var errN=Object.keys(S.err).length+labFailN(),fd=fcDueCount(),q=S.quiz[S.quiz.length-1],nE=EXL.length,x=exStats(EXL);
  setView(tete('S’exercer','Ce qui fait progresser : refaire ses erreurs, et se tester sans regarder le cours.')+'<div class="liste cols">'+
    lig('#err','Mes erreurs',errN?'À refaire jusqu’à deux réussites':'Rien à refaire pour l’instant',{tc:'var(--bad)',n:noeud(errN?'':'vide'),v:errN||''})+
    lig('#flash','Cartes',fd?'À revoir aujourd’hui':'Répétition espacée : chaque carte revient au bon moment',{tc:F('violet'),v:fd||''})+
    lig('#quiz','Quiz éclair','10 questions, réponse immédiate',{tc:F('orange'),v:q?q.s+' sur '+q.n:''})+
    lig('#cible','Révision ciblée','Un thème, un niveau, tirage au hasard',{tc:F('bleu'),v:x.att?x.att+' sur '+nE:''})+
    lig('#blancs','Sujets blancs',REV.blancs.length+' sujets complets, libres ou en conditions d’examen',{tc:F('jaune')})+
    lig('#labo','Labo','Réseau, code, terminal, trames : vérifié automatiquement',{tc:F('aqua'),v:labDoneN()||''})+
    lig('#pomo','Pomodoro','25 minutes de travail, 5 minutes de pause',{tc:F('rose')})+
    '</div>','S’exercer');}
function semaine(){var d=new Date(),L=[];d.setDate(d.getDate()-6);for(var i=0;i<7;i++){var k=dayKey(d),v=S.g.days[k]||0;L.push('<li class="'+(v?'fait':'')+(i===6?' auj':'')+'">'+(v?noeud('plein','check'):noeud())+'<span aria-hidden="true">'+(i===6?'auj.':d.toLocaleDateString('fr-FR',{weekday:'short'}))+'</span><span class="sr">'+d.toLocaleDateString('fr-FR',{weekday:'long'})+' : '+(v?v+' XP':'pas de révision')+'</span></li>');d.setDate(d.getDate()+1);}return '<ul class="semaine">'+L.join('')+'</ul>';}
function vMore(){var L=lvlInfo(S.g.xp),st=streak(),td=todayXP(),g=S.g.goal,u=(window.SYNC||{}).user,nx=mepNext();
  setView('<div class="profil">'+tete('Moi',u?esc(acctLabel(u))+', '+esc(syncLine(SYNC.status).toLowerCase()):'Tu utilises l’appli sans compte : tout reste sur cet appareil.')+semaine()+
    nombres([[st+'<small>'+(st>1?'jours':'jour')+'</small>',st&&!td?'de suite, à prolonger aujourd’hui':'de suite','#badges'],[td+'<small>sur '+g+'</small>','XP aujourd’hui','#badges'],[L.l,'niveau, '+lvlName(L.l).toLowerCase(),'#badges']])+'</div>'+
    '<h2>Ma progression</h2><div class="liste cols">'+
    modeCard('#stats','chart','','','Progression','Ce qui est solide, ce qui est fragile',globalProg()+' %')+
    modeCard('#badges','trophy','','','Niveau et badges','Ce que tu as débloqué',Object.keys(S.g.badges).length+' sur '+BADGES.length)+
    modeCard('#notes','pen','','','Mes notes','Tes astuces, thème par thème')+
    modeCard('#prio','star','','','Priorités','Les notions qui tombent souvent, en 30 secondes')+
    '</div><h2>Mes outils</h2><div class="liste cols">'+
    modeCard('#mesepreuves','clock','','','Mes épreuves',nx?'Prochaine : '+esc(nx.l||mepKind(nx.k)[1]):'Dates, heures et salles')+
    modeCard('#outils','calc','','','Outils rapides','Masques, ports, commandes, formules')+
    '</div><h2>L’appli</h2><div class="liste cols">'+
    modeCard('#compte','sync','','','Compte',u?'Connecté avec '+provName(u.provider):'Facultatif : ta progression sur tous tes appareils')+
    modeCard('#settings','gear','','','Réglages','Apparence, taille du texte, mises à jour')+
    modeCard('#save','install','','','Sauvegarde','Exporter ou importer ta progression')+
    modeCard('#confidentialite','eye','','','Confidentialité','Ce qui est stocké, où, et comment tout supprimer')+
    modeCard('#bienvenue','sparkle','','','Présentation','Revoir l’écran de bienvenue')+
    lig('','Raccourcis clavier','Pour aller plus vite sur PC',{btn:1,ic:'keyboard',attr:'data-help'})+
    '</div><div id="homeInstall">'+installBanner()+'</div><p class="muted small" style="margin-top:var(--e6)">Révision E4, version '+VERSION+' ('+envName()+'). '+EXL.length+' exercices et '+REV.quiz.length+' questions, disponibles hors connexion. <a class="lien" href="https://baexs.github.io/revision-bts/confidentialite.html" target="_blank" rel="noopener noreferrer">Politique de confidentialité</a></p>','Moi');}

/* ================= PRIORITÉS ================= */
function vPrio(){
  var h='<div class="etroit">'+tete('Priorités','Les notions qui tombent souvent et qui font perdre des points. Trente secondes chacune, puis les exercices liés.');
  REV.prio.forEach(function(p){var t=theme(p.t)||{};h+='<details class="sec" style="'+tc(t)+'"><summary>'+noeud()+'<span>'+esc(p.title)+'</span>'+ico('chev','chev')+'</summary><div class="body"><div class="rt">'+md(p.body)+'</div><div class="row" style="margin-top:var(--e4)"><a class="btn pri sm" href="#find/'+encodeURIComponent(p.q)+'">'+pl(findEx(p.q).length,'exercice lié','exercices liés')+'</a><a class="btn sm" href="#t/'+p.t+'/cours/1/'+(p.chap||0)+'">Le chapitre</a></div></div></details>';});
  setView(h+'</div>','Priorités');}

/* ================= THÈME ================= */
var SECS=[['simple','chat','En mots simples'],['exam','target','Comment c’est demandé à l’examen'],['memo','pin','À retenir'],['pieges','alert','Les pièges'],['exemples','flask','Exemples tirés de tes cours']];
var filt={lvl:0,st:'all'};
function toggle(act,id,on,label){return '<label class="toggle'+(on?' on':'')+'"><input type="checkbox" data-act="'+act+'" data-t="'+id+'"'+(on?' checked':'')+'><span class="box">'+ico('check')+'</span>'+label+'</label>';}
function vTheme(id,tab,page,chap){
  var t=theme(id);if(!t)return vHome();if(tab==='cours'&&chap!=null&&(t.fiche||[])[+chap])return vChapitre(t,+chap);var st=S.th[id]||{},x=exStats(t.exs),p=thProg(t),ch=t.fiche||[],zx=baies().filter(function(y){return y.b.t===id;})[0],note=(S.notes[id]||'').trim();
  var h='<div style="'+tc(t)+'"><div class="th-t"><header class="bandeau'+(ch.length&&ch.every(function(_,i){return coursLu(id,i);})?' lu':'')+'">'+(zx?'<a class="bd-z" href="#reseau/'+zx.z.id+'">'+ico('retour','sm')+'<span>'+esc(zx.z.nom)+'</span><span class="bd-n">dans la salle</span></a>':'')+'<h1>'+typo(esc(t.name))+'</h1>'+(t.desc&&tab==='cours'?'<p>'+typo(esc(t.desc))+'</p>':'')+'<div class="th-p">'+bar(p/100,'var(--ok)')+'<span class="nb">'+p+' %</span><span>'+(x.att?x.good+' réussi'+(x.good>1?'s':'')+' sur '+x.n:pl(x.n,'exercice'))+'</span>'+covChip(t)+'</div></header>';
  h+='<div class="row">'+toggle('revu',id,st.revu,'Revu')+toggle('mai',id,st.mai,'Maîtrisé')+'</div></div>';
  h+='<nav class="seg" aria-label="Parties du thème" style="margin-bottom:var(--e5)">'+[['cours','','Cours'],['ex','/ex','Exercices'],['notes','/notes','Mes notes'+(note?' (1)':'')]].map(function(a){return '<a href="#t/'+id+a[1]+'" data-onglet'+(tab===a[0]?' class="on" aria-current="page"':'')+'>'+a[2]+'</a>';}).join('')+'</nav>';
  if(tab==='cours'&&(t.banner||t.tools))h+='<section class="etroit" style="margin-bottom:var(--e6)">'+(t.banner?'<div class="rt">'+md(t.banner)+'</div>':'')+(t.tools?'<div class="liste">'+t.tools.map(function(x){return modeCard(x[0],x[1],'','',x[2],x[3]);}).join('')+'</div>':'')+'</section>';
  if(tab==='notes')h+=notesPane(id);
  else if(tab==='ex')h+=exList(t.exs,page,'#t/'+id+'/ex/',true);
  else{
    h+='<div class="liste cols chl">'+ch.map(function(c,i){var ids=exChap(id,i),lu=coursLu(id,i);return lig(coursH(id,i),esc(c.h),(lu?'Cours lu':'À lire')+(ids.length?', '+pl(ids.length,'exercice'):''),{attr:'data-c="'+id+':'+i+'"',n:'<i class="bdm'+(lu?' lu':'')+'"></i>',v:ids.length?'<span class="leds" aria-hidden="true">'+ids.map(function(x){return '<i class="'+['non','ko','ok'][rzEtat(x)]+'"></i>';}).join('')+'</span>':''});}).join('')+'</div>';}
  setView(h+'</div>',t.name);
}
/* ================= EXERCICES ================= */
// la dernière liste affichée : « suivant » et « précédent » la parcourent
var LX={ids:[]};
// une erreur sort de la liste après deux réussites
function refaits(er){return er.n?', réussi '+Math.min(er.n,1)+' fois sur 2':'';}
function exRow(e,o){var t=theme(e.t)||{},s=S.ex[e.id]||{},er=S.err[e.id];return lig('#ex/'+e.id,esc(e.title),(o&&o.th?esc(t.name||'')+', ':'')+LVL[e.lvl].n.toLowerCase()+', '+pl(e.pts,'point')+(er?', à refaire'+refaits(er):''),{tc:s.last==='ko'?'var(--bad)':s.last==='ok'?'var(--ok)':cable(t.color),n:noeud(s.last==='ok'?'plein':s.last==='ko'||s.a?'':'vide',s.last==='ok'?'check':''),attr:'aria-label="'+esc(e.title)+', '+(s.last==='ok'?'réussi':s.last==='ko'?'à refaire':s.a?'commencé':'pas encore fait')+'"'});}
function exList(list,page,base,filters){
  var L=list.filter(function(e){if(filters&&filt.lvl&&e.lvl!==filt.lvl)return false;if(!filters)return true;var s=S.ex[e.id]||{};if(filt.st==='todo'&&(s.ok||s.ko))return false;if(filt.st==='ko'&&s.last!=='ko')return false;return true;});
  var per=60,pages=Math.max(1,Math.ceil(L.length/per));page=Math.min(Math.max(1,page),pages);var h='';
  if(filters){var c=[0,0,0,0];list.forEach(function(e){c[e.lvl]++});
    h+='<div class="filtres">'+seg('data-act="flvl"',[[0,'Tous'],[1,'Échauffement '+c[1]],[2,'Examen '+c[2]],[3,'Difficile '+c[3]]],filt.lvl)+seg('data-act="fst"',[['all','Tous'],['todo','Pas faits'],['ko','Ratés']],filt.st)+'</div>';}
  LX={ids:L.map(function(e){return e.id;})};
  if(!L.length)return h+vide('Rien avec ce filtre','Change de niveau, ou affiche tous les exercices.');
  h+='<div class="liste cols">'+L.slice((page-1)*per,page*per).map(function(e){return exRow(e,{th:!filters});}).join('')+'</div>';
  if(pages>1){h+='<nav class="pager" aria-label="Pages">';for(var i=1;i<=pages;i++)h+='<button type="button" class="'+(i===page?'on':'')+'" data-act="page" data-href="'+base+i+'"'+(i===page?' aria-current="page"':'')+' aria-label="Page '+i+'">'+i+'</button>';h+='</nav>';}
  return h;}
// découpe une question « a) … b) … » : une station du fil et un champ de réponse par partie
// en maths et en anglais, les parties sont numérotées « 1. … 2. … » (num) ; ailleurs, une liste numérotée est un énoncé
function qParts(q,num){q=String(q||'');
  // le code, les formules et les tableaux sont masqués : un « b) » n'y coupe jamais la question
  var m=q.replace(/~~~[\s\S]*?(?:~~~|$)|\[\[[\s\S]*?\]\]|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|^[ \t]*\|.*$/gm,function(x){return x.replace(/[^\n]/g,'_');}),at=[],r,x;
  for(var c=97;c<109;c++){r=new RegExp('(^|\\s)'+String.fromCharCode(c)+'\\)\\s','g');r.lastIndex=at.length?at[at.length-1]+2:0;x=r.exec(m);if(!x)break;at.push(x.index+x[1].length);}
  var nb=at.length<2&&num;if(nb)for(at=[],c=1;c<10;c++){r=new RegExp('(^|\\s)'+c+'\\.\\s','g');r.lastIndex=at.length?at[at.length-1]+2:0;x=r.exec(m);if(!x)break;at.push(x.index+x[1].length);}
  if(at.length<2)return {lead:'',p:[{k:'',t:q}]};
  var lead=q.slice(0,at[0]).trim(),P=at.map(function(d,k){return {k:nb?String(k+1):String.fromCharCode(97+k),t:q.slice(d+2,at[k+1]).trim()};});
  // un passage en gras à cheval sur deux parties : on ne découpe pas
  if([lead].concat(P.map(function(p){return p.t;})).some(function(t){return t.split('**').length%2===0;})||P.some(function(p){return !p.t;}))return {lead:'',p:[{k:'',t:q}]};
  return {lead:lead.replace(/\s*\*\*Q\d*\.\*\*$/,''),p:P};}
// la réponse reste un seul texte dans la progression (même format qu'avant) : « a) …\n\nb) … »
function ansJoin(P,v){if(P.length<2)return v[0]||'';return v.some(function(x){return x.trim();})?P.map(function(p,i){return p.k+') '+(v[i]||'');}).join('\n\n'):'';}
function ansSplit(P,a){a=String(a||'');var out=P.map(function(){return '';}),k=0;if(P.length<2||a.slice(0,2)!==P[0].k+')'){out[0]=a;return out;}
  a=a.slice(2).replace(/^ /,'');for(var i=1;i<P.length;i++){var m=a.match(new RegExp('(?:^|\\n\\n?)'+P[i].k+'\\) ?'));if(!m)continue;out[k]=a.slice(0,m.index);a=a.slice(m.index+m[0].length);k=i;}out[k]=a;return out;}
function dockHTML(e,etat,o){
  if(etat==='sol')return '<button type="button" class="btn" data-act="ko">À refaire</button><button type="button" class="btn ok" data-act="ok">'+ico('check')+'J’ai réussi</button>';
  if(etat==='note')return o&&o.suite?(RZX===e.id?'<button type="button" class="btn'+(o.suite==='fin'?' pri':'')+'" data-rz="voyant">Voir son voyant</button>':'')+(RZX===e.id&&o.suite==='fin'?'':'<button type="button" class="btn pri" data-act="next">'+(o.suite==='fin'?'Retour à la liste':'Exercice suivant')+'</button>'):'';
  return '<button type="button" class="btn" data-act="coach" aria-expanded="false">Je ne comprends pas</button><button type="button" class="btn pri" data-act="sol">Correction</button>';}
function exCard(e,o){o=o||{};var t=theme(e.t)||{},s=S.ex[e.id]||{},er=S.err[e.id],Q=qParts(e.q,t.ep),A=ansSplit(Q.p,s.a),lk=labKind(e),n=Q.p.length;
  var h='<article class="ex'+(o.duo?' duo':'')+'" id="x-'+e.id+'" data-id="'+e.id+'" data-suite="'+(o.suite||'')+'" style="'+tc(t)+'"><div class="eg">'+(o.duo?'<h1>'+esc(e.title)+'</h1>':'<h2 class="et">'+esc(e.title)+'</h2>')+
    '<div class="eh">'+lvlChip(e.lvl)+'<span>'+pl(e.pts,'point')+'</span>'+(s.last==='ok'?'<span class="chip ok">'+ico('check')+'Réussi</span>':'')+(er?'<span class="chip ko">À refaire'+refaits(er)+'</span>':'')+(o.note?'<span>'+o.note+'</span>':'')+'<span class="id">'+e.id+'</span></div>'+
    '<div class="en rt">'+(e.ctx?md(e.ctx,e.docs):'')+(Q.lead?md(Q.lead,e.docs):'')+'</div></div><div class="ed">';
  h+='<ol class="etapes">'+Q.p.map(function(p,i){var lg=plain(p.t).length>230||/~~~|^\s*\|/m.test(p.t);return '<li class="et-s'+((A[i]||'').trim()?' fait':'')+'">'+noeud((A[i]||'').trim()?'plein':'')+'<div class="q rt'+(lg?' long':'')+'" id="q-'+e.id+'-'+i+'">'+md(p.t,e.docs)+'</div><textarea class="ans" data-act="ans" data-k="'+i+'" aria-label="Ta réponse'+(n>1?' à la question '+p.k:'')+'" aria-describedby="q-'+e.id+'-'+i+'" placeholder="Ta réponse" spellcheck="false" autocapitalize="off">'+esc(A[i])+'</textarea></li>';}).join('')+'</ol>';
  h+='<div class="eact"><button type="button" class="btn sm" data-act="hint">'+ico('bulb','sm')+'Un indice</button>'+(lk?'<a class="btn sm" href="#labo/ex/'+e.id+'">'+ico('flask','sm')+'Ouvrir dans le labo</a>':'')+'</div>';
  if(e.simple)h+='<details class="motsimples"'+(S.ms?' open':'')+'><summary>'+ico('chat','sm')+'La question en mots simples</summary><div class="simplebox rt">'+md(e.simple)+'</div></details>';
  return h+'<div class="slot-h"></div><div class="slot-c"></div><div class="slot-s"></div><div class="slot-v" aria-live="polite"></div><div class="dock">'+dockHTML(e)+'</div></div></article>';}
/* « Je ne comprends pas l'énoncé » : une aide à la fois, la correction en dernier */
function coachSteps(e){var C=window.Coach,t=theme(e.t)||{},out=[],docs=C.documents(e),giv=C.given(e.ctx,e.q),w=C.wants(e.q,e.sol).reduce(function(a,x){var l=a[a.length-1];if(l&&x.part&&l.what===x.what&&l.verb===x.verb)l.part+=' '+x.part;else a.push({part:x.part,verb:x.verb,what:x.what});return a;},[]);
  out.push(['Ce qu’on attend de toi','<ul class="co-w">'+w.map(function(x){return '<li>'+(x.part?'<b class="co-p">'+esc(x.part)+'</b> ':'')+(x.verb?'<b>'+esc(x.verb)+'</b> : ':'')+inl(x.what)+'</li>';}).join('')+'</ul>'+(docs.length?'<p><b>À lire d’abord :</b> '+docs.map(esc).join(' · ')+'</p>':'')+(giv.length?'<p><b>Données repérées</b> <span class="muted small">(vérifie qu’il n’en manque pas)</span></p><p class="co-d">'+giv.map(function(x){return '<code>'+esc(x)+'</code>';}).join(' ')+'</p>':'')]);
  var c=C.chapter(e,t.fiche),f=c&&t.fiche[c.i];
  if(f)out.push(['Le cours le plus proche','<p><b>'+esc(f.h)+'</b></p>'+md(String(f.simple||'').split('\n').map(function(x){return x.replace(/\{\{[^}]*\}\}/g,'').trim();}).filter(function(x){return x.length>25&&!/^(?:~~~|[|>!@])/.test(x);})[0]||'')+'<p><a class="btn sm" href="#t/'+e.t+'/cours/1/'+c.i+'">'+ico('book','sm')+'Ouvrir ce chapitre</a></p>']);
  if(e.hint)out.push(['Un indice',md(e.hint,e.docs)]);
  var b=C.start(e.sol);if(b)out.push(['Le début de la correction','<p class="muted small">Lis-le, puis essaie de finir seul.</p>'+md(b,e.docs)]);
  return out;}
function coachHTML(e,n){var L=coachSteps(e),h='<div class="reveal hint coach'+(n>1?' still':'')+'" role="status"><div class="rh">'+ico('chat','sm')+'Aide par étapes</div>';
  L.slice(0,n).forEach(function(s){h+='<section class="co-s"><h4>'+s[0]+'</h4><div class="rt">'+s[1]+'</div></section>';});
  return h+'<div class="row">'+(n<L.length?'<button type="button" class="btn pri" data-act="coachnext" data-n="'+(n+1)+'">Toujours bloqué ? Étape suivante</button>':'<span class="muted">C’était la dernière aide. Écris une réponse, même incomplète, avant d’ouvrir la correction.</span>')+'</div></div>';}
function solHTML(e){return '<div class="reveal sol"><div class="rh">'+ico('check','sm')+'Correction</div><div class="rt">'+md(e.sol,e.docs)+'</div><p class="muted small" style="margin:var(--e3) 0 0">Barème indicatif : '+pl(e.pts,'point')+'. Compare avec ta réponse, puis note-toi.</p></div>';}
function vOne(id){var e=EXI[id],bx;if(!e)return vHome();var t=theme(e.t)||{},L=LX.ids.indexOf(id)>=0?LX.ids:e.blanc?(blancOf(e.blanc)||{qs:[]}).qs.map(function(x){return x.id;}):(bx=baieDe(e.t,0,id))?bx.b.ex.slice():(t.exs||[]).map(function(x){return x.id;}),i=L.indexOf(id);bx=bx||baieDe(e.t,0,id);
  LX.ids=L;var pr=L[i-1],nx=L[i+1];
  setView((bx?bandeau(bx,{ici:id}):'')+exCard(e,{duo:1,suite:nx?'liste':'fin'})+(L.length>1?'<nav class="row" aria-label="Exercices voisins" style="margin-top:var(--e5)">'+(pr?'<button type="button" class="btn ghost" data-voisin="'+pr+'" data-sens="retour">Précédent</button>':'')+'<span class="sp"></span>'+(nx?'<button type="button" class="btn ghost" data-voisin="'+nx+'">Suivant</button>':'')+'</nav>':''),L.length>1?'Exercice '+(i+1)+' sur '+L.length:e.title,{immersif:1,dock:1});}

function exSuite(card){var m=card.getAttribute('data-suite'),id=card.getAttribute('data-id'),i=LX.ids.indexOf(id);
  if(m==='cible')nextCible();else if(m==='seance'){var s=S.sess,st=s.plan.steps[s.i];s.k=(s.k||0)+1;if(s.k>=(st.ids||[]).length)sessNext();else{save();anime(vSeance);}}
  else if(m==='liste'&&LX.ids[i+1])voisin('#ex/'+LX.ids[i+1]);else retour();}
// changement de contenu sans changer d'adresse (exercice suivant d'une séance, question suivante d'un quiz)
function anime(f,sens){var g=function(){f();window.scrollTo(0,0);};if(RM||!document.startViewTransition||document.hidden){g();return;}if(VT)VT.skipTransition();document.documentElement.dataset.sens=sens||'avant';
  var vt=VT=document.startViewTransition(g),n=function(){},x=function(){if(VT===vt)VT=null;};vt.ready.catch(n);vt.updateCallbackDone.catch(n);vt.finished.then(x,x);}
document.addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('[data-voisin]');if(b)voisin('#ex/'+b.getAttribute('data-voisin'),b.getAttribute('data-sens'));});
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
var QPH={calc:'192.168.10.77/26, port 443…',masques:'26 ou 255.255.255.192',ports:'ssh, 1883, 404…',commandes:'vlan, droits, sauvegarder…',formules:'antenne, courant, filtre…',glossaire:'VLAN, throughput, débit…'};
function vOutils(sec,q){if(!QK)return vHome();if(!QKS.some(function(x){return x[0]===sec;})){sec='calc';q='';}
  var fid=sec==='formules'&&QK.REF.FORMULAS.filter(function(f){return f.id===q;})[0];
  setView('<div class="etroit">'+tete('Outils rapides','Tape ce que tu cherches : adresse, nombre, port, commande, formule, sigle ou mot d’anglais.')+
    '<input id="qkq" class="inp qk-q" type="search" data-sec="'+sec+'" value="'+esc(fid?fid.n:q||'')+'" placeholder="'+esc(QPH[sec])+'" aria-label="'+(sec==='calc'?'Ta question':'Filtrer')+'" autocomplete="off" autocapitalize="none" spellcheck="false">'+
    '<nav class="seg qk-tabs" aria-label="Outils">'+QKS.map(function(x){return '<a href="#outils/'+x[0]+'" data-onglet'+(x[0]===sec?' class="on" aria-current="page"':'')+'>'+x[1]+'</a>';}).join('')+'</nav>'+
    '<div id="qkb" class="rt">'+qkBody(sec,q)+'</div></div>','Outils rapides');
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
function snip(r,q){var w=terms(q)[0]||'',i=r.n.indexOf(w),s=Math.max(0,i-50),d=s>0?r.raw.indexOf(' ',s):0,t=window.TeX?TeX.plain:String;
  // formules et mise en forme retirées : l'extrait se lit comme une phrase
  var txt=r.raw.slice(d<0?s:d,s+420).replace(/\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]/g,function(_,a,b){return ' '+t(a||b)+' ';}).replace(/\\\([\s\S]*$|\\\[[\s\S]*$/,'').replace(/[`*\u0001]|-{3,}/g,' ').replace(/\s+([,.])/g,'$1').replace(/\s+/g,' ').trim();
  return esc((s>0?'…':'')+txt.slice(0,140)+(txt.length>140?'…':''));}
var sIdx=-1;
// écrans de l'appli trouvés par leur nom, pour aller partout depuis Ctrl+K
var LIEUX=[['home','Aujourd’hui','accueil'],['today','Programme du jour','seance planning'],['mesepreuves','Mes épreuves','date convocation salle examen compte a rebours'],['err','Mes erreurs','refaire rates'],['flash','Cartes','cartes memoire revision espacee'],['quiz','Quiz éclair','qcm'],['cible','Révision ciblée','hasard'],['blancs','Sujets blancs','examen annale'],['pomo','Pomodoro','minuteur concentration'],['labo','Labo','tp pratique'],['labo/net','Simulateur réseau','packet tracer cisco topologie'],['labo/capture','Analyse de trames','wireshark capture'],['labo/terminal','Terminal Linux','bash shell'],['labo/code/ex','Exercices de code','python sql c++'],['ep/u3/sujet','Sujet d’oral de maths','u3'],['ep/cge/chrono','Chrono de CGE','francais'],['ep/u3/ecrit','Chrono de l’écrit de maths','u3'],['outils','Outils rapides','calculatrice masque port'],['stats','Progression','statistiques'],['badges','Niveau et badges','xp serie'],['notes','Mes notes','carnet'],['prio','Priorités','points faibles'],['compte','Compte et synchronisation','connexion google github'],['settings','Réglages','parametres theme sombre clair taille texte mise a jour'],['save','Sauvegarde','exporter importer'],['confidentialite','Confidentialité','rgpd donnees'],['themes','Cours','themes chapitres']];
function lieux(q){var w=terms(q);if(!w.length)return [];return LIEUX.concat(TH.concat(EPT).map(function(t){return ['t/'+t.id,t.name,t.abbr||'',t];}),EPS.map(function(e){return ['ep/'+e.id,e.name,e.short,e];})).filter(function(l){var n=norm(l[1]+' '+l[2]);return w.every(function(x){return (' '+n).indexOf(' '+x)>=0||(x.length>3&&n.indexOf(x)>=0);});}).slice(0,4);}
function doSearch(){var q=$('#q').value.trim(),box=$('#sres');
  if(q.length<2){var R=reprise();box.innerHTML=(R?'<h6>Reprendre</h6><a class="it" href="'+esc(R.h)+'" style="--tc:'+R.c+'">'+noeud()+'<span><b>'+esc(R.t)+'</b><small>'+esc(R.l)+'</small></span></a>':'')+(QK?'<h6>Une réponse en 10 secondes</h6>'+qkChips(QEX):'')+'<h6>Aller à</h6>'+['today','err','flash','labo','mesepreuves'].map(function(r){return lieuIt(LIEUX.filter(function(l){return l[0]===r;})[0]);}).join('');sIdx=-1;return;}
  var res=match(q),f=res.filter(function(r){return r.k==='f'}).slice(0,6),e=res.filter(function(r){return r.k==='e'}),A=qkAnswer(q,4),G=lieux(q),h=A.n?'<h6>Réponse rapide</h6>'+A.h:'';
  if(!res.length&&!A.n&&!G.length)h='<div class="hint"><b>Aucun résultat.</b> Essaie un mot plus court : masque, JOIN, FORWARD…</div>';
  if(G.length)h+='<h6>Aller à</h6>'+G.map(lieuIt).join('');
  if(f.length)h+='<h6>Cours</h6>'+f.map(function(r){return '<a class="it" href="#t/'+r.t.id+'/cours/1/'+r.i+'" style="'+tc(r.t)+'">'+noeud()+'<span><b>'+esc(r.title)+'</b><small>'+snip(r,q)+'</small></span></a>'}).join('');
  if(e.length){h+='<h6>'+pl(e.length,'exercice')+'</h6>'+e.slice(0,10).map(function(r){return '<a class="it" href="#ex/'+r.e.id+'" style="'+tc(r.t)+'">'+noeud((S.ex[r.e.id]||{}).last==='ok'?'plein':'')+'<span><b>'+esc(r.title)+'</b><small>'+snip(r,q)+'</small></span></a>'}).join('');
    if(e.length>10)h+='<a class="it" href="#find/'+encodeURIComponent(q)+'">'+noeud('vide')+'<span><b>Voir les '+e.length+' exercices</b></span></a>';}
  box.innerHTML=h;box.scrollTop=0;sIdx=-1;}
function lieuIt(l){return '<a class="it" href="#'+l[0]+'" style="--tc:'+(l[3]?cable(l[3].color):'var(--tx)')+'">'+noeud(l[3]?'':'vide')+'<span><b>'+esc(l[1])+'</b></span></a>';}
var PALF=null;
function openSearch(){var p=$('#palette');if(p.hidden)PALF=document.activeElement;p.hidden=false;var q=$('#q');setTimeout(function(){q.focus();q.select();},30);doSearch();}
function closeSearch(){var p=$('#palette');if(p.hidden)return;p.hidden=true;if(PALF&&document.contains(PALF)){try{PALF.focus({preventScroll:true});}catch(e){}}PALF=null;}
var sT=null;$('#q').addEventListener('input',function(){clearTimeout(sT);sT=setTimeout(doSearch,120);});
$('#q').addEventListener('keydown',function(ev){var its=$$('#sres .it');
  if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){ev.preventDefault();if(!its.length)return;sIdx=(sIdx+(ev.key==='ArrowDown'?1:-1)+its.length)%its.length;its.forEach(function(a,i){a.classList.toggle('act',i===sIdx)});its[sIdx].scrollIntoView({block:'nearest'});}
  else if(ev.key==='Enter'){var a=its[sIdx>=0?sIdx:0];if(a)location.hash=a.getAttribute('href');else if(this.value.trim())location.hash='#find/'+encodeURIComponent(this.value.trim());closeSearch();}});
$('#palette').addEventListener('click',function(ev){if(ev.target===this||ev.target.closest('#closeSearch'))closeSearch();else if(ev.target.closest('.it'))closeSearch();});
document.addEventListener('click',function(ev){if(ev.target.closest&&ev.target.closest('[data-opensearch]'))openSearch();});
$('#openSearch2').onclick=openSearch;
document.addEventListener('keydown',function(ev){var tag=document.activeElement&&document.activeElement.tagName;
  if(ev.key==='Escape'&&!$('#palette').hidden){closeSearch();return;}
  if((ev.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(tag)&&!(document.activeElement&&document.activeElement.isContentEditable)&&curRoute().indexOf('labo/')!==0)||((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='k')){ev.preventDefault();openSearch();}});
function vFind(q){var pm=q.match(/\/p(\d+)$/),page=pm?+pm[1]:1;q=q.replace(/\/p\d+$/,'');var L=findEx(q);
  setView(tete('« '+esc(q)+' »',pl(L.length,'exercice')+' sur ce sujet.')+exList(L,page,'#find/'+encodeURIComponent(q)+'/p',false),'Recherche');}

/* ================= SUJETS BLANCS ================= */
var tmTimer=null;
function vBlancs(){
  setView(tete('Sujets blancs','Une entreprise, un dossier technique, puis 25 à 28 questions qui mélangent tous les thèmes.')+'<div class="liste cols">'+REV.blancs.map(function(b){var x=exStats(b.qs),pts=b.qs.reduce(function(s,e){return s+e.pts},0),N=S.exams.filter(function(y){return y.id===b.id;}).slice(-1)[0];
    return lig('#blanc/'+b.id,esc(b.title),esc(b.pitch||'')+(b.pitch?'<br>':'')+b.qs.length+' questions, '+pts+' points'+(x.att?', '+x.att+' traitée'+(x.att>1?'s':''):''),{tc:cable(b.color),n:station(x.n?100*x.att/x.n:0),v:N?'<b>'+N.note.toFixed(1).replace('.',',')+'</b> sur 20':''});}).join('')+'</div>','Sujets blancs');}
function vBlanc(id){var b=blancOf(id);if(!b)return vBlancs();
  var T=S.timer[id]||(S.timer[id]={dur:16200,left:16200,run:false,at:0}),pts=b.qs.reduce(function(s,e){return s+e.pts},0);
  var h='<div class="etroit" style="--tc:'+cable(b.color)+'">'+tete(esc(b.title),b.qs.length+' questions, '+pts+' points. Ici, tu t’entraînes librement, avec les aides et les corrections.');
  h+='<div class="row"><a class="btn pri big" href="#exam/'+b.id+'">Passer en conditions d’examen</a></div>';
  h+='<div class="timer"><span class="clock" id="clock" role="timer">--:--:--</span><span class="sp"></span><select class="inp sm" id="tdur" aria-label="Durée"><option value="3600">1 h</option><option value="7200">2 h</option><option value="16200">4 h 30</option></select><button type="button" class="btn sm pri" id="tgo"></button><button type="button" class="rond" id="treset" aria-label="Remettre le chrono à zéro">'+ico('reset')+'</button></div>';
  h+='<h2>L’entreprise et le projet</h2><div class="rt">'+md(b.ctx,b.docs)+'</div>';
  if(b.docOrder&&b.docOrder.length){h+='<h2>Dossier technique</h2>';b.docOrder.forEach(function(d){h+=docBox(d,b.docs)});}
  LX={ids:b.qs.map(function(e){return e.id;})};
  h+='<h2>Questions</h2>';
  b.qs.forEach(function(e,i){var part=b.parts&&b.parts[i+1];if(part)h+='<h3 style="margin:var(--e6) 0 var(--e1)">'+esc(part)+'</h3>';h+=exRow(e,{th:1});});
  setView(h+'</div>','Sujet blanc');$('#tdur').value=String(T.dur);
  function paint(){var c2=$('#clock');if(!c2){clearInterval(tmTimer);return;}var left=T.run?Math.max(0,T.left-(Date.now()-T.at)/1000):T.left,s=Math.round(left);
    c2.textContent=[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(function(n){return String(n).padStart(2,'0')}).join(':');c2.classList.toggle('low',s<600);
    $('#tgo').textContent=T.run?'Pause':T.left<T.dur?'Reprendre':'Démarrer';
    if(T.run&&left<=0){T.run=false;T.left=0;save();toast('Temps écoulé ! Pose ton stylo.');}}
  $('#tgo').onclick=function(){if(T.run){T.left=Math.max(0,T.left-(Date.now()-T.at)/1000);T.run=false;}else{if(T.left<=0)T.left=T.dur;T.run=true;T.at=Date.now();}save();paint();};
  $('#treset').onclick=function(){T.run=false;T.left=T.dur;save();paint();};
  $('#tdur').onchange=function(){T.dur=+this.value;T.left=T.dur;T.run=false;save();paint();};
  clearInterval(tmTimer);tmTimer=setInterval(paint,1000);paint();}

/* ================= RÉVISION CIBLÉE ================= */
var cq=[];
function vCible(){var c=S.cible;
  setView('<div class="etroit">'+tete('Révision ciblée','Choisis un thème et un niveau : les exercices arrivent un par un, au hasard.')+
    '<div class="mepform"><label class="champ mewide">Thème<select class="inp" id="ct">'+thOptions(c.t,'Tous les thèmes de l’E4')+'<option value="blancs">Questions des sujets blancs</option></select></label><label class="champ mewide">Niveau<select class="inp" id="cl"><option value="0">Tous les niveaux</option><option value="1">Échauffement</option><option value="2">Examen</option><option value="3">Hard</option></select></label></div><div class="row" style="margin-top:var(--e4)">'+toggle('cnf','',c.nf,'Pas encore faits')+'<span class="sp"></span><button type="button" class="btn pri big" id="cgo">Tirer un exercice</button></div></div>','Révision ciblée');$('#ct').value=c.t;$('#cl').value=c.l;
  ['ct','cl'].forEach(function(i){$('#'+i).onchange=function(){c.t=$('#ct').value;c.l=$('#cl').value;cq=[];save();}});
  $('#cgo').onclick=nextCible;}
function poolCible(){var c=S.cible,src=c.t==='all'?EXL:c.t.indexOf('ep:')===0?[].concat.apply([],epThemes(c.t.slice(3)).map(function(t){return t.exs})):c.t==='blancs'?[].concat.apply([],REV.blancs.map(function(b){return b.qs})):(theme(c.t)||{exs:[]}).exs;
  return src.filter(function(e){if(+c.l&&e.lvl!==+c.l)return false;if(c.nf){var s=S.ex[e.id];if(s&&(s.ok||s.ko))return false;}return true;});}
function nextCible(){if(curRoute()!=='cible')return;if(!cq.length)cq=shuffle(poolCible());
  if(!cq.length){toast('Plus aucun exercice avec ces critères');return;}
  var cur=cq.shift();anime(function(){setView(exCard(cur,{duo:1,suite:'cible'})+'<div class="row" style="margin-top:var(--e5)"><span class="muted small">Encore '+pl(cq.length,'exercice')+' dans ce tirage</span><span class="sp"></span><button type="button" class="btn ghost" data-act="next">Un autre</button></div>','Révision ciblée',{immersif:1,dock:1,retour:function(){anime(vCible,'retour');}});});}

/* ================= QUIZ ÉCLAIR ================= */
var QZ=null,QTH='all';
function vQuiz(){
  if(!QZ||QZ.done){var hist=S.quiz.slice(-8).reverse(),fini=QZ&&QZ.done,pc=fini?Math.round(100*QZ.score/QZ.list.length):0;
    var h='<div class="etroit">';
    if(fini)h+=qFil()+'<div class="note" id="qnote"><b>'+QZ.score+'</b><span>sur '+QZ.list.length+'</span></div><p class="lead">'+(pc>=90?'Excellent, c’est acquis.':pc>=70?'Bien joué, encore un petit effort.':pc>=50?'C’est moyen : relis les explications des questions ratées.':(QZ.baie?'Relis le cours, puis recommence.':'Relis les cours des thèmes ratés, puis recommence.'))+'</p>'+
      (QZ.res.some(function(r){return !r;})?'<h2>À revoir</h2><div class="liste">'+QZ.list.map(function(q,i){if(QZ.res[i])return '';var t=theme(q[0])||{};return lig(chapQuiz(q),inl(q[1]),'<b>'+inl(q[2][q[3]])+'</b>',{tc:cable(t.color),cls:'qz-r'});}).join('')+'</div>':'');
    else h+=tete('Quiz éclair','Dix questions au hasard parmi '+REV.quiz.length+'. Tu vois la réponse et son explication tout de suite.');
    if(fini&&QZ.baie)h+=suiteBaie(QZ.baie,'quiz')+'<h2>Un autre quiz</h2>';
    h+='<div class="row" style="margin:var(--e5) 0">'+(fini&&QZ.sess?sessBackBtn():'')+'<label class="champ" style="flex:1 1 240px">Sur quoi ?<select class="inp" id="qth">'+thOptions(QTH||'all','Tout le programme E4')+'</select></label><button type="button" class="btn '+(fini&&(QZ.sess||QZ.baie)?'':'pri ')+'big" id="qgo" style="align-self:end">'+(fini?'Nouveau quiz':'Commencer')+'</button></div>';
    if(hist.length)h+='<h2>Derniers scores</h2><div>'+hist.map(function(q){return '<div class="statrow"><span class="muted">'+quand(q.d)+'</span>'+bar(q.s/q.n,q.s/q.n>=.7?'var(--ok)':q.s/q.n>=.5?'var(--amber)':'var(--bad)')+'<b class="nb">'+q.s+' sur '+q.n+'</b></div>'}).join('')+'</div>';
    setView(h+'</div>','Quiz éclair');
    if(fini&&!QZ.celebrated){QZ.celebrated=true;var nb=$('#qnote b');UI.monte(nb,QZ.score);if(QZ.score>=.7*QZ.list.length)setTimeout(function(){var c=centerOf(nb);confetti(c[0],c[1],80)},500);}
    $('#qgo').onclick=function(){var th=$('#qth').value,pool=REV.quiz.filter(function(q){return thSel(th,q[0])});QTH=th;if(!pool.length){toast('Pas de questions pour ce thème');return;}QZ={list:shuffle(pool).slice(0,10),i:0,score:0,res:[],done:false};anime(vQuiz);};
    return;}
  var q=QZ.list[QZ.i],t=theme(q[0])||{},order=shuffle(q[2].map(function(o,i){return i}));
  setView((QZ.baie?bandeau(baieDeH(QZ.baie),{ids:[]}):'')+'<div class="quiz etroit" style="'+tc(t)+'">'+qFil()+'<h1>'+inl(q[1])+'</h1><div role="group" aria-label="Réponses">'+order.map(function(i,k){return '<button type="button" class="opt" data-act="qopt" data-i="'+i+'"><span class="k">'+'ABCD'[k]+'</span><span>'+inl(q[2][i])+'</span></button>'}).join('')+'</div><div id="qex" aria-live="polite"></div></div>',t.name||'Quiz éclair',{immersif:1,retour:QZ.baie?null:function(){QZ=null;anime(vQuiz,'retour');}});}

function qFil(){return '<div class="qfil" role="img" aria-label="Question '+Math.min(QZ.i+1,QZ.list.length)+' sur '+QZ.list.length+'">'+QZ.list.map(function(x,i){return '<i class="'+(i<QZ.i||QZ.done?(QZ.res[i]?'ok':'ko'):i===QZ.i?'cur':'')+'" style="'+tc(theme(x[0]))+'"></i>'}).join('')+'</div>';}
/* ================= MES ERREURS / STATS / SAUVEGARDE ================= */
function vErr(page){var L=Object.keys(S.err).map(function(id){return EXI[id]}).filter(Boolean);
  var h=tete('Mes erreurs','Un exercice marqué « À refaire » arrive ici. Il en sort quand tu l’as réussi deux fois.');
  var LF=Object.keys(S.lab.fails).map(function(k){var f=S.lab.fails[k];return lig(f.href||'#labo',esc(f.title||k),pl(f.n||1,'tentative')+', pas encore validé',{tc:F('aqua')});});
  if(LF.length)h+='<h2>Labos à reprendre</h2><div class="liste cols">'+LF.join('')+'</div>'+(L.length?'<h2>Exercices</h2>':'');
  if(L.length)h+='<div class="row" style="margin-bottom:var(--e3)"><a class="btn pri big" href="#ex/'+L[0].id+'">Commencer par le premier</a></div>'+exList(L,page,'#err/',false);
  else if(!LF.length)h=vide('Rien à refaire','Quand tu rateras un exercice, il t’attendra ici. C’est le meilleur moyen de progresser.','<a class="btn pri big" href="#cible">Tirer un exercice</a>');
  setView(h,'Mes erreurs');}
function vStats(){var all=exStats(EXL),R=TH.map(function(t){var x=exStats(t.exs),qt=S.qt[t.id]||{ok:0,ko:0},tot=x.ok+x.ko+qt.ok+qt.ko;return {t:t,x:x,p:thProg(t),rate:tot?Math.round(100*(x.ok+qt.ok)/tot):null,tot:tot};});
  var h=tete('Progression','Les thèmes les plus fragiles d’abord : c’est là que chaque heure rapporte le plus.')+nombres([[globalProg()+'<small>%</small>','du programme E4'],[all.good+'<small>sur '+all.n+'</small>','exercices réussis'],[(all.rate==null?'0':all.rate)+'<small>%</small>','de réussite'],[S.exams.length,'sujet'+(S.exams.length>1?'s':'')+' blanc'+(S.exams.length>1?'s':'')+' passé'+(S.exams.length>1?'s':'')]])+rzApercu('large');
  h+='<h2>Par thème</h2><div>';
  R.sort(function(a,b){return (a.rate==null?-1:a.rate)-(b.rate==null?-1:b.rate)||a.p-b.p}).forEach(function(r){h+='<div class="statrow" style="'+tc(r.t)+'"><a href="#t/'+r.t.id+'/ex">'+noeud(r.rate==null?'vide':'')+'<b>'+esc(court(r.t))+'</b></a>'+bar((r.rate||0)/100,'var(--tx)')+'<span class="muted nb">'+(r.rate==null?'pas commencé':r.rate+' % de réussite, '+r.x.att+' sur '+r.x.n)+'</span></div>';});
  h+='</div><details class="sec plie" style="margin-top:var(--e6)"><summary><span>Nombre d’exercices par thème et par niveau</span>'+ico('chev','chev')+'</summary><div class="body"><div class="tw"><table class="tbl"><thead><tr><th>Thème</th><th>Échauff.</th><th>Examen</th><th>Difficile</th><th>Total</th></tr></thead><tbody>';
  var T=[0,0,0,0];TH.forEach(function(t){var c=[0,0,0,0];t.exs.forEach(function(e){c[e.lvl]++;T[e.lvl]++;});h+='<tr><td>'+esc(t.name)+'</td><td>'+c[1]+'</td><td>'+c[2]+'</td><td>'+c[3]+'</td><td><b>'+t.exs.length+'</b></td></tr>';});
  var B=[0,0,0,0],bn=0;REV.blancs.forEach(function(b){b.qs.forEach(function(e){B[e.lvl]++;bn++;})});
  h+='<tr><td><b>Tous les thèmes</b></td><td>'+T[1]+'</td><td>'+T[2]+'</td><td>'+T[3]+'</td><td><b>'+EXL.length+'</b></td></tr><tr><td>Les '+REV.blancs.length+' sujets blancs</td><td>'+B[1]+'</td><td>'+B[2]+'</td><td>'+B[3]+'</td><td><b>'+bn+'</b></td></tr><tr><td>Quiz éclair</td><td colspan="3"></td><td><b>'+REV.quiz.length+'</b></td></tr></tbody></table></div></div></details>';
  setView(h,'Progression');}
function vSave(){
  setView('<div class="etroit">'+tete('Sauvegarde','Ta progression est enregistrée toute seule sur cet appareil'+(storageOK?'':', mais <b style="color:var(--badt)">le stockage est indisponible : exporte-la maintenant</b>')+'. Un fichier permet de la transférer sans compte.')+
    '<div class="reglage"><div class="lt"><b>Exporter</b><small>Un fichier avec tes réponses, tes erreurs, tes notes et tes cartes.</small></div><button type="button" class="btn pri" id="exp">Exporter</button></div>'+
    '<div class="reglage"><div class="lt"><b>Importer</b><small>Recharge un fichier exporté. Il remplace la progression actuelle.</small></div><label class="btn">Choisir<input type="file" id="imp" accept=".json,application/json" class="sr"></label></div>'+
    '<div class="reglage"><div class="lt"><b>Tout effacer</b><small>Remet l’application à zéro.</small></div><button type="button" class="btn bad" id="rst">Effacer</button></div></div>','Sauvegarde');
  $('#exp').onclick=function(){var blob=new Blob([JSON.stringify({app:'btsE4rev',v:1,date:new Date().toISOString(),data:S},null,1)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='progression-E4-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},500);toast('Progression exportée');};
  $('#imp').onchange=function(){var f=this.files[0];if(!f)return;var r=new FileReader();r.onload=function(){try{var o=JSON.parse(r.result),d=o.data||o;if(typeof d!=='object'||!d.ex)throw new Error('format');S=Object.assign(blank(),d);fixState();save();renderNav();toast('Progression importée');}catch(e){toast('Fichier invalide');}};r.readAsText(f);};
  $('#rst').onclick=function(){demande('Effacer toute ta progression ?',window.SYNC&&SYNC.user?'Elle sera effacée sur cet appareil <b>et sur ton compte</b>, qui est synchronisé. C’est définitif.':'C’est définitif. Tu peux d’abord l’exporter.','Tout effacer',true).then(function(ok){if(ok){S=blank();fixState();save();renderNav();toast('Progression effacée');}});};}

/* ================= AUTRES ÉPREUVES : U3 maths, U2 anglais, oraux E5/E6 ================= */
var EPS=REV.epreuves||[];
function epOf(id){return EPS.filter(function(x){return x.id===id})[0];}
function epThemes(e){return EPT.filter(function(t){return t.ep===e});}
function isE4(tid){var t=REV.themes[tid];return !!t&&!t.ep;}
// sélecteur de thème : 'all' = programme E4, 'ep:u3' = toute une épreuve, sinon un thème
function thSel(sel,tid){if(!sel||sel==='all')return isE4(tid);if(sel.indexOf('ep:')===0){var t=REV.themes[tid];return !!t&&t.ep===sel.slice(3);}return tid===sel;}
function epProg(e){var L=epThemes(e);if(!L.length)return 0;var s=0;L.forEach(function(t){s+=thProg(t)});return Math.round(s/L.length);}
function thOptions(sel,allLabel){
  var o='<option value="all"'+(sel==='all'?' selected':'')+'>'+esc(allLabel)+'</option><optgroup label="E4, étude et conception de réseaux">'+TH.map(function(t){return '<option value="'+t.id+'"'+(t.id===sel?' selected':'')+'>'+esc(t.name)+'</option>'}).join('')+'</optgroup>';
  EPS.forEach(function(e){o+='<optgroup label="'+esc(e.short+', '+e.name)+'"><option value="ep:'+e.id+'"'+(sel==='ep:'+e.id?' selected':'')+'>'+esc(e.short)+' : toute l’épreuve</option>'+epThemes(e.id).map(function(t){return '<option value="'+t.id+'"'+(t.id===sel?' selected':'')+'>'+esc(t.name)+'</option>'}).join('')+'</optgroup>';});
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
function sayBtn(text,label){if(!canSpeak())return '';return '<button type="button" class="'+(label===''?'rond':'btn sm')+' say" data-act="say" data-say="'+esc(text)+'" aria-label="Écouter la prononciation de « '+esc(text)+' »">'+ico('son')+(label===''?'':label||'Écouter')+'</button>';}
/* ---------- accueil des épreuves ---------- */
function epCard(e){var p=epProg(e.id),n=epThemes(e.id).length;return lig('#ep/'+e.id,esc(e.name),esc(e.short)+', '+pl(n,'chapitre'),{tc:cable(e.color),n:station(p),v:p?p+' %':''});}
function vEp(p){
  var id=p[0],e=epOf(id);
  if(!e){setView(tete('Les autres épreuves','L’E4 n’est qu’une partie du BTS. Ici, le même format : cours en mots simples, pièges, exercices corrigés et cartes.')+'<div class="liste cols">'+EPS.map(epCard).join('')+'</div><p class="muted small">Modalités (ponctuel ou CCF, durées, coefficients) : vérifie-les sur ta convocation et auprès de ton établissement, elles dépendent de ton statut.</p>','Autres épreuves');return;}
  if(p[1]==='gen')return vGen(e,p[2]);
  if(p[1]==='vocab')return vVocab(e,p[2]);
  if(p[1]==='grille')return vGrille(e,id==='u3'?'moral':'oral');
  if(p[1]==='chrono')return vChrono(e,id==='cge'?'cge':'oral');
  if(p[1]==='simu')return vChrono(e,'moral');
  if(p[1]==='ecrit')return vChrono(e,'mecrit');
  if(p[1]==='sujet'&&REV.msujet)return vSujet(e,p[2]);
  var L=epThemes(id),LO=L.filter(function(t){return t.group}),LC=L.filter(function(t){return !t.group}),outils=function(T){return '<div class="liste cols">'+(T||[]).map(function(t){return modeCard(t[0],t[1],'','',t[2],t[3]);}).join('')+'</div>';};
  var h='<div style="--tc:'+cable(e.color)+'"><div class="th-t">'+tete(esc(e.name))+'<div class="th-p">'+bar(epProg(id)/100)+'<span class="nb">'+epProg(id)+' %</span><span>'+esc(e.short)+', '+esc(e.kind)+'</span></div><div class="rt etroit">'+md(e.intro)+'</div></div>';
  if(e.feature&&LO.length){var Fe=e.feature;h+='<section class="feat"><h2>'+esc(Fe.title)+'</h2><div class="rt etroit">'+md(Fe.intro||'')+'</div>'+outils(Fe.tools)+'<div class="liste cols">'+LO.map(thRow).join('')+'</div></section>';}
  if((e.tools||[]).length)h+='<h2>S’entraîner</h2>'+outils(e.tools);
  h+='<h2>Chapitres</h2><div class="liste cols">'+(e.feature?LC:L).map(thRow).join('')+'</div>';
  if(e.format)h+='<h2>L’épreuve</h2><div class="rt etroit">'+md(e.format)+'</div>';
  setView(h+'</div>',e.name);}
/* ---------- physique E4 : générateur et chrono rattachés au thème ---------- */
function vPhysTool(what){var t=theme('phys');var PE={id:'phys',short:'E4',name:t?t.name:'Physique',color:t?t.color:F('rose'),back:'#t/phys'};if(what==='chrono')return vChrono(PE,'phys');return vGen(PE,'phys');}
/* ---------- U3 : générateur infini d'exercices corrigés ---------- */
var rng=REV.gen?REV.gen.tools.rng:function(){return Math.random};
var GENS=(REV.gen&&REV.gen.types)||[],GS=null;
function genMake(type,seed){var g=GENS.filter(function(x){return x.id===type})[0]||GENS[0];var r=rng(seed);var o=g.make(r,REV.gen.tools);o.g=g;o.seed=seed;return o;}
function vGen(e,ch){
  S.gen=Object.assign({n:0,ok:0,by:{},type:'random'},S.gen||{});
  if(!GS)GS={type:S.gen.type};
  if(ch&&GS.type!=='ch:'+ch&&!GENS.some(function(g){return g.id===GS.type&&g.ch===ch})){GS.type='ch:'+ch;GS.cur=null;}
  setView('<div class="etroit" style="--tc:'+cable(e.color)+'">'+tete('Calculs à volonté','Un exercice nouveau à chaque fois, vérifié tout de suite, avec la correction pas à pas.')+
    '<div class="row" style="margin-bottom:var(--e5)"><label class="champ" style="flex:1 1 260px">Type d’exercice<select class="inp" id="gtype"><option value="random">Au hasard, tout le programme</option>'+(REV.gen.chapters||[]).map(function(c){return '<optgroup label="'+esc(c[1])+'"><option value="ch:'+c[0]+'"'+(GS.type==='ch:'+c[0]?' selected':'')+'>Au hasard : '+esc(c[1])+'</option>'+GENS.filter(function(g){return g.ch===c[0]}).map(function(g){return '<option value="'+g.id+'"'+(GS.type===g.id?' selected':'')+'>'+esc(g.name)+'</option>'}).join('')+'</optgroup>'}).join('')+'</select></label></div><div id="gbox"></div></div>','Calculs à volonté');
  $('#gtype').value=GS.type;$('#gtype').onchange=function(){GS.type=S.gen.type=this.value;save();genNext();};
  if(GS.cur)genPaint();else genNext();}
function genNext(){var pool=GS.type==='random'?GENS:GS.type.indexOf('ch:')===0?GENS.filter(function(g){return 'ch:'+g.ch===GS.type}):null;var t=pool&&pool.length?pool[Math.floor(Math.random()*pool.length)].id:GS.type;GS.cur=genMake(t,Math.floor(Math.random()*1e9));GS.state=null;genPaint();}
function genPaint(){var box=$('#gbox');if(!box)return;var o=GS.cur,g=o.g;
  var h='<article class="ex"><h2 class="et">'+esc(g.name)+'</h2><div class="eh">'+lvlChip(g.lvl||2)+'<span>'+esc(((REV.gen.chapters||[]).filter(function(c){return c[0]===g.ch})[0]||['',''])[1])+'</span>'+(S.gen.n?'<span>'+S.gen.ok+' réussi'+(S.gen.ok>1?'s':'')+' sur '+S.gen.n+'</span>':'')+'<span class="id">n° '+o.seed+'</span></div><div class="en rt">'+md(o.q)+'</div>';
  if(o.simple)h+='<details class="motsimples"'+(S.ms?' open':'')+'><summary>'+ico('chat','sm')+'La question en mots simples</summary><div class="rt simplebox">'+md(o.simple)+'</div></details>';
  h+='<div class="row" style="margin-top:var(--e4);align-items:end"><label class="champ" style="flex:1 1 200px">Ta réponse'+(o.unit?' ('+esc(o.unit)+')':'')+'<input class="inp" id="gans" autocomplete="off" spellcheck="false" inputmode="text" placeholder="'+esc(o.ph||'par exemple 12,5')+'"></label><button type="button" class="btn pri" data-act="gcheck">Vérifier</button></div><div id="gres" aria-live="polite"></div><div class="row" style="margin-top:var(--e4)"><button type="button" class="btn ghost" data-act="gsol">Correction</button><span class="sp"></span><button type="button" class="btn" data-act="gnew">Nouvel exercice</button></div></article>';
  box.innerHTML=h;defile(box);var inp=$('#gans');if(inp){inp.onkeydown=function(ev){if(ev.key==='Enter'){ev.preventDefault();genCheck();}};}}
function genOk(o,ans){return REV.gen.tools.check(o,ans);}
// le résultat : la station se remplit, l'onde part d'elle
function verdict(ok,titre,txt){return '<div class="verdict'+(ok?'':' ko')+'">'+noeud('plein',ok?'check':'retry')+'<div>'+titre+(txt?'<small>'+txt+'</small>':'')+'</div></div>';}
function eclate(box,ok,n){var x=$('.verdict .noeud',box);if(x&&ok)setTimeout(function(){if(!document.contains(x))return;var c=centerOf(x);confetti(c[0],c[1],n||34);},120);}
function genCheck(){var o=GS.cur,ans=$('#gans').value;if(!ans.trim()){toast('Écris d’abord ta réponse');return;}var good=genOk(o,ans);
  if(!GS.state){S.gen.n++;if(good)S.gen.ok++;var b=S.gen.by[o.g.id]||(S.gen.by[o.g.id]={n:0,ok:0});b.n++;if(good)b.ok++;save();GS.state=good?'ok':'ko';if(good){var el=$('[data-act=gcheck]');addXP(4,el);}}
  $('#gres').innerHTML=verdict(good,good?'Exact':'Pas encore',good?'':'Vérifie ton calcul, ou ouvre la correction.')+(good?'<div class="reveal sol"><div class="rt">'+md(o.sol)+'</div></div>':'');eclate($('#gres'),good);}
function genSol(){var o=GS.cur;if(!GS.state){S.gen.n++;var b=S.gen.by[o.g.id]||(S.gen.by[o.g.id]={n:0,ok:0});b.n++;save();GS.state='vu';}
  $('#gres').innerHTML='<div class="reveal sol"><div class="rh">'+ico('check','sm')+'Correction pas à pas</div><div class="rt">'+md(o.sol)+'</div></div>';defile($('#gres'));}
/* ---------- U2 : vocabulaire avec prononciation ---------- */
function vVocab(e,th){var L=REV.vocab||[];var ths=epThemes(e.id).filter(function(t){return L.some(function(v){return v[0]===t.id})});th=th||'all';
  var list=L.filter(function(v){return th==='all'||v[0]===th});
  var h=tete('Lexique d’anglais',L.length+' mots et expressions techniques, avec leur prononciation, hors connexion.');
  if(!canSpeak())h+='<div class="call warn"><p>La synthèse vocale n’est pas disponible sur ce navigateur : le lexique reste consultable.</p></div>';
  else if(!enVoice())h+='<div class="call warn"><p>Aucune voix anglaise trouvée : la lecture utilisera la voix par défaut. Sous Windows, ouvre Paramètres, Heure et langue, Voix, puis ajoute une voix anglaise.</p></div>';
  h+='<div class="row" style="margin:var(--e4) 0"><select class="inp" id="vth" aria-label="Thème du lexique"><option value="all">Tous les thèmes ('+L.length+')</option>'+ths.map(function(t){return '<option value="'+t.id+'"'+(t.id===th?' selected':'')+'>'+esc(t.name)+'</option>'}).join('')+'</select><input class="inp" id="vq" placeholder="Filtrer" aria-label="Filtrer le lexique" style="flex:1 1 140px"><a class="btn pri" href="#flash" data-act="vflash" data-th="'+(th==='all'?'ep:'+e.id:th)+'">Réviser en cartes</a></div>';
  h+='<table class="vocab"><thead><tr><th>Anglais</th><th>Français</th><th>Exemple</th><th><span class="sr">Écouter</span></th></tr></thead><tbody>'+list.map(function(v){return '<tr data-v="'+esc((v[1]+' '+v[2]).toLowerCase())+'"><td><b lang="en">'+esc(v[1])+'</b></td><td>'+esc(v[2])+'</td><td class="muted small" lang="en">'+esc(v[3]||'')+'</td><td>'+sayBtn(v[1]+(v[3]?'. '+v[3]:''),'')+'</td></tr>'}).join('')+'</tbody></table>';
  setView(h,'Lexique d’anglais');
  $('#vth').onchange=function(){voisin('#ep/'+e.id+'/vocab/'+this.value,'plat');};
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
  return '<h2 id="chk">Avant de conclure : 10 contrôles</h2><p class="muted">À passer en revue pendant les 5 dernières minutes de préparation. <b id="chkn">'+n+'/'+X.checklist.length+'</b></p><div class="chklist">'+X.checklist.map(function(t,i){return '<label class="chki'+(c[i]?' on':'')+'"><input type="checkbox" data-act="chki" data-k="'+X.key+'" data-i="'+i+'"'+(c[i]?' checked':'')+'><span class="box">'+ico('check')+'</span><span class="rt">'+inl(t)+'</span></label>'}).join('')+'</div><div class="row"><button type="button" class="btn sm ghost" data-act="chkclear" data-k="'+X.key+'">Tout décocher</button></div>';}
function vGrille(e,key){var X=GRX=grCtx(key),G=X.grid,cur=X.st.cur;
  var h='<div class="etroit" style="--tc:'+cable(e.color)+'">'+tete(esc(X.title),esc(X.lead));
  h+='<form id="grform">';G.forEach(function(g,i){h+='<fieldset class="grc"><legend>'+esc(g[0])+' <span class="muted small">sur '+g[1]+'</span></legend><p class="muted" style="margin:0 0 var(--e3)">'+esc(g[2])+'</p><div class="seg note">'+X.levels.map(function(l,k){return '<label class="'+(cur[i]===k?'on':'')+'"><input type="radio" name="g'+i+'" value="'+k+'"'+(cur[i]===k?' checked':'')+'>'+esc(l)+(X.pts?' <span class="muted">('+X.pts[k]+')</span>':'')+'</label>'}).join('')+'</div>'+
    (g[3]?'<details class="motsimples"><summary>Ce que le jury attend</summary><div class="rt">'+md(g[3])+'</div></details>':'')+
    (g[4]?'<details class="motsimples"><summary>Ce que veut dire chaque niveau</summary><ul class="lvls">'+g[4].map(function(d,k){return '<li><b>'+esc(X.levels[k])+'</b> : '+esc(d)+'</li>'}).join('')+'</ul></details>':'')+'</fieldset>';});
  var tot=grTotal(G,cur,X.pts);
  h+='</form><div class="grbar"><b style="font-size:var(--t5)" id="grtot">'+(tot==null?'— / 20':tot.toFixed(1).replace('.',',')+' / 20')+'</b><span class="muted small" id="grn">'+Object.keys(cur).length+' sur '+G.length+' notés</span><span class="sp"></span><button type="button" class="btn" data-act="grsave">Enregistrer</button></div><div class="row" style="margin-top:var(--e3)"><button type="button" class="btn sm ghost" data-act="grclear">Effacer la grille</button></div>';
  if(X.st.evals.length)h+='<h2>Tes évaluations</h2><div>'+X.st.evals.slice(-12).reverse().map(function(x){return '<div class="statrow"><span class="muted">'+quand(x.d)+(x.s?', sujet n° '+x.s:'')+'</span>'+bar(x.t/20,F(x.t>=14?'vert':x.t>=10?'jaune':'rouge'))+'<b class="nb">'+x.t.toFixed(1).replace('.',',')+' sur 20</b></div>'}).join('')+'</div>';
  setView(h+chkHtml(X)+'</div>','Auto-évaluation');
  $('#grform').onchange=function(ev){var m=ev.target.name.match(/^g(\d+)$/);if(!m)return;cur[+m[1]]=+ev.target.value;save();$$('label',ev.target.closest('.seg')).forEach(function(l){l.classList.toggle('on',l.querySelector('input').checked)});var t2=grTotal(G,cur,X.pts);$('#grtot').textContent=t2==null?'— / 20':t2.toFixed(1).replace('.',',')+' / 20';$('#grn').textContent=Object.keys(cur).length+' sur '+G.length+' notés';};}
function grSave(b){var X=GRX;if(!X)return;var t=grTotal(X.grid,X.st.cur,X.pts);if(t==null||Object.keys(X.st.cur).length<X.grid.length){toast('Note tous les critères avant d’enregistrer');return;}
  X.st.evals.push({d:Date.now(),t:t,c:Object.assign({},X.st.cur),s:X.key==='moral'&&MS&&MS.cur?MS.cur.seed:undefined});if(X.st.evals.length>40)X.st.evals=X.st.evals.slice(-40);addXP(15,b);save();toast('Enregistré : '+t.toFixed(1).replace('.',',')+' / 20');route();}
/* ---------- chronos d'entraînement (oraux, oral de maths, CGE) ---------- */
var CH={run:false,t0:0,acc:0,phase:0,fired:{},raf:null,key:null};
var CHX={oral:{src:function(){return (REV.oral&&REV.oral.presets)||[]},title:'Chrono d’entraînement oral',lead:'Lance le chrono et parle comme devant le jury. Des repères s’affichent et sonnent doucement pour te dire où tu devrais en être.'},
  moral:{src:function(){return (REV.moral&&REV.moral.presets)||[]},title:'Simulation de l’oral de maths',lead:'Tire un sujet, lance le chrono et travaille comme le jour J : 1 h de préparation avec des repères, puis l’exposé et l’entretien. Tu peux régler leurs durées, car elles changent d’un centre à l’autre.',link:['#ep/u3/sujet','Tirer un sujet d’oral']},
  phys:{src:function(){return (REV.physE4&&REV.physE4.presets)||[]},title:'Chrono de l’épreuve E4',lead:'L’E4 dure 6 h : la partie physique est conseillée en 1 h 30 et notée sur 30 points, le domaine professionnel en 4 h 30 sur 70 points. Entraîne-toi à tenir ce rythme.',link:['#phys/gen','Calculs de physique à volonté']},
  mecrit:{src:function(){return (REV.mecrit&&REV.mecrit.presets)||[]},title:'Chrono de l’écrit de maths',lead:'Deux heures, comme le vendredi 14 mai 2027 de 10 h 30 à 12 h 30. Des repères sonnent pour t’aider à répartir ton temps.',link:['#ep/u3/gen','Calculs à volonté']},
  cge:{src:function(){return (REV.cge&&REV.cge.presets)||[]},title:'Chrono de l’épreuve de CGE',lead:'Trois heures, comme le mardi 11 mai 2027 de 9 h à 12 h. Le chrono enchaîne les étapes et sonne à chaque changement.'}};
function chState(){var k=CH.key||'oral';S.chr=S.chr||{};var st=S.chr[k]||(S.chr[k]={preset:0,mins:{}});
  if(k==='oral'&&S.oral&&S.oral.preset!=null&&st.preset===0&&!st.mig){st.preset=S.oral.preset;st.mig=1;}return st;}
function chPresets(){return CHX[CH.key||'oral'].src();}
function chMarks(ph){var d=ph.min;if(ph.at)return ph.at.map(function(m){var t=m[0]<0?d+m[0]:m[0];return [t/d,m[1]]}).filter(function(m){return m[0]>0&&m[0]<1});return ph.marks||[];}
function chCur(){var P=chPresets(),st=chState(),pi=Math.min(st.preset||0,P.length-1),p=P[pi];if(!p)return null;
  if(p.custom){S.oral=Object.assign({custom:[10,20]},S.oral||{});return {name:p.name,phases:[{name:'Présentation',min:Math.max(1,+S.oral.custom[0]||10),marks:p.phases[0].marks},{name:'Entretien avec le jury',min:+S.oral.custom[1]||0,marks:[]}].filter(function(x){return x.min>0})};}
  return {name:p.name,note:p.note,auto:p.auto,phases:p.phases.map(function(ph,i){var m=ph.adj&&st.mins[pi+':'+i]!=null?st.mins[pi+':'+i]:ph.min;var o=Object.assign({},ph,{min:m,i:i});o.marks=chMarks(o);return o;}).filter(function(x){return x.min>0})};}
function vChrono(e,key){key=key||'oral';if(CH.key!==key){CH.run=false;CH.acc=0;CH.phase=0;CH.fired={};}CH.key=key;var C=CHX[key],P=chPresets(),st=chState(),pi=Math.min(st.preset||0,P.length-1),raw=P[pi],p=chCur();
  var adj='',champ=function(n,k,min,max,v){return '<label class="champ">'+n+' (min)<input class="inp" data-chm="'+k+'" type="number" inputmode="numeric" min="'+min+'" max="'+max+'" value="'+v+'" style="width:110px"></label>';};
  if(raw&&raw.custom){S.oral=Object.assign({custom:[10,20]},S.oral||{});adj=champ('Présentation','c0',1,60,S.oral.custom[0])+champ('Entretien','c1',0,60,S.oral.custom[1]);}
  else if(raw)raw.phases.forEach(function(ph,i){if(ph.adj)adj+=champ(esc(ph.name),pi+':'+i,0,ph.max||120,st.mins[pi+':'+i]!=null?st.mins[pi+':'+i]:ph.min);});
  var h='<div class="etroit" style="--tc:'+cable(e.color)+'">'+tete(esc(C.title),esc(C.lead));
  h+='<div class="chrono"><div class="ch-phase" id="chph"></div><div class="ch-time" id="cht" role="timer" aria-live="off">00:00</div><div class="ch-left" id="chl"></div><div class="ch-track" id="chtr" aria-hidden="true"></div><div class="ch-mark" id="chm" aria-live="assertive"></div><div class="row"><button type="button" class="btn pri big" data-act="chgo"></button><button type="button" class="btn big" data-act="chnext">Phase suivante</button><button type="button" class="rond" data-act="chreset" aria-label="Remettre à zéro">'+ico('reset')+'</button></div></div>';
  h+='<h2>Format</h2><div class="row" style="align-items:end"><label class="champ" style="flex:1 1 260px">Épreuve<select class="inp" id="chp">'+P.map(function(x,i){return '<option value="'+i+'"'+(i===pi?' selected':'')+'>'+esc(x.name)+'</option>'}).join('')+'</select></label>'+adj+toggle('chsnd','',!(S.oral&&S.oral.snd===false),'Signal sonore')+'</div>';
  if(C.link)h+='<div class="row" style="margin-top:var(--e4)"><a class="btn" href="'+C.link[0]+'">'+esc(C.link[1])+'</a></div>';
  h+='<h2>Les repères</h2><div>'+(p?p.phases.map(function(ph){return '<h3 style="margin:var(--e4) 0 var(--e2)">'+typo(esc(ph.name))+', '+ph.min+' min</h3>'+(ph.marks&&ph.marks.length?'<ol class="fil" style="--fw:4px">'+ph.marks.map(function(m){return '<li style="padding-bottom:var(--e3)">'+noeud('fin')+'<b class="nb">'+chFmt(Math.round(ph.min*60*m[0]))+'</b><small>'+esc(m[1])+'</small></li>'}).join('')+'</ol>':'<p class="muted">Pas de repère : écoute la question, prends 2 secondes, réponds en 3 temps (réponse, justification, exemple).</p>')}).join(''):'')+(p&&p.note?'<p class="muted small">'+esc(p.note)+'</p>':'')+'</div></div>';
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
  tEl.textContent=chFmt(el);tEl.classList.toggle('over',left<0);$('#chph').textContent=(p.phases.length>1?(CH.phase+1)+'. ':'')+ph.name;
  $('#chl').textContent=left>=0?'Il reste '+chFmt(left)+' sur '+ph.min+' min':'Dépassement de '+chFmt(-left)+' : conclus.';
  var tr=$('#chtr');tr.innerHTML='<i style="--p:'+Math.min(1,el/Math.max(1,dur)).toFixed(4)+'"></i>'+(ph.marks||[]).map(function(m){return '<b style="left:'+(m[0]*100).toFixed(2)+'%" title="'+esc(m[1])+'"></b>'}).join('');
  (ph.marks||[]).forEach(function(m,k){var key=CH.phase+':'+k;if(!CH.fired[key]&&el>=dur*m[0]&&CH.run){CH.fired[key]=1;$('#chm').textContent=chFmt(dur*m[0])+' : '+m[1];chBeep();}});
  var endKey=CH.phase+':end';if(!CH.fired[endKey]&&left<=0&&CH.run){CH.fired[endKey]=1;$('#chm').textContent='Temps écoulé pour « '+ph.name+' »';chBeep();setTimeout(chBeep,450);}
  var go=$('[data-act=chgo]');if(go)go.textContent=CH.run?'Pause':el>0?'Reprendre':'Démarrer';
  if(CH.run){clearTimeout(CH.raf);CH.raf=setTimeout(chPaint,250);}}
function chToggle(){if(CH.run){CH.acc=chElapsed();CH.run=false;}else{CH.t0=Date.now();CH.run=true;}chPaint();}
function chReset(){CH.run=false;CH.acc=0;CH.phase=0;CH.fired={};var m=$('#chm');if(m)m.textContent='';chPaint();}
function chNext(){var p=chCur();if(!p)return;if(CH.phase<p.phases.length-1){CH.phase++;CH.acc=0;CH.t0=Date.now();var m=$('#chm');if(m)m.textContent='';}chPaint();}
/* ---------- U3 : sujets d'oral générés, correction en 7 étapes ---------- */
var MS=null;
function vSujet(e,seed){S.msujet=Object.assign({n:0,ok:0},S.msujet||{});
  var sd=+seed;if(!MS||!MS.cur||(sd&&MS.cur.seed!==sd)){MS={cur:REV.msujet.make(sd||Math.floor(Math.random()*9e8)+1),shown:0,chosen:null,done:false};}
  var o=MS.cur;
  var h='<div class="etroit" style="--tc:'+cable(e.color)+'">'+tete('Sujet d’oral de maths','Deux thèmes, puis une décision à défendre. Prépare-le au brouillon, choisis ta décision, puis ouvre la correction étape par étape.');
  h+='<div class="row" style="margin-bottom:var(--e5)"><button type="button" class="btn" data-act="msnew">Nouveau sujet</button><a class="btn" href="#ep/u3/simu">Chrono 1 h</a>'+(S.msujet.n?'<span class="muted small">'+S.msujet.ok+' bonne'+(S.msujet.ok>1?'s':'')+' décision'+(S.msujet.ok>1?'s':'')+' sur '+S.msujet.n+'</span>':'')+'</div>';
  h+='<article class="ex"><div class="eh" style="margin:0 0 var(--e3)"><span>'+esc(o.themes[0])+' et '+esc(o.themes[1]).replace(/^./,function(c){return c.toLowerCase();})+'</span><span class="id">n° '+o.seed+'</span></div><div class="rt"><p>'+inl(o.intro)+'</p>'+o.parts.map(function(p,i){return '<h4>Partie '+'AB'[i]+' : '+esc(p.theme)+'</h4>'+md(p.text)}).join('')+'</div>';
  h+='<details class="motsimples"'+(S.ms?' open':'')+'><summary>'+ico('chat','sm')+'Le sujet en mots simples</summary><div class="rt simplebox">'+md(o.simple)+'</div></details>';
  h+='<h2>Ta décision</h2><div class="rt"><p>'+inl(o.question)+'</p></div><div class="msopts" role="radiogroup" aria-label="Décision">'+o.options.map(function(x,i){var cls=MS.done?(x.ok?' good':(MS.chosen===i?' wrong':'')):(MS.chosen===i?' sel':'');return '<label class="opt'+cls+'"><input type="radio" name="msopt" value="'+i+'"'+(MS.chosen===i?' checked':'')+(MS.done?' disabled':'')+'><span class="k">'+(MS.done&&x.ok?ico('check'):MS.done&&MS.chosen===i?ico('x'):'ABCD'[i])+'</span><span>'+esc(x.label)+'</span></label>'}).join('')+'</div>';
  h+='<button type="button" class="btn pri big" data-act="mscheck"'+(MS.done?' hidden':'')+'>Valider ma décision</button><div id="msres" aria-live="polite">'+msRes()+'</div>';
  h+='<h2>Correction en 7 étapes</h2><div id="mssteps">'+msSteps()+'</div><div class="row"><button type="button" class="btn" data-act="msstep"'+(MS.shown>=7?' hidden':'')+'>'+msLab()+'</button><button type="button" class="btn ghost" data-act="msall"'+(MS.shown>=7?' hidden':'')+'>Tout révéler</button></div></article>';
  h+=chkHtml(grCtx('moral'));
  h+='<div class="row" style="margin-top:var(--e4)"><a class="btn" href="#ep/u3/grille">M’auto-évaluer</a><a class="btn ghost" href="#t/m-oral">Revoir la méthode</a></div></div>';
  setView(h,'Sujet n° '+o.seed);
  if(!seed||+seed!==o.seed)try{history.replaceState(null,'','#ep/u3/sujet/'+o.seed);STK[STK.length-1]=VUE=curRoute();}catch(err){}
  $$('input[name=msopt]',V).forEach(function(r){r.onchange=function(){MS.chosen=+r.value;$$('.msopts .opt',V).forEach(function(l,k){l.classList.toggle('sel',k===MS.chosen)});};});}
function msLab(){return MS.shown?'Étape suivante ('+(MS.shown+1)+' sur 7)':'Révéler la première étape';}
function msRes(){if(!MS.done)return '';var good=MS.cur.options[MS.chosen]&&MS.cur.options[MS.chosen].ok;
  return verdict(good,good?'Bonne décision':'Ce n’est pas la bonne décision',good?'Tous les critères sont respectés.':'La bonne est en vert. La correction montre quel critère t’a échappé.');}
function msSteps(){var o=MS.cur,h='';for(var i=0;i<MS.shown;i++)h+='<div class="msstep"><div class="msn">'+(i+1)+'</div><div class="rt"><h4 style="margin-top:0">'+esc(o.stepNames[i])+'</h4>'+md(o.steps[i])+'</div></div>';
  if(MS.shown>=7)h+='<h2>Ce que tu peux dire à l’oral</h2><div class="rt"><p>« '+inl(o.oral)+' »</p></div>';return h;}
function msPaint(){var s=$('#mssteps');if(s){s.innerHTML=msSteps();defile(s);}var b=$('[data-act=msstep]');if(b){b.textContent=msLab();b.hidden=MS.shown>=7;$('[data-act=msall]').hidden=MS.shown>=7;}}

/* ---------- Mes épreuves : planning personnel (fait partie de la progression : sur l'appareil, et dans le compte si l'élève en a un) ---------- */
var MEP=[['e4','E4 — Domaine professionnel (écrit)','#blancs','paper'],['phys','E4 — Physique appliquée','#t/phys','flask'],['u3','U3 — Mathématiques','#ep/u3','chart'],['u3o','U3 — Oral de maths','#ep/u3/sujet','chat'],['u2','U2 — Anglais','#ep/u2','chat'],['cge','CGE — Culture générale et expression','#ep/cge','pen'],['e5','E5 — Oral (exploitation et maintenance)','#ep/oral','trophy'],['e6','E6 — Projet','#ep/oral','trophy'],['autre','Autre épreuve','#home','clip']];
var meTimer=null;
function mepKind(k){return MEP.filter(function(x){return x[0]===k})[0]||MEP[MEP.length-1];}
function mepList(){S.mesep=Array.isArray(S.mesep)?S.mesep:[];return S.mesep.slice().sort(function(a,b){return mepTime(a)-mepTime(b)});}
function mepTime(x){var d=String(x.d||'').split('-'),h=String(x.h||'08:00').split(':');return new Date(+d[0],(+d[1]||1)-1,+d[2]||1,+h[0]||0,+h[1]||0,0).getTime();}
function mepNext(){var now=Date.now();return mepList().filter(function(x){return mepTime(x)>now})[0]||null;}
function mepLeft(ms){if(ms<=0)return 'maintenant';var m=Math.floor(ms/60000),j=Math.floor(m/1440),h=Math.floor(m%1440/60),mi=m%60;return 'dans '+(j?j+' j ':'')+(j||h?h+' h ':'')+(j?'':mi+' min');}
function mepWhen(x){var t=new Date(mepTime(x));return fmtDay(t)+' à '+t.getHours()+' h'+(t.getMinutes()?' '+String(t.getMinutes()).padStart(2,'0'):'');}
// « Salle B12 » ou « B12 » : on n'écrit jamais « salle Salle B12 »
function mepSalle(x){return String(x.s).replace(/^\s*salle\s+/i,'');}
function vMesEp(){var L=mepList(),n=mepNext(),now=Date.now(),off=Planner.OFFICIAL.filter(function(o){return !L.some(function(x){return x.k===o.k;});});
  var h='<div class="etroit">'+tete('Mes épreuves','Note la date, l’heure et la salle : le compte à rebours et le programme s’adaptent.');
  if(n){var K=mepKind(n.k);h+='<section style="margin-bottom:var(--e6)"><h2>'+esc(n.l||K[1])+'</h2><p class="muted" style="margin:0">'+esc(mepWhen(n))+(n.s?', salle <b>'+esc(mepSalle(n))+'</b>':'')+'</p><div class="nombres" id="mecd" role="timer"></div><a class="btn pri big" href="'+K[2]+'">Réviser cette épreuve</a></section>';}
  if(L.length)h+='<h2>Mon calendrier</h2><ol class="fil" style="--fw:4px">'+L.map(function(x){var K=mepKind(x.k),t=mepTime(x),past=t<now;return '<li style="--nx:var(--l1)">'+noeud(past?'plein':n&&x.id===n.id?'':'fin',past?'check':'')+'<div class="row" style="flex-wrap:nowrap"><div style="flex:1;min-width:0"><b>'+esc(x.l||K[1])+'</b><small>'+esc(mepWhen(x))+(x.s?', salle '+esc(mepSalle(x)):'')+', '+(past?'passée':esc(mepLeft(t-now)))+'</small></div><button type="button" class="rond" data-act="medel" data-id="'+esc(String(x.id))+'" aria-label="Supprimer '+esc(x.l||K[1])+'">'+ico('x','sm')+'</button></div></li>'}).join('')+'</ol>';
  if(off.length)h+='<h2>Dates officielles de 2027</h2><div class="liste">'+off.map(function(o){return lig('',esc(o.nom),esc(fmtDay(Planner.at(o.d,o.h)))+', de '+o.h.replace(':',' h ').replace(' 00','')+' à '+o.fin.replace(':',' h ').replace(' 00',''),{btn:1,n:noeud('fin'),attr:'data-act="meoff" data-k="'+o.k+'"',v:'Ajouter'});}).join('')+'</div><p class="muted small">Horaires de métropole. Source : <a class="lien" href="https://www.education.gouv.fr/bo/2026/Hebdo38/ESRE2625597A" target="_blank" rel="noopener noreferrer">Bulletin officiel n° 38 du 8 octobre 2026</a>. Ces épreuves écrites ne te concernent pas si tu les passes en contrôle en cours de formation. L’E4 n’est pas dans ce calendrier : sa date est sur ta convocation.</p>';
  h+='<h2>Ajouter une épreuve</h2><form class="mepform" id="mepform"><label class="champ mewide">Épreuve<select class="inp" id="mek">'+MEP.map(function(x){return '<option value="'+x[0]+'">'+esc(x[1])+'</option>'}).join('')+'</select></label><label class="champ">Date<input class="inp" id="med" type="date" required></label><label class="champ">Heure<input class="inp" id="meh" type="time" value="08:00" required></label><label class="champ">Salle<input class="inp" id="mes" maxlength="30" placeholder="B12" autocomplete="off"></label><label class="champ mewide">Intitulé (facultatif)<input class="inp" id="mel" maxlength="60" placeholder="Maths, sujet 2" autocomplete="off"></label><button class="btn pri" type="submit" style="align-self:end">Ajouter</button></form>';
  h+='<p class="muted small" style="margin-top:var(--e5)">Sans compte, ces informations restent <b>uniquement sur cet appareil</b>. Avec un compte, elles te suivent sur tes appareils, comme ta progression. Personne d’autre ne les voit.</p></div>';
  setView(h,'Mes épreuves');
  $('#mepform').onsubmit=function(ev){ev.preventDefault();var d=$('#med').value,hh=$('#meh').value;if(!d||!hh){toast('Indique la date et l’heure');return;}
    S.mesep=Array.isArray(S.mesep)?S.mesep:[];S.mesep.push({id:Date.now(),k:$('#mek').value,d:d,h:hh,s:$('#mes').value.trim().slice(0,30),l:$('#mel').value.trim().slice(0,60)});save();toast('Épreuve ajoutée');vMesEp();};
  function tk(){var el=$('#mecd'),nx=mepNext();if(!el||!nx)return;var ms=Math.max(0,mepTime(nx)-Date.now()),s=Math.floor(ms/1000);
    el.innerHTML=[[Math.floor(s/86400),'jours'],[Math.floor(s%86400/3600),'heures'],[Math.floor(s%3600/60),'minutes'],[s%60,'secondes']].map(function(p){return '<div><b>'+p[0]+'</b><span>'+p[1]+'</span></div>'}).join('');}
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
function syncAsk(st){return new Promise(function(res){var r='cancel',f=UI.feuille({titre:'Deux progressions différentes',dur:true,html:'<p>Cet appareil et ton compte ont chacun une progression, et elles sont assez différentes : <b>'+st.onlyA+'</b> élément(s) seulement ici, <b>'+st.onlyB+'</b> seulement sur le compte, <b>'+st.conflicts+'</b> modifié(s) des deux côtés.</p><p class="muted">« Tout réunir » garde, pour chaque exercice, carte ou réglage, la version la plus récente : rien n’est perdu. Quel que soit ton choix, une copie des deux reste sur cet appareil.</p><div class="askopts" style="display:grid"><button type="button" class="btn pri big" data-c="merge" data-autofocus>Tout réunir (recommandé)</button><button type="button" class="btn big" data-c="local">Garder cet appareil</button><button type="button" class="btn big" data-c="remote">Garder le compte</button><button type="button" class="btn ghost" data-c="cancel">Annuler la connexion</button></div>',fermee:function(){res(r);}});
  f.el.addEventListener('click',function(ev){var b=ev.target.closest('[data-c]');if(!b)return;r=b.getAttribute('data-c');f.ferme();});});}
var WAITF=null;
function syncWait(on){if(WAITF){var w=WAITF;WAITF=null;w.ferme();}if(!on)return;
  WAITF=UI.feuille({titre:'Connexion en cours',html:'<p>Termine la connexion dans la fenêtre qui vient de s’ouvrir : cette page se mettra à jour toute seule.</p><span class="charge" aria-hidden="true"></span><p class="muted small">Si la connexion se termine dans Safari au lieu de l’appli : sur iPhone, Safari et l’appli de l’écran d’accueil ne partagent pas leurs données. Recommence alors depuis cette page, ou utilise ton compte dans Safari (l’appli de l’écran d’accueil restera sans compte).</p><div class="askopts"><button type="button" class="btn big" data-ferme data-autofocus>Fermer</button></div>',fermee:function(){WAITF=null;}});}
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
function vCompte(){var Y=window.SYNC||{status:'off'},h='<div class="etroit">'+tete('Compte','Facultatif. Sans compte, l’appli marche exactement pareil et ta progression reste sur cet appareil. Avec un compte, tu la retrouves sur ton téléphone, ton PC et l’appli Windows.')+'<div id="acct">';
  if(!Y.configured){h+='<p>La connexion n’est pas encore activée dans cette version de l’appli.'+(location.protocol==='file:'?' Elle n’existe pas dans la version « un seul fichier ».':'')+'</p><p class="muted">Ta progression est enregistrée sur cet appareil ; tu peux l’exporter depuis <a class="lien" href="#save">Sauvegarde</a>.</p>';}
  else if(!Y.user){var can=!!Y.redirectTo();
    h+=(Y.notice?'<p class="call warn" role="status">'+esc(Y.notice)+'</p>':'')+(can?'<div class="grid" style="max-width:380px;gap:12px"><button type="button" class="btn prov" data-act="login" data-p="google">'+provLogo('google')+'Continuer avec Google</button><button type="button" class="btn prov" data-act="login" data-p="github">'+provLogo('github')+'Continuer avec GitHub</button></div>':'<p class="call warn">La connexion n’est possible que depuis l’adresse officielle de l’appli ou l’appli Windows.</p>')+
      '<p class="muted" style="margin-top:var(--e4)"><b>Aucun mot de passe</b> n’est créé ni stocké par l’appli. '+(Y.desktop?'La connexion s’ouvre dans ton navigateur habituel, puis te ramène dans l’appli.':'Tu reviens automatiquement ici après la connexion.')+' Seuls ton identifiant de compte et ta progression sont enregistrés.</p>';}
  else{var u=Y.user,pn=provName(u.provider)||esc(u.provider||'—');
    h+='<div class="acct-id">'+provLogo(u.provider)+'<div><span class="muted small">Connecté avec '+pn+'</span><b>'+esc(acctLabel(u))+'</b>'+(u.provider==='github'&&u.name&&u.email?'<span class="muted small">@'+esc(u.name)+'</span>':'')+'</div></div>'+
      '<p class="row" style="margin:var(--e4) 0"><span class="syncchip s-'+esc(Y.status)+'" style="padding-left:0"><i aria-hidden="true"></i><span>'+esc(SYNC_TXT[Y.status]||'')+'</span></span><span class="muted small">Dernière synchronisation : '+esc(syncWhen(Y.last))+'</span></p>'+(Y.error?'<p class="call warn">'+esc(Y.error)+'</p>':'')+
      '<button type="button" class="btn pri big" data-act="syncnow">Synchroniser maintenant</button><div style="margin-top:var(--e5)">'+
      '<div class="reglage"><div class="lt"><b>Exporter mes données</b><small>Tout ce qui est enregistré sur ton compte, dans un fichier.</small></div><button type="button" class="btn" data-act="acctexport">Exporter</button></div>'+
      '<div class="reglage"><div class="lt"><b>Changer de compte</b><small>Te déconnecte, puis te laisse choisir un autre compte '+pn+'. Pour passer à '+(u.provider==='github'?'Google':'GitHub')+', déconnecte-toi puis choisis l’autre bouton.</small></div><button type="button" class="btn" data-act="acctswitch" data-p="'+esc(u.provider)+'">Changer</button></div>'+
      '<div class="reglage"><div class="lt"><b>Se déconnecter</b><small>Ta progression reste sur cet appareil.</small></div><button type="button" class="btn" data-act="logout">Se déconnecter</button></div></div>'+
      '<div class="dangerzone"><h3>Supprimer mon compte et mes données</h3><p class="muted">Efface définitivement ton compte et ta progression enregistrée en ligne. La progression de <b>cet appareil</b> est conservée.</p><button type="button" class="btn bad" data-act="acctdelete">Supprimer mon compte et mes données</button></div>';}
  h+='</div><p style="margin-top:var(--e5)"><a class="lien" href="#confidentialite">Ce qui est stocké, où, pourquoi, et comment tout supprimer</a></p></div>';
  setView(h,'Compte');}
function actes(ev){var b=ev.target.closest('[data-act]');if(!b||b.tagName==='INPUT'||b.tagName==='TEXTAREA')return;
  var act=b.getAttribute('data-act'),card=b.closest('.ex'),id=card&&card.getAttribute('data-id'),e=id&&EXI[id];
  if(act==='hint'&&e){var sl=$('.slot-h',card);if(sl.innerHTML){sl.innerHTML='';return;}sl.innerHTML='<div class="reveal hint"><div class="rh">'+ico('bulb','sm')+'Indice</div><div class="rt">'+md(e.hint,e.docs)+'</div></div>';defile(sl);ex(id).h=1;save();}
  else if(act==='coach'&&e){
    if(UI.large()){var sc=$('.slot-c',card),on=!sc.innerHTML;sc.innerHTML=on?coachHTML(e,1):'';b.setAttribute('aria-expanded',on);if(on){defile(sc);sc.scrollIntoView({behavior:RM?'auto':'smooth',block:'nearest'});}}
    else{var fe=UI.feuille({titre:'Aide par étapes',html:'<div class="ex" data-id="'+id+'" style="'+tc(theme(e.t))+'"><div class="slot-c">'+coachHTML(e,1)+'</div></div>'});fe.corps.addEventListener('click',actes);defile(fe.corps);}}
  else if(act==='coachnext'&&e){var n=+b.getAttribute('data-n')||1,cs=$('.slot-c',card);cs.innerHTML=coachHTML(e,n);defile(cs);if(coachSteps(e)[n-1][0]==='Un indice'){ex(id).h=1;save();}var nb=$('[data-act="coachnext"]',cs)||$('[data-act="coach"]',card);if(nb)nb.focus({preventScroll:true});var ls=$$('.co-s',cs).pop();if(ls)ls.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'});}
  else if(act==='sol'&&e){var ss=$('.slot-s',card);if(!ss.innerHTML){$('.slot-c',card).innerHTML='';ss.innerHTML=solHTML(e);defile(ss);ex(id).s=1;save();$('.dock',card).innerHTML=dockHTML(e,'sol');}ss.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'});}
  else if((act==='ok'||act==='ko')&&e){var s=ex(id),msg='';s[act]=(s[act]||0)+1;s.last=act;
    if(sessActive()&&curRoute()==='seance'){S.sess.log[act]=(S.sess.log[act]||0)+1;}
    if(act==='ko'){S.err[id]={n:0,d:Date.now()};msg='Il t’attend dans « Mes erreurs ».'+(function(x){return x&&coursCle(x.b)?' <a class="lien" href="'+coursH(x.b.t,x.b.chap)+'">Relire le cours</a>':'';})(e.blanc?null:baieDe(e.t,0,id));addXP(2,b);}
    else{addXP(s.ok===1?[0,10,20,30][e.lvl]:3,b);if(S.err[id]){S.err[id].n=(S.err[id].n||0)+1;if(S.err[id].n>=2){delete S.err[id];S.g.errOut++;if(sessActive())S.sess.log.errOut=(S.sess.log.errOut||0)+1;msg='Il sort de « Mes erreurs ».';}else msg='Encore une réussite et il sort de « Mes erreurs ».';}}
    save();var sv=$('.slot-v',card);sv.innerHTML=verdict(act==='ok',act==='ok'?'Réussi':'Noté, à refaire',msg);eclate(sv,act==='ok');
    $$('[data-voisin]:not([data-sens])',V).forEach(function(n){n.hidden=true;});$('.dock',card).innerHTML=dockHTML(e,'note',{suite:card.getAttribute('data-suite')});sv.scrollIntoView({behavior:RM?'auto':'smooth',block:'center'});var bs=$('.dock .btn',card);if(bs)bs.focus({preventScroll:true});renderNav();}
  else if(act==='next'){if(card)exSuite(card);else nextCible();}
  else if(act==='page'){location.hash=b.getAttribute('data-href');}
  else if(act==='flvl'){filt.lvl=+b.getAttribute('data-v');rafraichit();}
  else if(act==='fst'){filt.st=b.getAttribute('data-v');rafraichit();}
  else if(act==='qopt'){if(QZ.answered)return;QZ.answered=true;var q=QZ.list[QZ.i],i=+b.getAttribute('data-i'),good=i===q[3];
    QZ.res[QZ.i]=good;if(good){QZ.score++;addXP(5,b);}var qt=S.qt[q[0]]||(S.qt[q[0]]={ok:0,ko:0});qt[good?'ok':'ko']++;save();
    $$('.opt',V).forEach(function(o){var k=+o.getAttribute('data-i');o.disabled=true;if(k===q[3]){o.classList.add('good');$('.k',o).innerHTML=ico('check');}else if(k===i){o.classList.add('wrong');$('.k',o).innerHTML=ico('x');}else o.classList.add('fade');});
    var cs2=$$('.qfil i',V)[QZ.i];if(cs2)cs2.className=good?'ok':'ko';if(good){var cc=centerOf($('.k',b));setTimeout(function(){confetti(cc[0],cc[1],30);},90);}
    $('#qex').innerHTML='<div class="reveal '+(good?'sol':'hint')+'"><div class="rh">'+(good?'Bonne réponse':'La bonne réponse est en vert')+'</div><div class="rt">'+md(q[4]||'')+'</div></div><div class="dock"><button type="button" class="btn pri" data-act="qnext">'+(QZ.i+1<QZ.list.length?'Question suivante':'Voir mon score')+'</button></div>';document.body.classList.add('avecdock');defile($('#qex'));$('[data-act=qnext]').focus({preventScroll:true});if(!UI.large())$('#qex').scrollIntoView({behavior:RM?'auto':'smooth',block:'end'});}
  else if(act==='say'){ev.stopPropagation();speak(b.getAttribute('data-say'));}
  else if(act==='gnew'){genNext();}
  else if(act==='gcheck'){genCheck();}
  else if(act==='gsol'){genSol();}
  else if(act==='grclear'){if(GRX){GRX.st.cur={};save();rafraichit();}}
  else if(act==='grsave'){grSave(b);}
  else if(act==='chgo'){chToggle();}
  else if(act==='chnext'){chNext();}
  else if(act==='chreset'){chReset();}
  else if(act==='msnew'){MS=null;if(curRoute()==='ep/u3/sujet')route();else voisin('#ep/u3/sujet');}
  else if(act==='mscheck'){if(MS.chosen==null){toast('Choisis d’abord une décision');return;}if(!MS.done){MS.done=true;S.msujet.n++;var okm=MS.cur.options[MS.chosen].ok;if(okm){S.msujet.ok++;addXP(10,b);}save();rafraichit();eclate($('#msres'),okm);}}
  else if(act==='msstep'){if(MS.shown<7){MS.shown++;msPaint();var st7=$$('.msstep',V);if(st7.length)st7[st7.length-1].scrollIntoView({behavior:RM?'auto':'smooth',block:'nearest'});}}
  else if(act==='msall'){MS.shown=7;msPaint();}
  else if(act==='login'){b.setAttribute('data-busy','1');SYNC.login(b.getAttribute('data-p')).catch(function(e){b.removeAttribute('data-busy');toast(e.message||'Connexion impossible');});}
  else if(act==='acctswitch'){b.setAttribute('data-busy','1');SYNC.switchAccount(b.getAttribute('data-p')).catch(function(e){b.removeAttribute('data-busy');toast(e.message||'Connexion impossible');});}
  else if(act==='logout'){SYNC.logout().then(function(){toast('Déconnecté : ta progression reste sur cet appareil');vCompte();});}
  else if(act==='syncnow'){SYNC.syncNow({force:true}).then(function(ok){toast(ok?'Synchronisé':'Synchronisation impossible pour le moment');});}
  else if(act==='acctexport'){SYNC.exportData().then(function(o){var blob=new Blob([JSON.stringify(o,null,1)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='mes-donnees-revision-E4-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},50);});}
  else if(act==='acctdelete'){demande('Supprimer ton compte ?','Ton compte et ta progression enregistrée en ligne seront supprimés. La progression de cet appareil est conservée.','Continuer',true).then(function(o1){if(!o1)return;return demande('Dernière confirmation','La suppression est immédiate et ne peut pas être annulée.','Supprimer définitivement',true).then(function(o2){if(!o2)return;b.disabled=true;SYNC.deleteAccount().then(function(){toast('Compte et données en ligne supprimés');vCompte();},function(e){b.disabled=false;toast('Suppression impossible : '+(e.message||'erreur'));});});});}
  else if(act==='medel'){var mid=b.getAttribute('data-id'),ote=(S.mesep||[]).filter(function(x){return String(x.id)===mid})[0];S.mesep=(S.mesep||[]).filter(function(x){return String(x.id)!==mid});save();vMesEp();toast('Épreuve supprimée','Annuler',function(){if(ote){S.mesep.push(ote);save();if(curRoute()==='mesepreuves')vMesEp();}});}
  else if(act==='meoff'){var of=Planner.OFFICIAL.filter(function(o){return o.k===b.getAttribute('data-k')})[0];if(of){S.mesep=Array.isArray(S.mesep)?S.mesep:[];S.mesep.push({id:Date.now(),k:of.k,d:of.d,h:of.h,s:'',l:''});save();toast('Épreuve ajoutée');vMesEp();}}
  else if(act==='chkclear'){var Xc=grCtx(b.getAttribute('data-k'));Xc.st.chk={};save();rafraichit();}
  else if(act==='vflash'){ev.preventDefault();FCS={th:b.getAttribute('data-th')};location.hash='#flash';}
  else if(act==='fcrate'){fcNote(+b.getAttribute('data-v'));}
  else if(act==='pmode'){pomoMode(b.getAttribute('data-pm'));}
  else if(act==='pgo'){pomoToggle();}
  else if(act==='preset'){pomoReset();}
  else if(act==='estart'){var eid=+b.getAttribute('data-id');S.examCur={id:eid,dur:+$('#edur').value,start:Date.now(),phase:'run',ans:{},grade:{}};save();try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(function(){});}catch(e2){}route();}
  else if(act==='efs'){try{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(function(){});}catch(e3){}}
  else if(act==='efinish'){examFin();}
  else if(act==='equit'){demande('Mettre l’épreuve de côté ?','Ta copie est enregistrée, et tu la retrouves sur l’accueil. Le chrono, lui, continue.','Mettre de côté').then(function(o){if(o){save();exitFS();location.hash='#blancs';}});}
  else if(act==='eq'){examVa(+b.getAttribute('data-i'));}
  else if(act==='eliste'){examListe();}
  else if(act==='emark'){var Em=S.examCur,mi=Em.cur||0;Em.mk=Em.mk||{};if(Em.mk[mi])delete Em.mk[mi];else Em.mk[mi]=1;save();b.classList.toggle('sel',!!Em.mk[mi]);b.setAttribute('aria-pressed',!!Em.mk[mi]);examNav();}
  else if(act==='edoc'){examDoc(b.getAttribute('data-d'),b.hasAttribute('data-saut'));}
  else if(act==='evue'){examVue(b.getAttribute('data-v'));}
  else if(act==='etout'){var Et=S.examCur,ti=Et.cur||0;Et.el=Et.el||{};Et.el[ti]=bareme(blancOf(Et.id),ti).map(function(){return 1;});Et.grade[ti]=1;save();examSuite();}
  else if(act==='egrade'){var Eg=S.examCur;examNote(Eg.cur||0);save();examSuite();}
  else if(act==='evides'){var Ez=S.examCur,bz=blancOf(Ez.id);demande('Compter 0 aux questions vides ?','Seulement si tu n’y as pas répondu sur papier. Tu pourras encore changer chaque question.','Compter 0').then(function(o){if(!o)return;bz.qs.forEach(function(e,i){if(Ez.grade[i]===undefined&&!(Ez.ans[i]||'').trim()){Ez.grade[i]=0;Ez.el=Ez.el||{};Ez.el[i]=[];}});save();examSuite();});}
  else if(act==='eresult'){examResult();}
  else if(act==='eagain'){S.examCur=null;save();route();}
  else if(act==='updcheck'){checkUpdatesNow();}
  else if(act==='taille'){setTaille(b.getAttribute('data-v'));$$('[data-act=taille]',V).forEach(function(x){var on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on);});}
  else if(act==='theme'){setTheme(b.getAttribute('data-v'));$$('[data-act=theme]',V).forEach(function(x){var on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on);});}
  else if(act==='whatsnew'){loadChangelog().then(function(l){showWhatsNew(l,'Historique des versions');});}
  else if(act==='qnext'){QZ.answered=false;QZ.i++;if(QZ.i>=QZ.list.length){QZ.done=true;S.g.quizDone++;if(QZ.score===QZ.list.length&&QZ.list.length>=10)S.g.quizPerfect++;if(QZ.sess&&sessActive())S.sess.log.quiz=QZ.score+'/'+QZ.list.length;addXP(10);S.quiz.push({d:Date.now(),s:QZ.score,n:QZ.list.length});if(S.quiz.length>60)S.quiz=S.quiz.slice(-60);save();}anime(vQuiz);}
}
// même écran, contenu à jour, sans perdre l'endroit où l'on est
function rafraichit(){var y=window.scrollY;route();window.scrollTo(0,y);}
V.addEventListener('toggle',function(ev){if(ev.target.classList&&ev.target.classList.contains('motsimples')&&ev.target.closest('.ex')){S.ms=ev.target.open;save();}if(ev.target.open)defile(ev.target);},true);
V.addEventListener('click',actes);
function vConfid(){var h='<div class="etroit">'+tete('Confidentialité','En mots simples : ce que l’appli garde sur toi, où, pourquoi, combien de temps, et comment tout récupérer ou tout effacer.')+
  '<div class="rt">'+md(R`## Sans compte (par défaut)
- Ta progression (exercices, cartes, notes, réglages, labos, planning d’examen) est enregistrée **uniquement dans ton navigateur ou dans l’appli Windows**, sur ton appareil.
- Rien n’est envoyé sur Internet. Personne d’autre que toi n’y a accès.
- Ces données restent sur ton appareil tant que tu ne les effaces pas.
- Pour tout effacer : Moi, puis Sauvegarde, puis « Tout effacer » (ou efface les données du site dans ton navigateur, ou désinstalle l’appli Windows).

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
- **Voir et récupérer** tes données : Compte, puis « Exporter mes données » (fichier JSON). Sans compte : Moi, puis Sauvegarde, puis « Exporter ».
- **Tout supprimer** : Compte, puis « Supprimer mon compte et mes données ». La suppression est **réelle et immédiate** sur le serveur (compte et progression).
- **Arrêter** : Se déconnecter coupe la synchronisation ; ta progression reste sur l’appareil. Sur un ordinateur partagé, déconnecte-toi, puis ouvre Moi, Sauvegarde, « Tout effacer ».
- Tu peux aussi retirer l’accès de l’appli depuis ton compte Google (Sécurité, Applications tierces) ou GitHub (Settings, Applications, Authorized OAuth Apps).
- Si tu penses que tes droits ne sont pas respectés, tu peux adresser une réclamation à la CNIL.`).replace(/(<\/?)h4>/g,'$1h2>')+'</div>'+
  '<div class="rt"><h2>Contact</h2><p>Pour toute question sur tes données : rejoins le serveur Discord <a href="https://discord.gg/s5RPFCD8uy" target="_blank" rel="noopener noreferrer" class="lien">Révision E4</a> et envoie un <strong>message privé</strong> à l’administrateur. N’écris jamais d’informations personnelles dans un salon public.</p><p class="muted small">Version publique de cette page : <a href="https://baexs.github.io/revision-bts/confidentialite.html" target="_blank" rel="noopener noreferrer" class="lien">baexs.github.io/revision-bts/confidentialite.html</a></p></div></div>';
  setView(h,'Confidentialité');empile(V);}
// tableau large sur petit écran : chaque ligne devient un bloc, chaque case garde le nom de sa colonne
function empile(r){$$('table',r).forEach(function(t){var c=$$('thead th',t).map(function(x){return x.textContent;});t.parentNode.classList.add('pile');$$('tbody tr',t).forEach(function(l){$$('td',l).forEach(function(d,i){d.setAttribute('data-label',c[i]||'');});});});}

/* ================= événements ================= */
var aT=null;V.addEventListener('input',function(ev){var b=ev.target;if(b.getAttribute('data-act')!=='ans')return;var card=b.closest('.ex'),id=card.getAttribute('data-id'),L=$$('.ans',card),li=b.closest('.et-s'),on=!!b.value.trim();
  li.classList.toggle('fait',on);$('.noeud',li).classList.toggle('plein',on);
  var Q=qParts(EXI[id].q,(theme(EXI[id].t)||{}).ep).p,v=L.map(function(x){return x.value;});clearTimeout(aT);aT=setTimeout(function(){ex(id).a=ansJoin(Q,v);save();},300);});
V.addEventListener('change',function(ev){var b=ev.target,act=b.getAttribute('data-act');
  if(act==='revu'||act==='mai'){var t=b.getAttribute('data-t'),st=S.th[t]||(S.th[t]={});var was=!!st[act];st[act]=b.checked;if(act==='mai'&&b.checked)st.revu=true;if(b.checked&&!was&&!(st['xp_'+act])){st['xp_'+act]=1;addXP(act==='mai'?50:20,b.closest('.toggle'));}save();
    b.closest('.toggle').classList.toggle('on',b.checked);if(b.checked){var c=centerOf(b.closest('.toggle'));confetti(c[0],c[1],act==='mai'?50:18);}setTimeout(function(){renderNav();route();},act==='mai'&&b.checked?450:0);}
  else if(act==='chki'){var Xk=grCtx(b.getAttribute('data-k'));Xk.st.chk=Xk.st.chk||{};if(b.checked)Xk.st.chk[b.getAttribute('data-i')]=1;else delete Xk.st.chk[b.getAttribute('data-i')];save();b.closest('.chki').classList.toggle('on',b.checked);var nk=$('#chkn');if(nk)nk.textContent=Object.keys(Xk.st.chk).length+'/'+Xk.checklist.length;}
  else if(act==='eel'){var Ee=S.examCur,ie=Ee.cur||0;var le=examEl(blancOf(Ee.id),Ee,ie);Ee.el=Ee.el||{};Ee.el[ie]=le;le[+b.getAttribute('data-k')]=b.checked?1:0;b.closest('.chki').classList.toggle('on',b.checked);examNote(ie);save();examNav();examTotal(ie);}
  else if(act==='chsnd'){S.oral.snd=b.checked;save();b.closest('.toggle').classList.toggle('on',b.checked);}
  else if(act==='cnf'){S.cible.nf=b.checked;cq=[];save();b.closest('.toggle').classList.toggle('on',b.checked);}
  else if(b.id==='goalSel'){S.g.goal=+b.value;save();if(curRoute()==='settings')toast('Objectif enregistré');else route();}});
var nT=null;V.addEventListener('input',function(ev){var b=ev.target,a=b.getAttribute('data-act');
  if(a==='eans'&&S.examCur){var av=!!(S.examCur.ans[b.getAttribute('data-i')]||'').trim();S.examCur.ans[b.getAttribute('data-i')]=b.value;if(av!==!!b.value.trim())examNav();clearTimeout(nT);nT=setTimeout(save,400);}
  else if(a==='note'){var tid=b.getAttribute('data-t');S.notes[tid]=b.value;var ns=$('#nsaved');if(ns)ns.textContent='…';clearTimeout(nT);nT=setTimeout(function(){save();if($('#nsaved'))$('#nsaved').textContent='Enregistré';var pv=$('#nprev');if(pv)pv.innerHTML=md(b.value);checkBadges();},500);}});
/* ================= GAMIFICATION : XP, niveaux, série, objectif, badges ================= */
function dayKey(d){d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
var LNAMES=['Débutant·e','Apprenti·e','Technicien·ne','Technicien·ne confirmé·e','Expert·e réseau','Architecte','Maître CIEL'];
function lvlInfo(xp){var l=1,base=0,need=100;while(xp>=base+need){base+=need;l++;need=100+(l-1)*50;}return {l:l,base:base,need:need,cur:xp-base};}
function lvlName(l){return LNAMES[Math.min(Math.floor((l-1)/2),LNAMES.length-1)];}
function streak(){var d=new Date(),n=0;if(!(S.g.days[dayKey(d)]>0))d.setDate(d.getDate()-1);while(S.g.days[dayKey(d)]>0){n++;d.setDate(d.getDate()-1);}return n;}
function todayXP(){return S.g.days[dayKey()]||0;}
function floatXP(n,el){if(RM)return;var x=innerWidth/2,y=innerHeight-140;if(el&&el.getBoundingClientRect){var c=centerOf(el);x=c[0];y=c[1]-24;}x=Math.max(60,Math.min(innerWidth-60,x));
  var f=document.createElement('span');f.className='xpf';f.textContent='+'+n+' XP';f.style.left=x+'px';f.style.top=y+'px';$('#fx').appendChild(f);
  f.animate([{transform:'translate(-50%,0)',opacity:0},{transform:'translate(-50%,-16px)',opacity:1,offset:.25},{transform:'translate(-50%,-52px)',opacity:0}],{duration:1000,easing:'cubic-bezier(.2,.8,.2,1)'}).onfinish=function(){f.remove()};}
function addXP(n,el){if(!n)return;var before=lvlInfo(S.g.xp).l,k=dayKey(),prev=S.g.days[k]||0;S.g.xp+=n;S.g.days[k]=prev+n;floatXP(n,el);
  var after=lvlInfo(S.g.xp).l;if(after>before)setTimeout(function(){toast('Niveau '+after+' : '+lvlName(after));},500);
  if(prev<S.g.goal&&prev+n>=S.g.goal&&!S.g.goalHit[k]){S.g.goalHit[k]=1;setTimeout(function(){toast('Objectif du jour atteint');},900);}
  save();checkBadges();}
function okCount(lvl){var n=0;for(var id in S.ex){var s=S.ex[id];if(s.ok>0&&EXI[id]&&(!lvl||EXI[id].lvl===lvl))n++;}return n;}
var BADGES=[
 ['first','Premier pas','Réussir un premier exercice','check',function(b){return b.ok>=1}],
 ['ex10','Lancé·e','10 exercices réussis','pen',function(b){return b.ok>=10}],
 ['ex50','Régulier·e','50 exercices réussis','pen',function(b){return b.ok>=50}],
 ['ex100','Centurion','100 exercices réussis','trophy',function(b){return b.ok>=100}],
 ['ex250','Machine à exos','250 exercices réussis','trophy',function(b){return b.ok>=250}],
 ['hard10','Sans filet','10 exercices difficiles réussis','flame',function(b){return b.hard>=10}],
 ['s3','Sur la lancée','Série de 3 jours','flame',function(b){return b.streak>=3}],
 ['s7','Une semaine','Série de 7 jours','flame',function(b){return b.streak>=7}],
 ['s14','Inarrêtable','Série de 14 jours','flame',function(b){return b.streak>=14}],
 ['quiz5','Réflexes','5 quiz éclair terminés','bolt',function(b){return b.quiz>=5}],
 ['quiz10','Sans faute','Un quiz éclair à 10/10','star',function(b){return b.perfect>=1}],
 ['exam1','Premier examen','Terminer un sujet en mode examen','paper',function(b){return b.exams>=1}],
 ['exam14','Mention bien','Obtenir 14/20 ou plus en mode examen','trophy',function(b){return b.best>=14}],
 ['fc50','Mémoire vive','50 cartes révisées','cards',function(b){return b.fc>=50}],
 ['fc200','Mémoire d’éléphant','200 cartes révisées','cards',function(b){return b.fc>=200}],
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
  if(got.length){save();/* un seul message, et jamais par-dessus une feuille ouverte */var dit=function(){if(UI.ouverte()){setTimeout(dit,600);return;}toast(got.length>1?got.length+' badges débloqués : '+got.slice(0,2).map(function(x){return x[1]}).join(', ')+(got.length>2?'…':''):'Badge débloqué : '+got[0][1]);};setTimeout(dit,1200);}}
function goalOptions(){return [30,50,100,150,200].map(function(v){return '<option value="'+v+'"'+(v===S.g.goal?' selected':'')+'>'+v+' XP par jour</option>'}).join('');}
function vBadges(){var L=lvlInfo(S.g.xp),st=streak(),td=todayXP(),cs=['bleu','orange','vert','violet','rose','aqua','rouge','jaune'];
  var h=tete('Niveau '+L.l+', '+esc(lvlName(L.l).toLowerCase()),'Encore '+(L.need-L.cur)+' XP avant le niveau '+(L.l+1)+'.')+'<div class="bar" style="--tc:var(--tx);max-width:420px"><i style="--p:'+(L.cur/L.need).toFixed(3)+'"></i></div>'+nombres([[S.g.xp,'XP au total'],[st+'<small>'+(st>1?'jours':'jour')+'</small>','de suite'],[td+'<small>sur '+S.g.goal+'</small>','XP aujourd’hui']])+semaine();
  h+='<div class="reglage etroit" style="margin-top:var(--e4)"><div class="lt"><b>Objectif quotidien</b><small>De 20 à 30 minutes suffisent pour 100 XP.</small></div><select class="inp" id="goalSel" aria-label="Objectif quotidien">'+goalOptions()+'</select></div>';
  h+='<h2>Badges, '+Object.keys(S.g.badges).length+' sur '+BADGES.length+'</h2><div class="badges">';
  BADGES.slice().sort(function(a,b){return (S.g.badges[b[0]]?1:0)-(S.g.badges[a[0]]?1:0);}).forEach(function(x,i){var got=S.g.badges[x[0]];h+='<div class="badge'+(got?' got':'')+'" style="--tc:'+F(cs[i%cs.length])+'"><span class="bico">'+ico(x[3])+'</span><b>'+x[1]+'</b><small>'+x[2]+'</small><em>'+(got?'Le '+new Date(got).toLocaleDateString('fr-FR',{day:'numeric',month:'long'}):'Pas encore')+'</em></div>';});
  h+='</div><h2>Les 28 derniers jours</h2><div class="heat">';
  var d=new Date();d.setDate(d.getDate()-27);for(var i=0;i<28;i++){var k=dayKey(d),v=S.g.days[k]||0,lv=v===0?0:v<S.g.goal/2?1:v<S.g.goal?2:3;h+='<span class="hc l'+lv+'" title="'+d.toLocaleDateString('fr-FR')+' : '+v+' XP"></span>';d.setDate(d.getDate()+1);}
  h+='</div><p class="muted small">Un point par jour : plus il est vif, plus tu as révisé.</p><details class="sec" style="margin-top:var(--e5)"><summary><span>Comment gagner de l’XP</span>'+ico('chev','chev')+'</summary><div class="body"><ul class="xprules"><li>Exercice réussi : <b>10, 20 ou 30</b> selon le niveau, 3 si tu l’avais déjà réussi</li><li>Exercice raté : <b>2</b>, l’effort compte</li><li>Bonne réponse au quiz : <b>5</b>, quiz terminé : <b>10</b></li><li>Carte : <b>3 à 5</b></li><li>Pomodoro terminé : <b>15</b></li><li>Mode examen : <b>50, plus 5 fois la note</b></li><li>Thème revu : <b>20</b>, maîtrisé : <b>50</b></li></ul></div></details>';
  setView(h,'Niveau et badges');}

/* ================= FLASHCARDS (répétition espacée) ================= */
var FC=[];
REV.quiz.forEach(function(q,i){FC.push({id:'q'+i,t:q[0],f:q[1],b:'**'+q[2][q[3]]+'**\n'+(q[4]||'')});});
REV.prio.forEach(function(p,i){FC.push({id:'p'+i,t:p.t,f:'**'+p.title+'**\nExplique-le avec tes mots, puis retourne la carte.',b:p.body});});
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
  if(FCS&&FCS.baie&&FCS.end){setView('<div class="etroit">'+tete('Cartes terminées',pl(FCS.done,'carte révisée','cartes révisées')+'. '+(FCS.libre?'Tu les connaissais déjà : leur prochain passage ne change pas.':'Les suivantes reviendront au bon moment, toutes seules.'))+suiteBaie(FCS.baie,'cartes')+'</div>','Cartes');return;}
  var th=(FCS&&FCS.th)||'all',due=fcDueList(th).length,nw=Math.min(fcNewLeft(),fcNewList(th).length),fin=FCS&&FCS.end,h='<div class="etroit" style="--tc:'+F('violet')+'">';
  h+=fin?tete('Cartes terminées',pl(FCS.done,'carte révisée','cartes révisées')+'. Les suivantes reviendront au bon moment, toutes seules.')+(FCS.sess?'<div class="row" style="margin-bottom:var(--e5)">'+sessBackBtn()+'</div>':''):tete('Cartes','Une carte ratée revient dans 10 minutes. Une carte réussie revient de plus en plus tard : 1 jour, 3 jours, une semaine…');
  h+=nombres([[due,'à revoir maintenant'],[nw,'nouvelles aujourd’hui'],[Object.keys(S.fc.cards).length+'<small>sur '+FC.length+'</small>','déjà vues']]);
  h+='<button type="button" class="btn '+(fin&&FCS.sess?'':'pri ')+'big" id="fgo"'+(due+nw?'':' disabled')+'>'+(due+nw?'Réviser '+pl(due+nw,'carte'):'Rien à réviser pour l’instant')+'</button>';
  h+='<div class="mepform" style="margin-top:var(--e6)"><label class="champ mewide">Sur quoi ?<select class="inp" id="fth">'+thOptions(th,'Tous les thèmes de l’E4')+'</select></label><label class="champ mewide">Nouvelles cartes par jour<select class="inp" id="fnew">'+[5,10,15,20,30].map(function(v){return '<option value="'+v+'"'+(v===S.fc.newPerDay?' selected':'')+'>'+v+'</option>'}).join('')+'</select></label></div></div>';
  setView(h,'Cartes');
  $('#fth').onchange=function(){FCS={th:this.value};vFlash();};
  $('#fnew').onchange=function(){S.fc.newPerDay=+this.value;save();vFlash();};
  $('#fgo').onclick=function(){var th2=$('#fth').value,q=fcDueList(th2).map(function(c){return c.id}).concat(shuffle(fcNewList(th2)).slice(0,fcNewLeft()).map(function(c){return c.id}));FCS={th:th2,queue:q,done:0,total:q.length};FCS.cur=FCS.queue.shift();FCS.flip=false;anime(vFlash);};}
var FCB=null,FCN=0,FCT=['#f','Encore','Difficile','Bien','Facile'];
// la page des cartes : #flash, ou #flash/<thème>/<chapitre> quand on vient d'une baie
function surCartes(){return /^flash(\/|$)/.test(curRoute());}
function fcNext(){if(!FCS.queue.length){FCS.cur=null;FCS.end=true;if(surCartes())anime(vFlash);return;}FCS.cur=FCS.queue.shift();FCS.flip=false;if(surCartes())fcPaint();}
function fcPaint(){var c=FCI[FCS.cur],t=theme(c.t)||{},tot=FCS.done+FCS.queue.length+1,s=S.fc.cards[c.id],L=c.b.split('\n'),r1=L[0].replace(/\*\*/g,''),gros=L[0].length<46&&!/~~~|\||\\[([]|\[\[|^\s*([-•]|\d+[.)]) /.test(L[0]),reste=gros?L.slice(1).join('\n'):'';
  var h='<h1 class="sr">Cartes</h1>'+(FCS.baie?bandeau(baieDeH(FCS.baie),{ids:[]}):'')+'<div class="carte" style="'+tc(t)+'"><div class="scene"><div class="fc'+(FCS.flip?' flip':'')+'" tabindex="0" role="button" aria-pressed="'+!!FCS.flip+'" aria-label="Carte : toucher pour voir la réponse"><div class="fc-in"><div class="fc-face front"'+(FCS.flip?' aria-hidden="true"':'')+'><div class="fc-q rt'+(plain(c.f).length>90?' long':'')+'"'+(c.sf?' lang="en"':'')+'>'+md(c.f)+'</div><div class="fc-tip"><span>'+esc(t.name||'')+(s?'':', nouvelle')+'</span><span class="sp"></span>'+(c.sf?sayBtn(c.sf,''):'')+'</div></div>'+
    '<div class="fc-face back"'+(FCS.flip?'':' aria-hidden="true"')+'><div class="fc-rq rt">'+md(c.f.split('\n')[0].replace(/\*\*/g,''))+'</div><div class="rt fc-a"'+(c.sb?' lang="en"':'')+'>'+(gros?'<div class="fc-a gros">'+inl(r1)+'</div>'+md(reste):md(c.b))+'</div><div class="fc-tip"><span>'+esc(t.name||'')+'</span><span class="sp"></span>'+(c.sb?sayBtn(c.sb,''):'')+'</div></div></div></div></div>';
  h+='<div class="quand'+(FCS.flip?' on':'')+'"><p>'+(FCS.flip?'Tu la revois quand ?':'Cherche la réponse, puis retourne la carte')+'</p><div>'+[1,2,3,4].map(function(r){return '<button type="button" data-act="fcrate" data-v="'+r+'"'+(FCS.flip?'':' tabindex="-1" aria-hidden="true"')+'>'+noeud()+'<b>'+FCT[r]+'</b><small>'+(FCS.libre&&r>1?'inchangé':fcPreview(c.id,r))+'</small></button>'}).join('')+'</div></div></div>';
  setView(h,(FCS.done+1)+' sur '+tot,{immersif:1,retour:FCS.baie&&!FCS.done?null:function(){var d=FCS.done;if(d){FCS.cur=null;FCS.end=true;FCS.queue=null;}else FCS={th:FCS.th};anime(vFlash,'retour');}});
  var el=$('.fc');defile(el);
  FCB=UI.balaye(el,{touche:fcFlip,peut:function(){return FCS&&FCS.flip;},sort:function(sens){var r=FCN||(sens>0?3:1);FCN=0;fcRate(r);},bouge:function(d){var b=$$('.quand button');if(!b.length)return;b[2].classList.toggle('prevu',d>.55);b[0].classList.toggle('prevu',d<-.55);}});
  el.addEventListener('click',function(ev){if(ev.detail===0&&!ev.target.closest('button'))fcFlip();});
  if(FCS.done&&!RM)el.animate([{transform:'scale(.93)',opacity:.3},{transform:'none',opacity:1}],{duration:240,easing:'cubic-bezier(.2,.8,.2,1)'});}
function fcFlip(){if(!FCS||!FCS.cur)return;FCS.flip=!FCS.flip;var el=$('.fc'),on=FCS.flip;if(el){el.classList.toggle('flip',on);el.setAttribute('aria-pressed',on);$('.front',el).setAttribute('aria-hidden',on);$('.back',el).setAttribute('aria-hidden',!on);}var r=$('.quand');if(r){r.classList.toggle('on',on);$('p',r).textContent=on?'Tu la revois quand ?':'Cherche la réponse, puis retourne la carte';$$('button',r).forEach(function(b){b.tabIndex=on?0:-1;if(on)b.removeAttribute('aria-hidden');else b.setAttribute('aria-hidden','true');});}}
// noter : la carte part du côté de la note, comme si on l'avait poussée
function fcNote(r){if(!FCS||!FCS.flip||FCN)return;FCN=r;if(FCB)FCB.part(r===1?-1:1);else{FCN=0;fcRate(r);}}
function fcRate(r){if(!FCS||!FCS.cur||!FCS.flip)return;var id=FCS.cur;if(!FCS.libre||r===1)fcSched(id,r);S.g.fcRev++;FCS.done++;if(FCS.sess&&sessActive())S.sess.log.fc=(S.sess.log.fc||0)+1;
  if(r===1)FCS.queue.splice(Math.min(3,FCS.queue.length),0,id);
  addXP(r>=3?5:3);fcNext();}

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
  if(fab){fab.hidden=!active||curRoute()==='pomo'||document.body.classList.contains('exam')||document.body.classList.contains('immersif');fab.innerHTML=ico(S.pomo.run?'clock':'pause','sm')+'<b>'+mmss(s)+'</b><span>'+(S.pomo.mode==='work'?'Travail':'Pause')+'</span>';}
  var c=$('#pomoClock');if(c){c.textContent=mmss(s);var rg=$('#pomoRing');if(rg)rg.style.setProperty('--p',Math.min(1,(full-s)/full).toFixed(4));var b=$('#pomoGo');if(b)b.textContent=S.pomo.run?'Pause':s<full?'Reprendre':'Démarrer';
    $$('[data-pm]').forEach(function(x){x.classList.toggle('on',x.getAttribute('data-pm')===S.pomo.mode)});}}
function vPomo(){var td=S.pomo.today[dayKey()]||0;
  setView('<div class="etroit" style="--tc:'+F('rose')+'">'+tete('Pomodoro','25 minutes de travail sans distraction, puis 5 minutes de pause. Le minuteur continue même si tu changes d’écran.')+
    '<div class="chrono"><div class="seg"><button type="button" data-pm="work" data-act="pmode">Travail, 25 min</button><button type="button" data-pm="brk" data-act="pmode">Pause, 5 min</button></div><div class="ch-time" id="pomoClock" role="timer">25:00</div><div class="ch-track" id="pomoRing" aria-hidden="true"><i></i></div><div class="row"><button type="button" class="btn pri big" id="pomoGo" data-act="pgo"></button><button type="button" class="rond" data-act="preset" aria-label="Remettre à zéro">'+ico('reset')+'</button></div></div>'+
    nombres([[td,'terminé'+(td>1?'s':'')+' aujourd’hui'],[S.g.pomoDone,'au total']])+'</div>','Pomodoro');paintPomo();}

function examFaits(){var E=S.examCur;return E?Object.keys(E.ans).filter(function(k){return (E.ans[k]||'').trim();}).length:0;}
/* ================= MODE EXAMEN ================= */
function enterExam(on){document.body.classList.toggle('exam',!!on);paintPomo();}
function vExam(id){var b=blancOf(id);if(!b)return vBlancs();var E=S.examCur&&S.examCur.id===id?S.examCur:null;
  var pts=b.qs.reduce(function(s,e){return s+e.pts},0),col='--tc:'+cable(b.color),fr=function(x){return x.toFixed(1).replace('.',',');};
  if(!E){enterExam(false);var hist=S.exams.filter(function(x){return x.id===id});
    var h='<div class="etroit" style="'+col+'">'+tete(esc(b.title),b.qs.length+' questions, '+pts+' points, en conditions réelles : chrono, plein écran, dossier à côté, ni indice ni correction.');
    h+='<ol class="fil"><li style="--nx:var(--tc)">'+noeud()+'<b>Tu réponds</b><small>Ta copie est enregistrée au fur et à mesure. Si tu fermes l’appli, tu la retrouves.</small></li><li style="--nx:var(--tc)">'+noeud()+'<b>Le temps s’arrête</b><small>À la fin du chrono, ou quand tu choisis « Terminer ».</small></li><li style="--nx:var(--tc)">'+noeud()+'<b>Tu corriges ta copie</b><small>Ta réponse à côté du corrigé : tu coches chaque élément attendu, les points s’additionnent.</small></li><li>'+noeud()+'<b>Tu as ta note sur 20</b><small>Avec les points perdus, par partie et par thème. Les questions incomplètes vont dans « Mes erreurs ».</small></li></ol>';
    h+='<div class="row" style="margin-top:var(--e4);align-items:end"><label class="champ">Durée<select class="inp" id="edur"><option value="3600">1 h</option><option value="7200">2 h</option><option value="16200" selected>4 h 30</option></select></label><button type="button" class="btn pri big" data-act="estart" data-id="'+id+'">Commencer l’épreuve</button></div>';
    if(hist.length)h+='<h2>Tes passages</h2><div>'+hist.slice(-5).reverse().map(function(x){return '<div class="statrow"><span class="muted">'+new Date(x.d).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})+'</span>'+bar(x.note/20,F(x.note>=10?'vert':'rouge'))+'<b class="nb">'+fr(x.note)+' sur 20</b></div>'}).join('')+'</div>';
    return setView(h+'</div>','Épreuve blanche');}
  if(E.phase==='run')return vEpreuve(b,E,col);
  enterExam(false);
  if(E.phase==='grade')return vCopie(b,E,col);
  vBilan(b,E,col);}
/* ---------- l'épreuve : le dossier d'un côté, une question à la fois de l'autre ---------- */
var EXD=null,EXY={};
function nf(x){return String(Math.round(x*100)/100).replace('.',',');}
function pts(x){return nf(x)+(x>=2?' points':' point');}
function bareme(b,i){var r=REV.baremes&&REV.baremes[b.id];return (r&&r[i])||[[b.qs[i].pts,'La réponse attendue']];}
function examTot(b){return b.qs.reduce(function(s,e){return s+e.pts;},0);}
function partieDe(b,i){var n='';for(var k=0;k<=i;k++)if(b.parts&&b.parts[k+1])n=b.parts[k+1];return n;}
// documents cités par une question : ils s'ouvrent dans le dossier au lieu d'être recopiés dans l'énoncé
function examDocs(b,e){var L=[];var t=((e.ctx||'')+'\n'+e.q).replace(/^[ \t]*@(\w+)[ \t]*$/gm,function(m,n){if((b.docOrder||[]).indexOf(n)<0)return m;if(L.indexOf(n)<0)L.push(n);return '';}).replace(/\*\*Q\d+\.\*\* */,'');return {l:L,t:t};}
function examEtat(E,i){if(E.phase==='grade')return E.grade[i]===undefined?'à corriger':E.grade[i]===1?'corrigée, tous les points':'corrigée, il manque des points';return ((E.ans[i]||'').trim()?'répondue':'sans réponse')+((E.mk||{})[i]?', à revoir':'');}
function examGrille(b,E,titres){var cur=E.cur||0,h='',g=-1,n=b.qs.length;
  for(var i=0;i<n;i++){if(b.parts&&b.parts[i+1]||i===0){if(g>=0)h+='</div>';g++;h+=(titres?'<h3>'+esc(partieDe(b,i)||'Questions')+'</h3>':'')+'<div class="qg" role="group" aria-label="'+esc(partieDe(b,i)||'Questions')+'">';}
    var plein=E.phase==='grade'?E.grade[i]!==undefined:!!(E.ans[i]||'').trim();
    h+='<button type="button" class="qn'+(plein?' plein':'')+(plein&&E.phase==='grade'?E.grade[i]===1?' ok':' ko':'')+'" data-act="eq" data-i="'+i+'"'+(i===cur?' aria-current="step"':'')+' aria-label="Question '+(i+1)+', '+examEtat(E,i)+'">'+(i+1)+(E.phase==='run'&&(E.mk||{})[i]?'<i></i>':'')+'</button>';}
  return h+'</div>';}
function examNav(){var E=S.examCur,b=E&&blancOf(E.id),n=$('#enav');if(!b)return;if(n)n.innerHTML=examGrille(b,E);
  var c=$('#ecount');if(c)c.textContent=(E.phase==='grade'?Object.keys(E.grade).length:examFaits())+' sur '+b.qs.length;
  var r=$('#eres');if(r)r.disabled=Object.keys(E.grade).length<b.qs.length;}
function examListe(){var E=S.examCur,b=blancOf(E.id),f=UI.feuille({titre:'Questions',html:'<p class="qleg"><span class="qn plein'+(E.phase==='grade'?' ok':'')+'" aria-hidden="true"></span>'+(E.phase==='grade'?'tous les points<span class="qn plein ko" aria-hidden="true"></span>il en manque':'répondue')+'<span class="qn" aria-hidden="true"></span>'+(E.phase==='grade'?'à corriger':'sans réponse')+(E.phase==='run'?'<span class="qn" aria-hidden="true"><i></i></span>à revoir':'')+'</p><div class="qgr" style="--tc:'+cable(b.color)+'">'+examGrille(b,E,true)+'</div>'+(E.phase==='run'?'<div class="askopts"><button type="button" class="btn big" data-fin>Terminer l’épreuve</button></div>':'')});
  f.corps.addEventListener('click',function(ev){var x=ev.target.closest('[data-act=eq]');if(x){f.ferme();examVa(+x.getAttribute('data-i'));}else if(ev.target.closest('[data-fin]')){f.ferme();examFin();}});}
function examFin(){var E=S.examCur,vd=blancOf(E.id).qs.length-examFaits(),am=Object.keys(E.mk||{}).length;demande('Terminer l’épreuve ?',(vd?'Il reste '+pl(vd,'question')+' sans réponse. ':'')+(am?pl(am,'question')+' à revoir. ':'')+'Tu passeras à la correction, sans pouvoir modifier ta copie.','Terminer').then(function(o){if(o&&S.examCur&&S.examCur.phase==='run'){S.examCur.phase='grade';S.examCur.endAt=Date.now();S.examCur.cur=0;save();exitFS();window.scrollTo(0,0);route();}});}
// change de question sans quitter l'écran : la copie, le dossier et la place dans chaque volet sont gardés
function examVa(i){var E=S.examCur,b=E&&blancOf(E.id);if(!b)return;E.cur=Math.max(0,Math.min(b.qs.length-1,i));save();
  if(E.phase==='grade'){vCopie(b,E,'--tc:'+cable(b.color));window.scrollTo(0,0);}
  else{$('#eq').innerHTML=examQuestion(b,E);defile($('#eq'));examAuto(b,E);examVue('q');examNav();EXY.q=0;$('#eq').scrollTop=0;window.scrollTo(0,0);examPied(b,E);}
  var h=$('#eqt');if(h)h.focus({preventScroll:true});}
function examPied(b,E){var i=E.cur||0,p=$('#epied');if(p)p.innerHTML='<button type="button" class="rond" data-act="eq" data-i="'+(i-1)+'"'+(i?'':' disabled')+' aria-label="Question précédente">'+ico('back')+'</button><button type="button" class="btn" data-act="eliste">Question '+(i+1)+' sur '+b.qs.length+'</button>'+(i<b.qs.length-1?'<button type="button" class="btn pri" data-act="eq" data-i="'+(i+1)+'" aria-label="Question suivante">Suivante</button>':'<button type="button" class="btn pri" data-act="efinish">Terminer</button>');}
function examQuestion(b,E){var i=E.cur||0,e=b.qs[i],t=theme(e.t)||{},x=examDocs(b,e),mk=!!(E.mk||{})[i],mn=Math.max(1,Math.round(E.dur*e.pts/examTot(b)/60));
  return '<article style="'+tc(t)+'"><p class="epart">'+esc(partieDe(b,i))+'</p><h2 class="et" id="eqt" tabindex="-1">'+(i+1)+'. '+esc(e.title)+'</h2><div class="eh"><span>'+pts(e.pts)+'</span><span>environ '+mn+' min</span></div>'+
    (x.l.length?'<div class="edocs"><span>'+(x.l.length>1?'Documents utiles':'Document utile')+'</span>'+x.l.map(function(n){return '<button type="button" class="btn sm" data-act="edoc" data-saut data-d="'+n+'">'+ico('clip','sm')+esc(b.docs[n][0])+'</button>';}).join('')+'</div>':'')+
    '<div class="en rt">'+md(x.t,e.docs)+'</div>'+(e.simple?'<details class="motsimples"><summary>'+ico('chat','sm')+'La question en mots simples</summary><div class="rt simplebox">'+md(e.simple)+'</div></details>':'')+
    '<textarea class="ans" data-act="eans" data-i="'+i+'" aria-label="Ta réponse à la question '+(i+1)+'" placeholder="Ta réponse">'+esc(E.ans[i]||'')+'</textarea><div class="row"><button type="button" class="btn'+(mk?' sel':'')+'" data-act="emark" aria-pressed="'+mk+'">À revoir plus tard</button><span class="muted small">Enregistré au fur et à mesure</span></div></article>';}
function examAuto(b,E){var L=examDocs(b,b.qs[E.cur||0]).l;if(L.length&&L.indexOf(EXD)<0)examDoc(L[0]);}
function examDoc(n,saut){EXD=n;$$('#ed [data-doc]').forEach(function(x){x.hidden=x.getAttribute('data-doc')!==n;});$$('#ed [data-act=edoc]').forEach(function(x){var on=x.getAttribute('data-d')===n;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on);if(on&&x.parentNode.scrollTo)x.parentNode.scrollTo(x.offsetLeft-20,0);});
  var c=$('#edc');if(c)c.scrollTop=0;EXY.d=0;if(saut)examVue('d');}
// sur téléphone, un seul volet à la fois ; chacun retrouve l'endroit où on l'avait laissé
function examVue(v){var r=$('#epr');if(!r||r.getAttribute('data-vue')===v)return;EXY[r.getAttribute('data-vue')]=window.scrollY;r.setAttribute('data-vue',v);$$('[data-act=evue]',r).forEach(function(x){var on=x.getAttribute('data-v')===v;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on);});window.scrollTo(0,EXY[v]||0);}
function vEpreuve(b,E,col){enterExam(true);EXD=null;EXY={};var fs=document.documentElement.requestFullscreen,D=[['',['Présentation',b.ctx]]].concat((b.docOrder||[]).map(function(n){return [n,b.docs[n]];}));
  setView('<div class="epr" id="epr" data-vue="q" style="'+col+'"><header class="epr-t"><button type="button" class="rond" data-act="equit" aria-label="Mettre l’épreuve de côté">'+ico('x')+'</button><span class="clock" id="eclock" role="timer">--:--:--</span><h1>'+esc(b.title)+'</h1><span class="ecpt"><span id="ecount"></span><span> répondues</span></span>'+(fs?'<button type="button" class="rond" data-act="efs" aria-label="Plein écran">'+ico('expand')+'</button>':'')+'<button type="button" class="btn sm" data-act="efinish">Terminer</button></header>'+
    '<nav class="epr-n" id="enav" aria-label="Questions"></nav>'+
    '<div class="epr-s"><div class="seg" role="group" aria-label="Volet affiché"><button type="button" class="on" aria-pressed="true" data-act="evue" data-v="q">Question</button><button type="button" aria-pressed="false" data-act="evue" data-v="d">Dossier</button></div></div>'+
    '<section class="epr-d" id="ed" aria-label="Dossier technique"><div class="seg" role="group" aria-label="Documents">'+D.map(function(x,i){return '<button type="button" data-act="edoc" data-d="'+x[0]+'" aria-label="'+esc(x[1][0])+'">'+esc(x[1][0].split(' :')[0])+'</button>';}).join('')+'</div><div class="edc" id="edc" tabindex="0" role="region" aria-label="Document affiché">'+D.map(function(x){return '<div class="rt" data-doc="'+x[0]+'" hidden>'+(x[0]?'<h3>'+esc(x[1][0].replace(/^DT\d+ : ./,function(m){return m.slice(-1).toUpperCase();}))+'</h3>':'')+md(x[1][1],b.docs)+'</div>';}).join('')+'</div></section>'+
    '<section class="epr-q" id="eq" aria-label="Question">'+examQuestion(b,E)+'</section><footer class="epr-p" id="epied"></footer></div>',b.title,{immersif:1});
  examDoc('');examAuto(b,E);examNav();examPied(b,E);examTick();}
/* ---------- la correction : sa copie à côté du corrigé, un élément attendu après l'autre ---------- */
function examGot(b,E,i){var l=(E.el||{})[i];if(!l)return (E.grade[i]||0)*b.qs[i].pts;return bareme(b,i).reduce(function(s,x,k){return s+(l[k]?x[0]:0);},0);}
// une question notée « réussie » avant le barème détaillé a tous ses éléments cochés
function examEl(b,E,i){var l=(E.el||{})[i];return l||(E.grade[i]===1?bareme(b,i).map(function(){return 1;}):[]);}
function examNote(i){var E=S.examCur,b=blancOf(E.id);E.el=E.el||{};E.el[i]=E.el[i]||[];var B=bareme(b,i);E.grade[i]=B.every(function(x,k){return E.el[i][k];})?1:Math.round(examGot(b,E,i)/b.qs[i].pts*1000)/1000;}
function examTotal(i){var E=S.examCur,b=blancOf(E.id),x=$('#epts');if(x)x.textContent=nf(examGot(b,E,i))+' sur '+nf(b.qs[i].pts);}
function examSuite(){var E=S.examCur,b=blancOf(E.id),n=b.qs.length,c=E.cur||0;for(var k=1;k<=n;k++){var i=(c+k)%n;if(E.grade[i]===undefined)return examVa(i);}examVa(c);}
function vCopie(b,E,col){var i=E.cur||0,e=b.qs[i],t=theme(e.t)||{},r=(E.ans[i]||'').trim(),nG=Object.keys(E.grade).length,n=b.qs.length,l=examEl(b,E,i),fini=nG>=n,
    vides=b.qs.filter(function(q,k){return E.grade[k]===undefined&&!(E.ans[k]||'').trim();}).length,x=examDocs(b,e);
  setView('<div style="'+col+'">'+tete('Corrige ta copie','Coche ce qui se trouve vraiment dans ta réponse : les points s’additionnent.')+
    '<div class="timer"><button type="button" class="btn sm tel" data-act="eliste">Question '+(i+1)+' sur '+n+'</button><span class="ecpt"><span id="ecount"></span><span> corrigées</span></span><span class="sp"></span><button type="button" class="btn sm pri" data-act="eresult" id="eres">Voir ma note</button></div><nav class="epr-n" id="enav" aria-label="Questions"></nav>'+(vides>1?'<button type="button" class="btn sm" data-act="evides">Compter 0 aux '+vides+' questions vides</button>':'')+
    '<article class="copie" style="'+tc(t)+'"><div class="cop-t"><p class="epart">'+esc(partieDe(b,i))+'</p><h2 class="et" id="eqt" tabindex="-1">'+(i+1)+'. '+esc(e.title)+'</h2><details class="enonce"><summary>Relire l’énoncé</summary><div class="rt">'+md(x.t,e.docs)+x.l.map(function(d){return docBox(d,b.docs);}).join('')+'</div></details></div>'+
    '<section class="cop-r"><h3>Ta réponse</h3>'+(r?'<pre class="mine">'+esc(E.ans[i])+'</pre>':'<p class="muted">Rien d’écrit ici. Si tu as répondu sur papier, compare avec ta feuille.</p>')+'</section>'+
    '<section class="cop-c"><h3>Corrigé</h3><div class="rt">'+md(e.sol,e.docs)+'</div></section>'+
    '<section class="cop-b"><h3>Ce qui rapporte des points</h3>'+bareme(b,i).map(function(x,k){return '<label class="chki'+(l[k]?' on':'')+'"><input type="checkbox" data-act="eel" data-k="'+k+'"'+(l[k]?' checked':'')+'><span class="box">'+ico('check')+'</span><span class="rt">'+esc(x[1])+'</span><b class="nb">'+nf(x[0])+'</b></label>';}).join('')+
      '<p class="cop-s"><b class="nb" id="epts"></b><span class="muted"> points</span></p><div class="row"><button type="button" class="btn pri big" data-act="'+(fini?'eresult':'egrade')+'">'+(fini?'Voir ma note':'Valider cette question')+'</button>'+(fini?'':'<button type="button" class="btn big" data-act="etout">Tout est juste</button>')+'</div></section></article>'+
    '<p class="muted small">Ce barème est celui de l’appli : il t’aide à te corriger, ce n’est pas un barème officiel.</p></div>','Correction');
  examNav();examTotal(i);}
/* ---------- le bilan : la note, puis où sont partis les points et le temps ---------- */
function vBilan(b,E,col){var R=E.result,note=R.note,fr=function(x){return x.toFixed(1).replace('.',',');},tot=examTot(b),hist=S.exams.filter(function(x){return x.id===b.id;}),av=hist[hist.length-2],parts=[],cur=null,justes=0,perdu=[],lent=[];
  b.qs.forEach(function(e,i){if(!cur||b.parts&&b.parts[i+1]){cur={n:partieDe(b,i)||'Questions',g:0,p:0};parts.push(cur);}var g=examGot(b,E,i),s=(E.tq||{})[i]||0,c=E.dur*e.pts/tot;cur.g+=g;cur.p+=e.pts;if(g>=e.pts-.001)justes++;else perdu.push({e:e,i:i,g:g,p:e.pts-g});if(s>300&&s>c*1.5)lent.push({e:e,i:i,s:s,c:c});});
  perdu.sort(function(x,y){return y.p-x.p||x.i-y.i;});lent.sort(function(x,y){return (y.s-y.c)-(x.s-x.c);});
  var ligne=function(x){var l=(E.el||{})[x.i],m=l?bareme(b,x.i).filter(function(y,k){return !l[k];}):[];return '<li style="'+tc(theme(x.e.t)||{})+'"><div><a href="#ex/'+x.e.id+'">'+(x.i+1)+'. '+esc(x.e.title)+'</a><b class="nb">'+nf(x.g)+' sur '+nf(x.e.pts)+'</b></div>'+(m.length?'<ul>'+m.map(function(y){return '<li>'+esc(y[1])+'</li>';}).join('')+'</ul>':'')+'</li>';};
  var rang=function(nom,g,p,href,st){return '<div class="statrow"'+(st?' style="'+st+'"':'')+'>'+(href?'<a href="'+href+'">'+noeud()+'<b>'+esc(nom)+'</b></a>':'<b>'+esc(nom)+'</b>')+bar(g/p,g/p<.5?'var(--bad)':'var(--ok)')+'<b class="nb">'+nf(Math.round(g*10)/10)+' sur '+nf(p)+'</b></div>';};
  var h='<div class="etroit" style="'+col+'"><h1 style="font-size:var(--t5)">'+esc(b.title)+'</h1><div class="note" id="enote"><b>'+fr(note)+'</b><span>sur 20</span></div><p class="lead">'+(note>=16?'Très bien.':note>=14?'Bien.':note>=12?'Assez bien.':note>=10?'La moyenne est là, il reste de la marge.':'La moyenne n’y est pas encore : commence par les points les plus faciles à reprendre, juste en dessous.')+' '+fr(R.got)+' points sur '+R.tot+', en '+hm(Math.max(1,Math.round(R.dur/60)))+'. +'+R.xp+' XP.'+(av?' La fois d’avant : '+fr(av.note)+' sur 20.':'')+'</p>';
  h+='<div class="row" style="margin:var(--e5) 0">'+(Object.keys(S.err).length?'<a class="btn pri big" href="#err">Refaire mes erreurs</a>':'')+'<button type="button" class="btn big" data-act="eagain" data-id="'+b.id+'">Repasser ce sujet</button></div>';
  if(perdu.length)h+='<h2>Où sont partis les points</h2><p class="muted">'+(justes?pl(justes,'question')+' tout'+(justes>1?'es justes':'e juste')+'. ':'')+'Les plus gros manques d’abord.</p><ol class="perdus">'+perdu.slice(0,5).map(ligne).join('')+'</ol>'+(perdu.length>5?'<details class="enonce"><summary>'+(perdu.length>6?'Les '+(perdu.length-5)+' autres questions':'L’autre question')+'</summary><ol class="perdus">'+perdu.slice(5).map(ligne).join('')+'</ol></details>':'');
  h+='<h2>Par partie</h2><div>'+parts.map(function(p){return rang(p.n,p.g,p.p);}).join('')+'</div><h2>Par thème</h2><div>'+Object.keys(R.per).map(function(k){return [k,R.per[k]];}).sort(function(x,y){return x[1][0]/x[1][1]-y[1][0]/y[1][1];}).map(function(x){var t=theme(x[0])||{};return rang(court(t)||x[0],x[1][0],x[1][1],'#t/'+x[0],tc(t));}).join('')+'</div>';
  if(lent.length)h+='<h2>Là où le temps a filé</h2><p class="muted">Le temps conseillé suit les points : une question à 2 points ne mérite pas une demi-heure.</p><ul class="lents">'+lent.slice(0,4).map(function(x){return '<li><span>'+(x.i+1)+'. '+esc(x.e.title)+'</span><b class="nb">'+hm(Math.round(x.s/60))+'</b><small>conseillé : '+hm(Math.max(1,Math.round(x.c/60)))+'</small></li>';}).join('')+'</ul>';
  setView(h+'</div>','Résultat');
  if(!R.cele){R.cele=1;save();var nb=$('#enote b');UI.monte(nb,note,1);if(note>=10)setTimeout(function(){var c=centerOf(nb);confetti(c[0],c[1],note>=14?90:60);},800);}}
function examLeft(){var E=S.examCur;return Math.max(0,Math.round((E.start+E.dur*1000-Date.now())/1000));}
function examTick(){var E=S.examCur;if(!E||E.phase!=='run')return;var c=$('#eclock');var s=examLeft();
  if(c){c.textContent=[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(function(n){return String(n).padStart(2,'0')}).join(':');c.classList.toggle('low',s<600);
    if(!document.hidden){E.tq=E.tq||{};var q=E.cur||0;E.tq[q]=(E.tq[q]||0)+1;if(E.tq[q]%30===0)save();}
    [30,10].forEach(function(m){if(s<=m*60&&s>m*60-5&&E.dur>m*60&&E.av!==m){E.av=m;save();toast('Il reste '+m+' minutes');}});}
  if(s<=0){E.phase='grade';E.endAt=E.start+E.dur*1000;E.cur=0;save();toast('Temps écoulé : passe à la correction');exitFS();if(curRoute().indexOf('exam/')===0)route();}}
setInterval(examTick,1000);
function exitFS(){try{if(document.fullscreenElement)document.exitFullscreen();}catch(e){}}
function examResult(){var E=S.examCur,b=REV.blancs.filter(function(x){return x.id===E.id})[0],got=0,tot=0,per={};
  b.qs.forEach(function(e,i){var g=E.grade[i]||0;got+=g*e.pts;tot+=e.pts;var p=per[e.t]||(per[e.t]=[0,0]);p[0]+=g*e.pts;p[1]+=e.pts;
    var s=ex(e.id);if(g===1){s.ok=(s.ok||0)+1;s.last='ok';}else{s.ko=(s.ko||0)+1;s.last='ko';S.err[e.id]={n:0,d:Date.now()};}});
  got=Math.round(got*10)/10;Object.keys(per).forEach(function(k){per[k][0]=Math.round(per[k][0]*100)/100;});var note=Math.round(200*got/tot)/10,xp=50+Math.round(note*5);
  E.result={note:note,got:got,tot:tot,per:per,dur:Math.round(((E.endAt||Date.now())-E.start)/1000),xp:xp};E.phase='done';
  S.exams.push({id:E.id,d:Date.now(),note:note,per:per});addXP(xp);renderNav();route();}

/* ================= NOTES PERSONNELLES ================= */
function notesPane(id){var v=S.notes[id]||'';
  return '<div class="etroit"><textarea class="ans notes-area" data-act="note" data-t="'+id+'" aria-label="Mes notes" placeholder="Tes astuces, tes erreurs à ne pas refaire, tes formules…">'+esc(v)+'</textarea><p class="muted small row"><span>**gras**, une liste avec des tirets, du code entre [[doubles crochets]].</span><span class="sp"></span><span id="nsaved" role="status">'+(v?'Enregistré':'')+'</span></p><div class="rt notes-prev" id="nprev">'+md(v)+'</div></div>';}
function vNotes(){var ids=TH.concat(EPT).filter(function(t){return (S.notes[t.id]||'').trim()}),reste=TH.filter(function(t){return ids.indexOf(t)<0;});
  var h=ids.length?tete('Mes notes'):vide('Aucune note pour l’instant','Écris tes astuces et tes pièges, thème par thème : elles te suivent partout.');
  h+='<div class="etroit">'+ids.map(function(t){var n=S.notes[t.id];return '<section style="'+tc(t)+'"><h2>'+esc(t.name)+'</h2><div class="rt">'+md(n.slice(0,500)+(n.length>500?' …':''))+'</div><p><a class="lien" href="#t/'+t.id+'/notes">Modifier</a></p></section>';}).join('')+'</div>';
  if(reste.length)h+='<h2>'+(ids.length?'Commencer une autre note':'Choisis un thème')+'</h2><div class="liste cols">'+reste.map(function(t){return lig('#t/'+t.id+'/notes',esc(t.name),'',{tc:cable(t.color),n:noeud('vide')});}).join('')+'</div>';
  setView(h,'Mes notes');}

/* ================= RACCOURCIS CLAVIER ================= */
var KEYS=[['/ ou Ctrl+K','Chercher, ou aller partout'],['?','Afficher cette aide'],['H','Aujourd’hui'],['T','Cours'],['X','S’exercer'],['F','Cartes'],['Q','Quiz éclair'],['E','Mes erreurs'],['B','Niveau et badges'],['N','Mes notes'],['P','Démarrer ou arrêter le Pomodoro'],['I','Indice de l’exercice affiché'],['C','Correction de l’exercice affiché'],['R ou Z','J’ai réussi, ou à refaire'],['← ou →','Exercice ou page d’avant, d’après'],['1 à 4 ou A à D','Répondre au quiz'],['Espace','Retourner une carte'],['1 à 4','Noter une carte, de Encore à Facile'],['Entrée','Question ou carte suivante'],['Échap','Fermer une fenêtre']];
function helpOpen(){UI.feuille({titre:'Raccourcis clavier',html:'<table class="keys">'+KEYS.map(function(k){return '<tr><td>'+k[0].split(' ou ').map(function(x){return '<kbd>'+esc(x)+'</kbd>'}).join(' ou ')+'</td><td>'+esc(k[1])+'</td></tr>'}).join('')+'</table>'});}
function visibleCard(){var best=null,bv=0;$$('#view .ex[data-id]').forEach(function(c){var r=c.getBoundingClientRect(),v=Math.min(r.bottom,innerHeight)-Math.max(r.top,0);if(v>bv){bv=v;best=c;}});return best;}
document.addEventListener('keydown',function(ev){
  var tag=document.activeElement&&document.activeElement.tagName,typing=/INPUT|TEXTAREA|SELECT/.test(tag)||!!(document.activeElement&&document.activeElement.isContentEditable)||curRoute().indexOf('labo/')===0;
  if(typing||ev.ctrlKey||ev.metaKey||ev.altKey||!$('#palette').hidden||UI.ouverte()||document.querySelector('.wel'))return;
  var k=ev.key,r=curRoute();
  if($('#epr')){if(k==='ArrowRight'||k==='ArrowLeft'){var ec=(S.examCur.cur||0)+(k==='ArrowRight'?1:-1);if(ec>=0&&ec<blancOf(S.examCur.id).qs.length)examVa(ec);}return;}
  if(/^flash(\/|$)/.test(r)&&FCS&&FCS.cur){if(k===' '||k==='Enter'){if(tag==='BUTTON')return;ev.preventDefault();if(k===' '||!FCS.flip)fcFlip();return;}if(/^[1-4]$/.test(k)&&FCS.flip){fcNote(+k);return;}if((k==='ArrowRight'||k==='ArrowLeft')&&FCS.flip){fcNote(k==='ArrowRight'?3:1);return;}}
  if(/^quiz(\/|$)/.test(r)&&QZ&&!QZ.done){var idx='1234abcd'.indexOf(k.toLowerCase());if(idx>=0&&!QZ.answered){var opts=$$('.opt',V);var o=opts[idx%4];if(o){o.click();}return;}if(k==='Enter'&&QZ.answered){ev.preventDefault();var nb=$('[data-act=qnext]');if(nb)nb.click();return;}}
  if(k==='?'){helpOpen();return;}
  var go={h:'#home',t:'#themes',x:'#train',f:'#flash',q:'#quiz',e:'#err',b:'#badges'}[k.toLowerCase()];
  if(go&&!(k.toLowerCase()==='e'&&r.indexOf('exam')===0)){location.hash=go;return;}
  if(k.toLowerCase()==='n'){var p=r.split('/');location.hash=p[0]==='t'?'#t/'+p[1]+'/notes':'#notes';return;}
  if(k.toLowerCase()==='p'){pomoToggle();toast(S.pomo.run?'Pomodoro lancé':'Pomodoro en pause');return;}
  var card=visibleCard(),map={i:'hint',c:'sol',r:'ok',z:'ko'};
  if(card&&map[k.toLowerCase()]){var a=map[k.toLowerCase()];if((a==='ok'||a==='ko')&&!$('[data-act='+a+']',card)){var sb=$('[data-act=sol]',card);if(sb)sb.click();}var btn=$('[data-act='+a+']',card);if(btn){btn.click();btn.scrollIntoView({block:'nearest'});}return;}
  if(k==='ArrowRight'||k==='ArrowLeft'){var vo=$$('[data-voisin]',V).filter(function(x){return (x.getAttribute('data-sens')==='retour')===(k==='ArrowLeft');})[0];if(vo){vo.click();return;}var on=$('.pager button.on');if(on){var nx=k==='ArrowRight'?on.nextElementSibling:on.previousElementSibling;if(nx)nx.click();}}
});

/* ================= VERSION, PARAMÈTRES, MISES À JOUR, QUOI DE NEUF ================= */
var VERSION=window.APP_VERSION||'dev',DESK=window.desktop||null,UPD={state:'idle'};
function cmpVer(a,b){var x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);for(var i=0;i<3;i++){if((x[i]||0)!==(y[i]||0))return (x[i]||0)-(y[i]||0);}return 0;}
function envName(){return DESK?'Application Windows':isStandalone()?'Application installée (PWA)':'Navigateur web';}
function loadChangelog(){return fetch('changelog.json',{cache:'no-cache'}).then(function(r){return r.json()}).catch(function(){return [];});}
function showWhatsNew(list,title){
  UI.feuille({titre:title,html:(list.length?'':'<p class="muted">Aucune note de version pour l’instant.</p>')+list.map(function(e){return '<h3 style="margin:var(--e4) 0 var(--e1)">Version '+esc(e.version)+'</h3><p class="muted small" style="margin:0">'+esc(/^\d{4}-\d\d-\d\d$/.test(e.date||'')?new Date(e.date+'T12:00').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'}):e.date||'')+'</p><ul class="rt" style="padding-left:20px">'+(e.notes||[]).map(function(n){return '<li>'+inl(n)+'</li>'}).join('')+'</ul>';}).join('')+'<div class="askopts"><button type="button" class="btn pri big" data-ferme>C’est parti</button></div>'});}
function checkWhatsNew(){var prev=S.ver;if(prev===VERSION||VERSION==='dev')return;S.ver=VERSION;save();if(!prev)return;
  loadChangelog().then(function(list){var nw=list.filter(function(e){return cmpVer(e.version,prev)>0&&cmpVer(e.version,VERSION)<=0;});
    if(nw.length)setTimeout(function(){if(!UI.ouverte())showWhatsNew(nw,'Quoi de neuf');},900);});}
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
  b.innerHTML='<div><b>La version '+esc(v)+' est prête</b><small>Elle s’installe en quelques secondes, ta progression est conservée.</small></div><button type="button" class="btn sm" data-upd="later">Plus tard</button><button type="button" class="btn pri sm" data-upd="install">Redémarrer</button>';
  document.body.appendChild(b);}
var TAILLES=[['0.92','Petit'],['1','Normal'],['1.14','Grand'],['1.3','Très grand']];
function setTaille(v){try{localStorage.setItem('btsE4taille',v);}catch(e){}document.documentElement.style.setProperty('--taille',v);defile(V);}
function taille(){try{return localStorage.getItem('btsE4taille')||'1';}catch(e){return '1';}}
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
  var ligne=function(t,s,c,haut){return '<div class="reglage'+(haut?' haut':'')+'"><div class="lt"><b>'+t+'</b>'+(s?'<small>'+s+'</small>':'')+'</div>'+c+'</div>';};
  setView('<div class="etroit">'+tete('Réglages')+
    ligne('Apparence','',seg('data-act="theme"',[['dark','Sombre'],['light','Clair'],['auto','Selon l’appareil']],themeMode()),1)+
    ligne('Taille du texte','Change tout l’appli, tout de suite.',seg('data-act="taille"',TAILLES,taille()),1)+
    ligne('Objectif quotidien','','<select class="inp" id="goalSel" aria-label="Objectif quotidien">'+goalOptions()+'</select>')+
    ligne('Nouvelles cartes par jour','','<select class="inp" id="fnewSet" aria-label="Nouvelles cartes par jour">'+[5,10,15,20,30].map(function(v){return '<option value="'+v+'"'+(v===S.fc.newPerDay?' selected':'')+'>'+v+'</option>'}).join('')+'</select>')+
    '<h2>Version '+esc(VERSION)+'</h2><p class="muted" style="margin:0 0 var(--e2)">'+envName()+'. <span id="updStatus" role="status">'+esc(updText(UPD))+'</span></p><div class="row"><button type="button" class="btn ok" id="updInstall" data-upd="install"'+(UPD.state==='ready'?'':' hidden')+'>Redémarrer et installer</button><button type="button" class="btn" data-act="updcheck">Chercher une mise à jour</button><button type="button" class="btn ghost" data-act="whatsnew">Ce qui a changé</button></div>'+
    '<h2>Et aussi</h2><div class="liste">'+lig('#save','Sauvegarde','Exporter ou importer ta progression',{ic:'install'})+lig('#compte','Compte','Retrouver ta progression partout',{ic:'sync'})+lig('','Raccourcis clavier','',{btn:1,ic:'keyboard',attr:'data-help'})+'</div></div>','Réglages');
  var fs=$('#fnewSet');if(fs)fs.onchange=function(){S.fc.newPerDay=+this.value;save();toast('Réglage enregistré');};}
/* ================= apparence : sombre par défaut, comme la salle ; claire ou selon l'appareil si on l'a choisi ================= */
function themeMode(){try{return localStorage.getItem('btsE4theme')||'dark';}catch(e){return 'dark';}}
function applyTheme(){var m=themeMode(),d=m==='light'||m==='auto'&&window.matchMedia&&matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';
  document.documentElement.setAttribute('data-theme',d);TEINTE='';teinte();railSol();}
// couleur de la barre du téléphone et des boutons de la fenêtre : celle de ce qui est dessous
var TEINTE='';function teinte(){var d=document.documentElement,B=document.body.classList,nuit=d.classList.contains('enreseau')||B.contains('accueil')&&!B.contains('surpage'),c=nuit?'#04110f':d.getAttribute('data-theme')==='light'?'#f2f8f5':'#071814';if(c===TEINTE)return;TEINTE=c;var mt=document.querySelector('meta[name=theme-color]');if(mt)mt.setAttribute('content',c);if(window.desktop&&desktop.setTitleBar)desktop.setTitleBar(c==='#f2f8f5'?'light':'dark');}
function setTheme(m){try{localStorage.setItem('btsE4theme',m);}catch(e){}if(!RM&&document.startViewTransition&&!document.hidden){document.documentElement.dataset.sens='plat';document.startViewTransition(applyTheme).ready.catch(function(){});}else applyTheme();}
if(window.matchMedia){var mqL=matchMedia('(prefers-color-scheme: light)');if(mqL.addEventListener)mqL.addEventListener('change',function(){if(themeMode()==='auto')applyTheme();});}
applyTheme();

/* ================= installation (PWA) ================= */
var deferredPrompt=null;
var isStandalone=function(){return (window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;};
var isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function canInstall(){return !isStandalone()&&(deferredPrompt||isIOS);}
function installBanner(){if(!canInstall())return '';return lig('','Installer l’appli',isIOS?'Plein écran et hors connexion, sur ton iPhone':'Plein écran et hors connexion, avec son icône',{btn:1,ic:'install',attr:'data-install'});}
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
document.addEventListener('fullscreenchange',function(){var b=$('[data-act=efs]');if(b)b.setAttribute('aria-label',document.fullscreenElement?'Quitter le plein écran':'Plein écran');});
/* barre du haut, menu du PC, clavier du téléphone */
$('#tbBack').onclick=retour;
$('.saut').onclick=function(){V.focus();};
$('#railGo').onclick=function(){var R=document.documentElement,on=R.getAttribute('data-rail')!=='large';if(on)R.setAttribute('data-rail','large');else R.removeAttribute('data-rail');this.setAttribute('aria-expanded',on);railSol();try{localStorage.setItem('btsE4rail',on?'large':'');}catch(e){}};
$('#railGo').setAttribute('aria-expanded',document.documentElement.getAttribute('data-rail')==='large');
if('scrollRestoration' in history)history.scrollRestoration='manual';
(function(){var c=null,f=function(){var on=window.scrollY>4;if(on!==c){c=on;BARRE.classList.toggle('colle',on);}};window.addEventListener('scroll',f,{passive:true});f();})();
document.addEventListener('focusin',function(ev){if(!UI.large()&&/^(TEXTAREA|INPUT)$/.test(ev.target.tagName)&&!/^(checkbox|radio|file|date|time|button)$/.test(ev.target.type))document.body.classList.add('clavier');});
document.addEventListener('focusout',function(){document.body.classList.remove('clavier');});
window.addEventListener('resize',function(){defile(V);});
renderNav();route();checkBadges();if(checkWelcome()){S.ver=VERSION;save();}else checkWhatsNew();syncInit();
// l'écran de lancement part dès que le premier écran est prêt, même si la page est en arrière-plan
var sp=$('#splash');if(sp)Promise.race([FXP,new Promise(function(f){setTimeout(f,FXP?900:0);})]).then(function(){sp.classList.add('hide');setTimeout(function(){sp.remove()},RM?0:320);});
window.__REV_CHECK=function(){return {epreuves:EPS.length,epThemes:EPT.length,epEx:EPX.length,vocab:(REV.vocab||[]).length,gens:GENS.length,themes:TH.length,ex:EXL.length,blancs:REV.blancs.length,quiz:REV.quiz.length,diagrams:(REV.diagrams||[]).length};};
})();

/* ===================== SCHÉMAS SVG (affichés sous « En mots simples ») ===================== */
(function(){
var C='var(--tx2)', M='var(--mut)';
function mk(id){return '<marker id="'+id+'o" viewBox="0 0 10 10" refX="9.5" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10" fill="none" stroke="'+C+'" stroke-width="1.6"/></marker>'+
 '<marker id="'+id+'f" viewBox="0 0 10 10" refX="9.5" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="'+C+'"/></marker>'+
 '<marker id="'+id+'t" viewBox="0 0 14 14" refX="13" refY="7" markerWidth="14" markerHeight="14" orient="auto-start-reverse"><path d="M0,0 L13,7 L0,14 z" fill="var(--bg)" stroke="'+C+'" stroke-width="1.5"/></marker>';}
function actor(x,y,label){return '<g class="ln"><circle cx="'+x+'" cy="'+(y-26)+'" r="8"/><path d="M'+x+' '+(y-18)+'v20M'+(x-14)+' '+(y-10)+'h28M'+x+' '+(y+2)+'l-11 14M'+x+' '+(y+2)+'l11 14"/></g><text x="'+x+'" y="'+(y+34)+'" text-anchor="middle">'+label+'</text>';}
function uc(x,y,label){return '<ellipse class="box" cx="'+x+'" cy="'+y+'" rx="88" ry="24"/><text x="'+x+'" y="'+(y+4.5)+'" text-anchor="middle">'+label+'</text>';}

REV.diagrams.push(
{t:'uml',chap:0,title:'Les 3 relations à connaître par cœur',svg:R`<svg class="dg" viewBox="0 0 660 360" role="img" aria-label="Sens des flèches include, extend et héritage"><defs>`+mk('u1')+R`</defs>`+
 uc(110,46,'Retirer de l’argent')+uc(520,46,'S’authentifier')+
 R`<path class="ln dash" d="M200 46H428" marker-end="url(#u1o)"/><text class="tb" x="314" y="36" text-anchor="middle" style="fill:var(--f-violet)">«include»</text><text class="t2" x="314" y="84" text-anchor="middle">La BASE pointe vers l’étape OBLIGATOIRE (toujours)</text>`+
 uc(110,150,'Imprimer un reçu')+uc(520,150,'Retirer de l’argent')+
 R`<path class="ln dash" d="M200 150H428" marker-end="url(#u1o)"/><text class="tb" x="314" y="140" text-anchor="middle" style="fill:var(--f-rose)">«extend»</text><text class="t2" x="314" y="188" text-anchor="middle">L’OPTION pointe vers la base (seulement « si… »)</text>`+
 actor(110,262,'Administrateur')+actor(520,262,'Utilisateur')+
 R`<path class="ln" d="M140 250H488" marker-end="url(#u1t)"/><text class="tb" x="314" y="240" text-anchor="middle" style="fill:var(--f-bleu)">héritage</text><text class="t2" x="314" y="276" text-anchor="middle">L’ENFANT pointe vers le PARENT : le triangle vide touche le parent</text>
 <text class="t2" x="330" y="340" text-anchor="middle">Astuce : la flèche part toujours du sujet de la phrase (« Retirer INCLUT… », « Imprimer ÉTEND… », « L’admin EST UN… »)</text></svg>`},

{t:'uml',chap:1,title:'Fragments loop et alt dans une séquence',svg:R`<svg class="dg" viewBox="0 0 660 380" role="img" aria-label="Diagramme de séquence avec loop et alt"><defs>`+mk('u2')+R`</defs>
 <rect class="box" x="40" y="14" width="120" height="34" rx="8"/><text x="100" y="36" text-anchor="middle">Lecteur</text>
 <rect class="box" x="270" y="14" width="120" height="34" rx="8"/><text x="330" y="36" text-anchor="middle">Serveur</text>
 <rect class="box" x="500" y="14" width="120" height="34" rx="8"/><text x="560" y="36" text-anchor="middle">Gâche</text>
 <path class="ln dash" d="M100 48V366M330 48V366M560 48V366" style="stroke:var(--l3)"/>
 <rect x="22" y="70" width="616" height="284" rx="8" fill="none" stroke="var(--f-violet)" stroke-width="1.6"/>
 <path d="M22 70h70v14l-10 10H22z" fill="var(--f-violet)" opacity=".25"/><text class="tb" x="34" y="88">loop</text><text x="102" y="88" style="fill:var(--f-violet)">[tant que le portique est en service]</text>
 <path class="ln" d="M100 120H326" marker-end="url(#u2f)"/><text x="215" y="112" text-anchor="middle">verifier(uid)</text>
 <path class="ln dash" d="M330 150H104" marker-end="url(#u2o)"/><text x="215" y="142" text-anchor="middle">résultat</text>
 <rect x="40" y="168" width="580" height="170" rx="8" fill="none" stroke="var(--f-rose)" stroke-width="1.6"/>
 <path d="M40 168h50v14l-10 10H40z" fill="var(--f-rose)" opacity=".25"/><text class="tb" x="52" y="186">alt</text><text x="98" y="186" style="fill:var(--f-rose)">[badge autorisé]</text>
 <path class="ln" d="M100 222H556" marker-end="url(#u2f)"/><text x="330" y="214" text-anchor="middle">ouvrir()</text>
 <path d="M40 252H620" stroke="var(--f-rose)" stroke-dasharray="6 5"/><text x="52" y="272" style="fill:var(--f-rose)">[else]</text>
 <path class="ln" d="M100 300h60v22h-56" marker-end="url(#u2f)"/><text x="170" y="306">clignoterLedRouge()</text>
 <text class="t2" x="330" y="374" text-anchor="middle">loop = répéter · alt = si / sinon (2 cases) · opt = si sans sinon (1 case) · garde toujours entre [ ]</text></svg>`},

{t:'proto',chap:0,title:'Encapsulation : chaque couche ajoute son en-tête',svg:R`<svg class="dg" viewBox="0 0 660 300" role="img" aria-label="Encapsulation des données de la couche 7 à la couche 1">
 <text class="t2" x="10" y="36">Application (7)</text><rect x="400" y="18" width="150" height="30" rx="6" fill="var(--f-vert)" opacity=".85"/><text class="tb" x="475" y="38" text-anchor="middle" style="fill:var(--bg)">Données</text><text class="t2" x="560" y="38">données</text>
 <text class="t2" x="10" y="90">Transport (4)</text><rect x="330" y="72" width="70" height="30" rx="6" fill="var(--f-jaune)"/><text class="tb" x="365" y="92" text-anchor="middle" style="fill:var(--bg)">TCP</text><rect x="400" y="72" width="150" height="30" rx="6" fill="var(--f-vert)" opacity=".5"/><text class="t2" x="560" y="92">segment</text>
 <text class="t2" x="10" y="144">Réseau (3)</text><rect x="260" y="126" width="70" height="30" rx="6" fill="var(--f-bleu)"/><text class="tb" x="295" y="146" text-anchor="middle" style="fill:var(--bg)">IP</text><rect x="330" y="126" width="220" height="30" rx="6" fill="var(--f-jaune)" opacity=".35"/><text class="t2" x="560" y="146">paquet</text>
 <text class="t2" x="10" y="198">Liaison (2)</text><rect x="170" y="180" width="90" height="30" rx="6" fill="var(--f-violet)"/><text class="tb" x="215" y="200" text-anchor="middle" style="fill:var(--bg)">Ethernet</text><rect x="260" y="180" width="290" height="30" rx="6" fill="var(--f-bleu)" opacity=".3"/><rect x="550" y="180" width="44" height="30" rx="6" fill="var(--f-violet)"/><text class="tb" x="572" y="200" text-anchor="middle" style="fill:var(--bg);font-size:11px">FCS</text><text class="t2" x="602" y="200">trame</text>
 <text class="t2" x="10" y="252">Physique (1)</text><text class="mono" x="170" y="252" style="fill:var(--tx2)">0101101001001011101010111010101110001101110001…</text><text class="t2" x="602" y="252">bits</text>
 <text class="t2" x="330" y="290" text-anchor="middle">À l’émission on descend (7 → 1) en ajoutant les en-têtes ; à la réception on remonte (1 → 7) en les retirant.</text></svg>`},

{t:'proto',chap:2,title:'Où trouver chaque champ dans une trame (octets)',svg:R`<svg class="dg" viewBox="0 0 660 270" role="img" aria-label="Position des champs Ethernet, IPv4 et TCP">
 <rect x="10" y="20" width="120" height="40" rx="6" fill="var(--f-violet)"/><text class="tb" x="70" y="45" text-anchor="middle" style="fill:var(--bg)">Ethernet 14 o</text>
 <rect x="130" y="20" width="170" height="40" rx="6" fill="var(--f-bleu)"/><text class="tb" x="215" y="45" text-anchor="middle" style="fill:var(--bg)">IPv4 20 o</text>
 <rect x="300" y="20" width="170" height="40" rx="6" fill="var(--f-jaune)"/><text class="tb" x="385" y="45" text-anchor="middle" style="fill:var(--bg)">TCP 20 o</text>
 <rect x="470" y="20" width="135" height="40" rx="6" fill="var(--f-vert)" opacity=".8"/><text class="tb" x="537" y="45" text-anchor="middle" style="fill:var(--bg)">Données</text>
 <rect x="605" y="20" width="45" height="40" rx="6" fill="var(--f-violet)" opacity=".7"/><text class="tb" x="627" y="45" text-anchor="middle" style="fill:var(--bg);font-size:11px">FCS</text>
 <text class="t2 mono" x="10" y="76">0</text><text class="t2 mono" x="126" y="76">14</text><text class="t2 mono" x="294" y="76">34</text><text class="t2 mono" x="464" y="76">54</text>
 <text class="tb" x="10" y="108" style="fill:var(--f-violet)">Ethernet</text><text x="10" y="128">0-5 MAC destination · 6-11 MAC source · 12-13 EtherType</text><text class="t2" x="10" y="146">0x0800 = IPv4 · 0x0806 = ARP · 0x86DD = IPv6 · 0x8100 = étiquette VLAN</text>
 <text class="tb" x="10" y="178" style="fill:var(--f-bleu)">IPv4 (à partir de l’octet 14)</text><text x="10" y="198">+0 « 45 » = v4, 20 o · +8 TTL · +9 protocole (06 TCP, 11 UDP, 01 ICMP) · +12 IP src · +16 IP dst</text>
 <text class="tb" x="10" y="230" style="fill:var(--f-jaune)">TCP (à partir de l’octet 34)</text><text x="10" y="250">+0 port src · +2 port dst · +4 seq · +8 ack · +13 drapeaux (02 SYN, 12 SYN-ACK, 10 ACK)</text></svg>`},

{t:'ip',chap:1,title:'Le ET logique : 192.168.1.130 /26',svg:R`<svg class="dg" viewBox="0 0 660 230" role="img" aria-label="Calcul binaire de l’adresse réseau et du broadcast">
 <rect x="150" y="14" width="410" height="168" rx="8" fill="var(--f-bleu)" opacity=".07"/>
 <rect x="474" y="14" width="86" height="168" rx="8" fill="var(--f-rose)" opacity=".12"/>
 <text class="t2" x="480" y="32">bits d’hôte</text><text class="t2" x="158" y="32">26 bits de réseau</text>
 <text x="10" y="64">Adresse</text><text class="mono" x="158" y="64" style="fill:var(--tx)">11000000.10101000.00000001.10<tspan style="fill:var(--f-rose)">000010</tspan></text><text class="t2" x="572" y="64">.130</text>
 <text x="10" y="96">Masque /26</text><text class="mono" x="158" y="96" style="fill:var(--f-bleu)">11111111.11111111.11111111.11<tspan style="fill:var(--l3)">000000</tspan></text><text class="t2" x="572" y="96">.192</text>
 <path d="M150 108H560" stroke="var(--mut)"/>
 <text x="10" y="134" style="fill:var(--f-vert)">ET = réseau</text><text class="mono" x="158" y="134" style="fill:var(--f-vert)">11000000.10101000.00000001.10<tspan>000000</tspan></text><text class="t2" x="572" y="134">.128</text>
 <text x="10" y="166" style="fill:var(--f-rose)">Broadcast</text><text class="mono" x="158" y="166" style="fill:var(--f-rose)">11000000.10101000.00000001.10<tspan>111111</tspan></text><text class="t2" x="572" y="166">.191</text>
 <text class="t2" x="330" y="210" text-anchor="middle">Pas = 256 − 192 = 64 → réseaux .0 · .64 · .128 · .192 → 130 est dans .128 à .191 (62 hôtes)</text></svg>`},

{t:'ip',chap:3,title:'Qui a besoin d’une passerelle ?',svg:R`<svg class="dg" viewBox="0 0 660 300" role="img" aria-label="Topologie à deux routeurs et table de R1"><defs>`+mk('i3')+R`</defs>
 <rect class="box" x="10" y="40" width="150" height="56" rx="12"/><text class="tb" x="85" y="64" text-anchor="middle">LAN Bureaux</text><text class="t2 mono" x="85" y="84" text-anchor="middle">192.168.10.0/24</text>
 <circle cx="250" cy="68" r="30" fill="var(--f-bleu)"/><text class="tb" x="250" y="73" text-anchor="middle">R1</text>
 <circle cx="450" cy="68" r="30" fill="var(--f-bleu)"/><text class="tb" x="450" y="73" text-anchor="middle">R2</text>
 <rect class="box" x="520" y="140" width="130" height="56" rx="12"/><text class="tb" x="585" y="164" text-anchor="middle">LAN Atelier</text><text class="t2 mono" x="585" y="184" text-anchor="middle">192.168.20.0/24</text>
 <rect class="box" x="550" y="20" width="100" height="40" rx="20"/><text x="600" y="45" text-anchor="middle">Internet</text>
 <path class="ln" d="M160 68H220M280 68H420M480 60L550 42M466 94L540 140"/>
 <text class="t2 mono" x="190" y="58" text-anchor="middle">.254</text><text class="t2 mono" x="350" y="58" text-anchor="middle">10.0.0.0/30</text><text class="t2 mono" x="292" y="86">.1</text><text class="t2 mono" x="398" y="86">.2</text>
 <rect x="10" y="150" width="490" height="130" rx="10" fill="var(--bg)" stroke="rgba(255,255,255,.12)"/>
 <text class="tb" x="24" y="174" style="fill:var(--bg)">Table de R1</text>
 <text class="t2" x="24" y="198" style="fill:var(--bg)">Destination</text><text class="t2" x="200" y="198" style="fill:var(--bg)">Passerelle</text><text class="t2" x="350" y="198" style="fill:var(--bg)">Pourquoi</text>
 <text class="mono" x="24" y="222" style="fill:var(--bg)">192.168.10.0/24</text><text class="mono" x="200" y="222" style="fill:var(--bg)">Connected</text><text class="t2" x="350" y="222" style="fill:var(--bg)">R1 a une patte dedans</text>
 <text class="mono" x="24" y="244" style="fill:var(--bg)">10.0.0.0/30</text><text class="mono" x="200" y="244" style="fill:var(--bg)">Connected</text><text class="t2" x="350" y="244" style="fill:var(--bg)">idem</text>
 <text class="mono" x="24" y="266" style="fill:var(--bg)">0.0.0.0/0</text><text class="mono" x="200" y="266" style="fill:var(--bg)">10.0.0.2 (R2)</text><text class="t2" x="350" y="266" style="fill:var(--bg)">tout le reste → voisin</text></svg>`},

{t:'secu',chap:1,title:'INPUT, FORWARD ou OUTPUT ?',svg:R`<svg class="dg" viewBox="0 0 660 308" role="img" aria-label="Chemin d’un paquet dans les chaînes iptables"><defs>`+mk('s1')+R`</defs>
 <text class="t2" x="10" y="64">paquet entrant</text>
 <rect class="box" x="110" y="42" width="120" height="36" rx="8"/><text x="170" y="65" text-anchor="middle">PREROUTING</text>
 <path d="M300 32l50 28-50 28-50-28z" fill="var(--bg)" stroke="var(--f-jaune)" stroke-width="1.6"/><text x="300" y="58" text-anchor="middle" style="font-size:11.5px;fill:var(--f-jaune)">pour MON</text><text x="300" y="72" text-anchor="middle" style="font-size:11.5px;fill:var(--f-jaune)">IP ?</text>
 <rect x="420" y="42" width="120" height="36" rx="8" fill="var(--f-rouge)"/><text class="tb" x="480" y="65" text-anchor="middle" style="fill:var(--bg)">FORWARD</text>
 <rect class="box" x="540" y="140" width="110" height="36" rx="8"/><text x="595" y="163" text-anchor="middle">POSTROUTING</text>
 <rect x="230" y="140" width="140" height="36" rx="8" fill="var(--f-rouge)"/><text class="tb" x="300" y="163" text-anchor="middle" style="fill:var(--bg)">INPUT</text>
 <rect class="box" x="230" y="210" width="140" height="36" rx="8"/><text x="300" y="233" text-anchor="middle">processus local</text>
 <rect x="420" y="210" width="120" height="36" rx="8" fill="var(--f-rouge)" opacity=".75"/><text class="tb" x="480" y="233" text-anchor="middle" style="fill:var(--bg)">OUTPUT</text>
 <path class="ln" d="M90 60H106" marker-end="url(#s1f)"/><path class="ln" d="M230 60H246" marker-end="url(#s1f)"/><path class="ln" d="M350 60H416" marker-end="url(#s1f)"/><path class="ln" d="M540 60H595V136" marker-end="url(#s1f)"/><path class="ln" d="M300 88V136" marker-end="url(#s1f)"/><path class="ln" d="M300 176V206" marker-end="url(#s1f)"/><path class="ln" d="M370 228H416" marker-end="url(#s1f)"/><path class="ln" d="M540 228H595V180" marker-end="url(#s1f)"/><path class="ln" d="M595 176V262" marker-end="url(#s1f)"/>
 <text class="t2" x="380" y="52">NON → je route</text><text class="t2" x="308" y="118">OUI</text><text class="t2" x="603" y="268">sortie</text>
 <text class="t2" x="10" y="282">Serveur web, SSH sur la machine → INPUT · Trafic émis par la machine → OUTPUT</text><text class="t2" x="10" y="298">Routeur / pare-feu entre deux réseaux (le paquet ne fait que passer) → FORWARD</text></svg>`},

{t:'secu',chap:3,title:'Handshake TLS 1.3 (et reprise PSK)',svg:R`<svg class="dg" viewBox="0 0 660 340" role="img" aria-label="Échanges du handshake TLS 1.3"><defs>`+mk('s3')+R`</defs>
 <rect class="box" x="30" y="10" width="130" height="34" rx="8"/><text x="95" y="32" text-anchor="middle">Client</text>
 <rect class="box" x="500" y="10" width="130" height="34" rx="8"/><text x="565" y="32" text-anchor="middle">Serveur</text>
 <path class="ln dash" d="M95 44V330M565 44V330" style="stroke:var(--l3)"/>
 <path class="ln" d="M95 78H561" marker-end="url(#s3f)"/><text class="tb" x="330" y="68" text-anchor="middle">ClientHello</text><text class="t2" x="330" y="96" text-anchor="middle">versions, suites, key_share (+ pre_shared_key si reprise)</text>
 <path class="ln" d="M565 130H99" marker-end="url(#s3f)"/><text class="tb" x="330" y="120" text-anchor="middle">ServerHello</text><text class="t2" x="330" y="148" text-anchor="middle" style="fill:var(--f-jaune)">supported_versions = TLS 1.3 · key_share · pre_shared_key (Selected Identity)</text>
 <rect x="110" y="164" width="440" height="72" rx="10" fill="var(--f-vert)" opacity=".08" stroke="var(--f-vert)" stroke-opacity=".4"/>
 <path class="ln" d="M565 200H99" marker-end="url(#s3f)"/><text x="330" y="190" text-anchor="middle" style="fill:var(--f-vert)">{EncryptedExtensions, Certificate*, CertificateVerify*, Finished}</text><text class="t2" x="330" y="226" text-anchor="middle">déjà chiffré — * absents en reprise PSK</text>
 <path class="ln" d="M95 268H561" marker-end="url(#s3f)"/><text x="330" y="258" text-anchor="middle" style="fill:var(--f-vert)">{Finished}</text>
 <path class="ln" d="M95 304H561" marker-end="url(#s3f)"/><path class="ln" d="M565 318H99" marker-end="url(#s3f)"/><text x="330" y="298" text-anchor="middle">données applicatives (symétrique AES-GCM / ChaCha20)</text></svg>`},

{t:'bus',chap:1,title:'Chronogramme du caractère « A » (0x41) en 8N1',svg:R`<svg class="dg" viewBox="0 0 660 230" role="img" aria-label="Chronogramme série du caractère A">
 <g stroke="rgba(255,255,255,.08)"><path d="M70 30V170M120 30V170M170 30V170M220 30V170M270 30V170M320 30V170M370 30V170M420 30V170M470 30V170M520 30V170M570 30V170M620 30V170"/></g>
 <text class="t2" x="10" y="64">1</text><text class="t2" x="10" y="134">0</text>
 <path d="M20 60H120V130H170V60H220V130H470V60H520V130H570V60H640" fill="none" stroke="var(--f-orange)" stroke-width="3" stroke-linejoin="round"/>
 <g text-anchor="middle"><text class="t2" x="95" y="196">repos</text><text x="145" y="196" style="fill:var(--f-rose)">start</text><text x="195" y="196">b0</text><text x="245" y="196">b1</text><text x="295" y="196">b2</text><text x="345" y="196">b3</text><text x="395" y="196">b4</text><text x="445" y="196">b5</text><text x="495" y="196">b6</text><text x="545" y="196">b7</text><text x="595" y="196" style="fill:var(--f-vert)">stop</text>
 <text class="tb" x="145" y="22">0</text><text class="tb" x="195" y="22">1</text><text class="tb" x="245" y="22">0</text><text class="tb" x="295" y="22">0</text><text class="tb" x="345" y="22">0</text><text class="tb" x="395" y="22">0</text><text class="tb" x="445" y="22">0</text><text class="tb" x="495" y="22">1</text><text class="tb" x="545" y="22">0</text><text class="tb" x="595" y="22">1</text></g>
 <text class="t2" x="330" y="222" text-anchor="middle">0x41 = 0100 0001, émis bit de poids faible d’abord · 10 bits par caractère · à 9600 bauds un bit dure ≈ 104 µs</text></svg>`},

{t:'sql',chap:3,title:'Jointure : clé étrangère = clé primaire',svg:R`<svg class="dg" viewBox="0 0 660 250" role="img" aria-label="Jointure entre Capteur et Serre"><defs>`+mk('q3')+R`</defs>
 <rect class="box" x="20" y="20" width="230" height="150" rx="12"/><rect x="20" y="20" width="230" height="36" rx="12" fill="var(--f-aqua)"/><text class="tb" x="135" y="44" text-anchor="middle" style="fill:var(--bg)">Capteur</text>
 <text x="36" y="80">idCapteur (PK)</text><text x="36" y="106">type</text><text x="36" y="132">adresseModbus</text><text x="36" y="158" style="fill:var(--f-jaune)"># idSerre (FK)</text>
 <rect class="box" x="410" y="20" width="230" height="124" rx="12"/><rect x="410" y="20" width="230" height="36" rx="12" fill="var(--f-aqua)"/><text class="tb" x="525" y="44" text-anchor="middle" style="fill:var(--bg)">Serre</text>
 <text x="426" y="80" style="fill:var(--f-jaune)">idSerre (PK)</text><text x="426" y="106">nom</text><text x="426" y="132">surface</text>
 <path class="ln" d="M160 154C300 154 300 76 418 76" style="stroke:var(--f-jaune)" marker-end="url(#q3f)"/><text class="tb" x="318" y="122" text-anchor="middle" style="fill:var(--f-jaune)">FK = PK</text>
 <text class="mono" x="20" y="206" style="fill:var(--f-violet)">SELECT Capteur.type, Serre.nom FROM Capteur</text>
 <text class="mono" x="20" y="228" style="fill:var(--f-violet)">JOIN Serre ON <tspan style="fill:var(--f-jaune)">Capteur.idSerre = Serre.idSerre</tspan>;</text></svg>`}
);
})();

/* =====================================================================
   Simulateur IoT et bus de terrain — interface :
   carte ESP32 + composants, éditeur C++, moniteur série, broker MQTT
   avec client graphique, bus Modbus avec esclaves virtuels, exercices.
   ===================================================================== */
(function () {
  'use strict';
  const L = window.LAB, API = L.API, esc = API.esc, ico = API.ico;
  const BD = window.IotBoard, MQ = window.IotMqtt, MB = window.IotModbus, X = window.IotEx, TC = window.ToolsCore;
  let RUN = null;          // simulation en cours (rafraîchissement de l'écran)
  let broker = null;       // broker partagé de la page MQTT libre
  let bus = null;          // bus Modbus de la page libre

  const KIT = [
    { type: 'led', name: 'LED rouge', pin: 2, color: '#ef4444' },
    { type: 'button', name: 'Bouton', pin: 4, wire: 'gnd' },
    { type: 'pot', name: 'Potentiomètre', pin: 34, pos: 0.5 },
    { type: 'lm35', name: 'LM35', pin: 35, temp: 22 },
    { type: 'flow', name: 'Débitmètre', pin: 27, lpm: 0, k: 7.5 },
    { type: 'relay', name: 'Relais pompe', pin: 26 },
    { type: 'lcd', name: 'LCD 16×2' },
  ];
  const DEMO = '// Carte libre : LED GPIO 2, bouton GPIO 4, potentiomètre GPIO 34,\n// LM35 GPIO 35, débitmètre GPIO 27, relais GPIO 26, écran LCD I2C.\n#include <LiquidCrystal_I2C.h>\nLiquidCrystal_I2C lcd(0x27, 16, 2);\n\nvoid setup() {\n  Serial.begin(115200);\n  pinMode(2, OUTPUT);\n  pinMode(4, INPUT_PULLUP);\n  lcd.init();\n  lcd.backlight();\n}\n\nvoid loop() {\n  float t = analogRead(35) * 3.3 / 4095.0 * 100.0;\n  lcd.setCursor(0, 0);\n  lcd.print("Temp: ");\n  lcd.print(t, 1);\n  lcd.print(" C  ");\n  digitalWrite(2, digitalRead(4) == LOW);   // LED = bouton\n  Serial.println(t, 1);\n  delay(500);\n}\n';

  L.mods.iot = {
    render(args) {
      stop();
      const a = args[1] || '';
      if (a === 'ex' && args[2]) { const ex = X.LIST.find((e) => e.id === args[2]); return ex ? exercise(ex) : list(); }
      if (a === 'ex') return list();
      if (a === 'mqtt') return mqttPage();
      if (a === 'modbus') return modbusPage();
      return freeBoard();
    },
    leave() { stop(); },
  };
  function stop() { if (RUN) { cancelAnimationFrame(RUN.raf); RUN = null; } }
  const tabs = (cur) => '<div class="seg" style="margin-bottom:12px">' + [['', 'Carte ESP32'], ['mqtt', 'Broker MQTT'], ['modbus', 'Bus Modbus'], ['ex', 'Exercices']].map(([k, l]) => '<a href="#labo/iot' + (k ? '/' + k : '') + '" class="' + (k === cur ? 'on' : '') + '">' + l + '</a>').join('') + '</div>';

  /* ======================= carte et composants ======================= */
  function compHTML(c) {
    const pin = c.pin != null ? '<span class="io-pin">GPIO ' + c.pin + '</span>' : '<span class="io-pin">I2C 0x27</span>';
    switch (c.type) {
      case 'led': return '<div class="io-c" data-c="' + esc(c.name) + '"><div class="io-led" style="--lc:' + (c.color || '#ef4444') + '"><i></i></div><b>' + esc(c.name) + '</b>' + pin + '</div>';
      case 'relay': return '<div class="io-c" data-c="' + esc(c.name) + '"><div class="io-relay"><span>arrêt</span></div><b>' + esc(c.name) + '</b>' + pin + '</div>';
      case 'button': return '<div class="io-c" data-c="' + esc(c.name) + '"><button type="button" class="io-btn" aria-pressed="false" aria-label="Appuyer sur le bouton (maintenir)"></button><b>' + esc(c.name) + '</b>' + pin + '</div>';
      case 'pot': return '<div class="io-c wide" data-c="' + esc(c.name) + '"><label>' + esc(c.name) + ' <output>' + Math.round((c.pos == null ? 0.5 : c.pos) * 100) + ' %</output></label><input type="range" min="0" max="100" value="' + Math.round((c.pos == null ? 0.5 : c.pos) * 100) + '" aria-label="Position du potentiomètre">' + pin + '</div>';
      case 'lm35': return '<div class="io-c wide" data-c="' + esc(c.name) + '"><label>' + esc(c.name) + ' <output>' + (c.temp == null ? 22 : c.temp).toFixed(1) + ' °C</output></label><input type="range" min="-10" max="60" step="0.5" value="' + (c.temp == null ? 22 : c.temp) + '" aria-label="Température">' + pin + '</div>';
      case 'flow': return '<div class="io-c wide" data-c="' + esc(c.name) + '"><label>' + esc(c.name) + ' <output>' + (c.lpm || 0).toFixed(1) + ' L/min</output></label><input type="range" min="0" max="30" step="0.5" value="' + (c.lpm || 0) + '" aria-label="Débit">' + pin + '<small class="muted">f = ' + (c.k || 7.5) + ' × Q</small></div>';
      case 'lcd': return '<div class="io-c lcdw" data-c="' + esc(c.name) + '"><div class="io-lcd off" aria-label="Écran LCD"><div></div><div></div></div><b>' + esc(c.name) + '</b>' + pin + '</div>';
    }
    return '';
  }
  // zone « carte » réutilisable : composants + éditeur + moniteur ; renvoie un contrôleur
  function workbench(host, opts) {
    const comps = opts.comps.map((c) => Object.assign({}, c));
    host.innerHTML = '<div class="io-wb">' +
      '<section class="lb-panel io-code"><header>Programme (C++ Arduino)<span class="sp"></span><span class="lb-status" id="iost"></span></header><div class="io-ed" id="ioed"></div>' +
      '<div class="lb-bar io-ctl"><button type="button" class="lb-btn pri" data-a="run">' + ico('play', 'sm') + 'Téléverser et exécuter</button><button type="button" class="lb-btn" data-a="stop">' + ico('pause', 'sm') + 'Arrêter</button>' +
      '<label class="lb-btn">Vitesse <select id="iosp"><option value="1">×1</option><option value="5">×5</option><option value="20">×20</option></select></label>' + (opts.extraBtns || '') + '<span class="sp"></span><span class="io-time" id="iot">t = 0,000 s</span></div></section>' +
      '<section class="lb-panel io-board"><header>' + esc(BD.BOARDS.esp32.label) + ' et composants</header><div class="body"><div class="io-comps">' + comps.map(compHTML).join('') + '</div></div></section>' +
      '<section class="lb-panel io-ser"><header>Moniteur série (115200 bauds)<span class="sp"></span><button type="button" class="lb-btn" data-a="clr">Effacer</button></header><pre class="io-serial" id="ioser" aria-live="polite"></pre></section></div>';
    const $ = (s) => host.querySelector(s);
    const ed = window.LabCM ? window.LabCM.create({ parent: $('#ioed'), doc: opts.code, lang: 'cpp', onChange: () => { if (opts.onChange) opts.onChange(ed.get()); }, onRun: () => start() }) : null;
    let board = null, shown = 0, shownLen = 0, serialBox = $('#ioser'), stick = true;
    // défilement automatique, sauf si l'utilisateur remonte lire d'anciennes lignes
    serialBox.addEventListener('scroll', () => { stick = serialBox.scrollTop + serialBox.clientHeight >= serialBox.scrollHeight - 30; });
    function setStatus(t, cls) { const s = $('#iost'); s.textContent = t; s.className = 'lb-status ' + (cls || ''); }
    function start() {
      stop(); serialBox.textContent = ''; shown = 0;
      // les réglages courants des entrées sont conservés
      board = new BD.Board({ board: 'esp32', comps, broker: opts.broker || new MQ.Broker() });
      const err = board.load(ed ? ed.get() : opts.code);
      if (err) { setStatus('Erreur ligne ' + (err.line || '?'), 'ko'); serialBox.textContent = '✖ Erreur de compilation, ligne ' + (err.line || '?') + ' : ' + err.msg; if (ed && err.line) ed.goto(err.line); return; }
      setStatus('En cours', 'ok');
      let last = performance.now();
      const frame = (now) => {
        const sp = +($('#iosp') || { value: 1 }).value || 1;
        const dt = Math.min(100, now - last) * sp; last = now;
        board.run(dt); paint();
        if (board.error) { setStatus('Erreur ligne ' + (board.error.line || '?'), 'ko'); serialBox.textContent += '\n✖ Erreur à l’exécution, ligne ' + (board.error.line || '?') + ' : ' + board.error.msg; RUN = null; return; }
        RUN = { raf: requestAnimationFrame(frame) };
      };
      RUN = { raf: requestAnimationFrame(frame) };
      if (opts.onStart) opts.onStart(board);
    }
    function paint() {
      if (!board) return;
      $('#iot').textContent = 't = ' + (board.ms / 1000).toFixed(3).replace('.', ',') + ' s';
      for (const c of comps) {
        const el = host.querySelector('[data-c="' + CSS.escape(c.name) + '"]'); if (!el) continue;
        if (c.type === 'led') { const st = board.pinState(c.pin); const k = st.pwm != null ? st.pwm / 255 : st.on ? 1 : 0; el.querySelector('.io-led').style.setProperty('--on', k.toFixed(3)); el.querySelector('.io-led').classList.toggle('lit', k > 0); }
        if (c.type === 'relay') { const on = board.pinState(c.pin).on; const r = el.querySelector('.io-relay'); r.classList.toggle('on', on); r.firstChild.textContent = on ? 'marche' : 'arrêt'; }
        if (c.type === 'lcd') { const d = el.querySelector('.io-lcd'); d.classList.toggle('off', !board.lcd.on); d.classList.toggle('light', board.lcd.light); const rows = d.children; for (let i = 0; i < 2; i++) rows[i].textContent = (board.lcd.buf[i] || '').padEnd(16).slice(0, 16); }
      }
      // les 400 dernières lignes du moniteur série (réécrites seulement si elles ont changé)
      const lines = board.serialLog;
      if (lines.length !== shown || (lines.length && lines[lines.length - 1].text.length !== shownLen)) {
        const tail = lines.slice(-400).map((l) => l.text).join('\n');
        serialBox.textContent = tail; if (stick) serialBox.scrollTop = serialBox.scrollHeight;
        shown = lines.length; shownLen = lines.length ? lines[lines.length - 1].text.length : 0;
      }
      if (opts.onPaint) opts.onPaint(board);
    }
    host.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]'); if (!a) return;
      const k = a.getAttribute('data-a');
      if (k === 'run') start(); else if (k === 'stop') { stop(); setStatus('Arrêté'); } else if (k === 'clr') serialBox.textContent = '';
      else if (opts.onAction) opts.onAction(k, ed);
    });
    // entrées
    host.querySelectorAll('.io-c input[type=range]').forEach((r) => r.addEventListener('input', () => {
      const name = r.closest('.io-c').getAttribute('data-c'), c = comps.find((x) => x.name === name), v = +r.value, out = r.parentNode.querySelector('output');
      if (c.type === 'pot') { c.pos = v / 100; out.textContent = v + ' %'; }
      if (c.type === 'lm35') { c.temp = v; out.textContent = v.toFixed(1) + ' °C'; }
      if (c.type === 'flow') { c.lpm = v; out.textContent = v.toFixed(1) + ' L/min'; }
      if (board) board.setInput(name, c.type === 'pot' ? v / 100 : v);
    }));
    host.querySelectorAll('.io-btn').forEach((btn) => {
      const name = btn.closest('.io-c').getAttribute('data-c'), c = comps.find((x) => x.name === name);
      const set = (v) => { c.pressed = v; btn.setAttribute('aria-pressed', String(v)); btn.classList.toggle('down', v); if (board) board.setInput(name, v); };
      btn.addEventListener('pointerdown', (e) => { e.preventDefault(); btn.setPointerCapture && btn.setPointerCapture(e.pointerId); set(true); });
      btn.addEventListener('pointerup', () => set(false)); btn.addEventListener('pointercancel', () => set(false));
      btn.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); set(true); } });
      btn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') set(false); });
    });
    return { start, get code() { return ed ? ed.get() : opts.code; }, set code(v) { if (ed) ed.set(v); }, editor: ed, get board() { return board; } };
  }

  /* ======================= page libre ======================= */
  function freeBoard() {
    let h = L.head('Carte ESP32 virtuelle', [['IoT', '#labo/iot']], '<a class="lb-btn" href="#labo/iot/ex">' + ico('target', 'sm') + 'Exercices</a>');
    h += tabs('') + '<div id="iowb"></div><p class="lb-note">Simulation pédagogique : un sous-ensemble du C++ Arduino est interprété en temps virtuel (millis(), delay(), interruptions, Wi-Fi et MQTT simulés). Bibliothèques : Serial, WiFi, PubSubClient, LiquidCrystal_I2C. Les messages MQTT vont au broker de l’onglet « Broker MQTT ».</p>';
    API.setView(h, 'Carte ESP32');
    broker = broker || new MQ.Broker();
    workbench(document.getElementById('iowb'), { comps: KIT, code: L.store.get('iot:free', DEMO), onChange: (c) => L.store.set('iot:free', c), broker });
  }

  /* ======================= liste et page d'exercice ======================= */
  function list() {
    const lv = { 1: 'Débutant', 2: 'Intermédiaire', 3: 'Avancé' }, kind = { code: 'Programme C++', mqtt: 'MQTT', modbus: 'Modbus' };
    let h = L.head('Exercices IoT et bus de terrain', [['IoT', '#labo/iot']]) + tabs('ex');
    h += '<div class="tw"><table class="tbl" style="width:100%"><thead><tr><th>#</th><th>Exercice</th><th>Type</th><th>Niveau</th><th>État</th></tr></thead><tbody>';
    X.LIST.forEach((x, i) => { h += '<tr><td>' + (i + 1) + '</td><td><a href="#labo/iot/ex/' + x.id + '"><b>' + esc(x.title) + '</b></a><br><small class="muted">' + x.tags.map(esc).join(', ') + '</small></td><td><small>' + kind[x.kind] + '</small></td><td>' + API.lvlChip(x.lvl) + '<br><small class="muted">' + lv[x.lvl] + '</small></td><td>' + (L.done('iot:' + x.id) ? '<span class="chip ok">' + ico('check', 'sm') + 'réussi</span>' : API.S.lab.fails['iot:' + x.id] ? '<span class="chip ko">à reprendre</span>' : '<span class="muted small">—</span>') + '</td></tr>'; });
    API.setView(h + '</tbody></table></div>', 'Exercices IoT');
  }
  function checksHTML(r) { return r.res.map((c) => '<div class="lb-check ' + (c.ok ? 'ok' : 'ko') + '"><span class="st"></span><div>' + esc(c.label) + (c.ok || !c.why ? '' : '<div class="why">' + esc(c.why) + '</div>') + '</div></div>').join(''); }
  function exercise(x) {
    const key = 'iot:' + x.id; const xp = { 1: 20, 2: 35, 3: 50 }[x.lvl];
    let h = L.head(x.title, [['Exercices IoT', '#labo/iot/ex']], API.lvlChip(x.lvl));
    h += '<section class="lb-panel io-brief"><header>Consignes</header><div class="body"><div class="rt">' + API.md(x.brief) + '</div><div id="iochk"></div><p class="io-actions"><button type="button" class="lb-btn pri" id="iocheck">' + ico('check', 'sm') + 'Vérifier</button><button type="button" class="lb-btn" id="iohint">' + ico('bulb', 'sm') + 'Indices</button><button type="button" class="lb-btn" id="iosol" disabled title="Disponible après une vérification">' + ico('eye', 'sm') + 'Correction</button></p><div id="ioextra"></div></div></section><div id="iowb" style="margin-top:12px"></div>';
    API.setView(h, x.title);
    let tried = false;
    const chk = document.getElementById('iochk'), extra = document.getElementById('ioextra');
    document.getElementById('iohint').onclick = () => { extra.innerHTML = extra.dataset.h ? '' : '<div class="call tip"><p>' + x.hints.map(esc).join('<br>') + '</p></div>'; extra.dataset.h = extra.dataset.h ? '' : '1'; };
    const result = (r, label) => { chk.innerHTML = checksHTML(r); tried = true; document.getElementById('iosol').disabled = false; L.result(key, x.title, r.ok, xp, '#labo/iot/ex/' + x.id); if (!r.ok) API.toast(r.res.filter((c) => c.ok).length + '/' + r.res.length + ' ' + (label || 'critères validés')); };
    if (x.kind === 'code') {
      const wb = workbench(document.getElementById('iowb'), { comps: x.comps, code: L.store.get(key + ':code', x.starter), onChange: (c) => L.store.set(key + ':code', c), extraBtns: '<button type="button" class="lb-btn" data-a="reset">' + ico('reset', 'sm') + 'Code de départ</button>' ,
        onAction: (k, ed) => { if (k === 'reset' && confirm('Remettre le code de départ ? Ton code actuel sera perdu.')) { ed.set(x.starter); L.store.set(key + ':code', x.starter); } } });
      document.getElementById('iocheck').onclick = () => {
        chk.innerHTML = '<p class="muted">Exécution du scénario de test (' + (x.duration / 1000).toFixed(1) + ' s simulées)…</p>';
        setTimeout(() => { const r = X.runCode(x, wb.code); result(X.grade(x, r)); if (r.error && r.error.line && wb.editor) wb.editor.goto(r.error.line); }, 20);
      };
      document.getElementById('iosol').onclick = () => { extra.innerHTML = '<div class="call"><p><b>Une solution possible</b></p>' + API.codeBlock(x.solution, 'cpp') + '<p><button type="button" class="lb-btn" id="iouse">Copier dans l’éditeur</button></p></div>'; document.getElementById('iouse').onclick = () => { if (confirm('Remplacer ton code par la solution ?')) wb.code = x.solution; }; };
      if (x.script && x.script.length) extra.insertAdjacentHTML('beforebegin', '<p class="lb-note" style="margin-top:6px">Scénario de vérification : ' + x.script.map((e) => (e.t / 1000).toFixed(1).replace('.', ',') + ' s → ' + (e.mqtt ? 'message MQTT « ' + esc(e.mqtt.payload) + ' » sur ' + esc(e.mqtt.topic) : esc(e.name) + ' = ' + (typeof e.v === 'number' && e.v <= 1 && e.name === 'Potentiomètre' ? Math.round(e.v * 100) + ' %' : e.v === 1 && /BP|Bouton/.test(e.name) ? 'appuyé' : e.v === 0 && /BP|Bouton/.test(e.name) ? 'relâché' : esc(e.v)))).join(' · ') + '.</p>');
      return;
    }
    if (x.kind === 'mqtt') return mqttExercise(x, result);
    if (x.kind === 'modbus') return modbusExercise(x, result);
  }

  /* ======================= MQTT ======================= */
  function mqttPanel(host, br, opts) {
    opts = opts || {};
    let cur = opts.client || 'supervision';
    host.innerHTML = '<div class="io-mq"><section class="lb-panel"><header>Client MQTT</header><div class="body">' +
      '<div class="lb-form"><label>Identifiant</label><div style="display:flex;gap:6px"><input class="lb-in" id="mqid" value="' + esc(cur) + '" style="flex:1"><button type="button" class="lb-btn" id="mqcon">Connecter</button></div>' +
      '<label>S’abonner</label><div style="display:flex;gap:6px;flex-wrap:wrap"><input class="lb-in mono" id="mqf" placeholder="aquarium/+/temp" style="flex:1;min-width:150px"><select class="lb-in" id="mqsq" aria-label="QoS de l’abonnement"><option>0</option><option>1</option><option>2</option></select><button type="button" class="lb-btn" id="mqsub">S’abonner</button></div>' +
      '<label>Publier</label><div style="display:grid;gap:6px"><input class="lb-in mono" id="mqt" placeholder="aquarium/bassin1/consigne"><div style="display:flex;gap:6px;flex-wrap:wrap"><input class="lb-in mono" id="mqp" placeholder="message" style="flex:1;min-width:100px"><select class="lb-in" id="mqq" aria-label="QoS de la publication"><option value="0">QoS 0</option><option value="1">QoS 1</option><option value="2">QoS 2</option></select><label class="lb-btn"><input type="checkbox" id="mqr"> retain</label><button type="button" class="lb-btn pri" id="mqpub">Publier</button></div></div></div>' +
      '<div id="mqmsg" class="io-mqmsg"></div></div></section>' +
      '<section class="lb-panel"><header>Broker : paquets échangés<span class="sp"></span><button type="button" class="lb-btn" id="mqclr">Effacer</button></header><div class="body" style="padding:0"><div class="io-mqlog" id="mqlog"></div></div></section></div>';
    const $ = (s) => host.querySelector(s);
    const msg = (t, ko) => { $('#mqmsg').innerHTML = '<p class="lb-status ' + (ko ? 'ko' : 'ok') + '">' + esc(t) + '</p>' + inbox(); };
    const inbox = () => { const c = br.clients[cur]; if (!c) return '<p class="muted small">Client « ' + esc(cur) + ' » non connecté.</p>'; return '<p class="small"><b>' + esc(cur) + '</b> — abonnements : ' + (c.subs.map((s) => '<span class="lb-k">' + esc(s.filter) + ' (QoS ' + s.qos + ')</span>').join(' ') || 'aucun') + '</p>' + (c.got && c.got.length ? '<table class="lb-fw" style="width:100%"><tr><th>Topic</th><th>Message</th><th>QoS</th></tr>' + c.got.slice(-12).reverse().map((m) => '<tr><td class="mono">' + esc(m.topic) + '</td><td>' + esc(m.payload) + (m.retain ? ' <span class="chip">retenu</span>' : '') + '</td><td>' + m.qos + '</td></tr>').join('') + '</table>' : '<p class="muted small">Aucun message reçu.</p>'); };
    const paintLog = () => { const L2 = br.log.slice(-200); $('#mqlog').innerHTML = L2.length ? L2.map((l) => '<div class="' + (l.dir === '→' ? 'in' : 'out') + '"><span class="who">' + esc(l.client) + (l.dir === '→' ? ' → broker' : ' ← broker') + '</span><span><b>' + esc(l.type) + '</b> ' + esc(l.info) + '</span></div>').join('') : '<p class="muted" style="padding:10px">Aucun paquet pour l’instant.</p>'; $('#mqlog').scrollTop = 1e9; };
    const gui = new Set();           // clients pilotés par ce panneau (la carte ESP32 lit sa propre boîte)
    br.onDeliver = (cid, m) => { const c = br.clients[cid]; if (c) { (c.got = c.got || []).push(m); if (gui.has(cid)) c.inbox = []; } };
    host.addEventListener('click', (e) => {
      const id = e.target.id; cur = $('#mqid').value.trim() || cur;
      if (id === 'mqcon') { const r = br.connect(cur); if (r.ok) gui.add(cur); msg(r.ok ? 'Client « ' + cur + ' » connecté' : r.error, !r.ok); }
      else if (id === 'mqsub') { if (!br.clients[cur]) return msg('Connecte d’abord le client', true); const r = br.subscribe(cur, $('#mqf').value.trim(), +$('#mqsq').value); msg(r.ok ? 'Abonné à ' + $('#mqf').value.trim() + (r.retained && r.retained.length ? ' — ' + r.retained.length + ' message(s) retenu(s) reçu(s)' : '') : r.error, !r.ok); }
      else if (id === 'mqpub') { if (!br.clients[cur]) return msg('Connecte d’abord le client', true); const r = br.publish(cur, $('#mqt').value.trim(), $('#mqp').value, +$('#mqq').value, $('#mqr').checked); msg(r.ok ? 'Publié (' + r.delivered + ' abonné(s) l’ont reçu)' : r.error, !r.ok); }
      else if (id === 'mqclr') { br.log = []; }
      else return;
      paintLog(); if (opts.onChange) opts.onChange();
    });
    msg('Prêt'); paintLog();
    return { refresh: () => { paintLog(); $('#mqmsg').innerHTML = inbox(); } };
  }
  function mqttPage() {
    broker = broker || new MQ.Broker();
    let h = L.head('Broker MQTT', [['IoT', '#labo/iot']]) + tabs('mqtt');
    h += '<p class="lead" style="margin-top:0">Un broker MQTT simulé : connecte des clients, abonne-les (jokers <span class="lb-k">+</span> et <span class="lb-k">#</span>), publie en QoS 0, 1 ou 2, avec ou sans <i>retain</i>, et observe chaque paquet. La carte ESP32 (onglet « Carte ») publie sur ce même broker.</p><div id="mqhost"></div>';
    API.setView(h, 'Broker MQTT');
    mqttPanel(document.getElementById('mqhost'), broker);
  }
  function mqttExercise(x, result) {
    const br = new MQ.Broker(); const extra = document.getElementById('iowb');
    if (x.id === 'mqtt-filtre') {
      extra.innerHTML = '<section class="lb-panel"><header>Ton filtre</header><div class="body"><input class="lb-in mono" id="mqans" placeholder="filtre d’abonnement" style="width:100%" value="' + esc(L.store.get('iot:' + x.id + ':a', '')) + '"><div id="mqlive" class="io-live"></div></div></section>';
      const inp = document.getElementById('mqans'), live = document.getElementById('mqlive');
      const show = () => { const f = inp.value.trim(); L.store.set('iot:' + x.id + ':a', f); const e = f ? MQ.validFilter(f) : ''; live.innerHTML = e ? '<p class="lb-status ko">' + esc(e) + '</p>' : x.topics.map((t) => '<div class="' + (f && MQ.match(f, t) ? 'hit' : '') + '"><span>' + (f && MQ.match(f, t) ? '✔ reçu' : '— ignoré') + '</span> <code>' + esc(t) + '</code></div>').join(''); };
      inp.addEventListener('input', show); show();
      document.getElementById('iocheck').onclick = () => { const g = X.gradeFilter(x, inp.value); result({ ok: g.ok, res: [{ label: 'Le filtre reçoit exactement les températures', ok: g.ok, why: g.why }] }); };
      document.getElementById('iosol').onclick = () => { document.getElementById('ioextra').innerHTML = '<div class="call"><p>Réponse : <code>' + esc(x.answer) + '</code> — « + » remplace un seul niveau (le nom du bassin).</p></div>'; };
      return;
    }
    extra.innerHTML = '<div id="mqhost"></div>';
    mqttPanel(document.getElementById('mqhost'), br, { client: 'supervision' });
    document.getElementById('iocheck').onclick = () => result(X.gradeRetain(br));
    document.getElementById('iosol').onclick = () => { document.getElementById('ioextra').innerHTML = '<div class="call"><p>1. Identifiant <b>supervision</b> → Connecter. Topic <code>aquarium/bassin1/consigne</code>, message <code>26</code>, QoS 1, retain coché → Publier.<br>2. Identifiant <b>chauffage</b> → Connecter, s’abonner à <code>aquarium/bassin1/consigne</code> : le message retenu arrive aussitôt.</p></div>'; };
  }

  /* ======================= Modbus ======================= */
  function modbusPanel(host, b, opts) {
    opts = opts || {};
    const regs = (s) => '<table class="lb-fw" style="width:100%"><tr><th>Registre</th><th>Adresse</th><th>Valeur</th><th>Rôle</th></tr>' + s.hr.map((v, i) => '<tr><td>' + (40001 + i) + '</td><td>' + i + '</td><td class="mono" data-r="' + s.unit + ':' + i + '">' + v + '</td><td><small>' + esc(s.labels[40001 + i] || '') + '</small></td></tr>').filter((r, i) => i < 6).join('') + '</table>';
    host.innerHTML = '<div class="io-mb"><section class="lb-panel"><header>Esclaves sur le bus RS-485</header><div class="body">' + b.slaves.map((s) => '<details' + (opts.open === s.unit ? ' open' : '') + '><summary><b>Adresse ' + s.unit + '</b> — ' + esc(s.name) + '</summary>' + (opts.showRegs === false ? '<p class="muted small">Contenu des registres masqué pendant l’exercice.</p>' : regs(s)) + '</details>').join('') + '</div></section>' +
      '<section class="lb-panel"><header>Maître Modbus : construire et envoyer</header><div class="body"><div class="lb-form">' +
      '<label>Mode</label><select class="lb-in" id="mbmode"><option value="rtu">RTU (RS-485, avec CRC)</option><option value="tcp">TCP (en-tête MBAP, port 502)</option></select>' +
      '<label>Esclave / unité</label><input class="lb-in" id="mbsl" value="1" style="max-width:90px">' +
      '<label>Fonction</label><select class="lb-in" id="mbfn"><option value="3">03 — lire des registres de maintien</option><option value="4">04 — lire des registres d’entrée</option><option value="1">01 — lire des bobines</option><option value="6">06 — écrire un registre</option><option value="16">16 — écrire plusieurs registres</option><option value="5">05 — écrire une bobine</option></select>' +
      '<label>Adresse (0 = 40001)</label><input class="lb-in" id="mbad" value="0" style="max-width:90px">' +
      '<label>Quantité / valeur</label><input class="lb-in" id="mbq" value="1" style="max-width:140px" placeholder="1, ou 250, ou 1 2 3">' +
      '</div><p style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="lb-btn" id="mbbuild">Construire la trame</button></p>' +
      '<label class="small" for="mbhex">Trame (octets en hexadécimal) — tu peux aussi l’écrire à la main</label><input class="lb-in mono" id="mbhex" style="width:100%" placeholder="03 03 00 01 00 01 D4 28">' +
      '<p style="margin-top:8px"><button type="button" class="lb-btn pri" id="mbsend">' + ico('sync', 'sm') + 'Envoyer sur le bus</button></p><div id="mbres"></div></div></section></div>';
    const $ = (s) => host.querySelector(s);
    $('#mbbuild').onclick = () => {
      const fn = +$('#mbfn').value, q = $('#mbq').value.trim();
      try {
        const fr = TC.buildModbus({ mode: $('#mbmode').value, slave: +$('#mbsl').value, fn, addr: +$('#mbad').value, qty: +q || 1, val: +q || 0, vals: q, tid: 1 });
        $('#mbhex').value = MB.hex(fr.bytes);
        $('#mbres').innerHTML = '<p class="lb-note">' + ($('#mbmode').value === 'rtu' ? 'CRC-16 calculé sur les ' + (fr.bytes.length - 2) + ' premiers octets, ajouté poids faible en premier : <b>' + MB.hex([fr.crc.lo, fr.crc.hi]) + '</b>.' : 'En-tête MBAP : transaction 00 01, protocole 00 00, longueur ' + (fr.bytes.length - 6) + ', unité ' + $('#mbsl').value + '. Pas de CRC en TCP (TCP contrôle déjà l’intégrité).') + '</p>';
      } catch (e) { $('#mbres').innerHTML = '<p class="lb-status ko">' + esc(e.message) + '</p>'; }
    };
    $('#mbsend').onclick = () => {
      const o = b.send($('#mbhex').value, $('#mbmode').value);
      let h = '<div class="io-mbx"><div><span class="muted small">Requête</span><code>' + esc(o.req ? MB.hex(o.req) : $('#mbhex').value) + '</code></div><div><span class="muted small">Réponse</span><code>' + esc(o.resp ? MB.hex(o.resp) : '(aucune)') + '</code></div></div>';
      if (o.read && !o.exc) h += '<p>' + esc(o.slave) + ' renvoie ' + o.read.vals.length + ' valeur(s) à partir de l’adresse ' + o.read.a + ' : <b>' + o.read.vals.join(', ') + '</b></p>';
      if (o.write) h += '<p>' + esc(o.slave) + ' a écrit ' + o.write.vals.join(', ') + ' à l’adresse ' + o.write.a + ' (registre ' + (40001 + o.write.a) + ').</p>';
      if (o.notes.length) h += '<p class="lb-status ' + (o.ok ? '' : 'ko') + '">' + o.notes.map(esc).join('<br>') + '</p>';
      $('#mbres').innerHTML = h;
      host.querySelectorAll('[data-r]').forEach((td) => { const [u, i] = td.getAttribute('data-r').split(':').map(Number); td.textContent = b.slave(u).hr[i]; });
      if (opts.onSend) opts.onSend(o);
    };
  }
  function modbusPage() {
    bus = bus || X.newBus('aquarium');
    let h = L.head('Bus Modbus', [['IoT', '#labo/iot']]) + tabs('modbus');
    h += '<p class="lead" style="margin-top:0">Trois esclaves virtuels de l’aquarium sont branchés sur le bus. Construis une trame (RTU ou TCP), envoie-la et lis la réponse : registres, exceptions, CRC, comme sur une vraie installation.</p><div id="mbhost"></div>';
    API.setView(h, 'Bus Modbus');
    modbusPanel(document.getElementById('mbhost'), bus, { open: 1 });
  }
  function modbusExercise(x, result) {
    const b = X.newBus(x.slaves);
    const host = document.getElementById('iowb');
    host.innerHTML = '<div id="mbhost"></div>' + (x.value ? '<section class="lb-panel" style="margin-top:12px"><header>Ta réponse</header><div class="body"><label>' + esc(x.ask) + ' <input class="lb-in" id="mbans" style="max-width:140px"></label></div></section>' : '');
    modbusPanel(document.getElementById('mbhost'), b, { showRegs: false });
    document.getElementById('iocheck').onclick = () => result(X.gradeModbus(x, b, (document.getElementById('mbans') || {}).value));
    document.getElementById('iosol').onclick = () => { const w = x.want; const fr = TC.buildModbus({ mode: w.mode, slave: w.unit, fn: w.fc, addr: w.addr, qty: w.qty || 1, val: 250, tid: 1 }); document.getElementById('ioextra').innerHTML = '<div class="call"><p>Trame attendue : <code>' + MB.hex(fr.bytes) + '</code><br>' + esc(x.hints[x.hints.length - 1]) + '</p></div>'; };
  }
})();

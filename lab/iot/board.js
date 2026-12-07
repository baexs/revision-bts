/* =====================================================================
   Carte virtuelle façon Arduino / ESP32 : temps virtuel, broches, composants
   (LED, bouton, potentiomètre, capteur LM35, débitmètre à impulsions, relais,
   écran LCD I2C 16×2), interruptions, moniteur série, Wi-Fi et client MQTT
   (style PubSubClient) relié au broker simulé. Testable sous Node.
   ===================================================================== */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f(require('./cpp.js'), require('./mqtt.js'));
  else root.IotBoard = f(root.IotCpp, root.IotMqtt);
})(this, function (C, M) {
  'use strict';
  const T = C.T;
  const BOARDS = {
    esp32: { label: 'ESP32 DevKit', vcc: 3.3, adc: 12, led: 2, digital: [0, 2, 4, 5, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33, 34, 35, 36, 39], analog: [32, 33, 34, 35, 36, 39], inputOnly: [34, 35, 36, 39], pwm: true },
    uno: { label: 'Arduino Uno', vcc: 5, adc: 10, led: 13, digital: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19], analog: [14, 15, 16, 17, 18, 19], inputOnly: [], pwmPins: [3, 5, 6, 9, 10, 11], ints: { 2: 0, 3: 1 } },
  };
  const COST = 10;                 // µs « consommées » par instruction (ordre de grandeur d'un microcontrôleur)
  const PIN_NAME = (b, p) => (b === 'uno' && p >= 14 ? 'A' + (p - 14) : (b === 'uno' ? 'D' : 'GPIO') + p);

  class Board {
    /* spec : { board: 'esp32'|'uno', comps: [{type, name, pin, ...}], broker?, inputs?: {name: value}, script?: [{t, name, v} | {t, mqtt:{topic, payload, retain}}] } */
    constructor(spec) {
      spec = spec || {};
      this.kind = BOARDS[spec.board] ? spec.board : 'esp32'; this.B = BOARDS[this.kind];
      this.comps = (spec.comps || []).map((c) => Object.assign({}, c));
      this.broker = spec.broker || new M.Broker();
      this.script = (spec.script || []).slice().sort((a, b) => a.t - b.t);
      this.reset();
      for (const k in (spec.inputs || {})) this.setInput(k, spec.inputs[k]);
    }
    reset() {
      this.now = 0; this.slice = 0; this.gen = null; this.vm = null; this.error = null; this.done = false;
      this.pins = {}; this.isr = {}; this.intOn = true; this.inIsr = false; this.warned = {};
      this.serial = ''; this.serialLog = []; this.serialBegun = false;
      this.writes = []; this.lcd = { rows: 2, cols: 16, buf: ['', ''], cx: 0, cy: 0, light: false, on: false, hist: [] };
      this.wifi = { state: 'off', ssid: '', at: 0 }; this.mq = null; this.rng = 12345; this.si = 0;
      for (const c of this.comps) { c.level = 0; c.nextEdge = null; if (c.type === 'button') c.pressed = !!c.pressed; if (c.type === 'flow') c.lpm = c.lpm || 0; if (c.type === 'lm35') c.temp = c.temp == null ? 22 : c.temp; if (c.type === 'pot') c.pos = c.pos == null ? 0.5 : c.pos; }
      this.mqttSeen = [];
    }
    comp(name) { return this.comps.find((c) => c.name === name) || null; }
    compAt(pin) { return this.comps.find((c) => c.pin === pin) || null; }
    // entrées : bouton appuyé, potentiomètre (0…1), température (°C), débit (L/min)
    setInput(name, v) {
      const c = this.comp(name); if (!c) return;
      if (c.type === 'button') c.pressed = !!v;
      else if (c.type === 'pot') c.pos = Math.max(0, Math.min(1, +v));
      else if (c.type === 'lm35') c.temp = +v;
      else if (c.type === 'flow') { c.lpm = Math.max(0, +v); c.nextEdge = this._flowHz(c) ? this.now + 5e5 / this._flowHz(c) : null; }
    }
    _flowHz(c) { return (c.k || 7.5) * c.lpm; }
    load(code) {
      this.reset();
      try { this.prog = C.compile(code); } catch (e) { this.error = { msg: e.message, line: e.line, compile: true }; return this.error; }
      this.vm = new C.VM(this.prog, this.host()); this.gen = this.vm.start();
      return null;
    }
    /* avance la simulation de ms millisecondes (temps virtuel) */
    run(ms) {
      if (!this.gen || this.error) return;
      this.slice = this.now + ms * 1000;
      try {
        let guard = 0;
        while (this.now < this.slice) {
          const r = this.gen.next(); if (r.done) { this.done = true; break; }
          if (++guard > 5e6) throw new C.RunError('le programme ne rend jamais la main', this.vm.line);
        }
      } catch (e) {
        this.error = { msg: e instanceof C.RunError ? e.message : 'erreur interne : ' + e.message, line: e.line || (this.vm && this.vm.line) };
        if (!(e instanceof C.RunError) && typeof console !== 'undefined') console.error(e);
      }
    }
    get ms() { return this.now / 1000; }
    /* ---------------- évènements en temps virtuel ---------------- */
    _nextEvent() {
      let n = Infinity;
      if (this.si < this.script.length) n = Math.min(n, this.script[this.si].t * 1000);
      for (const c of this.comps) if (c.type === 'flow' && c.nextEdge != null && this.isr[c.pin]) n = Math.min(n, c.nextEdge);
      return n;
    }
    *_events(upTo) {
      if (this.inIsr) return;
      for (let guard = 0; guard < 100000; guard++) {
        let best = null, bt = Infinity;
        if (this.si < this.script.length && this.script[this.si].t * 1000 <= upTo) { bt = this.script[this.si].t * 1000; best = 's'; }
        for (const c of this.comps) if (c.type === 'flow' && c.nextEdge != null && c.nextEdge <= upTo && c.nextEdge < bt) { bt = c.nextEdge; best = c; }
        if (!best) return;
        if (best === 's') {
          const e = this.script[this.si++];
          if (e.mqtt) { this._ensurePeer(); this.broker.t = e.t; this.broker.publish('superviseur', e.mqtt.topic, e.mqtt.payload, e.mqtt.qos || 0, !!e.mqtt.retain); }
          else this.setInput(e.name, e.v);
          continue;
        }
        // front du débitmètre
        const c = best, old = c.level; c.level = old ? 0 : 1; const hz = this._flowHz(c);
        c.nextEdge = hz ? c.nextEdge + 5e5 / hz : null;
        const h = this.isr[c.pin];
        if (h && this.intOn && (h.mode === 'CHANGE' || (h.mode === 'RISING' && c.level === 1) || (h.mode === 'FALLING' && c.level === 0))) {
          const save = this.now; this.now = bt; this.inIsr = true;
          try { yield* this.vm.callUser(h.fn, [], h.line); } finally { this.inIsr = false; this.now = Math.max(save, this.now); }
        }
      }
    }
    _ensurePeer() { if (!this.broker.clients.superviseur) this.broker.connect('superviseur'); }
    *_sleep(us) {
      const target = this.now + us;
      while (this.now < target) {
        if (this.now >= this.slice) { yield 'slice'; continue; }
        this.now = Math.min(target, this._nextEvent(), this.slice);
        yield* this._events(this.now);
      }
    }
    _warn(key, msg) { if (this.warned[key]) return; this.warned[key] = 1; this._serialOut('[simulateur] ' + msg + '\n', true); }
    _serialOut(s, sys) {
      if (!sys && !this.serialBegun) this._warn('ser', 'Serial.begin(115200) n’a pas été appelé dans setup() : le moniteur série ne recevrait rien sur une vraie carte.');
      this.serial += s; if (this.serial.length > 40000) this.serial = this.serial.slice(-30000);
      const parts = s.split('\n');
      if (!this.serialLog.length || this.serialLog[this.serialLog.length - 1].end) this.serialLog.push({ t: this.ms, text: '', end: false, sys: !!sys });
      for (let i = 0; i < parts.length; i++) {
        const cur = this.serialLog[this.serialLog.length - 1];
        if (!cur.text && parts[i]) cur.t = this.ms;            // l'heure d'une ligne = l'heure de son premier caractère
        cur.text += parts[i].replace(/\r/g, '');
        if (i < parts.length - 1) { cur.end = true; this.serialLog.push({ t: this.ms, text: '', end: false, sys: !!sys }); }
      }
      if (this.serialLog.length > 3000) this.serialLog.splice(0, 1000);
    }
    serialLines() { return this.serialLog.filter((l) => l.end || l.text).filter((l) => !l.sys); }
    _pin(p, line) {
      p = Math.trunc(p);
      if (this.B.digital.indexOf(p) < 0) throw new C.RunError(PIN_NAME(this.kind, p) + ' n’existe pas sur la carte ' + this.B.label, line);
      return this.pins[p] || (this.pins[p] = { mode: null, out: 0, pwm: null });
    }
    level(p) {
      const c = this.compAt(p), st = this.pins[p] || {};
      if (st.mode === 'OUTPUT') return st.out;
      if (c && c.type === 'button') {
        if (c.wire === 'vcc') return c.pressed ? 1 : 0;
        if (st.mode !== 'INPUT_PULLUP') { this._warn('float' + p, PIN_NAME(this.kind, p) + ' : le bouton est relié à la masse, sans résistance de rappel l’entrée est « en l’air ». Utilise pinMode(' + p + ', INPUT_PULLUP).'); return (Math.floor(this.now / 37000) % 2); }
        return c.pressed ? 0 : 1;
      }
      if (c && c.type === 'flow') return c.level;
      if (st.mode === 'INPUT_PULLUP') return 1;
      return 0;
    }
    volts(p) {
      const c = this.compAt(p);
      if (!c) return 0;
      if (c.type === 'pot') return c.pos * this.B.vcc;
      if (c.type === 'lm35') return Math.max(0, c.temp) * 0.01;
      return 0;
    }
    /* ---------------- ce que voit le programme ---------------- */
    host() {
      const b = this, B = this.B;
      const K = {
        HIGH: [1, T.int], LOW: [0, T.int], INPUT: [0, T.int], OUTPUT: [1, T.int], INPUT_PULLUP: [2, T.int], INPUT_PULLDOWN: [3, T.int],
        RISING: [3, T.int], FALLING: [2, T.int], CHANGE: [1, T.int], LED_BUILTIN: [B.led, T.int], DEC: [10, T.int], HEX: [16, T.int], BIN: [2, T.int], OCT: [8, T.int],
        PI: [Math.PI, T.double], WL_CONNECTED: [3, T.int], WL_DISCONNECTED: [6, T.int], WL_IDLE_STATUS: [0, T.int], NOT_AN_INTERRUPT: [-1, T.int],
      };
      if (this.kind === 'uno') for (let i = 0; i < 6; i++) K['A' + i] = [14 + i, T.int];
      const MODES = { 0: 'INPUT', 1: 'OUTPUT', 2: 'INPUT_PULLUP', 3: 'INPUT_PULLDOWN' }, IMODE = { 1: 'CHANGE', 2: 'FALLING', 3: 'RISING' };
      const n = (a, i) => Number(a[i] ? a[i].v : 0);
      const FNS = new Set(['pinMode', 'digitalWrite', 'digitalRead', 'analogRead', 'analogWrite', 'delay', 'delayMicroseconds', 'millis', 'micros', 'map', 'constrain', 'min', 'max', 'abs', 'pow', 'sqrt', 'round', 'floor', 'ceil', 'sin', 'cos', 'tan', 'fabs', 'fmod', 'log', 'log10', 'exp', 'random', 'randomSeed',
        'attachInterrupt', 'detachInterrupt', 'digitalPinToInterrupt', 'interrupts', 'noInterrupts', 'sprintf', 'snprintf', 'dtostrf', 'tone', 'noTone', 'yield', 'isnan', 'atoi', 'atof', 'strcmp', 'strlen', 'bitRead', 'bitSet', 'bitClear', 'lowByte', 'highByte', 'analogReadResolution', 'IRAM_ATTR']);
      const TYPES = { millis: T['unsigned long'], micros: T['unsigned long'], analogRead: T.int, digitalRead: T.int, map: T.long, random: T.long, sqrt: T.double, pow: T.double, sin: T.double, cos: T.double, tan: T.double, fabs: T.double, fmod: T.double, log: T.double, log10: T.double, exp: T.double, floor: T.double, ceil: T.double, atof: T.double, strlen: T.int };
      const MTYPES = { read: T.int, available: T.int, status: T.int, connected: T.bool, connect: T.bool, publish: T.bool, subscribe: T.bool, localIP: T.String, readString: T.String, isConnected: T.bool, toInt: T.int, length: T.int };
      return {
        constants: K, fns: FNS, types: TYPES, mtypes: MTYPES,
        *cost(vm, line) { b.now += COST; if (!b.inIsr) yield* b._events(b.now); if (b.now >= b.slice) yield 'slice'; },
        newObject(cls, name, args, vm, line) {
          if (cls === 'LiquidCrystal_I2C' || cls === 'LiquidCrystal') { if (!b.comps.some((c) => c.type === 'lcd')) b._warn('lcd', 'aucun écran LCD n’est branché sur cette carte'); const cols = +(args[1] || 16), rows = +(args[2] || 2); b.lcd.cols = cols; b.lcd.rows = rows; b.lcd.buf = Array(rows).fill(''); return { cls: 'lcd' }; }
          if (cls === 'WiFiClient') return { cls: 'wificlient' };
          if (cls === 'PubSubClient') return { cls: 'mqtt' };
          if (cls === 'Servo') return { cls: 'servo', angle: 90 };
          throw new C.RunError('classe ' + cls + ' non simulée', line);
        },
        call(name, a, vm, line, env) {
          switch (name) {
            case 'pinMode': { const p = b._pin(n(a, 0), line); const m = MODES[n(a, 1)]; if (!m) throw new C.RunError('mode de broche inconnu', line); if (m === 'OUTPUT' && B.inputOnly.indexOf(n(a, 0)) >= 0) throw new C.RunError('GPIO' + n(a, 0) + ' est en entrée seulement sur l’ESP32 : impossible de la mettre en OUTPUT', line); p.mode = m; return undefined; }
            case 'digitalWrite': {
              const pin = n(a, 0), p = b._pin(pin, line), v = n(a, 1) ? 1 : 0;
              if (p.mode !== 'OUTPUT') b._warn('dw' + pin, PIN_NAME(b.kind, pin) + ' : digitalWrite() sans pinMode(' + pin + ', OUTPUT) dans setup().');
              if (p.out !== v || p.pwm != null) { p.out = v; p.pwm = null; b.writes.push({ t: b.ms, pin, v }); if (b.writes.length > 20000) b.writes.splice(0, 5000); }
              return undefined;
            }
            case 'digitalRead': { const pin = n(a, 0); b._pin(pin, line); return b.level(pin); }
            case 'analogRead': {
              const pin = n(a, 0); b._pin(pin, line);
              if (B.analog.indexOf(pin) < 0) throw new C.RunError(PIN_NAME(b.kind, pin) + ' n’est pas une entrée analogique (CAN) ' + (b.kind === 'esp32' ? '— sur l’ESP32 utilise GPIO 32 à 39' : '— utilise A0 à A5'), line);
              const max = 2 ** B.adc - 1; return Math.max(0, Math.min(max, Math.round(b.volts(pin) / B.vcc * max)));
            }
            case 'analogWrite': { const pin = n(a, 0), p = b._pin(pin, line), v = Math.max(0, Math.min(255, Math.round(n(a, 1)))); if (B.pwmPins && B.pwmPins.indexOf(pin) < 0) throw new C.RunError('D' + pin + ' ne gère pas la PWM sur l’Uno (broches ~3, 5, 6, 9, 10, 11)', line); if (p.mode !== 'OUTPUT') b._warn('aw' + pin, PIN_NAME(b.kind, pin) + ' : analogWrite() sans pinMode(' + pin + ', OUTPUT).'); p.pwm = v; p.out = v > 127 ? 1 : 0; b.writes.push({ t: b.ms, pin, v, pwm: true }); return undefined; }
            case 'delay': if (b.inIsr) { b._warn('isrdelay', 'delay() dans une interruption est ignoré : une routine d’interruption doit être très courte.'); return undefined; } return b._sleep(Math.max(0, n(a, 0)) * 1000);
            case 'delayMicroseconds': return b.inIsr ? undefined : b._sleep(Math.max(0, n(a, 0)));
            case 'millis': return Math.floor(b.now / 1000) >>> 0;
            case 'micros': return Math.floor(b.now) >>> 0;
            case 'map': { const [x, i0, i1, o0, o1] = [0, 1, 2, 3, 4].map((k) => n(a, k)); if (i1 === i0) throw new C.RunError('map() : la plage d’entrée est vide', line); return Math.trunc((x - i0) * (o1 - o0) / (i1 - i0)) + o0; }
            case 'constrain': return Math.min(Math.max(n(a, 0), n(a, 1)), n(a, 2));
            case 'min': return Math.min(n(a, 0), n(a, 1)); case 'max': return Math.max(n(a, 0), n(a, 1));
            case 'abs': case 'fabs': return Math.abs(n(a, 0)); case 'pow': return Math.pow(n(a, 0), n(a, 1)); case 'sqrt': return Math.sqrt(n(a, 0));
            case 'round': return Math.round(n(a, 0)); case 'floor': return Math.floor(n(a, 0)); case 'ceil': return Math.ceil(n(a, 0));
            case 'sin': return Math.sin(n(a, 0)); case 'cos': return Math.cos(n(a, 0)); case 'tan': return Math.tan(n(a, 0));
            case 'fmod': return n(a, 0) % n(a, 1); case 'log': return Math.log(n(a, 0)); case 'log10': return Math.log10(n(a, 0)); case 'exp': return Math.exp(n(a, 0));
            case 'isnan': return isNaN(n(a, 0)) ? 1 : 0;
            case 'random': { b.rng = (b.rng * 1103515245 + 12345) & 0x7fffffff; const lo = a.length > 1 ? n(a, 0) : 0, hi = a.length > 1 ? n(a, 1) : n(a, 0); return hi > lo ? lo + (b.rng % (hi - lo)) : lo; }
            case 'randomSeed': b.rng = n(a, 0) & 0x7fffffff; return undefined;
            case 'digitalPinToInterrupt': { const p = n(a, 0); if (b.kind === 'uno') return B.ints[p] != null ? B.ints[p] : -1; return p; }
            case 'attachInterrupt': {
              let pin = n(a, 0); if (b.kind === 'uno') { const back = Object.keys(B.ints).find((k) => B.ints[k] === pin); if (back == null) throw new C.RunError('numéro d’interruption invalide : sur l’Uno, seules D2 (0) et D3 (1) en ont une. Utilise digitalPinToInterrupt(2).', line); pin = +back; }
              const fn = a[1] && a[1].v && a[1].v.fn; if (!fn) throw new C.RunError('attachInterrupt() : le 2e paramètre doit être le nom d’une fonction', line);
              const mode = IMODE[n(a, 2)]; if (!mode) throw new C.RunError('mode d’interruption inconnu (RISING, FALLING ou CHANGE)', line);
              const f = vm.prog.funcs[fn]; if (f.params.length) throw new C.RunError('une fonction d’interruption ne prend pas de paramètre', line);
              b.isr[pin] = { fn, mode, line }; const c = b.compAt(pin); if (c && c.type === 'flow' && c.nextEdge == null && b._flowHz(c)) c.nextEdge = b.now + 5e5 / b._flowHz(c);
              return undefined;
            }
            case 'detachInterrupt': delete b.isr[b.kind === 'uno' ? +Object.keys(B.ints).find((k) => B.ints[k] === n(a, 0)) : n(a, 0)]; return undefined;
            case 'interrupts': b.intOn = true; return undefined; case 'noInterrupts': b.intOn = false; return undefined;
            case 'yield': case 'tone': case 'noTone': case 'analogReadResolution': return undefined;
            case 'sprintf': case 'snprintf': { const k = name === 'sprintf' ? 1 : 2; const s = C.format(a[k] && a[k].v, a.slice(k + 1)); setVar(a[0], env, s, line); return s.length; }
            case 'dtostrf': { const s = Number(n(a, 0)).toFixed(n(a, 2)).padStart(n(a, 1)); setVar(a[3], env, s, line); return s; }
            case 'atoi': return parseInt(a[0].v, 10) || 0; case 'atof': return parseFloat(a[0].v) || 0;
            case 'strlen': return String(a[0].v).length; case 'strcmp': { const x = String(a[0].v), y = String(a[1].v); return x < y ? -1 : x > y ? 1 : 0; }
            case 'bitRead': return (n(a, 0) >> n(a, 1)) & 1; case 'lowByte': return n(a, 0) & 255; case 'highByte': return (n(a, 0) >> 8) & 255;
          }
          return undefined;
        },
        method(obj, name, a, vm, line) {
          const who = obj.builtin || obj.cls;
          const s = (i) => (a[i] ? (typeof a[i].v === 'string' ? a[i].v : C.fmtNum(a[i].v, a[i].t, a[i + 1] && a[i].t && a[i].t.k === 'float' ? a[i + 1].v : null)) : '');
          const fmt = (x, base) => { if (typeof x.v === 'string') return x.v; if (base != null && x.t && x.t.k !== 'float') return Math.trunc(x.v).toString(base).toUpperCase(); return C.fmtNum(x.v, x.t, base); };
          if (who === 'Serial') {
            switch (name) {
              case 'begin': b.serialBegun = true; return undefined;
              case 'print': b._serialOut(a.length ? fmt(a[0], a[1] && a[1].v) : ''); return undefined;
              case 'println': b._serialOut((a.length ? fmt(a[0], a[1] && a[1].v) : '') + '\n'); return undefined;
              case 'printf': b._serialOut(C.format(a[0].v, a.slice(1))); return undefined;
              case 'write': b._serialOut(typeof a[0].v === 'string' ? a[0].v : String.fromCharCode(a[0].v)); return undefined;
              case 'available': return 0; case 'read': return -1; case 'readString': return ''; case 'flush': return undefined;
            }
          }
          if (who === 'WiFi') {
            switch (name) {
              case 'begin': b.wifi = { state: 'connecting', ssid: s(0), at: b.now + 800000 }; return undefined;
              case 'status': if (b.wifi.state === 'connecting' && b.now >= b.wifi.at) b.wifi.state = 'up'; return b.wifi.state === 'up' ? 3 : 6;
              case 'isConnected': if (b.wifi.state === 'connecting' && b.now >= b.wifi.at) b.wifi.state = 'up'; return b.wifi.state === 'up' ? 1 : 0;
              case 'localIP': return b.wifi.state === 'up' ? '192.168.1.42' : '0.0.0.0';
              case 'mode': case 'disconnect': case 'setSleep': return undefined;
            }
          }
          if (who === 'lcd') {
            const L = b.lcd;
            const put = (txt) => { const row = (L.buf[L.cy] || '').padEnd(L.cols); const nr = (row.slice(0, L.cx) + txt + row.slice(L.cx + txt.length)).slice(0, L.cols); L.buf[L.cy] = nr.replace(/\s+$/, ''); L.cx = Math.min(L.cols, L.cx + txt.length); L.hist.push({ t: b.ms, buf: L.buf.slice() }); if (L.hist.length > 500) L.hist.shift(); };
            switch (name) {
              case 'init': case 'begin': L.on = true; L.buf = Array(L.rows).fill(''); L.cx = L.cy = 0; return undefined;
              case 'backlight': L.light = true; return undefined; case 'noBacklight': L.light = false; return undefined;
              case 'clear': L.buf = Array(L.rows).fill(''); L.cx = L.cy = 0; L.hist.push({ t: b.ms, buf: L.buf.slice() }); return b.inIsr ? undefined : b._sleep(2000);
              case 'home': L.cx = L.cy = 0; return undefined;
              case 'setCursor': { const c = n(a, 0), r = n(a, 1); if (r < 0 || r >= L.rows || c < 0 || c >= L.cols) b._warn('lcdpos', 'setCursor(' + c + ', ' + r + ') : hors de l’écran ' + L.cols + '×' + L.rows + ' (colonne puis ligne, à partir de 0).'); L.cx = Math.max(0, Math.min(L.cols - 1, c)); L.cy = Math.max(0, Math.min(L.rows - 1, r)); return undefined; }
              case 'print': if (!L.on) b._warn('lcdinit', 'lcd.print() avant lcd.init() : l’écran n’est pas initialisé.'); put(fmt(a[0], a[1] && a[1].v)); return undefined;
            }
          }
          if (who === 'servo') { if (name === 'attach') return undefined; if (name === 'write') { obj.angle = n(a, 0); return undefined; } if (name === 'read') return obj.angle; }
          if (who === 'mqtt') {
            const m = b.mq || (b.mq = { host: '', port: 1883, cb: null, id: null, up: false });
            switch (name) {
              case 'setServer': m.host = s(0); m.port = n(a, 1) || 1883; return undefined;
              case 'setCallback': if (!(a[0] && a[0].v && a[0].v.fn)) throw new C.RunError('setCallback() attend le nom de ta fonction de réception', line); m.cb = a[0].v.fn; return undefined;
              case 'connect': {
                if (b.wifi.state === 'connecting' && b.now >= b.wifi.at) b.wifi.state = 'up';
                if (b.wifi.state !== 'up') { b._warn('mqnw', 'client.connect() : le Wi-Fi n’est pas connecté (attends WiFi.status() == WL_CONNECTED).'); return 0; }
                if (!m.host) { b._warn('mqns', 'client.connect() : setServer() n’a pas été appelé.'); return 0; }
                m.id = s(0) || 'esp32'; b.broker.t = b.ms; b.broker.connect(m.id); m.up = true; return 1;
              }
              case 'connected': return m.up ? 1 : 0;
              case 'publish': {
                if (!m.up) { b._warn('mqpub', 'publish() alors que le client MQTT n’est pas connecté.'); return 0; }
                b.broker.t = b.ms; const r = b.broker.publish(m.id, s(0), s(1), 0, !!(a[2] && a[2].v));
                if (!r.ok) throw new C.RunError('publish() refusé : ' + r.error, line);
                b.mqttSeen.push({ t: b.ms, topic: s(0), payload: s(1), retain: !!(a[2] && a[2].v) }); return 1;
              }
              case 'subscribe': { if (!m.up) return 0; b.broker.t = b.ms; const r = b.broker.subscribe(m.id, s(0), n(a, 1)); if (!r.ok) throw new C.RunError('subscribe() refusé : ' + r.error, line); return 1; }
              case 'unsubscribe': b.broker.unsubscribe(m.id, s(0)); return 1;
              case 'loop': return (function* () {
                if (!m.up) return 0;
                const msgs = b.broker.take(m.id);
                for (const x of msgs) {
                  if (!m.cb) { b._warn('mqcb', 'message reçu mais aucune fonction de rappel (client.setCallback)'); break; }
                  const bytes = Array.from(x.payload).map((ch) => ch.charCodeAt(0) & 255);
                  yield* vm.callUser(m.cb, [{ v: x.topic }, { v: bytes, slot: { t: T.byte, v: bytes, arr: true } }, { v: bytes.length }], line);
                }
                return 1;
              })();
              case 'state': return m.up ? 0 : -1;
            }
          }
          if (who === 'wificlient') return 0;
          throw new C.RunError('méthode inconnue : ' + (obj.builtin || obj.cls) + '.' + name + '()', line);
        },
      };
      function setVar(arg, env, s, line) {
        if (!arg || !arg.node || arg.node.k !== 'id') throw new C.RunError('le premier paramètre doit être une variable texte (char buf[…])', line);
        const slot = env.find(arg.node.name); if (!slot) throw new C.RunError('« ' + arg.node.name + ' » n’est pas déclaré', line);
        slot.v = slot.char ? s.slice(0, slot.char - 1) : s;
      }
    }
    /* état des broches pour l'affichage et la correction */
    pinState(p) { const st = this.pins[p] || { out: 0, pwm: null }; return { on: st.pwm != null ? st.pwm > 0 : !!st.out, pwm: st.pwm, level: this.level(p) }; }
    stateAt(pin, ms) { let v = 0; for (const w of this.writes) { if (w.t > ms) break; if (w.pin === pin) v = w.pwm ? (w.v > 0 ? 1 : 0) : w.v; } return v; }
  }
  return { Board, BOARDS, PIN_NAME, COST };
});

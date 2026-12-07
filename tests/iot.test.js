// Simulateur IoT : interpréteur C++ Arduino, carte virtuelle, broker MQTT, esclaves Modbus, exercices
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../lab/iot/cpp.js');
const { Board } = require('../lab/iot/board.js');
const MQ = require('../lab/iot/mqtt.js');
const MB = require('../lab/iot/modbus.js');
const X = require('../lab/iot/iotex.js');
const TC = require('../lab/tools.js');

function run(code, spec, ms) { const b = new Board(spec || {}); const e = b.load(code); if (!e) b.run(ms || 100); return b; }
const out = (setup) => run('void setup() { Serial.begin(115200); ' + setup + ' }\nvoid loop() { delay(1000); }').serial;

test('C++ : types entiers, division entière, débordements, float', () => {
  assert.equal(out('int a = 7; Serial.println(a / 2); Serial.println(a % 3); Serial.println(-7 / 2);'), '3\n1\n-3\n');
  assert.equal(out('float f = 7 / 2; Serial.println(f); float g = 7 / 2.0; Serial.println(g, 3);'), '3.00\n3.500\n');
  assert.equal(out('byte b = 250; b += 10; Serial.println(b); int8_t c = 127; c++; Serial.println(c); unsigned int u = 0; u--; Serial.println(u);'), '4\n-128\n4294967295\n');
  assert.equal(out('int x = (int)3.9; Serial.println(x); Serial.println((float)7 / 2);'), '3\n3.50\n');
  assert.equal(out('long big = 2147483647; big = big + 1; Serial.println(big);'), '-2147483648\n');
});
test('C++ : contrôle, fonctions, tableaux, static, switch, String', () => {
  const code = `int carre(int x) { return x * x; }
int compteur() { static int n = 0; n++; return n; }
void setup() { Serial.begin(9600);
  int t[5] = {3, 1, 4, 1, 5}; int s = 0; for (int i = 0; i < 5; i++) { if (t[i] == 1) continue; s += t[i]; } Serial.println(s);
  int k = 0; while (true) { k++; if (k >= 4) break; } Serial.println(k);
  do { k--; } while (k > 0); Serial.println(k);
  Serial.println(carre(12)); compteur(); compteur(); Serial.println(compteur());
  switch (2) { case 1: Serial.println("un"); break; case 2: Serial.println("deux"); case 3: Serial.println("trois"); break; default: Serial.println("autre"); }
  String m = "T=" + String(21.456, 1) + " C"; Serial.println(m); Serial.println(m.length()); Serial.println(m.substring(2, 6));
  String r = ""; char c = 'O'; r += c; r += 'K'; Serial.println(r); Serial.println(r == "OK"); Serial.println(String(255, HEX));
  char buf[16]; sprintf(buf, "%03d|%.1f", 7, 2.26); Serial.println(buf);
  Serial.println(true && !false); Serial.println(5 > 3 ? "oui" : "non"); Serial.println(1 << 4); Serial.println(0xF0 >> 4); }
void loop() { delay(10); }`;
  assert.equal(run(code).serial, '12\n4\n0\n144\n3\ndeux\ntrois\nT=21.5 C\n8\n21.5\nOK\n1\nFF\n007|2.3\n1\noui\n16\n15\n');
});
test('C++ : erreurs claires avec numéro de ligne', () => {
  const err = (code) => { const b = new Board(); return b.load(code) || (b.run(100), b.error); };
  assert.match(err('void setup() {\n  int x = 3\n}\nvoid loop() {}').msg, /« ; » attendu/);
  assert.equal(err('void setup() {}\nvoid loop() { y = 2; }').line, 2);
  assert.match(err('void setup() {}\nvoid loop() { y = 2; }').msg, /n’est pas déclaré/);
  assert.match(err('void loop() {}').msg, /void setup/);
  assert.match(err('void setup() { int t[3]; t[3] = 1; }\nvoid loop(){}').msg, /hors du tableau/);
  assert.match(err('void setup() { int a = 0; int b = 1 / a; }\nvoid loop(){}').msg, /division entière par zéro/);
  assert.match(err('void setup() { analogRead(4); }\nvoid loop(){}').msg, /entrée analogique/);
  assert.match(err('void setup() { pinMode(34, OUTPUT); }\nvoid loop(){}').msg, /entrée seulement/);
  assert.match(err('void setup() { digitalWrit(2, HIGH); }\nvoid loop(){}').msg, /fonction inconnue/);
  assert.match(err('const int L = 2;\nvoid setup() { L = 3; }\nvoid loop(){}').msg, /const/);
  assert.match(err('#define CARRE(x) x*x\nvoid setup(){}\nvoid loop(){}').msg, /macros avec paramètres/);
});
test('Carte : temps virtuel exact (delay, millis), boucle vide sans blocage', () => {
  const b = run('void setup() { pinMode(2, OUTPUT); }\nvoid loop() { digitalWrite(2, HIGH); delay(250); digitalWrite(2, LOW); delay(750); }', {}, 3100);
  assert.deepEqual(b.writes.map((w) => Math.round(w.t)), [0, 250, 1000, 1250, 2000, 2250, 3000]);
  const v = run('void setup() {}\nvoid loop() {}', {}, 1000); assert.equal(v.error, null); assert.ok(v.ms >= 1000);
  const m = run('unsigned long t0; void setup() { Serial.begin(9600); t0 = millis(); delay(1234); Serial.println(millis() - t0); }\nvoid loop() { delay(100); }', {}, 2000);
  assert.equal(m.serial, '1234\n');
});
test('Carte : entrées (bouton INPUT_PULLUP, potentiomètre, LM35) et sorties PWM', () => {
  const b = run('void setup() { Serial.begin(9600); pinMode(4, INPUT_PULLUP); Serial.println(digitalRead(4)); }\nvoid loop() { delay(100); }', { comps: [{ type: 'button', name: 'BP', pin: 4 }] });
  assert.equal(b.serial, '1\n');
  const p = run('void setup() { Serial.begin(9600); Serial.println(analogRead(34)); Serial.println(analogRead(35)); }\nvoid loop() { delay(100); }', { comps: [{ type: 'pot', name: 'P', pin: 34, pos: 0.25 }, { type: 'lm35', name: 'T', pin: 35, temp: 25 }] });
  assert.equal(p.serial, Math.round(0.25 * 4095) + '\n' + Math.round(0.25 / 3.3 * 4095) + '\n');
  const w = run('void setup() { pinMode(2, OUTPUT); analogWrite(2, 300); }\nvoid loop() { delay(100); }');
  assert.equal(w.pinState(2).pwm, 255);
  const f = run('void setup() { Serial.begin(9600); pinMode(4, INPUT); }\nvoid loop() { digitalRead(4); delay(100); }', { comps: [{ type: 'button', name: 'BP', pin: 4 }] }, 300);
  assert.match(f.serial, /INPUT_PULLUP/);                    // avertissement : entrée en l'air
});
test('Carte : interruptions (débitmètre) au bon rythme', () => {
  const code = 'volatile unsigned long n = 0;\nvoid IRAM_ATTR isr() { n++; }\nvoid setup() { Serial.begin(9600); attachInterrupt(digitalPinToInterrupt(27), isr, RISING); }\nvoid loop() { delay(1000); Serial.println(n); n = 0; }';
  const b = run(code, { comps: [{ type: 'flow', name: 'F', pin: 27, lpm: 8 }] }, 3050);
  assert.deepEqual(b.serialLines().map((l) => +l.text), [60, 60, 60]);   // 7,5 × 8 = 60 Hz
  const u = new Board({ board: 'uno' }); u.load('void isr(){}\nvoid setup() { attachInterrupt(5, isr, RISING); }\nvoid loop(){}'); u.run(10);
  assert.match(u.error.msg, /D2 \(0\) et D3 \(1\)/);
});
test('MQTT : jokers, validation, QoS et paquets, retain', () => {
  assert.ok(MQ.match('aquarium/+/temp', 'aquarium/bassin1/temp'));
  assert.ok(!MQ.match('aquarium/+/temp', 'aquarium/bassin1/niveau/temp'));
  assert.ok(MQ.match('aquarium/#', 'aquarium/a/b/c')); assert.ok(MQ.match('aquarium/#', 'aquarium'));
  assert.ok(!MQ.match('#', '$SYS/broker/uptime'));
  assert.match(MQ.validFilter('a/#/b'), /à la fin/); assert.match(MQ.validFilter('a/b+'), /niveau entier/);
  assert.match(MQ.validTopic('a/+/b'), /joker/);
  const br = new MQ.Broker(); br.connect('A'); br.connect('B');
  br.subscribe('B', 'maison/+/temp', 1);
  br.publish('A', 'maison/salon/temp', '21', 2, false);
  const types = br.log.map((l) => l.type);
  assert.deepEqual(types.slice(-6), ['PUBLISH', 'PUBREC', 'PUBREL', 'PUBCOMP', 'PUBLISH', 'PUBACK']);   // QoS 2 côté éditeur, QoS 1 (min) côté abonné
  assert.equal(br.take('B')[0].qos, 1);
  br.publish('A', 'maison/salon/consigne', '20', 0, true);
  br.connect('C'); const r = br.subscribe('C', 'maison/#', 0);
  assert.equal(r.retained.length, 1); assert.equal(r.retained[0].payload, '20');
  br.publish('A', 'maison/salon/consigne', '', 0, true);            // message vide retenu = effacement
  assert.equal(br.retained['maison/salon/consigne'], undefined);
});
test('Carte + MQTT : publication et abonnement depuis le programme', () => {
  const br = new MQ.Broker(); br.connect('dash'); br.subscribe('dash', 'test/#', 0);
  const code = `WiFiClient w; PubSubClient client(w);
void cb(char* topic, byte* payload, unsigned int length) { String s = ""; for (unsigned int i = 0; i < length; i++) s += (char)payload[i]; Serial.println(s); }
void setup() { Serial.begin(9600); WiFi.begin("x", "y"); while (WiFi.status() != WL_CONNECTED) delay(100);
  client.setServer("10.0.0.1", 1883); client.setCallback(cb); client.connect("esp"); client.subscribe("cmd"); client.publish("test/a", "42"); }
void loop() { client.loop(); delay(10); }`;
  const b = run(code, { broker: br, script: [{ t: 2000, mqtt: { topic: 'cmd', payload: 'ON' } }] }, 2500);
  assert.equal(b.error, null);
  assert.equal(br.take('dash')[0].payload, '42');
  assert.equal(b.serial, 'ON\n');
});
test('Modbus : esclaves RTU et TCP, CRC, exceptions, esclave absent', () => {
  const bus = X.newBus('aquarium');
  const rd = TC.buildModbus({ mode: 'rtu', slave: 3, fn: 3, addr: 1, qty: 1 });
  const o = bus.send(rd.bytes, 'rtu');
  assert.deepEqual(o.read.vals, [126]);
  assert.equal(TC.crc16(o.resp.slice(0, -2)).crc, o.resp[o.resp.length - 2] | (o.resp[o.resp.length - 1] << 8));
  assert.equal(bus.send('03 03 00 01 00 01 00 00', 'rtu').resp, null);            // CRC faux : silence
  assert.equal(bus.send(TC.buildModbus({ mode: 'rtu', slave: 9, fn: 3, addr: 0, qty: 1 }).bytes, 'rtu').resp, null);
  assert.equal(bus.send(TC.buildModbus({ mode: 'rtu', slave: 3, fn: 3, addr: 50, qty: 1 }).bytes, 'rtu').exc, 2);
  assert.equal(bus.send(TC.buildModbus({ mode: 'rtu', slave: 3, fn: 7, addr: 0, qty: 1 }).bytes.slice(0, 2).concat([0, 0]).concat(TC.crc16([3, 7, 0, 0]).lo, TC.crc16([3, 7, 0, 0]).hi), 'rtu').exc, 1);
  const w = bus.send(TC.buildModbus({ mode: 'tcp', slave: 1, fn: 16, addr: 2, vals: '7 8', tid: 9 }).bytes, 'tcp');
  assert.deepEqual(bus.slave(1).hr.slice(2, 4), [7, 8]); assert.deepEqual(w.resp.slice(0, 2), [0, 9]);
});
test('au moins 10 exercices IoT, identifiants uniques', () => {
  assert.ok(X.LIST.length >= 10); assert.equal(new Set(X.LIST.map((x) => x.id)).size, X.LIST.length);
});
for (const ex of X.LIST.filter((e) => e.kind === 'code')) {
  test('IoT « ' + ex.title + ' » : le code de départ échoue, la solution réussit', () => {
    assert.equal(X.grade(ex, X.runCode(ex, ex.starter)).ok, false);
    const g = X.grade(ex, X.runCode(ex, ex.solution));
    assert.deepEqual(g.res.filter((r) => !r.ok).map((r) => r.label + ' → ' + r.why), []);
    assert.ok(ex.brief && ex.hints.length);
  });
}
test('IoT MQTT : filtre et message retenu', () => {
  const f = X.LIST.find((e) => e.id === 'mqtt-filtre');
  assert.equal(X.gradeFilter(f, f.answer).ok, true);
  for (const bad of ['aquarium/#', 'aquarium/+/+', '+/temp', 'aquarium/bassin1/temp', 'aquarium/temp']) assert.equal(X.gradeFilter(f, bad).ok, false, bad);
  const br = new MQ.Broker(); assert.equal(X.gradeRetain(br).ok, false);
  br.connect('supervision'); br.publish('supervision', 'aquarium/bassin1/consigne', '26', 0, true); br.connect('chauffage'); br.subscribe('chauffage', 'aquarium/bassin1/consigne', 1);
  assert.equal(X.gradeRetain(br).ok, false);                       // QoS 0 : refusé
  br.publish('supervision', 'aquarium/bassin1/consigne', '26', 1, true); br.subscribe('chauffage', 'aquarium/bassin1/consigne', 1);
  assert.equal(X.gradeRetain(br).ok, true);
});
for (const id of ['modbus-lire', 'modbus-ecrire', 'modbus-tcp']) {
  test('IoT Modbus « ' + id + ' » : bonne trame acceptée, trame erronée refusée', () => {
    const ex = X.LIST.find((e) => e.id === id), w = ex.want;
    const bad = X.newBus(); bad.send(TC.buildModbus({ mode: w.mode, slave: w.unit + 1, fn: w.fc, addr: w.addr, qty: w.qty || 1, val: 250 }).bytes, w.mode);
    assert.equal(X.gradeModbus(ex, bad, '12.6').ok, false);
    const bus = X.newBus(); bus.send(TC.buildModbus({ mode: w.mode, slave: w.unit, fn: w.fc, addr: w.addr, qty: w.qty || 1, val: 250, tid: 1 }).bytes, w.mode);
    assert.equal(X.gradeModbus(ex, bus, ex.value ? String(ex.value(bus)) : '').ok, true);
  });
}

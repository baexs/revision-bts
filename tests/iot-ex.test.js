'use strict';
/* Recalcul indépendant des résultats écrits dans les exercices d'objets connectés (data/t_iot.js). */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const C = require('../data/coach.js');
const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
vm.runInContext(html.match(/<script>\s*(window\.REV=[\s\S]*?)<\/script>/)[1], ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'data', 't_iot.js'), 'utf8'), ctx);
const T = ctx.REV.themes.iot, EX = T.ex;
const sol = (title) => { const e = EX.find((x) => x[1] === title); assert.ok(e, title); return e[6].replace(/\{,\}/g, ',').replace(/\\,|\\\(|\\\)/g, ' ').replace(/\*\*/g, '').replace(/[\u202f\u00a0 ]+/g, ' '); };
const fr = (n, d) => n.toFixed(d).replace('.', ',').replace('-', '−');
const has = (title, ...xs) => { const s = sol(title); for (const x of xs) assert.ok(s.includes(x), title + ' : « ' + x + ' » attendu'); };
// durée d'émission LoRa (formule Semtech) ; 13 octets d'en-tête LoRaWAN, CR 4/5, CRC, 125 kHz
const sym = (sf, app) => { const de = sf >= 11 ? 1 : 0, pl = app + 13; return 12.25 + 8 + Math.max(Math.ceil((8 * pl - 4 * sf + 44) / (4 * (sf - 2 * de))) * 5, 0); };
const ts = (sf) => 2 ** sf / 125, toa = (sf, app) => ts(sf) * sym(sf, app);

test('IoT : les anciens exercices gardent leur numéro, les nouveaux suivent', () => {
  assert.equal(EX[0][1], 'Qui publie, qui s’abonne ?'); assert.equal(EX[17][1], 'Séquence MQTT avec QoS 1 et testament'); assert.equal(EX.length, 34);
  assert.equal(new Set(EX.map((e) => e[1])).size, EX.length);
  for (const e of EX) { assert.ok([1, 2, 3].includes(e[0]) && e[3] && e[4] && e[5] && e[6], e[1]); assert.equal((e[6].match(/~~~/g) || []).length % 2, 0, e[1]); assert.ok(C.wants(e[3], e[6])[0].what); }
});
test('IoT : tableau des durées LoRa de la fiche technique et duty cycle', () => {
  const row = T.docs.loraen[1].match(/\| 61\.7 ms .*\|/)[0].split('|').map((x) => parseFloat(x)).filter((x) => x);
  assert.deepEqual(row, [7, 8, 9, 10, 11, 12].map((sf) => +toa(sf, 12).toFixed(1)));
  has('Duty cycle LoRaWAN (doc en anglais)', fr(toa(10, 12), 1) + ' ms', Math.floor(36000 / toa(10, 12)) + ' messages / heure', Math.floor(36000 / toa(12, 12)) + ' messages / heure');
  assert.ok(toa(10, 12) <= 600 && toa(11, 12) > 600);
  assert.equal(toa(10, 10).toFixed(2), '370.69'); // vignoble : 10 octets, 0,37 s
});
test('IoT : coût d’un grand SF', () => {
  assert.equal(sym(7, 12), 60.25); assert.equal(sym(12, 12), 45.25);
  has('Ce que coûte un grand SF', fr(ts(7), 3) + ' ms', fr(ts(12), 3) + ' ms', fr(toa(7, 12), 1) + ' ms', '1 482,8 ms', Math.floor(36000 / toa(7, 12)) + ' messages', Math.floor(36000 / toa(12, 12)) + ' messages', Math.round(toa(12, 12) / toa(7, 12)) + ' fois');
});
test('IoT : bilan de liaison', () => {
  const A = (d) => 32.44 + 20 * Math.log10(d) + 20 * Math.log10(868), P = (d) => 14 + 0 + 6 - 2 - A(d) - 25;
  has('Bilan de liaison LoRa', fr(A(3), 1) + ' dB', fr(P(3), 1) + ' dBm', fr(P(12), 1) + ' dBm');
  assert.ok(Math.abs(P(3) + 123 - 15.2) < 0.1 && Math.abs(P(12) + 123 - 3.2) < 0.1 && Math.abs(P(12) + 137 - 17.2) < 0.1);
  assert.ok(P(3) + 123 >= 10 && P(12) + 123 < 10 && P(12) + 137 >= 10);
});
test('IoT : débitmètre, pertes, autonomie, NFC', () => {
  has('Débitmètre à impulsions', fr(75 / 450, 3) + ' L/s', 75 / 450 * 60 + ' L/min', 11250 / 450 + ' L', Math.round(65536 / 75) + ' s', '14 min 34 s', fr(65536 / 450, 1) + ' L', '9 544 m³');
  assert.equal(Math.floor(65536 / 75 / 60), 14); assert.equal(Math.round(65536 / 75 % 60), 34); assert.equal(Math.round(2 ** 32 / 450 / 1000), 9544);
  const got = [1040, 1041, 1043, 1044, 1047], miss = []; for (let i = 1040; i <= 1047; i++) if (!got.includes(i)) miss.push(i);
  assert.deepEqual(miss, [1042, 1045, 1046]); has('Compter les messages perdus', '1042, 1045 et 1046', fr(100 * miss.length / 8, 1) + ' %');
  const cyc = (m) => 5 * m + 40 * 0.0617 + 0.006 * (900 - m - 0.0617), day = cyc(2) * 96 / 3600;
  has('Autonomie d’un capteur LoRaWAN', fr(cyc(2), 2) + ' mA·s', fr(day, 3) + ' mAh', fr(cyc(0.5), 2) + ' mA·s', '−' + Math.round(100 * (1 - cyc(0.5) / cyc(2))) + ' %');
  assert.ok(Math.abs(1920 / day - 4030) < 10 && Math.round(1920 / day / 365) === 11);
  has('Choisir un lecteur NFC (doc en anglais)', Math.round(1024 * 9 / 400) + ' ms', fr(1024 * 8 / 1e4, 2) + ' ms');
  has('Badge, bracelet, étiquette : quelle radio ?', (2 ** 32).toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' '));
});
test('IoT : Zigbee et Wi-Fi', () => {
  const z = (k) => 2405 + 5 * (k - 11), hit = (k) => [2412, 2437, 2462].some((c) => z(k) + 1 > c - 10 && z(k) - 1 < c + 10);
  assert.deepEqual([z(18), z(20), z(25)], [2440, 2450, 2475]); assert.deepEqual([hit(18), hit(20), hit(25)], [true, false, false]);
  has('Zigbee à côté du Wi-Fi', '2440 MHz', '2450 MHz', '2475 MHz');
});
test('IoT : décodages (trame de capteur, paquet MQTT, JSON)', () => {
  const b = Buffer.from('FFCE9B0C6C01', 'hex');
  has('Décoder une trame de capteur', fr(b.readInt16BE(0) / 10, 1) + ' °C', fr(b[2] / 2, 1) + ' %', fr(b.readUInt16BE(3) / 1000, 2) + ' V', '6 548,6 °C'); assert.equal(b[5] & 3, 1); assert.equal(b.readUInt16BE(0) / 10, 6548.6);
  const q = EX.find((e) => e[1] === 'Décoder un paquet MQTT en hexadécimal')[3].match(/~~~text\n([\s\S]*?)\n~~~/)[1].replace(/\s/g, ''), p = Buffer.from(q, 'hex'), n = p.readUInt16BE(2);
  assert.deepEqual([p[0] >> 4, (p[0] >> 3) & 1, (p[0] >> 1) & 3, p[0] & 1], [3, 0, 1, 0]); assert.equal(p[1], p.length - 2); assert.equal(p[1], 21);
  assert.equal(p.slice(4, 4 + n).toString(), 'serres/2/temp'); assert.equal(p.readUInt16BE(4 + n), 42); assert.equal(p.slice(6 + n).toString(), '24.1'); assert.equal((p[0] | 8).toString(16).toUpperCase(), '3A');
  has('Décoder un paquet MQTT en hexadécimal', '[[40 02 00 2A]]', '[[3A]]', 'serres/2/temp', '= 42', '24.1');
  const j = JSON.parse(EX.find((e) => e[1] === 'Lire un message JSON de capteur')[3].match(/~~~json\n([\s\S]*?)\n~~~/)[1]);
  assert.equal(new Date(j.ts * 1000).toISOString(), '2027-01-01T10:00:00.000Z'); assert.equal(new Date(j.ts * 1000).toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }), '11:00');
});
test('IoT : du bus RS485 au LoRaWAN', () => {
  const o = 8 + 5 + 2 * 30; has('Du bus RS485 au réseau LoRaWAN', o + ' octets', Math.round(o * 10 / 9.6) + ' ms', 8 + 60 + ' octets', Math.floor((51 - 8) / 2) + ' registres'); assert.equal(Math.ceil(60 / 42), 2);
});

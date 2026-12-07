/* =====================================================================
   Esclaves Modbus virtuels (RTU sur RS-485 et Modbus TCP) : on leur
   envoie la trame construite avec le constructeur du Labo, ils répondent
   comme de vrais équipements (registres, bobines, exceptions, CRC).
   ===================================================================== */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f(require('../tools.js'));
  else root.IotModbus = f(root.ToolsCore);
})(this, function (TC) {
  'use strict';
  const FC = { 1: 'Read Coils', 2: 'Read Discrete Inputs', 3: 'Read Holding Registers', 4: 'Read Input Registers', 5: 'Write Single Coil', 6: 'Write Single Register', 15: 'Write Multiple Coils', 16: 'Write Multiple Registers' };
  const EXC = { 1: 'fonction non prise en charge', 2: 'adresse de registre invalide', 3: 'valeur invalide' };
  const hex = (b) => b.map((x) => x.toString(16).padStart(2, '0').toUpperCase()).join(' ');
  function parseHex(s) {
    const t = String(s || '').replace(/0x/gi, '').replace(/[^0-9a-fA-F]/g, '');
    if (!t.length || t.length % 2) return null;
    return t.match(/../g).map((x) => parseInt(x, 16));
  }
  class Slave {
    constructor(o) {
      this.unit = o.unit; this.name = o.name || 'Esclave ' + o.unit; this.desc = o.desc || '';
      this.hr = (o.hr || []).slice(); this.ir = (o.ir || []).slice(); this.coils = (o.coils || []).slice(); this.di = (o.di || []).slice();
      this.labels = o.labels || {};
    }
    // traite le PDU ; renvoie le PDU de réponse
    pdu(p) {
      const fc = p[0], w = (i) => (p[i] << 8) | p[i + 1];
      const exc = (code) => ({ pdu: [fc | 0x80, code], exc: code });
      const read = (tbl, bits) => {
        const a = w(1), q = w(3);
        if (q < 1 || q > (bits ? 2000 : 125)) return exc(3);
        if (a + q > tbl.length) return exc(2);
        if (bits) { const n = Math.ceil(q / 8), out = [fc, n]; for (let i = 0; i < n; i++) { let b = 0; for (let k = 0; k < 8; k++) if (tbl[a + i * 8 + k] && i * 8 + k < q) b |= 1 << k; out.push(b); } return { pdu: out, read: { a, q, vals: tbl.slice(a, a + q) } }; }
        const out = [fc, q * 2]; for (let i = 0; i < q; i++) out.push((tbl[a + i] >> 8) & 255, tbl[a + i] & 255);
        return { pdu: out, read: { a, q, vals: tbl.slice(a, a + q) } };
      };
      switch (fc) {
        case 1: return read(this.coils, true);
        case 2: return read(this.di, true);
        case 3: return read(this.hr, false);
        case 4: return read(this.ir, false);
        case 5: { const a = w(1), v = w(3); if (v !== 0xff00 && v !== 0) return exc(3); if (a >= this.coils.length) return exc(2); this.coils[a] = v ? 1 : 0; return { pdu: p.slice(0, 5), write: { a, vals: [this.coils[a]] } }; }
        case 6: { const a = w(1); if (a >= this.hr.length) return exc(2); this.hr[a] = w(3); return { pdu: p.slice(0, 5), write: { a, vals: [this.hr[a]] } }; }
        case 16: {
          const a = w(1), q = w(3), n = p[5];
          if (q < 1 || q > 123 || n !== q * 2 || p.length < 6 + n) return exc(3);
          if (a + q > this.hr.length) return exc(2);
          const vals = []; for (let i = 0; i < q; i++) { this.hr[a + i] = (p[6 + 2 * i] << 8) | p[7 + 2 * i]; vals.push(this.hr[a + i]); }
          return { pdu: p.slice(0, 5), write: { a, vals } };
        }
        case 15: {
          const a = w(1), q = w(3), n = p[5];
          if (n !== Math.ceil(q / 8)) return exc(3);
          if (a + q > this.coils.length) return exc(2);
          const vals = []; for (let i = 0; i < q; i++) { this.coils[a + i] = (p[6 + (i >> 3)] >> (i & 7)) & 1; vals.push(this.coils[a + i]); }
          return { pdu: p.slice(0, 5), write: { a, vals } };
        }
      }
      return exc(1);
    }
  }
  class Bus {
    constructor(slaves) { this.slaves = slaves.map((s) => (s instanceof Slave ? s : new Slave(s))); this.log = []; }
    slave(u) { return this.slaves.find((s) => s.unit === u) || null; }
    // envoie une trame (octets ou texte hexa) ; mode 'rtu' (avec CRC) ou 'tcp' (avec en-tête MBAP)
    send(input, mode) {
      const b = Array.isArray(input) ? input.slice() : parseHex(input);
      const out = { req: b, resp: null, notes: [], ok: false };
      if (!b) { out.notes.push('Trame illisible : écris des octets en hexadécimal, ex. 01 03 00 00 00 02 C4 0B'); return this._end(out); }
      let unit, pdu, tid = 0;
      if (mode === 'tcp') {
        if (b.length < 8) { out.notes.push('Trame trop courte : en-tête MBAP (7 octets) + code fonction au minimum.'); return this._end(out); }
        tid = (b[0] << 8) | b[1];
        if (b[2] || b[3]) out.notes.push('Identifiant de protocole différent de 0 : ce n’est pas du Modbus.');
        const len = (b[4] << 8) | b[5];
        if (len !== b.length - 6) out.notes.push('Champ longueur incorrect : ' + len + ' annoncé, ' + (b.length - 6) + ' octets suivent (identifiant d’unité + PDU).');
        unit = b[6]; pdu = b.slice(7);
      } else {
        if (b.length < 4) { out.notes.push('Trame trop courte : adresse + fonction + CRC (2 octets) au minimum.'); return this._end(out); }
        const c = TC.crc16(b.slice(0, -2)), got = b[b.length - 2] | (b[b.length - 1] << 8);
        if (c.crc !== got) { out.notes.push('CRC incorrect (' + hex(b.slice(-2)) + ' reçu, ' + hex([c.lo, c.hi]) + ' attendu) : l’esclave ignore la trame, il n’y aura aucune réponse.'); out.crcBad = true; return this._end(out); }
        unit = b[0]; pdu = b.slice(1, -2);
      }
      out.unit = unit; out.fc = pdu[0]; out.fcName = FC[pdu[0]] || 'fonction ' + pdu[0];
      if (unit === 0) { for (const s of this.slaves) s.pdu(pdu); out.notes.push('Adresse 0 = diffusion : tous les esclaves exécutent, aucun ne répond.'); out.ok = true; return this._end(out); }
      const s = this.slave(unit);
      if (!s) { out.notes.push('Aucun esclave n’a l’adresse ' + unit + ' sur le bus : pas de réponse (délai dépassé). Esclaves présents : ' + this.slaves.map((x) => x.unit + ' (' + x.name + ')').join(', ') + '.'); return this._end(out); }
      const r = s.pdu(pdu); out.slave = s.name; out.read = r.read; out.write = r.write; out.exc = r.exc;
      if (r.exc) out.notes.push('L’esclave répond par une exception ' + r.exc + ' : ' + EXC[r.exc] + '.');
      if (mode === 'tcp') out.resp = [(tid >> 8) & 255, tid & 255, 0, 0, ((r.pdu.length + 1) >> 8) & 255, (r.pdu.length + 1) & 255, unit].concat(r.pdu);
      else { const fr = [unit].concat(r.pdu); const c = TC.crc16(fr); out.resp = fr.concat([c.lo, c.hi]); }
      out.ok = !r.exc;
      return this._end(out);
    }
    _end(o) { this.log.push(o); if (this.log.length > 200) this.log.shift(); return o; }
  }
  return { Slave, Bus, FC, EXC, hex, parseHex };
});

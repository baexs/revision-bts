/* =====================================================================
   Broker MQTT simulé : clients, abonnements avec jokers (+ et #),
   QoS 0 / 1 / 2 (avec le détail des paquets échangés), messages retenus
   (retain), journal des paquets. Testable sous Node.
   ===================================================================== */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f();
  else root.IotMqtt = f();
})(this, function () {
  'use strict';
  // un filtre : niveaux séparés par « / », « + » = un niveau, « # » = tous les niveaux restants (en dernier)
  function validFilter(f) {
    if (typeof f !== 'string' || !f.length) return 'le filtre est vide';
    const L = f.split('/');
    for (let i = 0; i < L.length; i++) {
      const l = L[i];
      if (l.indexOf('#') >= 0 && (l !== '#' || i !== L.length - 1)) return '« # » doit être seul et à la fin du filtre (ex. maison/#)';
      if (l.indexOf('+') >= 0 && l !== '+') return '« + » doit occuper un niveau entier (ex. maison/+/temp)';
    }
    return '';
  }
  function validTopic(t) {
    if (typeof t !== 'string' || !t.length) return 'le topic est vide';
    if (/[+#]/.test(t)) return 'un topic de publication ne peut pas contenir de joker (+ ou #)';
    return '';
  }
  function match(filter, topic) {
    const f = filter.split('/'), t = topic.split('/');
    if (topic[0] === '$' && (f[0] === '+' || f[0] === '#')) return false;   // les topics système ($SYS) ne sont pas couverts par les jokers
    for (let i = 0; i < f.length; i++) {
      if (f[i] === '#') return true;
      if (i >= t.length) return false;
      if (f[i] !== '+' && f[i] !== t[i]) return false;
    }
    return f.length === t.length;
  }
  const QOS_FLOW = {
    0: [],
    1: [['PUBACK', 'acquittement']],
    2: [['PUBREC', 'reçu'], ['PUBREL', 'libération'], ['PUBCOMP', 'terminé']],
  };
  class Broker {
    constructor() { this.clients = {}; this.retained = {}; this.log = []; this.t = 0; this.pid = 1; this.onDeliver = null; }
    _log(dir, client, type, info) { this.log.push({ t: this.t, dir, client, type, info: info || '' }); if (this.log.length > 2000) this.log.splice(0, this.log.length - 2000); }
    connect(id, opts) {
      opts = opts || {};
      if (!id) return { ok: false, error: 'identifiant client vide' };
      const was = this.clients[id];
      this._log('→', id, 'CONNECT', 'clientId=' + id + (opts.clean === false ? ', cleanSession=0' : ''));
      this.clients[id] = was && opts.clean === false ? Object.assign(was, { up: true }) : { id, subs: [], inbox: [], up: true };
      this._log('←', id, 'CONNACK', 'code 0 (accepté)');
      return { ok: true };
    }
    disconnect(id) { const c = this.clients[id]; if (!c) return; this._log('→', id, 'DISCONNECT'); c.up = false; delete this.clients[id]; }
    subscribe(id, filter, qos) {
      const c = this.clients[id]; if (!c || !c.up) return { ok: false, error: 'client non connecté' };
      const e = validFilter(filter); if (e) { this._log('→', id, 'SUBSCRIBE', filter + ' (refusé : ' + e + ')'); return { ok: false, error: e }; }
      qos = Math.max(0, Math.min(2, +qos || 0));
      c.subs = c.subs.filter((s) => s.filter !== filter); c.subs.push({ filter, qos });
      this._log('→', id, 'SUBSCRIBE', filter + ' (QoS ' + qos + ')'); this._log('←', id, 'SUBACK', 'QoS accordée ' + qos);
      // messages retenus : envoyés immédiatement au nouvel abonné
      const got = [];
      for (const t in this.retained) if (match(filter, t)) { const r = this.retained[t]; const m = { topic: t, payload: r.payload, qos: Math.min(qos, r.qos), retain: true }; this._deliver(c, m); got.push(m); }
      return { ok: true, retained: got };
    }
    unsubscribe(id, filter) { const c = this.clients[id]; if (!c) return; c.subs = c.subs.filter((s) => s.filter !== filter); this._log('→', id, 'UNSUBSCRIBE', filter); this._log('←', id, 'UNSUBACK'); }
    publish(id, topic, payload, qos, retain) {
      const c = this.clients[id];
      if (!c || !c.up) return { ok: false, error: 'client non connecté' };
      const e = validTopic(topic); if (e) { this._log('→', id, 'PUBLISH', topic + ' (refusé : ' + e + ')'); return { ok: false, error: e }; }
      qos = Math.max(0, Math.min(2, +qos || 0)); payload = String(payload == null ? '' : payload);
      const pid = qos ? this.pid++ : null;
      this._log('→', id, 'PUBLISH', topic + ' « ' + payload + ' » QoS ' + qos + (retain ? ' retain' : '') + (pid ? ' (id ' + pid + ')' : ''));
      for (const [k, why] of QOS_FLOW[qos]) this._log(k === 'PUBREL' ? '→' : '←', id, k, (pid ? 'id ' + pid + ' : ' : '') + why);
      if (retain) { if (payload === '') delete this.retained[topic]; else this.retained[topic] = { payload, qos }; }
      let n = 0;
      for (const cid in this.clients) {
        const sub = this.clients[cid];
        const s = sub.subs.filter((x) => match(x.filter, topic)).sort((a, b) => b.qos - a.qos)[0];
        if (!s) continue;
        this._deliver(sub, { topic, payload, qos: Math.min(qos, s.qos), retain: false }); n++;
      }
      return { ok: true, delivered: n };
    }
    _deliver(c, m) {
      const pid = m.qos ? this.pid++ : null;
      this._log('←', c.id, 'PUBLISH', m.topic + ' « ' + m.payload + ' » QoS ' + m.qos + (m.retain ? ' (message retenu)' : '') + (pid ? ' (id ' + pid + ')' : ''));
      for (const [k, why] of QOS_FLOW[m.qos]) this._log(k === 'PUBREL' ? '←' : '→', c.id, k, (pid ? 'id ' + pid + ' : ' : '') + why);
      c.inbox.push(Object.assign({ t: this.t }, m));
      if (this.onDeliver) this.onDeliver(c.id, m);
    }
    take(id) { const c = this.clients[id]; if (!c) return []; const m = c.inbox; c.inbox = []; return m; }
  }
  return { Broker, match, validFilter, validTopic };
});

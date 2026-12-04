// Aides communes aux tests du labo réseau
const { Net } = require('../lab/net/engine.js');
const { Console } = require('../lab/net/cli.js');

function topo() { return new Net({ devices: [], links: [] }); }
// exécute des lignes de CLI ; renvoie la sortie concaténée
function cli(net, dev, lines) {
  const d = net.dev(dev);
  const c = new Console(net, d.id);
  let out = '';
  for (const l of lines.split('\n').map((x) => x.trim()).filter(Boolean)) out += c.exec(l) + '\n';
  return out;
}
function pc(net, name, ip, mask, gw, extra) {
  const d = net.dev(name);
  Object.assign(d.cfg, { ip, mask, gw: gw || '', dhcp: false }, extra || {});
  net.invalidate();
  return d;
}
function build(spec) {
  // spec : { devices: [[type, name], ...], links: [[a, pa, b, pb], ...] }
  const n = topo();
  for (const [t, name] of spec.devices) n.addDevice(t, { name });
  for (const [a, pa, b, pb] of spec.links) n.connect(a, pa, b, pb);
  return n;
}
module.exports = { topo, cli, pc, build };

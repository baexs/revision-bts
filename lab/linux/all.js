// Chargement Node (tests) : terminal de base + extensions Linux, dans l'ordre du navigateur.
const TC = require('../term.js');
for (const f of ['shell', 'admin', 'svc', 'net', 'web', 'ssh', 'fw', 'bridge']) require('./' + f + '.js');
module.exports = TC;

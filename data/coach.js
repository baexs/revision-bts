/* =====================================================================
   « Je ne comprends pas l'énoncé » : aide par étapes, avant la correction.
   Fonctions pures, testées sous Node. À partir d'un exercice existant :
   1. wants()   ce que chaque question attend comme réponse ;
   2. given()   les données repérées dans l'énoncé ;
   3. chapter() le chapitre de cours le plus proche ;
   4. start()   le début de la correction, sans donner la fin.
   (l'indice de l'exercice se place entre 3 et 4)
   ===================================================================== */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f();
  else root.Coach = f();
})(this, function () {
  'use strict';
  const norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").toLowerCase();

  /* [ce qu'on reconnaît, le mot affiché, ce qu'il faut écrire sur la copie] ; du plus précis au plus général */
  const VERBS = [
    [/\bcalcul(?:er|e|ez)\b/, 'Calculer', 'Écris la formule, remplace par les valeurs, puis donne le résultat **avec son unité**.'],
    [/\b(?:convertir|convertis|conversion)\b/, 'Convertir', 'Même valeur, autre écriture : montre le passage de l’une à l’autre.'],
    [/\b(?:exprimer|exprime)\b/, 'Exprimer', 'Une formule avec des lettres, pas encore de nombres.'],
    [/\b(?:simplifier|developper|factoriser|mettre sous forme)\b/, 'Transformer', 'Même expression, écrite plus simplement : une étape par ligne.'],
    [/\b(?:deriver|integrer)\b/, 'Dériver ou intégrer', 'Nomme la règle utilisée, applique-la, puis simplifie.'],
    [/\b(?:resoudre|resous)\b/, 'Résoudre', 'Trouve toutes les valeurs qui conviennent, en écrivant chaque étape.'],
    [/\b(?:demontrer|montrer que|prouver|verifier que)\b/, 'Montrer', 'Le résultat est déjà donné : c’est le **raisonnement** qui rapporte les points.'],
    [/\b(?:estimer|ordre de grandeur)\b/, 'Estimer', 'Une valeur approchée suffit, avec le calcul qui y mène.'],
    [/\b(?:justifier|justifie|justifiez|justification|argumenter)\b/, 'Justifier', 'Réponds, puis ajoute « **car** » et un fait précis (règle, calcul, ligne du document).'],
    [/\b(?:expliquer|explique|expliquez)\b|\bpourquoi\b/, 'Expliquer', 'Donne la **cause** : « parce que… ». Une ou deux phrases, avec le mot technique exact.'],
    [/\b(?:comparer|compare|comparez|difference|differences)\b/, 'Comparer', 'Parle des **deux** côtés, sur les mêmes critères. Un petit tableau est bienvenu.'],
    [/\b(?:lister|citer|cite|citez|enumerer|nommer|nomme|donner deux|donner trois|listez)\b/, 'Citer', 'Une liste courte, sans explication. Respecte le nombre demandé.'],
    [/\b(?:completer|complete|completez)\b/, 'Compléter', 'Recopie et remplis les trous : ne change pas ce qui est déjà écrit.'],
    [/\b(?:corriger|corrige|corrigez|rectifier|trouver (?:l'|les |les \w+ )erreurs?)\b/, 'Corriger', 'Dis **où** est l’erreur, **pourquoi** c’en est une, puis écris la bonne version.'],
    [/\b(?:decoder|decode|decodez|dechiffrer|decouper)\b/, 'Décoder', 'Découpe morceau par morceau et donne le sens de chaque partie.'],
    [/\b(?:traduire|traduis|traduisez|translate)\b/, 'Traduire', 'Garde le sens, pas le mot à mot. Les termes techniques doivent être exacts.'],
    [/\b(?:classer|classe[rz]|ordonner|remettre dans l'ordre|dans l'ordre)\b/, 'Classer', 'Range tous les éléments, sans en oublier un.'],
    [/\b(?:associer|associe[rz]?|relier|faire correspondre)\b/, 'Associer', 'Des paires : un élément de gauche avec un de droite.'],
    [/\b(?:dessiner|tracer|schematiser|representer|construire le diagramme)\b/, 'Dessiner', 'Un schéma propre, avec les noms et le sens des flèches.'],
    [/\b(?:decrire|decris|decrivez|presenter|presente[rz]?|raconter|describe|explain)\b/, 'Décrire', 'Dis ce que c’est ou ce qui se passe, étape par étape, sans donner ton avis.'],
    [/\b(?:proposer|propose|proposez|recommander|conseiller|suggerer)\b/, 'Proposer', 'Une solution **concrète**, puis une raison de la choisir.'],
    [/\b(?:analyser|analyse[rz]|analyse (?:l'|le|la|les)|nuancer)\b/, 'Analyser', 'Appuie chaque remarque sur un élément précis du document.'],
    [/\b(?:conclure|conclus|conclusion|commenter|interpreter|que penser)\b/, 'Conclure', 'Une phrase qui répond à la question posée, appuyée sur ton résultat.'],
    [/\b(?:verifier|controler|tester)\b/, 'Vérifier', 'Compare avec la valeur attendue et dis clairement si c’est bon ou non.'],
    [/\b(?:identifier|identifie[rz]?|reperer|reconnaitre|retrouver|relever|releve[rz]|extraire)\b/, 'Repérer', 'La réponse est **dans le document** : recopie l’élément exact.'],
    [/\b(?:determiner|deduire|trouver|trouvez)\b/, 'Déterminer', 'Trouve la valeur à partir de ce que tu sais, en montrant comment.'],
    [/\b(?:definir|definition|que signifie|que veut dire|c'est quoi|qu'est-ce qu)/, 'Définir', 'Une phrase : ce que c’est, puis à quoi ça sert.'],
    [/\b(?:configurer|installer|parametrer|affecter|positionner)\b/, 'Configurer', 'Les commandes dans l’ordre, en indiquant le mode ou l’équipement.'],
    [/\b(?:modifier|adapter|ajouter|supprimer|ameliorer|remplacer)\b/, 'Modifier', 'Repars de l’existant et montre seulement ce qui change.'],
    [/\b(?:etablir|construire|concevoir|dresser|creer|realiser)\b/, 'Construire', 'Avance élément par élément, dans l’ordre, et vérifie qu’il n’en manque aucun.'],
    [/\b(?:programmer|coder|implementer)\b/, 'Programmer', 'Commence par les entrées et le résultat voulu, puis écris le code.'],
    [/\b(?:prepare|answer|rewrite|link|ask)\b/, 'En anglais', 'Des phrases courtes et correctes, en anglais, avec les mots techniques du sujet.'],
    [/\b(?:rediger|redige[rz]?|resumer|resume[rz]?|reformuler|synthese|repondre|reponds|formule une|formulez)\b/, 'Rédiger', 'Des phrases complètes, une idée par phrase.'],
    [/\b(?:choisir|choisis|choisissez|selectionner|lequel|laquelle|lesquels|lesquelles)\b/, 'Choisir', 'Donne ton choix, puis la raison qui écarte les autres.'],
    [/\b(?:ecrire|ecris|ecrivez|write)\b/, 'Écrire', 'On attend le texte exact (requête, commande, code ou phrase), pas une explication autour.'],
    [/\bcombien\b/, 'Combien', 'Un nombre, avec son unité et le calcul qui y mène.'],
    [/\b(?:donner|donne|donnez|indiquer|indique[rz]?|preciser|precise[rz]?|afficher|dire)\b/, 'Donner', 'Une réponse courte et précise. Pas besoin de long texte.'],
    [/\b(?:vrai ou faux|vrai\/faux)\b|@yesno/, 'Oui ou non ?', 'Réponds d’abord par **oui** ou **non**, puis ajoute la raison.'],
    [/\b(?:comment)\b/, 'Comment', 'Les étapes, dans l’ordre.'],
    [/\b(?:quel|quelle|quels|quelles|que|qu'|qui|ou|quoi|quand|what|which|how)\b/, 'Question directe', 'Une réponse courte : le nom, la valeur ou l’élément demandé.'],
  ];
  const DEFAULT = ['', 'Lis la dernière phrase : elle dit ce que tu dois rendre (un nombre, une commande, une phrase, un schéma).'];

  // texte sans code ni formules ni mise en forme, pour reconnaître les verbes
  const bare = (s) => String(s || '').replace(/~~~[\s\S]*?~~~/g, ' ').replace(/\[\[[\s\S]*?\]\]/g, ' ').replace(/\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]/g, ' ').replace(/\{\{[^}]*\}\}|^\s*\|.*$/gm, ' ').replace(/\*\*|==|\(aide[^)]*\)/g, '');

  // un verbe après « peut », « pour », « de »… raconte la situation : ce n'est pas la consigne
  const TOLD = /(?:\b(?:pour|de|a|peut|peuvent|doit|doivent|veut|veulent|va|vont|permet|permettent|fait|sait|se|le|la|les|un|une|du|des|sans|sur|dans|par|qui|il|elle|on|faut)\s+|\b[dsl]')$/;

  // découpe « a) … b) … » ; renvoie [repère, texte]
  function parts(q) {
    const t = bare(q), re = /(?:^|[\s(])([a-h])\)\s/g, cut = []; let m, want = 97;
    while ((m = re.exec(t))) if (m[1].charCodeAt(0) === want) { cut.push([m[1] + ')', re.lastIndex, m.index]); want++; }
    if (cut.length < 2) return [['', t]];
    const out = []; const lead = t.slice(0, cut[0][2]);
    cut.forEach((c, i) => out.push([c[0], t.slice(c[1], i + 1 < cut.length ? cut[i + 1][2] : t.length), lead]));
    return out;
  }
  function verbsIn(text, max) {
    // « est-il… ? » sans mot interrogatif dans la phrase : question fermée
    const n = norm(text).replace(/[^.?!;\n]*\?/g, (s) => (/\b[a-z]+-(?:t-)?(?:il|elle|ils|elles|on|ce)\b/.test(s) && !/\b(?:que|quel|quelle|quels|quelles|lequel|laquelle|lesquels|lesquelles|comment|pourquoi|combien|ou|quand|qui|quoi)\b|\bqu'/.test(s) ? ' @yesno' + s : s));
    const strong = [], story = [], weak = [];
    for (const [re, name, what] of VERBS) {
      const g = new RegExp(re.source, 'g'); let m, kept = null, told = null;
      while ((m = g.exec(n))) { if (TOLD.test(n.slice(0, m.index))) told = told || [m.index, name, what]; else { kept = [m.index, name, what]; break; } }
      if (name === 'Question directe' || name === 'Comment') { if (kept || told) weak.push(kept || told); } else if (kept) strong.push(kept); else if (told) story.push(told);
    }
    return (strong.length ? strong : weak.length ? weak : story).sort((a, b) => a[0] - b[0]).slice(0, max);
  }
  // ce que chaque question attend : [{ part: 'a)', verb, what }]
  // sol : sert seulement à savoir si la réponse attendue est une requête, du code ou des commandes
  const FORM = { sql: 'La requête SQL complète, terminée par « ; ».', cpp: 'Du code C++ : les entrées et le résultat voulu d’abord, le code ensuite.', python: 'Du code Python : les entrées et le résultat voulu d’abord, le code ensuite.', php: 'Du code PHP, avec les données reçues vérifiées.', bash: 'Les commandes exactes, dans l’ordre.', cisco: 'Les commandes exactes, dans l’ordre, en partant du bon mode.' };
  const LOOSE = ['Donner', 'Modifier', 'Écrire', 'Repérer', 'Construire', 'Configurer', 'Calculer', 'Combien', 'Programmer', 'Question directe', 'Déterminer', ''];
  function wants(q, sol) {
    const P = parts(q), out = [], lang = (String(sol || '').trim().match(/^~~~([\w+-]+)/) || [])[1], form = FORM[{ py: 'python', sh: 'bash' }[lang] || lang];
    for (const [p, text, lead] of P) {
      // sans repère a) b), la consigne vient après « Q. » ; l'énoncé qui la précède ne compte pas
      const i = text.search(/\bQ\d*\s*\.\s/), body = p || i < 0 ? text : text.slice(i);
      let v = verbsIn(body, p ? 1 : 3); if (!v.length && lead && !/\?/.test(body)) v = verbsIn(lead, 1); if (!v.length && body !== text) v = verbsIn(text, 1);
      if (!v.length) { out.push(p || /\?/.test(body) ? { part: p, verb: 'Trouver', what: 'Le résultat demandé, avec son unité s’il en a une, et le calcul ou la raison.' } : { part: p, verb: '', what: DEFAULT[1] }); continue; }
      for (const h of v) out.push({ part: p, verb: h[1], what: h[2] });
    }
    if (form && LOOSE.includes(out[0].verb)) out[0].what = form;
    return out;
  }

  /* données de l'énoncé : adresses, valeurs avec unité, codes hexadécimaux, ports */
  const UNIT = 'V\\/div|ms\\/div|µs\\/div|s\\/div|kbit\\/s|Mbit\\/s|Gbit\\/s|bit\\/s|ko\\/s|Mo\\/s|m\\/s|bauds?|octets?|bits?|dBm|dBi|dB|GHz|MHz|kHz|Hz|kΩ|MΩ|Ω|mAh|Ah|mA|µA|nA|A|mV|kV|V|mW|kW|W|nF|µF|pF|F|km|cm|mm|m|ms|µs|ns|min|h|s|Ko|ko|Mo|Go|To|%|°C|hôtes|machines|postes|€';
  function given(ctx, q) {
    const raw = String(ctx || '') + '\n' + String(q || ''), out = [], add = (x) => { x = x.replace(/\s+/g, ' ').trim(); if (x && !out.includes(x) && !out.some((y) => y.startsWith(x + ' ') || y.startsWith(x + '/'))) out.push(x); };
    const t = raw.replace(/~~~[\s\S]*?~~~/g, ' ').replace(/\{\{[^}]*\}\}|\*\*|==|\[\[|\]\]/g, '').replace(/\{,\}/g, ',').replace(/\\,|\\;|~/g, ' ').replace(/\\text\{([^}]*)\}/g, '$1').replace(/\\times/g, '×').replace(/\\Omega/g, 'Ω').replace(/\\mu\b/g, 'µ').replace(/\\[()[\]]/g, '');
    (t.match(/\b\d{1,3}(?:\.\d{1,3}){3}(?:\s?\/\s?\d{1,2})?(?!\d|\.\d)/g) || []).forEach(add);
    (t.match(/\bport\s+\d{2,5}\b/gi) || []).forEach((x) => add(x.toLowerCase()));
    (t.match(/\b0x[0-9A-Fa-f]{2,8}\b/g) || []).slice(0, 4).forEach(add);
    const re = new RegExp('(?<![\\w.,/])[−-]?\\d+(?:[ \\u202f\\u00a0]\\d{3})*(?:[.,]\\d+)?[ \\u202f\\u00a0]?(?:' + UNIT + ')(?![\\wÀ-ÿµΩ/])', 'g');
    (t.match(re) || []).forEach(add);
    return out.slice(0, 8);
  }
  // documents appelés dans l'énoncé (« @parking ») : titres à lire
  function documents(e) {
    const out = []; String((e.ctx || '') + '\n' + (e.q || '')).replace(/@(\w+)/g, (_, n) => { const d = (e.docs || {})[n]; if (d) { const t = Array.isArray(d) ? d[0] : 'Document'; if (!out.includes(t)) out.push(t); } return ''; });
    return out;
  }

  /* chapitre le plus proche : mots rares en commun ; null si rien de net */
  const STOP = new Set('avec dans pour plus moins cette sont entre donc alors vers sans sous chaque tout tous toute toutes deux trois quatre cinq leur leurs mais comme elle elles nous vous ceux celle quel quelle quels quelles pourquoi comment combien donner ecrire calculer expliquer justifier lister indiquer proposer exemple reponse question cours examen valeur valeurs nombre faire fait etre peut doit faut meme autre autres premier premiere dernier suivant suivante ainsi avant apres depuis aussi bien tres'.split(' '));
  const words = (s) => { const o = {}; (norm(bare(s) + ' ' + (String(s).match(/\[\[[\s\S]*?\]\]/g) || []).join(' ')).match(/[a-z][a-z0-9+#-]{2,}/g) || []).forEach((w) => { w = w.replace(/(?:s|x)$/, ''); if (w.length > 2 && !STOP.has(w)) o[w] = (o[w] || 0) + 1; }); return o; };
  const cache = new Map();
  function chapterIndex(fiche) {
    if (cache.has(fiche)) return cache.get(fiche);
    const ch = fiche.map((c) => ({ t: words(c.h), b: words([c.simple, c.memo, c.exam, c.pieges, c.exemples].join(' ')) })), df = {};
    ch.forEach((c) => new Set(Object.keys(c.t).concat(Object.keys(c.b))).forEach((w) => { df[w] = (df[w] || 0) + 1; }));
    const r = { ch, df, n: ch.length }; cache.set(fiche, r); return r;
  }
  function chapter(e, fiche, margin) {
    if (!fiche || !fiche.length) return null; if (fiche.length === 1) return { i: 0, score: 1 };
    const X = chapterIndex(fiche), q = words([e.title, e.title, e.q, e.simple, e.hint, e.sol].join(' ')), ti = words(e.title);
    const sc = X.ch.map((c, i) => { let s = 0, hit = false; for (const w in q) { const idf = Math.log((X.n + 1) / (X.df[w] || X.n + 1)); if (!(idf > 0)) continue; if (c.t[w]) { s += idf * 3 * (ti[w] ? 2 : 1); hit = hit || !!ti[w]; } if (c.b[w]) s += idf * Math.min(2, c.b[w]) * Math.min(2, q[w]) * 0.5; } return { i, score: s, hit }; }).sort((a, b) => b.score - a.score);
    sc[0].ratio = sc[0].score / (sc[1].score || 0.01);
    // un mauvais chapitre fait perdre du temps : sans lien net, on ne propose rien
    return sc[0].score >= (sc[0].hit ? 2 : 10) && sc[0].ratio >= (margin || 1.3) ? sc[0] : null;
  }

  /* début de la correction : le premier morceau, jamais plus de la moitié ; '' si on ne peut pas couper proprement */
  function start(sol) {
    const s = String(sol || '').trim(), code = s.match(/^~~~([\w-]*)\n([\s\S]*?)\n~~~/);
    if (code) {
      const L = code[2].split('\n'), keep = Math.floor(L.length / 2.5);
      return L.length >= 5 && keep >= 2 && L.slice(0, keep).join('\n').length <= s.length * 0.5 ? '~~~' + code[1] + '\n' + L.slice(0, keep).join('\n') + '\n…\n~~~' : '';
    }
    const L = s.split('\n'), first = L[0];
    if (L.length < 2 || /^\s*[|>!@]|^\\\[|~~~/.test(first) || first.length > s.length * 0.5 || first.length < 12) return '';
    return first;
  }
  return { wants, given, documents, chapter, start, parts, VERBS };
});

# Schémas à manipuler (3.4.0, branche `schemas-animes`)

Six mécanismes du programme, étape par étape : encapsulation, TCP, ARP, DHCP, NAT et PAT, VLAN.
Ils sont dans le cours (sous « En mots simples »), devant la baie du chapitre (bouton Labo) et dans le labo.

## Comment c'est fait

| Fichier | Rôle |
|---|---|
| `data/schemas.js` | Le calcul : qui parle à qui, ce que contient la trame, ce que retiennent les appareils. Fonctions pures. |
| `schemas.js` | L'affichage : un plan (appareils et câbles) ou une échelle de messages. |
| `app.css`, fin du fichier | Le style, classes `sm-` |
| `tests/schemas.test.js` | Recalcule numéros de séquence, tailles, adresses et destinataires dans toutes les situations |

Chaque schéma a son adresse : `#schema/arp`, `#schema/vlan`, etc.

## Choix

- **Rien ne bouge tout seul.** Une animation ne part que quand l'élève appuie. Avec « réduire les animations », le message est posé directement à l'arrivée.
- **Une question avant l'étape importante.** Deviner d'abord fait mieux retenir. On peut passer sans répondre. Rien n'est noté ni enregistré.
- **Pas de progression enregistrée** : aucun changement du format des données.
- **Simplifications assumées** : pas d'options TCP, pas de VLAN natif, un seul routeur. L'Offer DHCP est montré en broadcast, le texte dit qu'il peut partir directement vers le client.

## Pour en ajouter un

1. Écrire la fonction d'étapes et la fiche du schéma dans `data/schemas.js`, puis son nom dans `ORDRE`.
2. Ajouter `schema:nom` au chapitre dans `LABOS` et son titre dans `TITRES` (`data/reseau.js`).
3. Ajouter son recalcul dans `tests/schemas.test.js`.

Idées suivantes : TLS, routage, DNS.

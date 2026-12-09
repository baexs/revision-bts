# Physique de l’E4 (option A) : couverture des capacités dans l’appli

Comparaison entre la liste des capacités exigibles de l’option A (113 capacités, numérotées comme dans le
document de référence de la partie physique de l’E4) et la physique présente dans l’appli.
Libellés reformulés et regroupés. État **avant** la version 1.7.0 et **après**.

Légende : ✅ couvert (fiche + exercices) · 🟡 partiel · ❌ absent · 🧪 activité expérimentale (TP en classe,
non simulable dans l’appli : seule la méthode est expliquée).

| N° | Thème (reformulé) | Avant 1.7 | Après 1.7 | Où dans l’appli |
|---|---|---|---|---|
| 1–3 | Grandeur mesurée, unité, étendue de mesure | ✅ | ✅ | Physique › Capteurs |
| 4–9 | Chaîne de mesure : fonctions, adaptation à la pleine échelle du CAN, caractéristique entrée/sortie | ✅ | ✅ | Capteurs ; CAN ; exercice « Adapter un niveau avant un CAN » |
| 10–11 | Obtenir une tension image : diviseur, boucle 4-20 mA, pont de Wheatstone | 🟡 (pas de Wheatstone) | ✅ | Diviseur et Kirchhoff ; Énergie, autonomie, pont de Wheatstone |
| 12–13 | Gain en dB ↔ amplification ; relever les caractéristiques d’un amplificateur | ✅ / 🧪 | ✅ / 🧪 | Décibels |
| 14–19 | Numérisation : Shannon, spectre échantillonné, anti-repliement, quantum, choix d’un CAN, caractéristique de transfert | ✅ | ✅ | Shannon et échantillonnage ; CAN ; générateur « quantum », « Shannon » |
| 20 | Profondeur mémoire | ❌ | ✅ | Énergie, autonomie… profondeur mémoire |
| 21–23 | Ondes mécaniques et électromagnétiques, \(\lambda = c/f\), spectre électromagnétique | ❌ | ✅ | Ondes : longueur d’onde, spectre, polarisation |
| 24 | Polarisation d’une onde | 🟡 | ✅ | Ondes |
| 25–27 | Lignes : impédance caractéristique, ligne adaptée / ouverte / en court-circuit, localisation d’un défaut | ❌ | ✅ | Lignes de transmission et réflectométrie |
| 28 | Liaisons série (RS-232, RS-485…) et leurs caractéristiques | 🟡 (thème Bus) | ✅ | Lignes de transmission ; thème Bus de terrain |
| 29–30 | Protocole de recherche de défaut ; testeur de câble | ❌ | 🧪 (méthode) | Lignes de transmission |
| 31–32 | Fibre optique : réflexion totale, lecture de documentation | ✅ | ✅ | Bilan de liaison ; exercices fibre |
| 33–35 | Antennes : principe, taille et longueur d’onde, gain en dBi, ouverture, PIRE | 🟡 (thème Wi-Fi) | ✅ | Antennes, gain en dBi et PIRE |
| 36–37 | Bilan de liaison (Friis, en W ou en dBm) ; validation expérimentale | ✅ / 🧪 | ✅ / 🧪 | Bilan de liaison ; générateur « bilan Wi-Fi » |
| 38–43 | Bande de base : codage binaire et M-aire, débit et rapidité, NRZ, Manchester, densité spectrale, efficacité spectrale | 🟡 | ✅ | Codage et modulations ; générateur « débit et rapidité » |
| 43–48 | Sur porteuse : ASK, FSK, PSK, QAM, constellations, modulations du Wi-Fi / Bluetooth / LoRa, multi-porteuses | 🟡 (thèmes Wi-Fi, IoT) | ✅ (multiplieur : 🧪) | Codage et modulations numériques |
| 49–50 | Partie commande / partie puissance ; éléments d’un système asservi | 🟡 | ✅ | Systèmes asservis |
| 51–54 | Performances d’un système bouclé, réponse indicielle, correcteurs P et PI | 🟡 | ✅ | Systèmes asservis ; Réponse à un échelon |
| 55–59 | Régime continu : lois fondamentales, résistance équivalente, puissance, énergie, autonomie | 🟡 | ✅ | Kirchhoff ; Énergie, autonomie ; générateur « loi d’Ohm » |
| 60–66 | Régime sinusoïdal : caractéristiques, déphasage, notation complexe, puissance active, impédances, comportement en BF et HF | 🟡 | ✅ | Régime sinusoïdal, déphasage et impédances |
| 67–70 | Modèle équivalent d’un générateur ; adaptation en puissance et en tension | ❌ | ✅ | Modèle de Thévenin et adaptation d’impédance |
| 71–73 | Signal périodique : période, fréquence, valeurs moyenne et efficace | ✅ | ✅ | Caractéristiques d’un signal ; générateur « période » |
| 74–78 | Spectre, harmoniques, échelle en dB, unités dBV / dBm | ✅ | ✅ | Décibels ; Caractéristiques d’un signal |
| 79–80 | Bruit, rapport signal sur bruit | ✅ | ✅ | Shannon ; Codage et modulations |
| 81–85 | Nature et ordre d’un filtre, choix d’un filtre, gabarit | 🟡 | ✅ | Filtres : nature, ordre, gabarit et Bode |
| 86–96 | Transmittance, diagramme de Bode, gain et amplification, fréquence de coupure, asymptotes, cahier des charges | 🟡 | ✅ | Filtres ; générateur « filtre RC » ; labo Physique (Bode) |
| 97–104 | Réponse à un échelon : régimes, \(T_0\), constante de temps, temps de réponse à 5 %, 1er ou 2e ordre | 🟡 | ✅ | Réponse à un échelon |
| 105–113 | Filtrage numérique : récurrence, RIF / RII, stabilité, coupure à −3 dB, limite \(f_e/2\) | 🟡 (moyenne glissante) | ✅ | Filtrage numérique : RIF et RII |
| — | Mesures et incertitudes (connaissance transversale) | ✅ | ✅ | Mesures et incertitudes ; générateur « incertitude-type » |

**En résumé** : avant la 1.7.0, sur 29 groupes, 10 étaient couverts, 14 partiels et 5 absents. Après : tous les groupes
sont couverts, sauf les activités purement expérimentales (protocoles, multiplieur, testeur de câble), dont seule la
méthode est expliquée.

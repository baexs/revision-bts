/* ===================== IOT & RÉSEAUX SANS FIL ===================== */
REV.add('iot',{
name:'IoT et réseaux sans fil',abbr:'IOT',color:'#34d399',cov:'hors',
desc:'MQTT (broker, topics, publish / subscribe, QoS, 1883 / 8883), LoRa et LoRaWAN, Zigbee (802.15.4), Bluetooth et BLE, 4G / 5G / LTE-M / NB-IoT, architectures centralisées, décentralisées et réparties (cloud, edge). Plus un mini-glossaire anglais-français pour lire les datasheets de l’E4.',
fiche:[
{h:'MQTT : broker, topics, publish / subscribe, QoS',cov:'hors',
simple:R`{{hors}}
MQTT, c’est **un journal par abonnement** pour les objets connectés.
- Le **broker** (ex : **Mosquitto**) = **la rédaction du journal** : il reçoit tous les messages et les redistribue. C’est **le seul serveur**.
- Un capteur qui envoie une mesure **publie** (*publish*) un message dans une **rubrique** appelée **topic** (ex : [[serres/2/temp]]).
- Un tableau de bord qui veut la mesure **s’abonne** (*subscribe*) au topic. Le broker lui fait suivre **chaque nouveau message**.
- L’émetteur et le lecteur **ne se connaissent pas** : ils ne parlent qu’au broker (c’est le **découplage**). Ajouter un 2ᵉ tableau de bord ne change rien au capteur.
- **Tout le monde est client** : c’est l’objet qui **ouvre** la connexion TCP vers le broker, donc ça traverse le NAT d’une box sans redirection de port.
**Jokers** (*wildcards*) dans les abonnements : [[+]] remplace **un seul niveau**, [[#]] remplace **tous les niveaux restants** (toujours en dernier).
**QoS** (qualité de service), comme à la poste :
- **QoS 0** = lettre simple (« au plus une fois ») : rapide, peut se perdre.
- **QoS 1** = lettre avec accusé de réception (« au moins une fois ») : arrive toujours, mais **peut arriver en double**.
- **QoS 2** = recommandé avec double signature (« exactement une fois ») : le plus sûr, le plus lent (4 messages).`,
exam:R`- « **Identifier le broker, les publieurs et les abonnés** » sur un schéma.
- « **Écrire le topic** » ou « **Quels messages reçoit** le client abonné à [[serres/+/temp]] ? » (jokers).
- « **Choisir et justifier la QoS** » : mesure périodique → 0 ; alarme / commande → 1 ou 2.
- « **Écrire la commande** [[mosquitto_pub]] / [[mosquitto_sub]] » ou compléter un script Python **paho-mqtt**.
- « **Sécuriser** l’échange » : port **8883** (TLS), authentification, ACL par topic, VLAN IoT.
- « **Compléter la séquence** » CONNECT / CONNACK / SUBSCRIBE / SUBACK / PUBLISH / PUBACK.`,
memo:R`| Paquet | Sens | Rôle |
|---|---|---|
| CONNECT / CONNACK | client → broker / retour | ouverture de session (id client, login, keep alive, LWT) |
| PUBLISH | les deux sens | message (topic + payload) |
| PUBACK | accusé QoS 1 | « bien reçu » |
| PUBREC / PUBREL / PUBCOMP | QoS 2 | poignée de main en 4 temps |
| SUBSCRIBE / SUBACK | client → broker | abonnement à un ou plusieurs topics |
| PINGREQ / PINGRESP | client → broker | « je suis toujours là » (keep alive) |
| DISCONNECT | client → broker | départ propre |
| Notion | À retenir |
|---|---|
| Ports | **1883** TCP en clair · **8883** MQTT sur TLS |
| Retain | le broker **garde le dernier** message du topic et l’envoie tout de suite à chaque nouvel abonné |
| LWT (*Last Will and Testament*) | message « testament » publié **par le broker** si le client disparaît sans DISCONNECT |
| QoS reçue | **min**(QoS de publication, QoS d’abonnement) |
~~~sh
mosquitto_sub -h 192.168.40.10 -t 'serres/+/temp' -v          # -v affiche aussi le topic
mosquitto_pub -h 192.168.40.10 -t serres/2/temp -m 21.5 -q 1 -r  # -q QoS, -r retain
mosquitto_pub -h broker.local -p 8883 --cafile ca.crt -u capteur2 -P 'secret' -t serres/2/temp -m 21.5
~~~
~~~py
import paho.mqtt.client as mqtt            # paho-mqtt 2.x

def on_message(client, userdata, msg):
    print(msg.topic, msg.payload.decode())

c = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
c.username_pw_set("supervision", "motdepasse")
c.on_message = on_message
c.connect("192.168.40.10", 1883, 60)       # hôte, port, keep alive (s)
c.subscribe("serres/+/temp", qos=1)
c.publish("serres/2/vanne/cmd", "OUVRIR", qos=1)
c.loop_forever()                           # boucle réseau (bloquante)
~~~`,
pieges:R`!! [[#]] doit être **seul et en dernier** : [[serres/#/temp]] est **interdit**. Et [[serres/#]] reçoit aussi le topic [[serres]] lui-même.
!! On **ne publie jamais** sur un topic contenant [[+]] ou [[#]] (jokers = abonnement seulement).
!! Les topics sont **sensibles à la casse** et un [[/]] au début crée un niveau vide : [[/serres/1]] ≠ [[serres/1]].
!! Sur **1883**, login et mot de passe passent **en clair** (visibles dans Wireshark) → 8883 + TLS.
!! Le broker **n’est pas une base de données** : il ne garde que le dernier message « retain », pas l’historique.
!! Mettre **retain** sur une **commande** ([[vanne/cmd]]) : l’actionneur la ré-exécute à chaque reconnexion.`},
{h:'LoRa et LoRaWAN',cov:'hors',
simple:R`{{hors}}
- **LoRa** (*Long Range*) = **la façon de parler** à la radio (la modulation, couche physique). Imagine quelqu’un qui parle **très lentement** et **très distinctement** : on le comprend **de très loin**, même dans le bruit, mais il dit **peu de mots par minute**.
- **LoRaWAN** = **les règles de la conversation** par-dessus LoRa (protocole réseau) : qui parle, quand, comment c’est chiffré, comment ça arrive jusqu’à l’application.
En Europe, LoRa utilise la bande libre **868 MHz** : portée de **2 à 5 km en ville**, **10 à 15 km** (et plus) en campagne, **pile qui dure des années**… mais débit **minuscule** (≈ 0,25 à 5,5 kbit/s) et **petits messages** (quelques dizaines d’octets).
Le **facteur d’étalement SF** (7 à 12) règle le « parler lentement » : **SF12** = plus loin, mais message **≈ 20 à 30 fois plus long** à l’antenne qu’en SF7, donc plus de batterie consommée.
La loi impose un **rapport cyclique (duty cycle) de 1 %** sur la sous-bande principale : après **1 s** d’émission, l’objet doit se taire **99 s**.
**Architecture « étoile d’étoiles »** : les **capteurs** émettent → toutes les **passerelles** (gateways) à portée captent et relaient en IP (Ethernet, 4G) → le **serveur réseau** (*network server*) supprime les doublons, gère le débit (ADR) → le **serveur d’application** déchiffre les données → ton application (souvent via MQTT ou HTTP).`,
exam:R`- « **Justifier le choix de LoRaWAN** » : longue portée, faible consommation (pile), petits volumes, bande libre (pas d’abonnement).
- « **Calculer le nombre maximal de messages** » avec le temps d’émission (*time on air*) et le duty cycle.
- « **Coder la trame utile** (payload) » sur le moins d’octets possible (lien avec le thème Programmation : octets, masques).
- « **Choisir la classe** » A, B ou C selon que l’objet doit recevoir des ordres.
- « **Expliquer OTAA / ABP** » et les clés de chiffrement.`,
memo:R`| SF (125 kHz) | Débit ≈ | Charge utile max (EU) | Portée | Temps à l’antenne |
|---|---|---|---|---|
| SF7 | 5,5 kbit/s | 222 octets | + | ≈ 60 ms pour ~10 octets |
| SF10 | 1 kbit/s | 51 octets | ++ | ≈ 0,4 s |
| SF12 | 0,25 kbit/s | 51 octets | +++ | ≈ 1,5 s |
| Classe | Réception | Usage |
|---|---|---|
| A | 2 courtes fenêtres **juste après chaque émission** | capteurs sur pile (le plus économe, toujours supportée) |
| B | fenêtres **programmées** (balises des passerelles) | actionneurs sur pile qui doivent recevoir à heure fixe |
| C | **écoute permanente** | actionneurs alimentés sur secteur (éclairage public) |
| Notion | À retenir |
|---|---|
| OTAA | activation par **Join** : DevEUI + JoinEUI (AppEUI) + **AppKey** → clés de session générées (recommandé) |
| ABP | clés de session **écrites en dur** (DevAddr, NwkSKey, AppSKey) : plus simple, moins sûr |
| NwkSKey / AppSKey | AES-128 : intégrité (réseau) / chiffrement **de bout en bout** des données (application) |
| Duty cycle 1 % | temps d’émission max = **36 s par heure** (864 s par jour) |`,
pieges:R`!! LoRa ≠ LoRaWAN : LoRa est la **radio**, LoRaWAN le **protocole réseau**.
!! La passerelle **n’a pas d’adresse IP pour les capteurs** : elle relaie **aveuglément** tous les paquets vers le serveur réseau ; les capteurs n’ont **pas d’IP**.
!! « Monter en SF12 pour être tranquille » : portée ↑ mais temps d’antenne ×20 → **batterie** et **nombre de messages** ↓.
!! LoRaWAN n’est **pas fait** pour la vidéo, l’audio ou le temps réel.`},
{h:'Zigbee (802.15.4), Bluetooth et BLE',cov:'hors',
simple:R`{{hors}}
**Zigbee**, c’est **un réseau de talkies-walkies qui se passent le message de proche en proche** (réseau **maillé**, *mesh*) dans une maison ou un bâtiment.
- Il repose sur la norme **IEEE 802.15.4** (couches physique et MAC) ; Zigbee ajoute les couches réseau et application. (**Thread / Matter** utilisent aussi 802.15.4.)
- **2,4 GHz**, **250 kbit/s**, 10 à 100 m par saut, très basse consommation.
- Trois rôles : le **coordinateur** (un seul, crée le réseau), les **routeurs** (alimentés sur secteur : ampoules, prises, ils relaient) et les **end devices** (sur pile : capteurs qui dorment et ne relaient pas).
**Bluetooth**, c’est **la conversation à deux à courte distance** (≈ 10 m).
- **Bluetooth « classique »** (BR/EDR) : flux continu (casque audio, enceinte).
- **BLE** (*Bluetooth Low Energy*, depuis Bluetooth 4.0) : **petits paquets de temps en temps**, pile bouton qui dure des mois (balise, montre, capteur). BLE et classique **ne se parlent pas** directement.
En BLE, le capteur (**périphérique**) **s’annonce** (*advertising*) ; le smartphone (**central**) **scanne**, se connecte, puis lit les données rangées comme dans **un classeur** : le profil **GATT** contient des **services** (chapitres) qui contiennent des **caractéristiques** (fiches avec une valeur), chacune repérée par un **UUID**.`,
exam:R`- « **Comparer** Zigbee / BLE / Wi-Fi / LoRaWAN » (portée, débit, consommation, topologie) et **justifier un choix**.
- « **Identifier les rôles** » dans un réseau Zigbee (coordinateur, routeur, end device) ou BLE (central, périphérique).
- « **Lire la table GATT** » d’une datasheet (en anglais) : service, caractéristique, propriétés **Read / Write / Notify**, format des octets.
- « **Choisir des canaux** » Zigbee qui ne gênent pas le Wi-Fi.`,
memo:R`| | Zigbee | BLE | Bluetooth classique |
|---|---|---|---|
| Norme | IEEE 802.15.4 | Bluetooth ≥ 4.0 | Bluetooth BR/EDR |
| Bande | 2,4 GHz (canaux 11 à 26) | 2,4 GHz (40 canaux de 2 MHz, dont 37/38/39 pour l’annonce) | 2,4 GHz |
| Débit | 250 kbit/s | 1 Mbit/s (2 Mbit/s en BLE 5) | 1 à 3 Mbit/s |
| Portée | 10-100 m par saut | 10-50 m | ≈ 10 m |
| Topologie | **maillée** (mesh), étoile | point à point, diffusion, mesh possible | point à point |
| Conso | très faible | très faible | moyenne |
| Usage | domotique, GTB | capteurs, objets portés, balises | audio |
| Service / caractéristique BLE standard | UUID 16 bits |
|---|---|
| Heart Rate (service) / Heart Rate Measurement | 0x180D / 0x2A37 |
| Battery (service) / Battery Level | 0x180F / 0x2A19 |
- Canal Zigbee k : **\(f = 2405 + 5 \times (k - 11)\)** MHz. Canaux **15, 20, 25, 26** = entre / après les canaux Wi-Fi 1, 6, 11.`,
pieges:R`!! Un **end device** sur pile **ne relaie pas** : s’il n’y a que des capteurs sur pile, il n’y a pas de maillage.
!! Si le **coordinateur** tombe, on ne peut plus ajouter d’appareils (et selon le réseau, tout s’arrête) : c’est un point critique.
!! Notify ≠ Read : en **Notify**, c’est le capteur qui **pousse** la valeur quand elle change ; en Read, le central doit **demander**.
!! Les valeurs BLE sont souvent en **little-endian** (octet de poids faible en premier).`},
{h:'Réseaux cellulaires : 4G, 5G, LTE-M, NB-IoT',cov:'hors',
simple:R`{{hors}}
Le réseau cellulaire, c’est **le réseau de ton téléphone** : des **antennes relais** d’un **opérateur** (Orange, SFR, Bouygues, Free), une **carte SIM** (ou eSIM) et un **abonnement**. Avantage : **couverture nationale**, rien à installer. Inconvénient : **coût par objet** et consommation plus forte que LoRa.
- **4G (LTE)** : haut débit (dizaines à centaines de Mbit/s), latence ≈ 30 à 50 ms. Antenne = **eNodeB**.
- **5G** : antenne = **gNodeB**, trois « familles » d’usage :
  - **eMBB** : très haut débit (Gbit/s) ;
  - **URLLC** : latence ≈ **1 ms** et grande fiabilité (robots, véhicules, usine) ;
  - **mMTC** : **énormément d’objets** (jusqu’à 1 million / km²).
- **LTE-M** et **NB-IoT** = **la 4G version objets connectés** : faible débit, **modes veille profonde** (PSM, eDRX) pour tenir des années sur pile. **NB-IoT** traverse très bien les murs (compteurs en sous-sol) ; **LTE-M** gère la **mobilité** et un débit un peu plus élevé (≈ 1 Mbit/s).
Un objet 4G reçoit souvent une **IP privée de l’opérateur** (NAT opérateur) : on ne peut **pas** le joindre depuis Internet ; c’est **lui** qui se connecte (client MQTT, HTTPS) ou on passe par un **APN privé / VPN**.`,
exam:R`- « **Justifier le choix** de la 4G / LTE-M / NB-IoT » face à LoRaWAN ou au Wi-Fi (couverture, mobilité, débit, coût, autonomie).
- « **Citer un usage 5G** » adapté (URLLC pour la commande temps réel, mMTC pour l’IoT massif).
- « **Estimer le volume de données** mensuel » pour choisir un forfait.
- « **Estimer l’autonomie** » à partir des courants de la datasheet (veille / émission).`,
memo:R`| Techno | Bande | Portée | Débit | Conso | Coût | Topologie |
|---|---|---|---|---|---|---|
| Wi-Fi | 2,4 / 5 / 6 GHz libre | 30-50 m | très haut | forte | faible (pas d’abonnement) | étoile (AP) |
| BLE | 2,4 GHz libre | 10-50 m | 1-2 Mbit/s | très faible | faible | point à point |
| Zigbee | 2,4 GHz libre | 10-100 m/saut | 250 kbit/s | très faible | faible | maillée |
| LoRaWAN | 868 MHz libre | 2-15 km | 0,25-5,5 kbit/s | très faible | passerelle (ou opérateur) | étoile d’étoiles |
| NB-IoT | licence opérateur | km | dizaines de kbit/s | faible | abonnement / objet | cellulaire |
| LTE-M | licence opérateur | km | ≈ 1 Mbit/s | faible | abonnement / objet | cellulaire, mobilité |
| 4G / 5G | licence opérateur | km | Mbit/s → Gbit/s | forte | abonnement / objet | cellulaire |
- Bandes 5G en France : **700 MHz** (couverture), **3,5 GHz** (bande principale), **26 GHz** (ondes millimétriques).
- **Autonomie (h) = capacité (mAh) / courant moyen (mA)** ; \(I_{\text{moy}} = \dfrac{\sum I_k \, t_k}{t_{\text{total}}}\).`,
pieges:R`!! « 5G = juste plus de débit » : **faux**, la latence (URLLC) et le nombre d’objets (mMTC) comptent autant.
!! Oublier l’**abonnement par objet** : 200 capteurs NB-IoT = 200 SIM.
!! Croire qu’on peut joindre un objet 4G par son IP publique : il est **derrière le NAT de l’opérateur**.`},
{h:'Architectures : centralisée, décentralisée, répartie ; cloud et edge',cov:'hors',
simple:R`{{hors}}
- **Centralisée** = **un seul chef** : tout remonte vers **un** serveur (un broker, un SCADA, une BDD) qui décide. Simple et cohérent… mais si le chef tombe, **tout s’arrête** (point unique de défaillance, **SPOF**) et c’est un **goulot**.
- **Décentralisée** = **plusieurs chefs d’équipe** : chaque site a sa passerelle qui **décide localement** et envoie seulement une **synthèse** au siège. Une panne reste **locale**.
- **Répartie (distribuée)** = **une équipe qui se partage le travail** : plusieurs machines **coopèrent** et apparaissent comme **un seul système** (BDD répliquée, cluster de brokers, répartition de charge).
**Cloud ou edge ?** Pense à ton corps : si tu touches une plaque brûlante, ta main se retire **avant** que ton cerveau ait réfléchi — le **réflexe** est traité **localement** par la moelle épinière.
- **Cloud** = **le cerveau éloigné** : un datacenter (OVH, Azure, AWS…) avec énormément de puissance et de stockage, accessible de partout… mais **latence**, besoin d’**Internet**, coût récurrent, question de **souveraineté / RGPD**.
- **Edge** (périphérie) = **le réflexe** : le calcul est fait **sur l’objet ou la passerelle**, au plus près du capteur → réponse **immédiate**, fonctionne **sans Internet**, envoie **moins de données**, garde les données sensibles **sur place**.
- **Fog** = l’étage intermédiaire (serveur ou passerelle **du site**).`,
exam:R`- « **Identifier le type d’architecture** » sur un schéma et **le point unique de défaillance**.
- « **Justifier un traitement en edge** » (arrêt d’urgence, latence, coupure Internet, volume de données, confidentialité).
- « **Donner avantages / inconvénients** » du cloud pour le stockage historique.
- « **Calculer le débit économisé** » quand la passerelle envoie une moyenne au lieu de toutes les mesures.`,
memo:R`| Architecture | + | − | Exemple |
|---|---|---|---|
| Centralisée | simple, cohérente, une seule config | SPOF, goulot, dépend du lien | un broker MQTT unique |
| Décentralisée | pannes locales, autonomie des sites | cohérence, plus d’équipements | une passerelle par bâtiment |
| Répartie | disponibilité, montée en charge | complexité (synchronisation) | BDD répliquée, cluster |
| Traiter… | Quand ? |
|---|---|
| en **edge** | sécurité / temps réel (< 100 ms), lien Internet incertain, gros volumes bruts (vidéo), données personnelles |
| dans le **cloud** | historique long, tableaux de bord accessibles partout, calculs lourds (IA), corrélation multi-sites |`,
pieges:R`!! Edge et cloud sont **complémentaires** : le réflexe local + la synthèse dans le cloud.
!! Décentralisée ≠ répartie : décentralisée = **plusieurs centres indépendants** ; répartie = **des machines qui coopèrent** sur une même tâche.
!! Doubler un serveur ne supprime le SPOF que si le **basculement** est automatique (et que le lien réseau est lui aussi doublé).`},
{h:'Lire une doc technique en anglais : mini-glossaire',cov:'hors',
simple:R`{{hors}}
À l’E4, une partie de la documentation est **en anglais** et les questions sont **en français**. Pas besoin de tout traduire :
1. Lis **d’abord les questions** pour savoir quoi chercher.
2. Repère les **titres et les tableaux** (*Features*, *Electrical Characteristics*, *Pin Description*…).
3. Cherche les **mots-clés et les unités** (V, mA, °C, ms, dBm) : les nombres ne changent pas de langue.
4. Recopie la valeur **avec son unité** et cite la ligne du document.
Attention aux **faux amis** : *actually* = en fait ; *eventually* = finalement ; *sensible* = raisonnable (sensible se dit *sensitive*) ; *library* = bibliothèque ; *to support* = prendre en charge ; *billion* = milliard ; *current* = courant **électrique** (ou actuel).
Les spécifications utilisent des mots d’obligation précis : **shall / must** = obligatoire ; **should** = recommandé ; **may** = facultatif.`,
exam:R`- « **D’après la documentation** (en anglais), donner la plage de mesure / la tension d’alimentation / le temps de conversion… »
- « **Traduire et expliquer** la phrase… » ou « **Que signifie** le mot *duty cycle* dans ce contexte ? »
- Les questions restent **en français** et la réponse s’écrit **en français**.`,
memo:R`| Anglais | Français |
|---|---|
| datasheet | fiche technique |
| features | caractéristiques principales |
| absolute maximum ratings | valeurs limites absolues (à ne **jamais** dépasser) |
| recommended operating conditions | conditions normales de fonctionnement |
| supply voltage / current | tension / courant d’alimentation |
| power consumption · sleep mode | consommation · mode veille |
| min. / typ. / max. | minimum / typique / maximum |
| range · accuracy · resolution | étendue (plage) · précision (exactitude) · résolution |
| sensitivity · linearity · offset | sensibilité · linéarité · décalage |
| response time · settling time | temps de réponse · temps d’établissement |
| sampling rate · conversion time | fréquence d’échantillonnage · temps de conversion |
| pin · pull-up resistor · ground (GND) | broche · résistance de tirage · masse |
| rising / falling edge | front montant / descendant |
| LSB / MSB first | poids faible / poids fort en premier |
| default · reset value | par défaut · valeur à la mise sous tension |
| register · read-only · write-only | registre · lecture seule · écriture seule |
| duty cycle | rapport cyclique (temps d’activité / période) |
| throughput · bit rate · latency | débit utile · débit binaire · latence |
| payload · header · frame · packet | charge utile · en-tête · trame · paquet |
| acknowledge (ACK) · retry · timeout | accusé de réception · nouvel essai · délai d’attente dépassé |
| handshake | poignée de main (négociation) |
| publish · subscribe · broker | publier · s’abonner · courtier (serveur MQTT) |
| gateway · end device · node | passerelle · objet terminal · nœud |
| to set · to clear · to toggle | mettre à 1 · mettre à 0 · inverser |
| to enable · to disable | activer · désactiver |
| thread · lock · deadlock | fil d’exécution · verrou · interblocage |
| socket · to bind · to listen | point de connexion · attacher · écouter |
| requirement · stakeholder | exigence · partie prenante |
| acceptance test · test report | test de recette · rapport de test |
| shall / should / may | doit / devrait (recommandé) / peut |
| TBD · N/A | à définir · non applicable |`,
pieges:R`!! **Absolute maximum ratings** ≠ conditions de fonctionnement : on ne conçoit **jamais** à la valeur max absolue.
!! Le séparateur décimal anglais est le **point** : « 3.3 V » = 3,3 V ; « 1,000 » = **mille**, pas un !
!! **Should** n’est pas une obligation : c’est **shall** / **must** qui obligent.`}
],
docs:{
serres:['DT1 — Supervision de serres connectées (MQTT)',R`La société **AgriSens** supervise **3 serres**. Chaque serre possède un boîtier **ESP32** (Wi-Fi, VLAN 40 « IoT ») qui mesure la température et l’humidité et commande une **vanne d’arrosage**.
- Broker **Mosquitto** sur le serveur **192.168.40.10** (nom [[broker.agrisens.local]]).
- Topics : [[serres/<n>/temp]] (°C), [[serres/<n>/hum]] (%), [[serres/<n>/vanne/cmd]] (« OUVRIR » ou « FERMER »), [[serres/<n>/vanne/etat]], avec n = 1, 2 ou 3.
- Un **tableau de bord Node-RED** (sur le même serveur) affiche toutes les mesures ; une **application Python** enregistre les températures en base de données.
- Les ESP32 publient une mesure **toutes les 60 s**.`],
mqtten:['DT2 — MQTT v3.1.1 : extrait adapté de la spécification (en anglais)',R`**Topic wildcards.** The number sign ([[#]]) is a multi-level wildcard: it matches any number of levels within a topic and **must be the last character** of the topic filter. The plus sign ([[+]]) is a single-level wildcard: it matches exactly one topic level. Wildcards **may be used in subscriptions only**; a client **must not** publish to a topic name that contains a wildcard.
**Retained messages.** If the RETAIN flag is set to 1 in a PUBLISH packet, the server **must store** the message and its QoS so that it can be delivered to **future subscribers** whose subscriptions match its topic. Only the **last** retained message of a topic is kept.
**Quality of Service.** The QoS delivered to a subscriber is the **minimum** of the QoS of the published message and the QoS granted for the subscription.
**Will message.** When a client connects, it **may** specify a Will message. The server **shall** publish this message when the network connection is closed **without** a DISCONNECT packet (e.g. power failure, keep alive timeout).
**Keep alive.** If the server does not receive any packet from the client within **one and a half times** the Keep Alive period, it **shall** disconnect the client.`],
loraen:['DT3 — Module LoRaWAN « LRM-868 » : extrait de datasheet (en anglais)',R`**Features**
- LoRaWAN 1.0.3 Class A and Class C end device, EU868 band (863–870 MHz)
- Supply voltage: **2.1 V to 3.6 V** (typ. 3.3 V)
- TX output power: up to **+14 dBm**; RX sensitivity: **−137 dBm** (SF12, 125 kHz)
- Activation: OTAA (recommended) or ABP
**Current consumption (typ., 3.3 V)**
| Mode | Current |
|---|---|
| Sleep | 1.5 µA |
| RX | 11 mA |
| TX @ +14 dBm | 38 mA |
**Time on air** for a **12-byte** application payload (125 kHz):
| SF7 | SF8 | SF9 | SF10 | SF11 | SF12 |
|---|---|---|---|---|---|
| 61.7 ms | 113.2 ms | 205.8 ms | 411.6 ms | 823.3 ms | 1482.8 ms |
**Note:** In the EU868 band, end devices **shall** comply with a **1 % duty cycle** per sub-band. The module enforces the duty cycle automatically: a transmit request is **rejected** (error [[no_free_ch]]) if the limit would be exceeded.`],
bleen:['DT4 — Capteur BLE « ThermoTag » : profil GATT (en anglais)',R`The ThermoTag is a BLE 5.0 **peripheral**. It advertises every **1 s** with the local name [[ThermoTag-xxxx]] and accepts **one** central connection at a time.
| Service | UUID | Characteristic | UUID | Properties | Format |
|---|---|---|---|---|---|
| Environmental Sensing | 0x181A | Temperature | 0x2A6E | Read, Notify | sint16, **little-endian**, resolution **0.01 °C** |
| Environmental Sensing | 0x181A | Humidity | 0x2A6F | Read, Notify | uint16, little-endian, resolution 0.01 % |
| Battery | 0x180F | Battery Level | 0x2A19 | Read | uint8, 0–100 % |
| ThermoTag Config | custom | Measurement Interval | custom | Read, **Write** | uint16, seconds (default 60) |
**Notifications** are sent only when the central has **enabled** them (by writing 0x0001 to the CCCD descriptor). Battery life: **up to 2 years** on a CR2032 cell at a 60 s interval.`],
cellen:['DT5 — Modem LTE-M / NB-IoT « CM-200 » : extrait de datasheet (en anglais)',R`**Supported networks:** LTE Cat-M1 and NB-IoT (Cat-NB2), 3GPP Release 14. Power Saving Mode (**PSM**) and extended DRX (**eDRX**).
**Typical current consumption at 3.6 V**
| Mode | Current | Comment |
|---|---|---|
| PSM (deep sleep) | **3 µA** | RTC running, network registration kept |
| Idle (connected, waiting) | **10 mA** | after each transmission, before entering PSM |
| TX burst @ 23 dBm | **220 mA** | average during data transmission |
**Recommended usage:** the device wakes up, attaches to the network, sends its data (**≈ 2 s** of transmission), stays **≈ 10 s** in idle mode, then goes back to PSM.
**Battery derating:** designers **should** use only **80 %** of the nominal battery capacity (self-discharge, temperature, ageing).`]
},
ex:[
/* ---------- 🟢 Échauffement ---------- */
[1,'Qui publie, qui s’abonne ?','@serres',R`**Q1.** a) Quel équipement joue le rôle de **broker** ? b) Citer les **publieurs** et les **abonnés** du système (pour les mesures et pour la vanne). c) Sur quel port TCP le broker écoute-t-il **sans** chiffrement ? Et **avec** TLS ?`,R`Repère « qui envoie » (publish) et « qui veut recevoir » (subscribe). Un même client peut faire les deux.`,R`Le broker est le serveur central ; tous les autres sont des clients.`,R`a) Le **serveur 192.168.40.10** (Mosquitto) est le **broker**.
b)
- Mesures : les **ESP32 publient** [[serres/n/temp]] et [[serres/n/hum]] ; **Node-RED** et l’**application Python** sont **abonnés**.
- Vanne : **Node-RED publie** [[serres/n/vanne/cmd]] ; l’**ESP32 s’abonne** à ce topic, puis **publie** l’état sur [[serres/n/vanne/etat]].
> Un ESP32 est donc à la fois **publieur** (mesures) et **abonné** (commandes).
c) **1883** en clair, **8883** avec TLS.`,2],
[1,'Jokers MQTT','@serres',R`Pour chaque abonnement, lister les topics reçus parmi : [[serres/1/temp]], [[serres/2/temp]], [[serres/2/hum]], [[serres/2/vanne/cmd]], [[serres/3/vanne/etat]].
a) [[serres/+/temp]] b) [[serres/2/#]] c) [[serres/+/vanne/+]] d) [[serres/+]] e) [[#]]`,R`[[+]] = exactement **un** niveau ; [[#]] = **tous** les niveaux suivants.`,R`Compte les niveaux séparés par [[/]].`,R`| Abonnement | Topics reçus |
|---|---|
| a) [[serres/+/temp]] | serres/1/temp, serres/2/temp |
| b) [[serres/2/#]] | serres/2/temp, serres/2/hum, serres/2/vanne/cmd |
| c) [[serres/+/vanne/+]] | serres/2/vanne/cmd, serres/3/vanne/etat |
| d) [[serres/+]] | **aucun** (tous les topics ont 3 ou 4 niveaux, [[+]] n’en remplace qu’un) |
| e) [[#]] | **tous** |`,2],
[1,'Choisir la QoS','',R`Choisir la QoS MQTT (0, 1 ou 2) et justifier :
a) une température publiée toutes les 10 s pour une courbe ;
b) une **alarme incendie** ;
c) une commande « **ajouter 1 crédit** » à un compteur de lavage (ne doit jamais être comptée deux fois).`,R`QoS 0 : peut se perdre. QoS 1 : arrive toujours, parfois en double. QoS 2 : exactement une fois.`,R`Que se passe-t-il si le message est **perdu** ? Et s’il arrive **en double** ?`,R`a) **QoS 0** : une mesure perdue est remplacée 10 s plus tard ; on économise réseau et batterie.
b) **QoS 1** : l’alarme **doit arriver** ; un doublon n’est pas grave (on reçoit l’alarme deux fois).
c) **QoS 2** : un doublon créerait **2 crédits** → il faut « **exactement une fois** ».`,2],
[1,'LoRa ou LoRaWAN ?','',R`Pour chaque phrase, dire si elle concerne **LoRa** (la modulation radio) ou **LoRaWAN** (le protocole réseau) :
a) utilise un facteur d’étalement SF7 à SF12 ; b) définit les classes A, B et C ; c) chiffre les données avec l’AppSKey ; d) émet dans la bande 868 MHz ; e) prévoit l’activation OTAA ; f) un serveur réseau supprime les paquets en double.`,R`LoRa = la façon de transmettre les bits à la radio. LoRaWAN = les règles autour (qui, quand, sécurité, serveurs).`,R`Ce qui touche à la radio pure → LoRa.`,R`a) **LoRa** (paramètre de modulation) · b) **LoRaWAN** · c) **LoRaWAN** · d) **LoRa** (couche physique) · e) **LoRaWAN** · f) **LoRaWAN** (network server).`,2],
[1,'Associer une technologie à un usage','',R`Associer chaque besoin à la technologie la plus adaptée : **Wi-Fi**, **BLE**, **Zigbee**, **LoRaWAN**, **NB-IoT**, **5G URLLC**.
1. Ampoules et interrupteurs d’une maison qui relaient les messages entre eux.
2. Capteurs d’humidité dans des champs à 4 km de la ferme, sur pile, 1 mesure / 15 min.
3. Bracelet qui envoie la fréquence cardiaque au smartphone.
4. Caméras de surveillance d’un entrepôt.
5. Compteurs d’eau en sous-sol, partout dans une ville, sans passerelle à installer.
6. Pilotage à distance de robots d’usine avec une latence de quelques ms.`,R`Regarde : portée, débit, énergie, topologie, besoin d’un opérateur.`,R`La vidéo demande du débit ; le maillage, c’est Zigbee ; « sans passerelle » → réseau d’opérateur.`,R`1. **Zigbee** (maillage, routeurs sur secteur) · 2. **LoRaWAN** (longue portée, pile, petits messages) · 3. **BLE** (courte portée, pile, smartphone) · 4. **Wi-Fi** (débit vidéo) · 5. **NB-IoT** (réseau opérateur, très bonne pénétration en sous-sol) · 6. **5G URLLC** (latence ≈ 1 ms).`,2],
[1,'Vocabulaire d’une datasheet (doc en anglais)','@loraen',R`À l’aide du DT3 (en anglais) :
a) Traduire : *supply voltage*, *sleep*, *time on air*, *duty cycle*, *shall*.
b) Entre quelles tensions peut-on alimenter le module ? c) Quelle est sa consommation en veille ? d) Que fait le module si on lui demande d’émettre alors que la limite de 1 % est atteinte ?`,R`Cherche les mots dans le glossaire de la fiche « Lire une doc en anglais ».`,R`*rejected* = refusé.`,R`a) *supply voltage* = **tension d’alimentation** ; *sleep* = **veille** ; *time on air* = **temps d’émission à l’antenne** ; *duty cycle* = **rapport cyclique** (part du temps où l’on émet) ; *shall* = **doit** (obligation).
b) De **2,1 V à 3,6 V** (typique 3,3 V).
c) **1,5 µA** (typique, sous 3,3 V).
d) Il **refuse** l’émission et renvoie l’erreur [[no_free_ch]] (pas de canal libre).`,2],
/* ---------- 🟠 Examen ---------- */
[2,'Commandes mosquitto','@serres',R`**Q2.** Depuis un PC d’administration :
a) écrire la commande qui affiche **toutes les températures de toutes les serres**, avec le nom du topic ;
b) écrire la commande qui **ouvre la vanne de la serre 2** avec la QoS 1 ;
c) un technicien propose d’ajouter l’option [[-r]] (retain) à la commande b. Est-ce une bonne idée ?`,R`[[mosquitto_sub]] pour écouter, [[mosquitto_pub]] pour publier. [[-t]] topic, [[-m]] message, [[-q]] QoS, [[-v]] affiche le topic.`,R`Que se passerait-il au redémarrage de l’ESP32 avec un message retenu ?`,R`a)
~~~sh
mosquitto_sub -h 192.168.40.10 -t 'serres/+/temp' -v
~~~
b)
~~~sh
mosquitto_pub -h 192.168.40.10 -t serres/2/vanne/cmd -m OUVRIR -q 1
~~~
c) **Non.** Avec retain, le broker garde « OUVRIR » : à **chaque reconnexion** de l’ESP32 (coupure Wi-Fi, redémarrage), il recevrait de nouveau l’ordre et **rouvrirait la vanne** alors que quelqu’un l’a peut-être fermée entre-temps. Le retain convient à un **état** ([[vanne/etat]]), pas à une **commande**.`,3],
[2,'Lire la spécification MQTT (doc en anglais)','@mqtten',R`À l’aide du DT2 (en anglais) :
a) Le filtre [[serres/#/temp]] est-il valide ? Justifier avec une phrase du document.
b) Un ESP32 publie en QoS 2 ; Node-RED est abonné en QoS 0. Avec quelle QoS Node-RED reçoit-il le message ?
c) La serre 3 publie [[serres/3/vanne/etat]] = « FERMEE » avec RETAIN = 1, puis « OUVERTE » avec RETAIN = 1. Un nouveau client s’abonne : que reçoit-il immédiatement ?
d) Le keep alive vaut 60 s. Au bout de combien de temps sans paquet le broker déconnecte-t-il le client ? Que publie-t-il alors si un *Will message* a été défini ?`,R`Repère les mots *must*, *shall*, *minimum*, *last*, *one and a half*.`,R`*one and a half times* = 1,5 fois.`,R`a) **Non** : « the number sign … **must be the last character** of the topic filter ». [[#]] doit être en dernier.
b) **QoS 0** : la QoS reçue est le **minimum** des deux (min(2, 0) = 0).
c) Seulement **« OUVERTE »** : le broker ne garde que le **dernier** message retenu (« only the last retained message … is kept »).
d) **\(1{,}5 \times 60 = 90 \,\text{s}\)**. Le broker publie alors le **Will message** (testament, ex : « hors ligne ») car la connexion a été coupée **sans DISCONNECT**.`,3],
[2,'Duty cycle LoRaWAN (doc en anglais)','@loraen',R`Un capteur envoie **12 octets** utiles en **SF10**.
a) Relever le temps d’émission d’un message dans le DT3.
b) Combien de messages au maximum par **heure** avec un duty cycle de **1 %** ?
c) Le capteur est à la limite de portée et passe en **SF12** : combien de messages par heure maintenant ?
d) Le client veut une mesure **toutes les minutes**. Quel SF maximal peut-on utiliser ?
e) Le capteur doit pouvoir recevoir un ordre « recalibrer » quand il veut, mais il est sur pile. Quelle classe LoRaWAN choisir ?`,R`1 % d’une heure = 36 s d’émission autorisée.`,R`\(N_{\max} = \dfrac{36\,\text{s}}{t_{\text{message}}}\).`,R`a) **411,6 ms**.
b) \(36 \,\text{s} / 0{,}4116 \,\text{s} \approx 87{,}5\) → **87 messages / heure**.
c) \(36 / 1{,}4828 \approx 24{,}3\) → **24 messages / heure**.
d) 60 messages / heure → chaque message doit durer **≤ \(36 / 60 = 0{,}6 \,\text{s}\)** → **SF10** (411,6 ms) convient ; SF11 (823,3 ms) non. **SF maximal = SF10**.
e) **Classe A** : le capteur reçoit l’ordre dans les fenêtres de réception **juste après** sa prochaine émission (au plus une minute d’attente), et c’est la classe la plus économe. La classe C écoute en permanence : impossible sur pile.`,4],
[2,'Lire le profil GATT d’un capteur BLE (doc en anglais)','@bleen',R`À l’aide du DT4 (en anglais) :
a) Le ThermoTag est-il *central* ou *peripheral* ? Qui joue l’autre rôle ?
b) Quel service et quelle caractéristique contiennent la température ? Quelles opérations sont possibles ?
c) Le smartphone reçoit les deux octets [[F2 08]] de la caractéristique Temperature. Calculer la température.
d) Comment changer la période de mesure à 5 minutes ? Quelle valeur écrire ?
e) Pourquoi le smartphone ne reçoit-il aucune notification alors qu’il est connecté ?`,R`*little-endian* : l’octet de poids faible arrive **en premier**.`,R`Valeur brute 0x08F2, puis multiplier par 0,01 °C.`,R`a) **Périphérique** (*peripheral*) : il s’annonce. Le **smartphone** est le **central** (il scanne et se connecte).
b) Service **Environmental Sensing (0x181A)**, caractéristique **Temperature (0x2A6E)** : **Read** (lecture à la demande) et **Notify** (le capteur envoie la valeur tout seul).
c) Little-endian → valeur = **0x08F2** = \(8 \times 256 + 242\) = **2290** → \(2290 \times 0{,}01\) = **22,90 °C**.
d) Écrire dans **Measurement Interval** (propriété Write) la valeur **300** (secondes), soit 0x012C, envoyée en little-endian : [[2C 01]].
e) Les notifications doivent d’abord être **activées** par le central en écrivant **0x0001 dans le descripteur CCCD** (« only when the central has enabled them »).`,4],
[2,'Rôles dans un réseau Zigbee','',R`Un bâtiment est équipé en Zigbee : une **box domotique** reliée au réseau IP, **12 prises connectées** (secteur), **8 ampoules** (secteur) et **20 détecteurs d’ouverture** (sur pile).
a) Donner le rôle Zigbee de chaque équipement.
b) Un détecteur est trop loin de la box : comment son message peut-il arriver quand même ?
c) Pourquoi les détecteurs ne relaient-ils pas les messages des autres ?
d) Le Wi-Fi du bâtiment utilise les canaux **1, 6 et 11**. Proposer un canal Zigbee (k entre 11 et 26) et calculer sa fréquence.`,R`Coordinateur = celui qui crée le réseau ; routeurs = alimentés sur secteur ; end devices = sur pile.`,R`\(f = 2405 + 5 \times (k - 11) \,\text{MHz}\).`,R`a) Box = **coordinateur** ; prises et ampoules = **routeurs** ; détecteurs = **end devices**.
b) Grâce au **maillage** : il envoie à la **prise ou l’ampoule la plus proche** (routeur), qui relaie de proche en proche jusqu’au coordinateur.
c) Ils sont sur **pile** : pour durer, ils **dorment** presque tout le temps, donc ils ne peuvent pas écouter et relayer.
d) Canal **25** : \(f = 2405 + 5 \times 14\) = **2475 MHz**, au-dessus du canal Wi-Fi 11 (2462 MHz ± 11 MHz → jusqu’à 2473 MHz). (Le canal 15 = 2425 MHz, entre les canaux 1 et 6, convient aussi.)`,3],
[2,'Edge ou cloud ?','',R`Pour chaque traitement, dire s’il doit être fait **en edge** (sur l’objet / la passerelle locale) ou **dans le cloud**, et justifier :
a) arrêter un convoyeur quand un capteur détecte une main dans la zone dangereuse ;
b) afficher l’historique de consommation sur 3 ans de 40 sites ;
c) compter les personnes dans un hall à partir d’une caméra, sans conserver d’images ;
d) prévoir les pannes avec un modèle d’IA entraîné sur les données de toutes les usines.`,R`Pose-toi trois questions : faut-il réagir vite ? faut-il fonctionner sans Internet ? les données sont-elles lourdes ou personnelles ?`,R`Le réflexe se fait près du capteur, la réflexion globale à distance.`,R`a) **Edge** : sécurité des personnes → réaction en quelques ms, **même si Internet est coupé**.
b) **Cloud** : gros volume historique, **multi-sites**, accessible partout.
c) **Edge** : la vidéo est lourde **et** personnelle (RGPD) → on calcule le nombre sur place et on n’envoie que le **chiffre** (*privacy by design*).
d) **Cloud** (entraînement) : besoin de **beaucoup de calcul** et des données de **toutes** les usines. Le modèle entraîné peut ensuite être **déployé en edge** pour la détection en temps réel.`,3],
[2,'Sécuriser un broker MQTT','@serres',R`Une capture Wireshark montre un paquet **CONNECT** vers 192.168.40.10:**1883** dans lequel on lit [[Username: serre2]] et [[Password: serre2]].
a) Expliquer les deux problèmes de sécurité visibles.
b) Proposer **quatre mesures** pour sécuriser le broker.
c) Écrire les lignes de [[mosquitto.conf]] qui activent TLS sur 8883 et interdisent les connexions anonymes.`,R`Port 1883 = en clair. Que vaut le mot de passe ?`,R`Pense : chiffrement, authentification, autorisation (ACL), filtrage réseau.`,R`a) 1. Port **1883 = pas de chiffrement** : identifiants et données **lisibles** par toute personne qui capture le trafic. 2. Mot de passe **identique à l’identifiant** : trivial à deviner.
b)
- **TLS sur 8883** (certificat serveur signé par une AC interne) ;
- **mots de passe robustes et uniques** par objet (ou **certificats clients**) ;
- **ACL par topic** : la serre 2 ne peut écrire que dans [[serres/2/#]] ;
- **pare-feu / VLAN** : seul le VLAN IoT atteint le port 8883 ; 1883 fermé.
c)
~~~sh
listener 8883
cafile   /etc/mosquitto/certs/ca.crt
certfile /etc/mosquitto/certs/broker.crt
keyfile  /etc/mosquitto/certs/broker.key
allow_anonymous false
password_file /etc/mosquitto/passwd
acl_file /etc/mosquitto/acl
~~~
Exemple de fichier ACL :
~~~sh
user serre2
topic write serres/2/#
topic read  serres/2/vanne/cmd
~~~`,4],
/* ---------- 🔴 Hard ---------- */
[3,'Client Python : arrosage automatique','@serres',R`**Q3.** Écrire un programme Python (**paho-mqtt**) qui :
- se connecte au broker avec l’utilisateur [[auto]] / [[Arr0s@ge!]] ;
- s’abonne aux températures de **toutes** les serres (QoS 1) ;
- dès qu’une température dépasse **30 °C**, publie « OUVRIR » sur la vanne **de la même serre** (QoS 1, sans retain).`,R`Le numéro de serre est le 2ᵉ niveau du topic : [[msg.topic.split("/")]].`,R`Convertir le payload : [[float(msg.payload.decode())]].`,R`~~~py
import paho.mqtt.client as mqtt

def on_message(client, userdata, msg):
    niveaux = msg.topic.split("/")          # ["serres", "2", "temp"]
    serre = niveaux[1]
    temp = float(msg.payload.decode())
    if temp > 30:
        client.publish("serres/" + serre + "/vanne/cmd", "OUVRIR", qos=1)
        print("Serre", serre, ":", temp, "°C -> vanne ouverte")

c = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
c.username_pw_set("auto", "Arr0s@ge!")
c.on_message = on_message
c.connect("192.168.40.10", 1883, 60)
c.subscribe("serres/+/temp", qos=1)
c.loop_forever()
~~~
- Abonnement avec [[+]] → un seul abonnement pour les 3 serres (et les futures).
- Pas de retain (c’est une **commande**).
- Amélioration : ne publier qu’**une fois** (mémoriser l’état de la vanne) et passer en **8883 / TLS**.`,5],
[3,'Autonomie d’un capteur NB-IoT (doc en anglais)','@cellen',R`Un capteur de niveau de cuve utilise le modem CM-200 et envoie **24 messages par jour**, selon l’usage recommandé du DT5. Pile : **2 600 mAh**.
a) Calculer la charge consommée **par jour** (en mAh) en émission, en idle et en PSM.
b) En déduire l’autonomie en jours, en appliquant la recommandation du document sur la capacité.
c) Quel poste consomme le plus ? Proposer deux pistes pour augmenter l’autonomie.`,R`Charge (mAh) = courant (mA) × durée (h).`,R`PSM ≈ le reste de la journée : \(86\,400 \,\text{s} - 24 \times (2 + 10) \,\text{s}\).`,R`a)
- Émission : \(24 \times 2 \,\text{s} = 48 \,\text{s} = 0{,}01333 \,\text{h} \times 220 \,\text{mA}\) = **2,93 mAh**
- Idle : \(24 \times 10 \,\text{s} = 240 \,\text{s} = 0{,}0667 \,\text{h} \times 10 \,\text{mA}\) = **0,67 mAh**
- PSM : \(86\,400 - 288 = 86\,112 \,\text{s} = 23{,}92 \,\text{h} \times 0{,}003 \,\text{mA}\) = **0,072 mAh**
- **Total ≈ 3,67 mAh / jour**
b) Capacité utile = \(80 \,\% \times 2\,600\) = **2 080 mAh** (« designers should use only 80 % »). Autonomie = 2 080 / 3,67 ≈ **567 jours ≈ 1,5 an**.
c) L’**émission** (≈ 80 % du total). Pistes : **envoyer moins souvent** (ou seulement si le niveau change, ou regrouper plusieurs mesures par message), **réduire la taille** des messages / le temps d’émission, réduire la durée d’idle. La veille PSM est négligeable.`,5],
[3,'Choisir la radio d’un vignoble connecté','',R`Un domaine viticole de **40 ha** veut **60 capteurs** (température, humidité du sol), sur **pile**, à **jusqu’à 2 km** du chai (où il y a l’électricité et une box fibre). Chaque capteur envoie **10 octets toutes les 15 min**.
a) Comparer Wi-Fi, Zigbee, NB-IoT et LoRaWAN pour ce besoin et choisir.
b) Vérifier que le duty cycle de 1 % est respecté en SF10 (temps d’émission ≈ 0,37 s).
c) Décrire l’architecture complète, du capteur jusqu’au tableau de bord.`,R`Critères : portée, énergie, coût par capteur, infrastructure à installer.`,R`Nombre de messages par jour = \(24 \times 4\).`,R`a)
| Techno | Portée 2 km | Pile | Coût | Verdict |
|---|---|---|---|---|
| Wi-Fi | ✗ (≈ 50 m) | ✗ (trop gourmand) | — | non |
| Zigbee | ✗ seul (100 m/saut, il faudrait des routeurs alimentés dans les vignes) | ✓ | — | non |
| NB-IoT | ✓ si couverture | ✓ | **60 abonnements** | possible mais coûteux |
| **LoRaWAN** | ✓ (km) | ✓ (années) | 1 passerelle, pas d’abonnement | **choisi** |
b) \(96 \times 0{,}37\,\text{s} = 35{,}5\,\text{s}\) par jour. Limite 1 % : \(0{,}01 \times 86\,400 = 864\,\text{s}\) par jour → **largement respecté** (≈ 4 % de la limite).
c) **Capteurs LoRaWAN** (classe A, OTAA) → **passerelle LoRaWAN** sur le toit du chai (antenne en hauteur), reliée en **Ethernet** à la box → **serveur réseau** (ex : ChirpStack sur un serveur local, ou TTN) → **serveur d’application** qui déchiffre → publication **MQTT** (8883) → **base de données** + **tableau de bord** web (HTTPS).`,5],
[3,'Coder un payload LoRaWAN','',R`Un capteur doit envoyer : une **température** de −40,0 à +85,0 °C (au **dixième**), une **humidité** de 0 à 100 % (au **demi-pourcent**) et la **tension pile** de 2,00 à 3,60 V (au **centième**).
a) Proposer un codage binaire compact (nombre d’octets par grandeur).
b) Coder la mesure : **21,7 °C**, **63,5 %**, **3,30 V**. Donner la trame en hexadécimal.
c) Comparer avec la chaîne JSON [[{"t":21.7,"h":63.5,"b":3.3}]].
d) Écrire la fonction Python de décodage. Que donne la température −5,3 °C en hexadécimal ?`,R`Multiplie pour obtenir des entiers : \(T \times 10\), \(H \times 2\), \((U - 2{,}00) \times 100\).`,R`\(T \times 10\) va de −400 à 850 → entier **signé** sur 2 octets.`,R`a) \(- T \times 10\) ∈ [−400 ; 850] → **int16 signé, 2 octets**
- \(H \times 2\) ∈ [0 ; 200] → **uint8, 1 octet**
- \((U - 2{,}00) \times 100\) ∈ [0 ; 160] → **uint8, 1 octet**
→ **4 octets** au total.
b) T : 217 = **0x00D9** ; H : \(63{,}5 \times 2 = 127\) = **0x7F** ; U : \((3{,}30 - 2{,}00) \times 100 = 130\) = **0x82** → trame [[00 D9 7F 82]].
c) La chaîne JSON fait **27 octets** : presque **7 fois plus** → temps d’antenne, batterie et duty cycle gaspillés. (En SF12, la charge utile max est de 51 octets.)
d)
~~~py
def decoder(p: bytes):
    t = int.from_bytes(p[0:2], "big", signed=True) / 10
    h = p[2] / 2
    u = 2.00 + p[3] / 100
    return t, h, u

print(decoder(bytes.fromhex("00D97F82")))   # (21.7, 63.5, 3.3)
~~~
−5,3 °C → −53 en complément à deux sur 16 bits : 65 536 − 53 = 65 483 = **0xFFCB**.`,5],
[3,'Séquence MQTT avec QoS 1 et testament','@mqtten',R`Écrire le **diagramme de séquence** (acteurs : **ESP32 serre 2**, **Broker**, **Node-RED** déjà abonné à [[serres/#]]) du scénario :
1. l’ESP32 se connecte avec un *keep alive* de 60 s et un *Will message* « HORS LIGNE » (retain) sur [[serres/2/statut]] ;
2. il publie la température 24,1 en QoS 1 ;
3. il est ensuite **débranché brutalement**.`,R`QoS 1 : PUBLISH puis PUBACK entre chaque paire « émetteur → broker » et « broker → abonné ».`,R`Le testament est publié **par le broker** après 1,5 × keep alive.`,R`~~~uml
participant "ESP32 serre 2" as E
participant Broker as B
participant "Node-RED" as N
E -> B : CONNECT(keepAlive=60, will=serres/2/statut "HORS LIGNE", retain)
B --> E : CONNACK
E -> B : PUBLISH(serres/2/temp, "24.1", QoS1, id=1)
B --> E : PUBACK(id=1)
B -> N : PUBLISH(serres/2/temp, "24.1", QoS1)
N --> B : PUBACK
note over E : coupure d'alimentation (pas de DISCONNECT)
note over B : aucun paquet pendant 1,5 x 60 = 90 s
B -> N : PUBLISH(serres/2/statut, "HORS LIGNE")
~~~
- Le **PUBACK** existe sur **chaque tronçon** (ESP32 → broker, broker → Node-RED).
- C’est le **broker** qui publie le testament, puisque l’ESP32 est éteint.
- Grâce au **retain**, un tableau de bord qui se connecte plus tard verra aussi « HORS LIGNE ».`,4],
/* ---------- ajouts 2.5.0 : toujours à la fin, pour garder les numéros des exercices ---------- */
[1,'Badge, bracelet, étiquette : quelle radio ?','',R`Un festival utilise des **bracelets de paiement sans contact**. Trois technologies d’identification existent : **125 kHz** (RFID basse fréquence), **13,56 MHz** (NFC) et **868 MHz** (RFID UHF).
a) Laquelle un smartphone sait-il lire ? b) Pour payer, pourquoi une portée de **quelques centimètres** est-elle un avantage ? c) Le bracelet n’a pas de pile : d’où vient son énergie ? d) Son identifiant (UID) fait **4 octets** : combien de valeurs différentes ? e) Le lecteur accepte le paiement **sur la seule base de l’UID**. Quel est le risque ?`,R`Il faut distinguer les technologies, puis dire pourquoi un identifiant n’est pas une preuve.`,R`4 octets = 32 bits. Un UID se lit sans mot de passe.`,R`a) Le **NFC (13,56 MHz)**.
b) Il faut un **geste volontaire** : le lecteur ne débite pas quelqu’un qui passe à côté, et risque moins de lire le bracelet du voisin.
c) Du **champ magnétique du lecteur** : la bobine du bracelet en tire son alimentation (étiquette **passive**).
d) \(2^{32}\) = **4 294 967 296** valeurs.
e) L’UID est transmis **en clair** : il peut être **lu puis copié** sur une autre étiquette. Il **identifie**, il n’**authentifie** pas. Il faut une puce avec **clé secrète** et échange chiffré, et un contrôle du solde côté serveur.`,3],
[1,'Classe A, B ou C ?','',R`Choisir la classe LoRaWAN et justifier :
a) un capteur d’humidité du sol sur pile ; b) un **lampadaire** sur secteur qui doit s’allumer dès qu’on le lui ordonne ; c) une **vanne sur pile** qui doit pouvoir être commandée à des instants prévus d’avance.
d) Un capteur de classe A émet toutes les **30 minutes**. Le serveur veut lui envoyer un ordre : combien de temps peut-il devoir attendre ?`,R`Qui écoute, et quand ? Plus un objet écoute, plus il consomme.`,R`En classe A, l’objet n’écoute que juste après avoir parlé.`,R`a) **Classe A** : il n’écoute que juste après ses émissions, c’est la plus économe.
b) **Classe C** : écoute permanente, donc ordre reçu tout de suite. Possible car il est **sur secteur**.
c) **Classe B** : des fenêtres d’écoute **programmées**, calées sur les balises des passerelles.
d) Jusqu’à **30 minutes** : l’ordre attend la **prochaine émission** du capteur.`,2],
[1,'Lire un message JSON de capteur','',R`Une passerelle publie ce message :
~~~json
{"id": "cuve-07", "niveau": 62.5, "pile": 3.41, "alarmes": ["niveau_bas"], "ts": 1798797600}
~~~
a) Donner le **type** de chaque valeur. b) Écrire en Python les lignes qui affichent le niveau et la **première** alarme. c) [[ts]] est un nombre de secondes depuis le 1er janvier 1970 (UTC). Il correspond au 1er janvier 2027 à 10 h 00 **UTC** : quelle heure afficher en France ce jour-là ?`,R`Il faut reconnaître texte, nombre et liste, puis lire deux valeurs.`,R`Le texte est entre guillemets, une liste entre crochets. En hiver, la France est en UTC+1.`,R`a) [[id]] : **chaîne** · [[niveau]] et [[pile]] : **nombres décimaux** · [[alarmes]] : **tableau** (liste) de chaînes · [[ts]] : **nombre entier**.
b)
~~~python
import json
m = json.loads(texte)
print(m["niveau"])
print(m["alarmes"][0])
~~~
c) **11 h 00** (heure d’hiver, UTC+1). On **stocke** en UTC et on convertit seulement à l’affichage.
> Piège : si la liste [[alarmes]] est vide, lire son élément 0 provoque une erreur : tester d’abord sa longueur.`,3],
[1,'Construire une arborescence de topics','',R`Un parking a **4 niveaux** de **50 places**. Chaque place publie son état : « libre » ou « occupee ».
a) Proposer un **topic** pour la place 17 du niveau 2 du parking 3. b) Écrire l’abonnement qui reçoit l’état de **toutes les places du niveau 2** de ce parking. c) Écrire celui qui reçoit **tout** ce parking. d) Combien de topics d’état différents pour ce parking ? e) L’état doit-il être publié avec **retain** ?`,R`Il faut ranger les informations du plus général au plus précis.`,R`[[+]] remplace un seul niveau, [[#]] remplace toute la fin.`,R`a) [[parkings/3/niveaux/2/places/17/etat]]
b) [[parkings/3/niveaux/2/places/+/etat]]
c) [[parkings/3/#]]
d) \(4 \times 50\) = **200** topics.
e) **Oui** : un afficheur qui démarre reçoit tout de suite le **dernier état** de chaque place, sans attendre le prochain changement.`,3],
[2,'Débitmètre à impulsions','',R`Un débitmètre donne **450 impulsions par litre**. L’objet connecté compte les impulsions.
a) La fréquence mesurée est **75 Hz** : calculer le débit en L/s puis en L/min. b) Le compteur a avancé de **11 250** impulsions : quel volume est passé ? c) Le compteur est un entier **non signé de 16 bits** : à ce débit, au bout de combien de temps revient-il à 0 ? Quel volume est alors passé ? d) Proposer une correction.`,R`Il faut passer des impulsions aux litres, puis vérifier que le compteur est assez grand.`,R`Débit (L/s) = fréquence ÷ impulsions par litre. Un compteur 16 bits revient à 0 après \(2^{16}\) impulsions.`,R`a) \(75 / 450\) ≈ **0,167 L/s**, soit \(0{,}1667 \times 60\) = **10 L/min**.
b) \(11\,250 / 450\) = **25 L**.
c) \(2^{16} = 65\,536\) impulsions → \(65\,536 / 75\) ≈ **874 s ≈ 14 min 34 s**. Volume : \(65\,536 / 450\) ≈ **145,6 L**.
d) Un compteur de **32 bits** (≈ 9 544 m³ avant le retour à 0), ou envoyer régulièrement la différence entre deux lectures.
> Piège : la variable modifiée dans l’interruption doit être déclarée [[volatile]].`,4],
[2,'Décoder une trame de capteur','',R`Un capteur LoRaWAN envoie ces 6 octets : [[FF CE 9B 0C 6C 01]]. Format, **poids fort en premier** :
| Octets | Contenu |
|---|---|
| 0-1 | température, entier **signé** 16 bits, en dixièmes de °C |
| 2 | humidité, entier non signé, en demi-pourcents |
| 3-4 | tension de la pile, entier non signé, en mV |
| 5 | état : bit 0 = porte ouverte, bit 1 = pile faible |
a) Décoder les quatre informations. b) Écrire la fonction Python [[decoder(data)]] qui renvoie ces valeurs, [[data]] étant de type [[bytes]].`,R`Il faut découper les octets selon le tableau, puis appliquer l’unité.`,R`0xFFCE commence par un bit à 1 : le nombre est négatif. On retire 65 536.`,R`a)
- Température : 0xFFCE = 65 486 → \(65\,486 - 65\,536 = -50\) → **−5,0 °C**
- Humidité : 0x9B = 155 → \(155 / 2\) = **77,5 %**
- Pile : 0x0C6C = 3 180 mV = **3,18 V**
- État : 0x01 = 0000 0001 → **porte ouverte**, pile correcte
b)
~~~python
def decoder(data):
    return {
        "temp": int.from_bytes(data[0:2], "big", signed=True) / 10,
        "hum": data[2] / 2,
        "pile": int.from_bytes(data[3:5], "big") / 1000,
        "porte_ouverte": bool(data[5] & 0x01),
        "pile_faible": bool(data[5] & 0x02),
    }
~~~
> Piège : sans [[signed=True]], la température lue serait 6 548,6 °C.`,5],
[2,'Ce que coûte un grand SF','',R`En LoRa, un symbole dure \(T_s = 2^{SF} / B\), avec \(B\) = 125 kHz. Un même message occupe **60,25 symboles** en SF7 et **45,25 symboles** en SF12 (préambule compris).
a) Calculer la durée d’un symbole en SF7 et en SF12. b) En déduire la durée du message dans les deux cas. c) Combien de messages par heure au maximum avec un duty cycle de **1 %** ? d) Par combien l’énergie d’émission est-elle multipliée en passant de SF7 à SF12 ? Quel est l’avantage en échange ?`,R`Il faut calculer des durées, puis comparer la consommation.`,R`1 % d’une heure = 36 s. À puissance égale, l’énergie est proportionnelle à la durée.`,R`a) SF7 : \(128 / 125\,000\) = **1,024 ms** ; SF12 : \(4\,096 / 125\,000\) = **32,768 ms**.
b) SF7 : \(60{,}25 \times 1{,}024\) ≈ **61,7 ms** ; SF12 : \(45{,}25 \times 32{,}768\) ≈ **1 482,8 ms**.
c) SF7 : \(36 / 0{,}0617\) → **583** messages ; SF12 : \(36 / 1{,}4828\) → **24** messages.
d) \(1\,482{,}8 / 61{,}7\) ≈ **24 fois** plus d’énergie. En échange, la passerelle reçoit des signaux **plus faibles** : la portée augmente.`,4],
[2,'Bilan de liaison LoRa','',R`Un capteur émet à **14 dBm** (antenne 0 dBi) vers une passerelle située à **3 km** (antenne **6 dBi**, câble **2 dB** de pertes). Fréquence : 868 MHz. Les bâtiments ajoutent **25 dB** de pertes.
Affaiblissement en espace libre : \(A = 32{,}44 + 20\log(d_{\text{km}}) + 20\log(f_{\text{MHz}})\). Sensibilité : **−123 dBm** en SF7, **−137 dBm** en SF12.
a) Calculer A. b) Calculer la puissance reçue. c) On veut **10 dB** de marge : SF7 convient-il ? d) Même question à **12 km**, avec les mêmes pertes de bâtiments.`,R`Il faut additionner les gains, retirer les pertes, puis comparer à la sensibilité.`,R`Marge = puissance reçue − sensibilité. Distance × 2 → + 6 dB d’affaiblissement.`,R`a) \(A = 32{,}44 + 9{,}54 + 58{,}77\) ≈ **100,8 dB**.
b) \(P_r = 14 + 0 + 6 - 2 - 100{,}8 - 25\) ≈ **−107,8 dBm**.
c) Marge en SF7 : \(-107{,}8 - (-123)\) = **15,2 dB** ≥ 10 dB → **oui**.
d) Distance × 4 → **+12 dB** : \(P_r\) ≈ **−119,8 dBm**. Marge en SF7 : **3,2 dB**, insuffisant. En SF12 : \(-119{,}8 + 137\) = **17,2 dB** → il faut augmenter le SF (SF12 convient).`,5],
[2,'Zigbee à côté du Wi-Fi','',R`Une école a des bornes Wi-Fi sur les canaux **1, 6 et 11** (centres 2412, 2437 et 2462 MHz ; on compte **20 MHz** de large). Le réseau Zigbee est sur le canal **18** et perd des messages. Un canal Zigbee fait **2 MHz** de large, centré sur \(f = 2405 + 5(k - 11)\) MHz.
a) Calculer la fréquence du canal Zigbee 18. b) Expliquer les pertes. c) Le canal **20** convient-il ? Et le canal **25** ? d) Lequel choisir ?`,R`Il faut placer les canaux sur la même règle de fréquences et voir lesquels se recouvrent.`,R`Canal Wi-Fi 6 : de 2427 à 2447 MHz.`,R`a) \(2405 + 5 \times 7\) = **2440 MHz**.
b) 2440 MHz est **dans le canal Wi-Fi 6** (2427 à 2447 MHz) : le Wi-Fi, plus puissant, couvre les messages Zigbee.
c) Canal 20 : **2450 MHz** (2449 à 2451), entre le canal 6 (fin 2447) et le canal 11 (début 2452) : pas de recouvrement, mais seulement **1 à 2 MHz** d’écart. Canal 25 : **2475 MHz** (2474 à 2476), après la fin du canal 11 (**2472**).
d) Le **canal 25** : il est à côté d’un seul canal Wi-Fi au lieu de deux. Éloigner aussi la box Zigbee des bornes.`,4],
[2,'Compter les messages perdus','',R`Chaque message LoRaWAN porte un **compteur de trames** qui augmente de 1 à chaque envoi. Le serveur a reçu : 1040, 1041, 1043, 1044, 1047.
a) Quels messages manquent ? b) Calculer le taux de perte entre 1040 et 1047. c) Une trame numérotée **1041** arrive à nouveau dix minutes plus tard. Que doit faire le serveur, et contre quelle attaque cela protège-t-il ? d) Proposer deux moyens de réduire les pertes.`,R`Il faut repérer les trous dans la numérotation.`,R`De 1040 à 1047 inclus, cela fait 8 messages envoyés.`,R`a) **1042, 1045 et 1046**.
b) 8 envoyés, 5 reçus → \(3 / 8\) = **37,5 %** de pertes.
c) La **refuser** : son numéro n’est pas supérieur au dernier reçu. Cela protège contre le **rejeu** (un attaquant renvoie une ancienne trame enregistrée).
d) Placer l’antenne de la passerelle **plus haut**, **ajouter une passerelle**, augmenter le **SF** (au prix de l’autonomie), ou répéter la dernière mesure dans le message suivant.`,4],
[2,'Autonomie d’un capteur LoRaWAN','',R`Toutes les **15 minutes**, un capteur : mesure pendant **2 s** à **5 mA**, émet pendant **61,7 ms** à **40 mA**, puis dort à **6 µA**. Pile : 2 400 mAh, dont **80 %** utilisables.
a) Calculer la charge de chaque phase pour un cycle, en mA·s. b) Quelle phase consomme le plus ? c) Calculer la consommation par jour puis l’autonomie. d) On réduit la mesure à **0,5 s** : de combien baisse la consommation ?`,R`Il faut comparer trois petites consommations, puis faire le total sur une journée.`,R`\(1 \,\text{mAh} = 3\,600 \,\text{mA·s}\). Il y a 96 cycles par jour.`,R`a)
- Mesure : \(5 \times 2\) = **10 mA·s**
- Émission : \(40 \times 0{,}0617\) ≈ **2,47 mA·s**
- Veille : \(0{,}006 \times 897{,}9\) ≈ **5,39 mA·s**
- Total ≈ **17,86 mA·s**
b) La **mesure**, pas la radio !
c) \(17{,}86 \times 96 / 3\,600\) ≈ **0,476 mAh par jour**. Autonomie : \(1\,920 / 0{,}476\) ≈ **4 030 jours ≈ 11 ans** en théorie. En vrai, la pile vieillit avant.
d) Mesure : 2,5 mA·s → total ≈ 10,36 mA·s, soit **−42 %**.
> Méthode : calcule d’abord chaque phase. On améliore celle qui pèse le plus.`,5],
[2,'Choisir un lecteur NFC (doc en anglais)','',R`Extrait de datasheet :
~~~text
NFR-35 Contactless Reader Module
Operating frequency : 13.56 MHz (ISO/IEC 14443 A)
Typical read range  : up to 50 mm, depending on antenna size
Supply voltage      : 2.7 V to 3.6 V
Host interfaces     : SPI up to 10 Mbit/s, I2C up to 400 kbit/s
I/O pins are NOT 5 V tolerant.
The antenna must not be placed on a metal surface.
~~~
a) Traduire les deux dernières phrases. b) On veut le brancher sur une carte dont les sorties sont en **5 V** : que faut-il ajouter, et pourquoi ? c) Combien de temps faut-il pour transférer **1 024 octets** en I2C à 400 kbit/s (9 bits par octet avec l’acquittement) ? En SPI à 10 Mbit/s (8 bits par octet) ? d) Où faut-il éviter de fixer le lecteur ?`,R`Il faut lire les limites du composant avant de le câbler.`,R`*tolerant* = qui supporte. Durée = nombre de bits ÷ débit.`,R`a) « Les broches d’entrée/sortie **ne supportent pas 5 V**. » « L’antenne **ne doit pas** être placée sur une surface métallique. »
b) Un **adaptateur de niveaux** 5 V ↔ 3,3 V sur les lignes, et une alimentation en **3,3 V** : 5 V dépasse les limites et peut détruire le module.
c) I2C : \(1\,024 \times 9 / 400\,000\) ≈ **23 ms**. SPI : \(1\,024 \times 8 / 10^{7}\) ≈ **0,82 ms** (sans compter les commandes).
d) Sur une **porte ou un boîtier en métal** : le métal perturbe le champ de l’antenne et réduit la portée.`,4],
[2,'Bracelets de paiement et données personnelles','',R`Le serveur d’un festival enregistre pour chaque bracelet : UID, nom, e-mail, solde, et la liste des achats (heure, stand, produit).
a) L’historique des achats est-il une **donnée personnelle** ? Pourquoi ? b) Proposer **trois règles** pour respecter le RGPD. c) Où garder le **solde de référence** : sur le bracelet ou sur le serveur ? d) Le réseau tombe pendant une heure : comment continuer à vendre ?`,R`Il faut protéger les personnes, puis prévoir la panne.`,R`Une donnée est personnelle si on peut la relier à quelqu’un, même indirectement.`,R`a) **Oui** : l’UID est relié à un nom et un e-mail. L’historique dit où était la personne, quand, et ce qu’elle a acheté.
b) **Minimiser** (ne demander que le nécessaire) · **limiter la durée** de conservation (après remboursement des soldes, supprimer ou anonymiser) · **informer** les personnes et permettre l’accès et l’effacement · **sécuriser** (HTTPS, droits limités, journaux).
c) Sur le **serveur** : un bracelet peut être copié ou modifié.
d) Mode **dégradé** : les terminaux enregistrent les ventes localement, avec un **montant plafonné**, puis synchronisent au retour du réseau. On accepte un petit risque de dépassement de solde.`,4],
[3,'Décoder un paquet MQTT en hexadécimal','',R`On capture ce paquet, du client vers le broker :
~~~text
32 15 00 0D 73 65 72 72 65 73 2F 32 2F 74 65 6D
70 00 2A 32 34 2E 31
~~~
Premier octet : type sur les 4 bits de poids fort (3 = PUBLISH), puis DUP (1 bit), QoS (2 bits), RETAIN (1 bit). Deuxième octet : nombre d’octets **restants**. Puis : longueur du topic (2 octets), topic, identifiant (2 octets, seulement si QoS > 0), contenu.
a) Donner le type, la QoS et les drapeaux. b) Vérifier la longueur annoncée. c) Décoder le topic, l’identifiant et le contenu. d) Écrire les 4 octets de la réponse du broker (PUBACK : type 4, drapeaux à 0). e) Sans réponse, le client renvoie le paquet : que devient le premier octet ?`,R`Il faut lire le paquet octet par octet, dans l’ordre donné.`,R`0x32 = 0011 0010. En ASCII : 0x73 = s, 0x2F = /, 0x32 = 2, 0x2E = point.`,R`a) 0x32 = **0011 0010** → type 3 = **PUBLISH**, DUP = **0**, QoS = 01 = **1**, RETAIN = **0**.
b) 0x15 = **21** : 2 (longueur) + 13 (topic) + 2 (identifiant) + 4 (contenu) = **21** ✓
c) Longueur 0x000D = 13 → topic **serres/2/temp** ; identifiant 0x002A = **42** ; contenu **24.1**.
d) [[40 02 00 2A]] : type 4, 2 octets restants, **même identifiant**.
e) DUP passe à 1 : 0011 **1**010 = [[3A]].`,5],
[3,'Du bus RS485 au réseau LoRaWAN','',R`Une passerelle lit **30 registres** Modbus RTU (16 bits) d’un compteur, à **9 600 bauds en 8N1**, puis les envoie en LoRaWAN avec un en-tête de **8 octets**.
Rappels : requête de lecture = 8 octets ; réponse = 5 octets + 2 par registre ; charge utile maximale = **51 octets** en SF12 et **222 octets** en SF7.
a) Calculer la durée des deux trames Modbus (sans les silences). b) Calculer la taille à envoyer en LoRaWAN. Tient-elle en un message en SF7 ? en SF12 ? c) Combien de registres au maximum dans **un** message en SF12 ? d) Proposer deux façons de réduire la taille.`,R`Il faut compter les octets sur chaque réseau et vérifier qu’ils passent.`,R`En 8N1, un octet occupe 10 bits.`,R`a) Requête 8 octets + réponse \(5 + 2 \times 30 = 65\) octets = **73 octets** → \(73 \times 10 / 9\,600\) ≈ **76 ms**.
b) \(8 + 30 \times 2\) = **68 octets** : **oui en SF7** (≤ 222), **non en SF12** (> 51) → il faut **2 messages**.
c) \((51 - 8) / 2 = 21{,}5\) → **21 registres**.
d) N’envoyer que les registres **utiles** ou ceux qui ont **changé** ; coder sur **1 octet** les valeurs qui le permettent ; envoyer des **différences** au lieu des valeurs complètes ; réduire l’en-tête.`,5],
[3,'De MQTT à la base de données','@serres',R`Écrire le programme Python qui s’abonne aux températures des **trois** serres et enregistre chaque valeur dans la table [[Mesure(idSerre, valeur, horodatage)]] de la base MySQL [[agrisens]].
a) Écrire le programme, avec une **requête préparée**. b) Un message contient « erreur » au lieu d’un nombre : que doit faire le programme ? c) Pourquoi ne pas construire la requête en collant le contenu du message dans le texte SQL ?`,R`Il faut recevoir, vérifier, puis enregistrer.`,R`Le numéro de serre est dans le topic. Les valeurs passent par [[%s]].`,R`a)
~~~python
import mysql.connector
import paho.mqtt.client as mqtt

bdd = mysql.connector.connect(host="localhost", user="collecte",
                              password="...", database="agrisens")

def on_message(client, userdata, msg):
    try:
        serre = int(msg.topic.split("/")[1])
        valeur = float(msg.payload.decode())
    except ValueError:
        print("Message ignore :", msg.topic, msg.payload)
        return
    cur = bdd.cursor()
    cur.execute("INSERT INTO Mesure (idSerre, valeur, horodatage) "
                "VALUES (%s, %s, NOW())", (serre, valeur))
    bdd.commit()
    cur.close()

c = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
c.on_message = on_message
c.connect("192.168.40.10", 1883, 60)
c.subscribe("serres/+/temp", qos=1)
c.loop_forever()
~~~
b) L’**ignorer et le noter** dans un journal, sans s’arrêter : c’est le rôle du bloc [[try / except]].
c) **Injection SQL** : un faux capteur pourrait envoyer du SQL dans son message. Avec [[%s]], le contenu reste une **donnée**.
> Pièges : oublier [[commit()]] (rien n’est enregistré) ; laisser le mot de passe dans le code (le lire dans une variable d’environnement).`,5]
]});

/* ===================== COMPLÉMENTS RÉFÉRENTIEL (lot D) : sockets, multitâche, machine à états, SysML blocs, MERISE ===================== */
(function(){
function fiche(id,chaps,desc){var t=REV.themes[id];if(!t)return;t.fiche=(t.fiche||[]).concat(chaps);if(desc)t.desc+=' '+desc;}
function docs(id,d){var t=REV.themes[id];if(t)t.docs=Object.assign(t.docs||{},d);}

/* ============================ PROGRAMMATION ============================ */
fiche('prog',[
{h:'Sockets TCP et UDP (Python et C++)',cov:'hors',
simple:R`{{hors}}
Un **socket**, c’est **une prise réseau logicielle** : un programme la « branche » sur une **adresse IP + un port** pour parler à un autre programme.
- **TCP** = **un appel téléphonique** : on **compose** ([[connect]]), l’autre **décroche** ([[accept]]), on parle dans l’ordre, tout arrive, puis on **raccroche** ([[close]]).
- **UDP** = **des cartes postales** : pas d’appel, on **envoie** directement à une adresse ([[sendto]]) ; chaque carte arrive… ou pas, pas forcément dans l’ordre.
Le **serveur** est celui qui **attend** sur un port connu : [[socket]] → [[bind]] (s’attacher au port) → [[listen]] (se mettre à l’écoute) → [[accept]] (décrocher). Le **client** fait juste [[socket]] → [[connect]].
On n’envoie **que des octets** : en Python, [["texte".encode()]] avant d’envoyer et [[data.decode()]] après avoir reçu.`,
exam:R`- « **Compléter le programme** client / serveur » (lignes manquantes, arguments de [[socket()]], port, adresse).
- « **Remettre dans l’ordre** » les appels ou « **dire qui est client, qui est serveur** ».
- « **Choisir TCP ou UDP** » et justifier.
- « **Trouver l’erreur** » : oubli de [[encode()]], [[bind]] sur 127.0.0.1, [[listen]]/[[accept]] en UDP, port déjà utilisé…
- « **Relier au diagramme de séquence** » ou à la trame Wireshark (SYN, SYN-ACK, ACK).`,
memo:R`| Étape | Serveur TCP | Client TCP | Serveur UDP | Client UDP |
|---|---|---|---|---|
| Créer | socket(AF_INET, SOCK_STREAM) | idem | socket(AF_INET, SOCK_DGRAM) | idem |
| Adresse | bind((IP, port)) | — | bind((IP, port)) | — |
| Attendre | listen() puis accept() | — | — | — |
| Se connecter | — | connect((IP, port)) | — | — |
| Échanger | recv / send(all) | send(all) / recv | recvfrom / sendto | sendto / recvfrom |
| Fermer | close() | close() | close() | close() |
~~~py
# ---- Serveur TCP ----
import socket
srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)   # relance immédiate possible
srv.bind(("0.0.0.0", 5000))        # toutes les interfaces, port 5000
srv.listen(5)
while True:
    cli, adr = srv.accept()        # bloque jusqu'à un client ; adr = (ip, port)
    data = cli.recv(1024)          # b"" si le client a fermé
    print(adr, data.decode())
    cli.sendall(b"OK\n")
    cli.close()

# ---- Client TCP ----
s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
s.connect(("192.168.1.10", 5000))
s.sendall("TEMP?\n".encode())
print(s.recv(1024).decode())
s.close()

# ---- UDP ----
u = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
u.bind(("0.0.0.0", 5005))          # côté serveur seulement
data, adr = u.recvfrom(1024)       # reçoit un datagramme + l'adresse de l'émetteur
u.sendto(b"ACK", adr)
~~~
~~~cpp
// ---- Serveur TCP en C++ (Linux / POSIX) ----
#include <sys/socket.h>
#include <netinet/in.h>
#include <arpa/inet.h>
#include <unistd.h>
#include <cstring>
#include <iostream>
int main() {
    int srv = socket(AF_INET, SOCK_STREAM, 0);
    sockaddr_in adr{};
    adr.sin_family = AF_INET;
    adr.sin_port = htons(5000);            // port en ordre réseau (big-endian)
    adr.sin_addr.s_addr = INADDR_ANY;      // 0.0.0.0
    bind(srv, (sockaddr*)&adr, sizeof(adr));
    listen(srv, 5);
    int cli = accept(srv, nullptr, nullptr);
    char buf[128];
    int n = recv(cli, buf, sizeof(buf) - 1, 0);
    if (n > 0) { buf[n] = '\0'; std::cout << "Recu : " << buf << std::endl; }
    const char* rep = "OK\n";
    send(cli, rep, strlen(rep), 0);
    close(cli);
    close(srv);
}
// Client : socket(...) puis inet_pton(AF_INET, "192.168.1.10", &adr.sin_addr) et connect(...)
// UDP : SOCK_DGRAM + sendto(...) / recvfrom(...)   (sous Windows : Winsock, WSAStartup avant tout)
~~~`,
pieges:R`!! [[bind(("127.0.0.1", 5000))]] : le serveur n’est joignable **que depuis la machine elle-même**. Pour le réseau : [[0.0.0.0]] (ou l’IP de la carte).
!! En **UDP**, pas de [[listen()]] ni d’[[accept()]] : on reçoit directement avec [[recvfrom()]].
!! [[send("texte")]] en Python 3 → erreur : il faut des **octets** ([[b"texte"]] ou [[.encode()]]).
!! TCP est un **flux** : un [[recv(1024)]] peut renvoyer un **morceau** de message ou **deux** messages collés → prévoir un délimiteur ([[\n]]) ou une longueur.
!! En C/C++, oublier [[htons()]] sur le port : le serveur écoute sur un **autre** port (5000 = 0x1388 devient 0x8813 = 34835).
!! Ports < 1024 : il faut les droits **root** sous Linux.`},
{h:'Programmation multitâche : threads, accès concurrent, mutex',cov:'hors',
simple:R`{{hors}}
Un **thread** (fil d’exécution), c’est **un cuisinier de plus dans la même cuisine** : il travaille **en même temps** que les autres et partage **le même frigo** (la même mémoire, les mêmes variables). Un **processus**, c’est **un autre restaurant** avec son propre frigo.
Exemple : un thread **lit les capteurs**, un autre **répond aux clients réseau**, un autre **écrit en base**. Aucun n’attend les autres.
Le danger, c’est l’**accès concurrent** : deux cuisiniers voient qu’il reste **une** boîte d’œufs et la prennent **en même temps**. En code, [[compteur += 1]] se fait en **3 étapes** (lire, ajouter, écrire) : si deux threads s’intercalent, une incrémentation est **perdue** (*race condition*).
La solution : un **mutex** (verrou), c’est **la clé unique des toilettes** : on la **prend** ([[lock]]), on fait sa **section critique**, on la **rend** ([[unlock]]). Les autres **attendent** la clé.
L’**interblocage** (*deadlock*) : A tient la clé 1 et attend la clé 2, B tient la clé 2 et attend la clé 1 → **tout le monde attend pour toujours**.`,
exam:R`- « **Expliquer pourquoi le résultat est faux** » (compteur < valeur attendue) → accès concurrent.
- « **Identifier la ressource partagée / la section critique** » et **placer le verrou**.
- « **Compléter** [[threading.Thread(target=…)]], [[start()]], [[join()]] » ou [[std::thread]], [[std::mutex]].
- « **Justifier l’intérêt du multitâche** » (serveur multi-clients, acquisition pendant l’envoi).
- « **Expliquer un interblocage** » et proposer une correction.`,
memo:R`| Notion | Python ([[threading]]) | C++ (≥ C++11) |
|---|---|---|
| Créer et lancer | [[t = Thread(target=f, args=(x,))]] puis [[t.start()]] | [[std::thread t(f, x);]] |
| Attendre la fin | [[t.join()]] | [[t.join();]] |
| Verrou | [[v = Lock()]] ; [[with v:]] | [[std::mutex m;]] ; [[std::lock_guard<std::mutex> g(m);]] |
| Plusieurs verrous sans interblocage | toujours le même ordre | [[std::scoped_lock g(m1, m2);]] (C++17) |
| Compteur sans verrou | — | [[std::atomic<int> n;]] |
| File partagée (producteur / consommateur) | [[queue.Queue]] (déjà protégée) | queue + mutex + condition_variable |
~~~py
import threading
compteur = 0
verrou = threading.Lock()

def tache():
    global compteur
    for _ in range(100000):
        with verrou:              # lock ... unlock automatique, même en cas d'erreur
            compteur += 1

t1 = threading.Thread(target=tache)
t2 = threading.Thread(target=tache)
t1.start(); t2.start()
t1.join(); t2.join()
print(compteur)                    # 200000 garanti
~~~
~~~cpp
#include <thread>
#include <mutex>
#include <iostream>
int compteur = 0;
std::mutex m;
void tache() {
    for (int i = 0; i < 100000; i++) {
        std::lock_guard<std::mutex> verrou(m);   // lock ici, unlock en sortie de bloc
        compteur++;
    }
}
int main() {
    std::thread t1(tache), t2(tache);
    t1.join(); t2.join();
    std::cout << compteur << std::endl;           // 200000
}
// Compilation : g++ -std=c++17 compteur.cpp -o compteur -pthread
~~~`,
pieges:R`!! [[Thread(target=tache())]] avec des **parenthèses** : la fonction s’exécute **tout de suite**, dans le thread principal. Il faut [[target=tache]].
!! Appeler [[t.run()]] au lieu de [[t.start()]] : pas de nouveau thread.
!! Oublier [[join()]] : le programme principal peut afficher le résultat **avant** la fin des threads.
!! En Python, le GIL **ne protège pas** [[compteur += 1]] : il faut quand même un verrou.
!! Garder le verrou pendant un [[sleep]], un [[recv]] ou un accès disque : les autres threads sont bloqués. Section critique **la plus courte possible**.
!! Deux verrous pris **dans un ordre différent** selon les threads → interblocage.`},
{h:'Machine à états en embarqué',cov:'hors',
simple:R`{{hors}}
Une **machine à états**, c’est **un programme qui a des humeurs** : selon l’**état** dans lequel il est (portail **fermé**, **en ouverture**, **ouvert**…), il **ne réagit pas pareil** au même événement. Appuyer sur le bouton d’un portail **fermé** l’ouvre ; appuyer quand il est **en train de s’ouvrir** ne fait rien.
On la dessine avec un **diagramme d’états-transitions** (UML) : des **états** (rectangles arrondis) et des **flèches** « **événement [condition] / action** ».
En code embarqué (Arduino, ESP32) :
1. une **énumération** des états ([[enum Etat { … }]]) et une variable [[etat]] ;
2. dans [[loop()]], un [[switch (etat)]] : chaque [[case]] **teste les événements** qui font sortir de cet état, fait l’**action** et **change** [[etat]] ;
3. **jamais** de [[delay()]] : on mesure le temps avec [[millis()]] pour que la boucle tourne en permanence et lise toujours les entrées.`,
exam:R`- « **Dessiner le diagramme d’états** » à partir du cahier des charges ou **à partir du code**.
- « **Compléter** le [[switch]] » (transition manquante, action, temporisation avec [[millis()]]).
- « **Ajouter un état** » (ex : sécurité obstacle, mode maintenance).
- « **Expliquer pourquoi** [[delay()]] pose problème ».`,
memo:R`| État actuel | Événement [condition] | Action | État suivant |
|---|---|---|---|
| FERME | appui bouton | moteur(+1) | OUVERTURE |
| OUVERTURE | fin de course haut | moteur(0), t0 = millis() | OUVERT |
| OUVERT | [millis() − t0 ≥ 30 s] | moteur(−1) | FERMETURE |
| FERMETURE | obstacle | moteur(+1) | OUVERTURE |
| FERMETURE | fin de course bas | moteur(0) | FERME |
~~~uml
[*] --> Ferme
Ferme --> Ouverture : bouton / moteur(+1)
Ouverture --> Ouvert : fdcHaut / moteur(0)
Ouvert --> Fermeture : after(30 s) / moteur(-1)
Fermeture --> Ouverture : obstacle / moteur(+1)
Fermeture --> Ferme : fdcBas / moteur(0)
~~~
~~~cpp
enum Etat { FERME, OUVERTURE, OUVERT, FERMETURE };
Etat etat = FERME;
unsigned long t0 = 0;

void loop() {
    switch (etat) {
        case FERME:
            if (digitalRead(BP) == LOW) { moteur(+1); etat = OUVERTURE; }
            break;
        case OUVERTURE:
            if (digitalRead(FDC_HAUT) == LOW) { moteur(0); t0 = millis(); etat = OUVERT; }
            break;
        case OUVERT:
            if (millis() - t0 >= 30000UL) { moteur(-1); etat = FERMETURE; }
            break;
        case FERMETURE:
            if (digitalRead(OBSTACLE) == LOW)      { moteur(+1); etat = OUVERTURE; }  // sécurité d'abord
            else if (digitalRead(FDC_BAS) == LOW)  { moteur(0);  etat = FERME; }
            break;
    }
}
~~~`,
pieges:R`!! Oublier un [[break]] : on « tombe » dans le [[case]] suivant.
!! [[delay(30000)]] dans OUVERT : pendant 30 s, **plus aucune entrée n’est lue** (ni bouton, ni obstacle).
!! Écrire [[millis() > t0 + 30000]] : faux au moment du débordement de [[millis()]] (≈ 49,7 jours). La forme sûre est [[millis() - t0 >= 30000UL]].
!! Tester l’obstacle **après** la fin de course : en cas de conflit, la **sécurité** doit passer en premier.`}
],'Ajout : sockets TCP / UDP (Python et C++), threads et mutex, machine à états en embarqué.');

docs('prog',{
pysock:['DT — Module Python « socket » : extrait adapté de la documentation (en anglais)',R`**socket.socket(family=AF_INET, type=SOCK_STREAM)** — Create a new socket. [[AF_INET]] is the IPv4 address family. [[SOCK_STREAM]] is used for **TCP**, [[SOCK_DGRAM]] for **UDP**.
**socket.connect(address)** — Connect to a remote socket. *address* is a **(host, port)** tuple.
**socket.send(bytes)** — Send data to the socket. Returns the **number of bytes sent**: the application is responsible for checking that **all** the data has been sent.
**socket.sendall(bytes)** — Unlike [[send()]], this method **keeps sending** until **all** the data has been sent or an error occurs. Returns None on success.
**socket.recv(bufsize)** — Receive data from the socket. The return value is a **bytes** object. *bufsize* is the **maximum** amount of data received at once. An **empty bytes object** ([[b""]]) means that the peer has **closed** the connection.
**socket.settimeout(value)** — Set a timeout, in seconds, on blocking operations. If the timeout expires, a **TimeoutError** ([[socket.timeout]]) exception is raised.
**str.encode() / bytes.decode()** — Convert a string to bytes (UTF-8 by default) / bytes to a string.`],
arduinoen:['DT — Référence Arduino : millis() et delay() (extrait adapté, en anglais)',R`**millis()**
*Description:* Returns the number of **milliseconds** passed since the board began running the current program. This number will **overflow** (go back to zero) after approximately **50 days**.
*Returns:* number of milliseconds since the program started. Data type: **unsigned long** (32 bits).
*Notes:* use **unsigned long** for variables that store times; using a signed type ([[int]], [[long]]) may lead to errors.
**delay(ms)**
*Description:* Pauses the program for the amount of time (in milliseconds) specified as parameter.
*Notes:* while the delay is running, **no other reading of sensors, mathematical calculation or pin manipulation can go on**. For timing longer than a few tens of milliseconds, the use of **millis()** is recommended instead.`],
mutexen:['DT — std::mutex et verrous (extrait adapté de la référence C++, en anglais)',R`**std::mutex** — A synchronization primitive that can be used to **protect shared data** from being simultaneously accessed by multiple threads.
- **lock()**: locks the mutex; **blocks** if the mutex is not available.
- **unlock()**: unlocks the mutex.
- If **lock()** is called by a thread that **already owns** the mutex, the behavior is **undefined** (it may deadlock).
**std::lock_guard** — A mutex wrapper that locks the mutex when it is **created** and unlocks it when it goes **out of scope** (RAII).
**std::scoped_lock** (C++17) — Same as lock_guard but for **several mutexes**: they are all locked using a **deadlock avoidance algorithm**.
**Deadlock** — A situation in which two or more threads are **waiting for each other** to release a resource, so none of them can ever proceed.`]
});

REV.more('prog',[
/* 🟢 */
[1,'TCP ou UDP ?','',R`Choisir **TCP** ou **UDP** et justifier :
a) envoi du fichier de configuration d’un automate ;
b) diffusion en direct de la vidéo d’une caméra ;
c) requête Modbus TCP vers un variateur ;
d) 50 capteurs envoient une mesure chaque seconde à un collecteur, perdre une mesure de temps en temps n’est pas grave ;
e) requête DNS classique.`,R`TCP = fiable et dans l’ordre, mais plus lent ; UDP = rapide, sans garantie.`,R`Une perte est-elle grave ? Le retard est-il gênant ?`,R`a) **TCP** : un fichier doit arriver **entier** et **dans l’ordre**.
b) **UDP** (RTP) : une image perdue n’est pas grave ; **retransmettre** une image en retard ne sert à rien.
c) **TCP** : Modbus TCP utilise le **port TCP 502**.
d) **UDP** : envoi simple et léger, la mesure suivante remplace la mesure perdue.
e) **UDP 53** (TCP 53 seulement pour les grosses réponses et les transferts de zone).`,2],
[1,'Remettre les appels dans l’ordre','',R`a) Remettre dans l’ordre les appels d’un **serveur TCP** : [[recv]], [[listen]], [[close]], [[socket]], [[accept]], [[send]], [[bind]].
b) Même question pour le **client TCP** : [[recv]], [[connect]], [[close]], [[socket]], [[send]].
c) Quelles fonctions du serveur TCP **n’existent pas** pour un serveur UDP ? Qu’utilise-t-on à la place pour recevoir ?`,R`Un serveur doit d’abord avoir une prise, puis une adresse, puis écouter, puis décrocher.`,R`UDP = pas de connexion.`,R`a) [[socket]] → [[bind]] → [[listen]] → [[accept]] → [[recv]] → [[send]] → [[close]].
b) [[socket]] → [[connect]] → [[send]] → [[recv]] → [[close]].
c) [[listen]] et [[accept]] (il n’y a pas de connexion à accepter). On reçoit avec [[recvfrom]], qui renvoie les données **et l’adresse de l’émetteur**, et on répond avec [[sendto]].`,2],
[1,'Threads : lire un programme','',R`~~~py
import threading, time
mesures = []
v = threading.Lock()

def acquisition():
    for i in range(5):
        with v:
            mesures.append(lire_capteur())
        time.sleep(1)

def envoi():
    for i in range(5):
        time.sleep(1)
        with v:
            paquet = list(mesures)
            mesures.clear()
        envoyer_serveur(paquet)

ta = threading.Thread(target=acquisition)
te = threading.Thread(target=envoi)
ta.start(); te.start()
ta.join(); te.join()
print("Terminé")
~~~
a) Combien de threads s’exécutent en même temps (en comptant le principal) ? b) Quelle variable est **partagée** ? c) Pourquoi [[envoyer_serveur()]] est-il appelé **en dehors** du [[with v:]] ? d) Que se passerait-il sans les [[join()]] ?`,R`Le programme principal est lui aussi un thread.`,R`Une section critique doit être la plus courte possible.`,R`a) **3** : le thread principal + [[ta]] + [[te]].
b) La liste [[mesures]] (lue, vidée et remplie par les deux threads).
c) L’envoi réseau peut être **long** : si on gardait le verrou, l’acquisition serait **bloquée** pendant ce temps. On copie vite la liste sous verrou, puis on envoie la copie sans verrou.
d) « Terminé » s’afficherait **tout de suite**, avant la fin des deux threads.`,2],
[1,'Lire une machine à états','',R`~~~uml
[*] --> Ferme
Ferme --> Ouverture : bouton / moteur(+1)
Ouverture --> Ouvert : fdcHaut / moteur(0)
Ouvert --> Fermeture : after(30 s) / moteur(-1)
Fermeture --> Ouverture : obstacle / moteur(+1)
Fermeture --> Ferme : fdcBas / moteur(0)
~~~
a) Combien d’états ? Quel est l’état initial ? b) Que se passe-t-il si un obstacle est détecté pendant la fermeture ? c) Et si on appuie sur le bouton quand le portail est **Ouvert** ? d) Écrire la ligne « état actuel / événement / action / état suivant » de la première transition.`,R`Une flèche = « événement / action ». S’il n’y a pas de flèche pour un événement, il ne se passe rien.`,R`[*] désigne le point de départ.`,R`a) **4 états** (Ferme, Ouverture, Ouvert, Fermeture) ; état initial **Ferme**.
b) Le moteur repart en **ouverture** ([[moteur(+1)]]) et on passe dans l’état **Ouverture** (sécurité).
c) **Rien** : aucune transition « bouton » ne part de l’état Ouvert ; il se refermera au bout de 30 s.
d) **Ferme** / appui bouton / [[moteur(+1)]] / **Ouverture**.`,2],
/* 🟠 */
[2,'Compléter un client TCP Python (doc en anglais)','@pysock',R`~~~py
import socket
s = socket.socket(socket.AF_INET, socket.______)       # (1)
s.settimeout(3)
s.______(("192.168.10.20", 5020))                      # (2)
s.sendall("GET T1\n".______())                         # (3)
rep = s.recv(64)
if rep == b"":
    print("Le serveur a fermé la connexion")
else:
    print("Réponse :", rep.______())                   # (4)
s.close()
~~~
À l’aide de la documentation (en anglais) :
a) Compléter les trous (1) à (4).
b) Quelle est la différence entre [[send()]] et [[sendall()]] ?
c) Que renvoie [[recv()]] si le serveur ferme la connexion ?
d) Que se passe-t-il si le serveur ne répond pas en 3 s ? Modifier le programme pour afficher « Pas de réponse » dans ce cas.`,R`TCP → SOCK_STREAM. Le texte doit devenir des octets avant l’envoi.`,R`Cherche *empty bytes object* et *timeout expires* dans la doc.`,R`a) (1) [[SOCK_STREAM]] · (2) [[connect]] · (3) [[encode]] · (4) [[decode]].
b) [[send()]] renvoie le **nombre d’octets réellement envoyés** (peut-être pas tout, c’est au programme de vérifier) ; [[sendall()]] **continue jusqu’à tout envoyer** (ou lève une erreur).
c) Un **objet bytes vide** [[b""]] : « an empty bytes object means that the peer has closed the connection ».
d) Une exception **TimeoutError** ([[socket.timeout]]) est levée et le programme s’arrête. Correction :
~~~py
try:
    rep = s.recv(64)
    print("Réponse :", rep.decode())
except socket.timeout:
    print("Pas de réponse")
finally:
    s.close()
~~~`,3],
[2,'Serveur UDP de mesures','',R`Des capteurs envoient en **UDP**, vers le port **5005** du serveur, des messages texte du type [[ID=7;T=21.5;H=40]].
a) Écrire le serveur Python qui, pour chaque message reçu, affiche « Capteur 7 : 21.5 °C » et renvoie à l’émetteur [[ACK 7]].
b) Écrire le client Python qui envoie une mesure et attend l’ACK **2 s maximum**.
c) Pourquoi le serveur n’a-t-il pas besoin de [[listen()]] ni d’[[accept()]] ?`,R`[[recvfrom()]] donne les données ET l’adresse à qui répondre.`,R`[[split(";")]] puis [[split("=")]] pour lire les champs.`,R`a)
~~~py
import socket
srv = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
srv.bind(("0.0.0.0", 5005))
while True:
    data, adr = srv.recvfrom(1024)
    champs = dict(x.split("=") for x in data.decode().split(";"))
    print("Capteur", champs["ID"], ":", champs["T"], "°C")
    srv.sendto(("ACK " + champs["ID"]).encode(), adr)
~~~
b)
~~~py
import socket
c = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
c.settimeout(2)
c.sendto(b"ID=7;T=21.5;H=40", ("192.168.1.10", 5005))
try:
    rep, adr = c.recvfrom(64)
    print(rep.decode())
except socket.timeout:
    print("Pas d'ACK : mesure peut-être perdue")
c.close()
~~~
c) UDP est **sans connexion** : il n’y a pas d’appel à « décrocher ». Chaque datagramme arrive indépendamment avec l’adresse de son émetteur.`,4],
[2,'Client TCP en C++ (Modbus TCP)','',R`~~~cpp
int s = socket(AF_INET, ________, 0);                        // (1)
sockaddr_in serveur{};
serveur.sin_family = AF_INET;
serveur.sin_port = ______(502);                               // (2)
inet_pton(AF_INET, "192.168.1.50", &serveur.sin_addr);
if (______(s, (sockaddr*)&serveur, sizeof(serveur)) < 0) {    // (3)
    perror("connexion");
    return 1;
}
unsigned char req[12] = {0x00,0x01, 0x00,0x00, 0x00,0x06, 0x01, 0x03, 0x00,0x00, 0x00,0x02};
send(s, req, sizeof(req), 0);
unsigned char rep[64];
int n = recv(s, rep, sizeof(rep), 0);
close(s);
~~~
a) Compléter (1), (2), (3).
b) À quoi sert la fonction (2) ? Écrire 502 en hexadécimal et l’ordre des octets envoyés sur le réseau.
c) Que demande la requête [[req]] (unité, fonction, registres) ?
d) Si tout se passe bien, combien d’octets [[n]] doit-on recevoir ?`,R`Modbus TCP = en-tête MBAP de 7 octets (transaction, protocole, longueur, unité) + PDU.`,R`Réponse FC03 : MBAP + code fonction + nombre d’octets + données (2 octets par registre).`,R`a) (1) [[SOCK_STREAM]] · (2) [[htons]] · (3) [[connect]].
b) [[htons]] (*host to network short*) met le port dans l’**ordre réseau** (big-endian). 502 = **0x01F6** → octets envoyés **01 F6** (un PC x86 le stocke en mémoire F6 01).
c) Transaction 1, protocole 0, longueur 6, **unité 1**, **fonction 03** (lecture de registres de maintien), à partir de l’adresse **0**, **2 registres**.
d) MBAP 7 + fonction 1 + nombre d’octets \(1 + 2 \times 2\) données = **13 octets**.`,3],
[2,'Compteur partagé : trouver le bug','',R`~~~cpp
#include <thread>
#include <iostream>
int compteur = 0;
void tache() { for (int i = 0; i < 100000; i++) compteur++; }
int main() {
    std::thread t1(tache), t2(tache);
    t1.join(); t2.join();
    std::cout << compteur << std::endl;
}
~~~
Ce programme affiche parfois **137 482** au lieu de 200 000.
a) Expliquer précisément le problème (décomposer [[compteur++]]).
b) Corriger le programme avec un **mutex**.
c) Proposer une autre correction sans mutex.`,R`[[compteur++]] = lire en mémoire, ajouter 1, réécrire.`,R`Que se passe-t-il si les deux threads lisent la même valeur avant d’écrire ?`,R`a) **Accès concurrent** : [[compteur++]] = (1) lire, (2) ajouter 1, (3) écrire. Si t1 et t2 **lisent tous les deux** 500, ils écrivent tous les deux **501** : une incrémentation est **perdue**. Cela arrive des milliers de fois.
b)
~~~cpp
#include <mutex>
std::mutex m;
void tache() {
    for (int i = 0; i < 100000; i++) {
        std::lock_guard<std::mutex> verrou(m);
        compteur++;
    }
}
~~~
Compilation : [[g++ -std=c++17 compteur.cpp -o compteur -pthread]].
c) [[std::atomic<int> compteur{0};]] : l’incrémentation devient **atomique** (indivisible) — idéal pour un simple compteur.`,3],
[2,'millis() au lieu de delay() (doc en anglais)','@arduinoen',R`~~~cpp
void loop() {
    digitalWrite(LED, HIGH);
    delay(500);
    digitalWrite(LED, LOW);
    delay(500);
    if (digitalRead(BP) == LOW) compteurAppuis++;
}
~~~
À l’aide de la documentation (en anglais) :
a) Quelle est l’unité et le type de la valeur renvoyée par [[millis()]] ?
b) Calculer précisément au bout de combien de jours [[millis()]] repasse à zéro.
c) Pourquoi ce programme « rate » des appuis sur le bouton ? Citer la doc.
d) Réécrire [[loop()]] sans [[delay()]] (LED qui clignote à 1 Hz + comptage des appuis).
e) Pourquoi la condition [[millis() - t0 >= 500]] reste-t-elle juste au moment du débordement ?`,R`unsigned long = 32 bits → valeur max \(2^{32} - 1\).`,R`Mémorise l’instant du dernier changement de la LED dans une variable [[unsigned long]].`,R`a) En **millisecondes**, type **unsigned long** (32 bits non signé).
b) \(2^{32} \,\text{ms} = 4\,294\,967\,296 \,\text{ms} = 4\,294\,967 \,\text{s} \approx 71\,583 \,\text{min} \approx 1\,193 \,\text{h}\) ≈ **49,7 jours** (« approximately 50 days »).
c) Pendant chaque [[delay(500)]], « no other reading of sensors … can go on » : le bouton n’est lu **qu’une fois par seconde**, un appui bref est manqué.
d)
~~~cpp
unsigned long t0 = 0;
bool etatLed = false;
void loop() {
    if (millis() - t0 >= 500UL) {          // toutes les 500 ms
        t0 = millis();
        etatLed = !etatLed;
        digitalWrite(LED, etatLed);
    }
    if (digitalRead(BP) == LOW) compteurAppuis++;   // lu à chaque tour de loop
}
~~~
(Pour compter un appui **une seule fois**, il faudrait détecter le **front** et filtrer les rebonds.)
e) Le calcul se fait en **non signé modulo \(2^{32}\)** : juste après le débordement, [[millis()]] est petit, mais [[millis() - t0]] donne quand même le **bon écart** (la soustraction « fait le tour »).`,4],
/* 🔴 */
[3,'Serveur TCP multi-clients avec threads','',R`Écrire en Python un serveur TCP (port **6000**) qui accepte **plusieurs clients en même temps** (un thread par client). Chaque client envoie des lignes :
- [[T=21.5]] : le serveur mémorise la dernière température **de l’IP de ce client** et répond [[OK]] ;
- [[LIST]] : le serveur renvoie toutes les dernières températures, une par ligne ([[ip valeur]]).
Justifier l’utilisation d’un verrou.`,R`Boucle principale : [[accept()]] puis [[threading.Thread(target=gerer_client, args=(cli, adr)).start()]].`,R`Le dictionnaire des mesures est partagé entre tous les threads clients.`,R`~~~py
import socket, threading

mesures = {}                     # partagé : { "192.168.1.21": 21.5, ... }
verrou = threading.Lock()

def gerer_client(cli, adr):
    with cli:
        while True:
            data = cli.recv(1024)
            if not data:                         # b"" : le client a fermé
                break
            ligne = data.decode().strip()
            if ligne.startswith("T="):
                with verrou:
                    mesures[adr[0]] = float(ligne[2:])
                cli.sendall(b"OK\n")
            elif ligne == "LIST":
                with verrou:
                    copie = dict(mesures)        # copie rapide sous verrou
                rep = "".join(ip + " " + str(t) + "\n" for ip, t in copie.items())
                cli.sendall(rep.encode())

srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
srv.bind(("0.0.0.0", 6000))
srv.listen()
while True:
    cli, adr = srv.accept()
    threading.Thread(target=gerer_client, args=(cli, adr), daemon=True).start()
~~~
- Sans thread, le serveur resterait **bloqué** dans le [[recv()]] du premier client.
- Le **verrou** protège [[mesures]] : un thread peut écrire pendant qu’un autre parcourt le dictionnaire (erreur « dictionary changed size during iteration » ou valeurs incohérentes).
- Limite : TCP est un flux, deux lignes peuvent arriver dans le même [[recv()]] → en production, découper sur [[\n]] ([[cli.makefile()]]).`,5],
[3,'Feu piéton : machine à états en C++','',R`Cahier des charges d’un feu piéton à bouton :
- au repos, feu **vert** pour les voitures (piétons au rouge) ;
- un appui sur le bouton est **mémorisé** ; le feu ne passe à l’**orange** que s’il y a une demande **et** que le vert dure depuis **au moins 20 s** ;
- **orange** pendant **3 s**, puis **rouge** voitures (piétons au vert) pendant **10 s**, puis retour au vert (la demande est effacée).
a) Écrire la table des transitions. b) Dessiner le diagramme d’états. c) Écrire le code (Arduino, sans [[delay()]]). On dispose de [[afficher(Etat e)]] qui allume les bonnes lampes.`,R`Une variable [[debut]] mémorise l’instant d’entrée dans l’état ; une variable [[demande]] mémorise l’appui.`,R`Une petite fonction [[changer(e)]] évite de répéter « etat = e ; debut = millis() ; afficher(e) ».`,R`a)
| État | Événement [condition] | Action | Suivant |
|---|---|---|---|
| VERT | [demande ET écoulé ≥ 20 s] | afficher(ORANGE) | ORANGE |
| ORANGE | [écoulé ≥ 3 s] | afficher(ROUGE) | ROUGE |
| ROUGE | [écoulé ≥ 10 s] | demande = faux, afficher(VERT) | VERT |
| tous | appui bouton | demande = vrai | (inchangé) |
b)
~~~uml
[*] --> Vert
Vert --> Orange : [demande et t >= 20 s]
Orange --> Rouge : after(3 s)
Rouge --> Vert : after(10 s) / demande = faux
~~~
c)
~~~cpp
enum Etat { VERT, ORANGE, ROUGE };
Etat etat;
unsigned long debut = 0;
bool demande = false;

void changer(Etat e) { etat = e; debut = millis(); afficher(e); }

void setup() { pinMode(BP, INPUT_PULLUP); changer(VERT); }

void loop() {
    if (digitalRead(BP) == LOW) demande = true;       // mémorisation à tout moment
    unsigned long ecoule = millis() - debut;
    switch (etat) {
        case VERT:
            if (demande && ecoule >= 20000UL) changer(ORANGE);
            break;
        case ORANGE:
            if (ecoule >= 3000UL) changer(ROUGE);
            break;
        case ROUGE:
            if (ecoule >= 10000UL) { demande = false; changer(VERT); }
            break;
    }
}
~~~`,5],
[3,'Interblocage (doc en anglais)','@mutexen',R`~~~cpp
std::mutex mCapteurs, mJournal;
void acquisition() {
    for (;;) {
        std::lock_guard<std::mutex> a(mCapteurs);
        lireCapteurs();
        std::lock_guard<std::mutex> b(mJournal);
        ecrireJournal("mesure");
    }
}
void exportDonnees() {
    for (;;) {
        std::lock_guard<std::mutex> a(mJournal);
        std::lock_guard<std::mutex> b(mCapteurs);
        envoyerServeur();
    }
}
// main : std::thread t1(acquisition), t2(exportDonnees); ...
~~~
Au bout de quelques minutes, le programme **se fige** sans erreur.
À l’aide de la documentation (en anglais) :
a) Traduire la définition de *deadlock* et expliquer le blocage avec une chronologie t1 / t2.
b) Proposer **deux** corrections.
c) Un collègue ajoute [[mCapteurs.lock();]] **dans** [[lireCapteurs()]] (appelée alors que [[mCapteurs]] est déjà verrouillé). Que dit la doc ?`,R`Regarde l’ordre dans lequel chaque thread prend les deux verrous.`,R`*already owns* = possède déjà ; *undefined* = non défini.`,R`a) *Deadlock* = **interblocage** : situation où deux threads (ou plus) **s’attendent mutuellement** pour libérer une ressource, si bien qu’aucun ne peut continuer.
| Instant | t1 (acquisition) | t2 (export) |
|---|---|---|
| 1 | prend **mCapteurs** | prend **mJournal** |
| 2 | attend **mJournal** (tenu par t2) | attend **mCapteurs** (tenu par t1) |
| 3 | bloqué pour toujours | bloqué pour toujours |
b) 1. Prendre les verrous **toujours dans le même ordre** (mCapteurs puis mJournal) dans les deux fonctions.
2. Prendre les deux **en une seule fois** : [[std::scoped_lock verrous(mCapteurs, mJournal);]] (C++17, « deadlock avoidance algorithm »).
(Mieux encore : ne garder chaque verrou **que le temps nécessaire**, au lieu de tout faire sous les deux verrous.)
c) « If lock() is called by a thread that **already owns** the mutex, the behavior is **undefined** » : comportement **non défini**, en pratique souvent un **blocage** du thread sur lui-même. Il ne faut pas reverrouiller (ou utiliser un [[std::recursive_mutex]]).`,5]
]);

/* ============================ UML / SysML ============================ */
fiche('uml',[
{h:'SysML : diagrammes de blocs (bdd et ibd)',cov:'hors',
simple:R`{{hors}}
En SysML, on décrit la **structure** d’un système avec deux diagrammes de blocs :
- Le **bdd** (*block definition diagram*, diagramme de définition de blocs) = **la nomenclature** d’un meuble en kit : **quelles pièces** composent le système et **combien** (« 1 carte, 1 capteur, 1 à 2 panneaux solaires »). Le losange **noir** (composition) est **côté « tout »**.
- L’**ibd** (*internal block diagram*, diagramme de blocs internes) = **le schéma de câblage** : **comment les pièces sont reliées** à l’intérieur, par quels **ports** et quels **flux** circulent (énergie, information, matière).
Un **bloc** peut être matériel (carte ESP32), logiciel ou même humain. Il a des **propriétés de valeur** avec **unités** (tension = 3,7 V, capacité = 2 000 mAh).
Ces blocs sont ceux qui **satisfont** les exigences du diagramme d’exigences ([[«satisfy»]]).`,
exam:R`- « **Compléter le bdd** » à partir d’une description (blocs, compositions, multiplicités, valeurs).
- « **Lire l’ibd** » : quel flux entre deux blocs, de quelle **nature** (énergie / information / matière), par quel **bus** (I2C, SPI, UART, Wi-Fi).
- « **Relier une exigence au bloc qui la satisfait** » et **vérifier** une exigence par le calcul (autonomie, portée).
- « **Faire la différence** » entre bdd, ibd, diagramme de classes et diagramme d’exigences.`,
memo:R`| Élément | Représentation | Signification |
|---|---|---|
| Bloc | rectangle «block» | composant du système (matériel, logiciel…) |
| Composition | losange **plein** côté tout | « est composé de » (la partie n’existe pas sans le tout) |
| Agrégation | losange **vide** côté tout | « contient », la partie peut exister seule |
| Association | trait simple | lien avec un bloc **externe** (serveur cloud) |
| Multiplicité | [[1]], [[0..1]], [[1..2]], [[0..*]] | combien de parties |
| Propriété de valeur | values : tension : V = 3.7 | caractéristique chiffrée avec unité |
| Partie (ibd) | rectangle [[nom : Type]] | une instance du bloc **dans** le système |
| Port (ibd) | petit carré sur le bord | point d’entrée / sortie |
| Connecteur + flux (ibd) | trait + flèche de flux | ce qui circule (énergie, information, matière) |
| Diagramme | Question à laquelle il répond |
|---|---|
| req (exigences) | **Que** doit faire le système ? |
| bdd | **De quoi** est-il fait ? |
| ibd | **Comment** les parties sont-elles **reliées** ? |
| séquence / états | **Comment** se **comporte**-t-il dans le temps ? |
~~~uml
block "Station météo" as S
block "ESP32" as E
block "BME280" as B
block "Panneau solaire" as P
block "Batterie Li-ion" as L
S *-- "1" E
S *-- "1" B
S *-- "1..2" P
S *-- "1" L
' L values : tension = 3.7 V ; capacite = 2000 mAh
~~~`,
pieges:R`!! Le **losange** est toujours du côté du **tout** (la station), pas de la pièce.
!! Dans l’ibd on dessine des **parties** ([[bme : BME280]]), pas des types de blocs.
!! Un serveur cloud **externe** n’est **pas** une partie du système (pas de composition, une simple association).
!! Oublier l’**unité** d’une propriété de valeur.`}
],'Ajout : SysML, diagrammes de blocs (bdd et ibd).');

docs('uml',{
reqen:['DT — Station météo : exigences (en anglais)',R`| Id | Requirement text |
|---|---|
| R1 | The weather station **shall** measure the wind speed from **0 to 150 km/h** with an accuracy of **±2 km/h**. |
| R1.1 | The anemometer **shall** deliver **one pulse per revolution**. |
| R2 | The station **shall** operate for at least **7 days without sunlight**. |
| R3 | The station **shall** send its measurements **every 10 minutes**. |
| R4 | The display **should** be easy to read. |
**Design data:** battery Li-ion **3.7 V / 2000 mAh**; average current consumption of the station: **15 mA**.`]
});

REV.more('uml',[
[1,'bdd, ibd ou exigences ?','',R`Dans quel diagramme SysML (**req**, **bdd** ou **ibd**) trouve-t-on l’information ?
a) La station comporte **1 à 2 panneaux solaires**.
b) L’ESP32 lit le BME280 par le bus **I2C**.
c) « La station doit fonctionner **7 jours** sans soleil. »
d) La batterie a une **capacité de 2 000 mAh**.
e) Le panneau solaire envoie de l’**énergie électrique** au régulateur.`,R`req = ce que le système doit faire ; bdd = de quoi il est fait ; ibd = comment c’est relié.`,R`Une valeur chiffrée d’un composant est une **propriété** du bloc.`,R`a) **bdd** (composition + multiplicité 1..2).
b) **ibd** (connecteur entre deux parties, flux d’information I2C).
c) **req** (exigence).
d) **bdd** (propriété de valeur du bloc Batterie).
e) **ibd** (flux d’énergie entre deux parties).`,2],
[2,'Compléter un bdd','',R`« La **station météo** est composée d’une **carte ESP32**, d’un **capteur BME280** (température, pression, humidité), d’un **anémomètre**, de **1 à 2 panneaux solaires** et d’une **batterie Li-ion** de 3,7 V et 2 000 mAh. Elle envoie ses mesures à un **serveur cloud** externe. »
a) Écrire le bdd (blocs, relations, multiplicités, propriétés de valeur).
b) Pourquoi le serveur cloud n’est-il pas relié par une composition ?`,R`Composition (losange plein côté station) pour chaque pièce ; multiplicité côté pièce.`,R`Le serveur appartient-il à la station ? Existe-t-il sans elle ?`,R`a)
~~~uml
block "Station météo" as S
block "ESP32" as E
block "BME280" as B
block "Anémomètre" as A
block "Panneau solaire" as P
block "Batterie Li-ion" as L
block "Serveur cloud" as C
S *-- "1" E
S *-- "1" B
S *-- "1" A
S *-- "1..2" P
S *-- "1" L
S -- C
' L values : tension = 3.7 V ; capacite = 2000 mAh
~~~
b) Le serveur cloud est **externe** : il **n’appartient pas** à la station et existe sans elle (il reçoit aussi d’autres stations). C’est une simple **association**, pas une composition.`,3],
[2,'Lire un ibd','',R`~~~uml
block "Station météo" {
  part "ps : PanneauSolaire"
  part "reg : Regulateur"
  part "bat : Batterie"
  part "mcu : ESP32"
  part "bme : BME280"
  part "anemo : Anemometre"
}
"Soleil" -> ps : rayonnement solaire
ps -> reg : énergie électrique (6 V)
reg -> bat : énergie électrique (charge)
bat -> mcu : énergie électrique (3,3 V)
bme <-> mcu : I2C (T, P, H)
"Vent" -> anemo : air en mouvement
anemo -> mcu : impulsions (1 par tour)
mcu -> "Serveur" : Wi-Fi / MQTT (mesures)
~~~
a) Classer chaque flux : **énergie**, **information** ou **matière**.
b) Quelles parties échangent avec l’**extérieur** du système ?
c) Quelle partie **convertit** l’énergie solaire en énergie électrique ?
d) Qu’apporte l’ibd par rapport au bdd ?`,R`L’air en mouvement est une matière (et une énergie) qui agit sur l’anémomètre.`,R`Les éléments entre guillemets hors du bloc sont extérieurs.`,R`a) - **Énergie** : rayonnement solaire, ps → reg, reg → bat, bat → mcu.
- **Information** : I2C (T, P, H), impulsions de l’anémomètre, Wi-Fi / MQTT.
- **Matière** : l’air en mouvement (vent) qui fait tourner l’anémomètre.
b) **ps** (reçoit le soleil), **anemo** (reçoit le vent), **mcu** (envoie au serveur).
c) Le **panneau solaire (ps)**.
d) Le bdd dit **de quoi** est composée la station ; l’ibd montre **comment** les parties sont **reliées** et **ce qui circule** (nature du flux, bus, tension).`,3],
[3,'Des exigences en anglais aux blocs et aux tests (doc en anglais)','@reqen',R`À l’aide du document (en anglais) :
a) Traduire **R1** et **R2**.
b) Quel bloc **satisfait** R1.1 ? R3 ?
c) Une exigence est mal écrite. Laquelle et pourquoi ? La réécrire correctement (en anglais ou en français).
d) Vérifier par le calcul si **R2** est satisfaite avec la batterie prévue. Sinon, proposer deux solutions.
e) Écrire l’extrait de diagramme d’exigences reliant R2, le bloc Batterie et un cas de test.`,R`*shall* = doit ; *should* = devrait. Une exigence doit être **mesurable**.`,R`Énergie nécessaire = courant moyen × durée.`,R`a) **R1** : la station **doit** mesurer la vitesse du vent de **0 à 150 km/h** avec une précision de **± 2 km/h**. **R2** : la station **doit** fonctionner au moins **7 jours sans soleil**.
b) R1.1 → bloc **Anémomètre** ; R3 → bloc **ESP32** (logiciel d’envoi + Wi-Fi).
c) **R4** : « *should* » n’est qu’une recommandation et « *easy to read* » n’est **pas mesurable**. Réécriture : « The display **shall** show characters at least **10 mm** high, readable at **3 m** » (« l’afficheur doit avoir des caractères d’au moins 10 mm, lisibles à 3 m »).
d) Besoin = \(15 \,\text{mA} \times 7 \times 24 \,\text{h}\) = **2 520 mAh** > **2 000 mAh** → R2 **n’est pas satisfaite**. Solutions : batterie d’au moins **≈ 3 000 mAh** (avec marge), ou **réduire la consommation moyenne** (mise en veille profonde de l’ESP32 entre deux mesures : 2 000 / 168 h → il faudrait **≤ 11,9 mA** en moyenne).
e)
~~~uml
requirement "R2 : 7 jours sans soleil" as R2
block "Batterie Li-ion" as L
testCase "Test autonomie : 168 h sur batterie seule" as T
L ..> R2 : <<satisfy>>
T ..> R2 : <<verify>>
~~~`,5]
]);

/* ============================ SQL / MERISE ============================ */
fiche('sql',[
{h:'MERISE : MCD, MLD et passage au schéma relationnel',cov:'hors',
simple:R`{{hors}}
**MERISE** est une méthode française pour concevoir une base de données **avant** d’écrire le SQL. On avance en 3 étapes, comme pour une maison : **le croquis** → **le plan** → **la construction**.
1. **MCD** (modèle conceptuel de données) = **le croquis** : des **entités** (rectangles : CLIENT, CAPTEUR) avec leurs **propriétés** et leur **identifiant** souligné, reliées par des **associations** (ovales, avec un **verbe** : POSSÉDER, MESURER).
2. **MLD** (modèle logique de données) = **le plan** : la liste des **tables** au format [[Table(cle, attribut, #cleEtrangere)]].
3. **MPD / SQL** = **la construction** : les [[CREATE TABLE]].
Les **cardinalités** (min, max) se lisent depuis l’entité : « **un** client passe **au minimum 0, au maximum n** commandes » → on écrit **0,n** à côté de CLIENT.
**Règles de passage MCD → MLD** :
- chaque **entité** devient une **table**, son identifiant devient la **clé primaire** ;
- association **1-n** (une patte en **x,1**) : **pas de nouvelle table**, la clé de l’entité côté **n** part en **clé étrangère** dans la table côté **x,1** ;
- association **n-n** (**x,n** des deux côtés) : **nouvelle table** dont la clé primaire est **composée des deux clés étrangères**, plus les propriétés de l’association.`,
exam:R`- « **Lire les cardinalités** » : écrire les deux phrases (« un … au minimum …, au maximum … »).
- « **Traduire le MCD en MLD** » (ou en schéma relationnel) en appliquant les règles.
- « **Écrire les CREATE TABLE** » correspondants avec les clés étrangères.
- « **Compléter un MCD** » à partir d’un extrait de cahier des charges.
- « **Comparer MCD et diagramme de classes UML** ».`,
memo:R`| Association dans le MCD | Exemple | Dans le MLD |
|---|---|---|
| **1-n** : (0,n) ou (1,n) d’un côté, (0,1) ou (1,1) de l’autre | SERRE 0,n — CONTENIR — 1,1 CAPTEUR | Capteur(idCapteur, type, **#idSerre**) |
| **n-n** : (x,n) des deux côtés | SALARIE 0,n — ACCÉDER (dateLimite) — 0,n PORTE | **Acceder(#idSalarie, #idPorte, dateLimite)** |
| **1-1** : (0,1) / (1,1) | VEHICULE 0,1 — EQUIPER — 1,1 BALISE | Balise(idBalise, …, **#idVehicule**) (FK côté 1,1, unique) |
~~~text
SERRE (idSerre, nom, surface)   0,n ── CONTENIR ── 1,1   CAPTEUR (idCapteur, type, modele)
MLD :  Serre(idSerre, nom, surface)
       Capteur(idCapteur, type, modele, #idSerre)
~~~
| MERISE | UML (diagramme de classes) |
|---|---|
| entité | classe |
| association | association (+ classe d’association si elle a des propriétés) |
| cardinalité **0,n à côté de CLIENT** | multiplicité [[0..*]] **à côté de Commande** (côté opposé !) |
| identifiant souligné | pas d’identifiant obligatoire |`,
pieges:R`!! Les cardinalités MERISE sont placées **à l’inverse** des multiplicités UML : en MERISE, « 0,n » à côté de CLIENT = « un client a 0 à n commandes » ; en UML, ce [[0..*]] s’écrit **à côté de Commande**.
!! Dans une **1-n**, la clé étrangère va dans la table du côté **1,1** (celui qui n’a qu’un seul « parent »), jamais dans l’autre.
!! Oublier les **propriétés portées par l’association** n-n : elles vont dans la nouvelle table.
!! Si une même paire peut se répéter dans le temps (un technicien emprunte **plusieurs fois** le même matériel), la date doit **entrer dans la clé**.`}
],'Ajout : méthode MERISE (MCD, MLD, passage au relationnel).');

REV.more('sql',[
[1,'Lire des cardinalités MERISE','',R`~~~text
CLIENT (idClient, nom, email)   0,n ── PASSER ── 1,1   COMMANDE (idCommande, dateCmd)
COMMANDE                        1,n ── CONTENIR (quantite) ── 0,n   PRODUIT (idProduit, libelle, prix)
~~~
a) Écrire les **quatre** phrases correspondant aux cardinalités.
b) Quel est le **type** de chaque association (1-n ou n-n) ?
c) Dans quelle table ira la clé étrangère [[#idClient]] ?`,R`Phrase type : « Un(e) [entité] [verbe] au minimum …, au maximum … [autre entité] ».`,R`Une patte en x,1 → association 1-n.`,R`a) - Un **client** passe **au minimum 0, au maximum plusieurs** commandes.
- Une **commande** est passée par **un et un seul** client.
- Une **commande** contient **au minimum 1, au maximum plusieurs** produits.
- Un **produit** est contenu dans **0 à plusieurs** commandes.
b) PASSER = **1-n** ; CONTENIR = **n-n** (avec la propriété quantite).
c) Dans **Commande** (côté 1,1) : [[Commande(idCommande, dateCmd, #idClient)]].`,2],
[1,'Quelle règle de passage ?','',R`Pour chaque association, dire ce qu’elle devient dans le MLD (nouvelle table ou clé étrangère, et où) :
a) BATIMENT 1,n — COMPORTER — 1,1 SALLE
b) TECHNICIEN 0,n — INTERVENIR (date, duree) — 0,n EQUIPEMENT
c) CAPTEUR 1,1 — RELIER — 0,n PASSERELLE
d) ETUDIANT 0,n — SUIVRE — 1,n MODULE`,R`Regarde les **maximums** : un « 1 » d’un côté → clé étrangère ; « n » des deux côtés → nouvelle table.`,R`La clé étrangère va dans la table du côté x,**1**.`,R`a) 1-n → **#idBatiment dans Salle**.
b) n-n → **nouvelle table Intervenir(#idTechnicien, #idEquipement, date, duree)** — et si un technicien peut intervenir plusieurs fois sur le même équipement, **date** entre dans la clé.
c) 1-n → **#idPasserelle dans Capteur**.
d) n-n → **nouvelle table Suivre(#idEtudiant, #idModule)**.`,2],
[2,'MCD → MLD : prêt de matériel','',R`~~~text
TECHNICIEN (idTech, nom, prenom)   0,n ── EMPRUNTER (dateSortie, dateRetour) ── 0,n   MATERIEL (idMateriel, designation, numSerie)
MATERIEL                           1,1 ── APPARTENIR ── 0,n   CATEGORIE (idCategorie, libelle)
~~~
a) Écrire le MLD complet.
b) Un technicien emprunte **plusieurs fois** le même oscilloscope dans l’année. La clé de la table issue d’EMPRUNTER doit-elle être modifiée ?
c) Écrire la phrase de chaque cardinalité de APPARTENIR.`,R`EMPRUNTER est n-n et porte deux propriétés ; APPARTENIR est 1-n.`,R`Avec la clé (#idTech, #idMateriel), peut-on enregistrer deux emprunts du même matériel par le même technicien ?`,R`a)
- Technicien(**idTech**, nom, prenom)
- Categorie(**idCategorie**, libelle)
- Materiel(**idMateriel**, designation, numSerie, #idCategorie)
- Emprunt(**#idTech, #idMateriel, dateSortie**, dateRetour)
b) **Oui** : avec la clé (#idTech, #idMateriel) seule, le **deuxième** emprunt serait **refusé** (doublon de clé primaire). On ajoute **dateSortie** à la clé (ou on crée un identifiant **idEmprunt** auto-incrémenté).
c) Un **matériel** appartient à **une et une seule** catégorie ; une **catégorie** regroupe **0 à plusieurs** matériels.`,3],
[2,'MLD → CREATE TABLE','',R`À partir du MLD :
- Categorie(**idCategorie**, libelle)
- Materiel(**idMateriel**, designation, numSerie, #idCategorie)
- Emprunt(**#idTech, #idMateriel, dateSortie**, dateRetour)
Écrire les requêtes [[CREATE TABLE]] des tables **Materiel** et **Emprunt** (MySQL / MariaDB). Le numéro de série fait au plus 20 caractères et doit être **unique** ; la date de retour est vide tant que le matériel n’est pas rendu.`,R`Clé primaire composée : [[PRIMARY KEY (col1, col2, col3)]].`,R`[[dateRetour]] doit accepter NULL.`,R`~~~sql
CREATE TABLE Materiel (
  idMateriel  INT AUTO_INCREMENT PRIMARY KEY,
  designation VARCHAR(50) NOT NULL,
  numSerie    VARCHAR(20) NOT NULL UNIQUE,
  idCategorie INT NOT NULL,
  FOREIGN KEY (idCategorie) REFERENCES Categorie(idCategorie)
);

CREATE TABLE Emprunt (
  idTech      INT NOT NULL,
  idMateriel  INT NOT NULL,
  dateSortie  DATETIME NOT NULL,
  dateRetour  DATETIME NULL,          -- NULL tant que non rendu
  PRIMARY KEY (idTech, idMateriel, dateSortie),
  FOREIGN KEY (idTech)     REFERENCES Technicien(idTech),
  FOREIGN KEY (idMateriel) REFERENCES Materiel(idMateriel)
);
~~~
- [[UNIQUE]] sur numSerie : deux matériels ne peuvent pas avoir le même numéro.
- Les tables **Categorie** et **Technicien** doivent être créées **avant** (clés étrangères).`,3],
[3,'Ruches connectées : du cahier des charges à la requête','',R`« Un **apiculteur** (nom, téléphone) possède **un ou plusieurs ruchers**. Un **rucher** (nom, commune, latitude, longitude) appartient à un seul apiculteur et contient **plusieurs ruches** ; une **ruche** (numéro) est dans un seul rucher. Chaque ruche porte une balance connectée qui envoie des **mesures** (horodatage, poids, température). Une ruche peut subir **plusieurs interventions** (date, type), chacune réalisée par **un ou plusieurs** apiculteurs. »
a) Écrire le MCD (entités, identifiants, associations, cardinalités).
b) En déduire le MLD.
c) Écrire la requête SQL qui donne le **poids moyen des ruches de chaque rucher** le **1ᵉʳ juin 2026**.`,R`Entités : APICULTEUR, RUCHER, RUCHE, MESURE, INTERVENTION. Une seule association n-n.`,R`Pour la requête : JOIN Mesure → Ruche → Rucher, puis GROUP BY rucher.`,R`a)
~~~text
APICULTEUR (idApi, nom, telephone)  1,n ── POSSEDER ── 1,1  RUCHER (idRucher, nom, commune, latitude, longitude)
RUCHER                              1,n ── CONTENIR ── 1,1  RUCHE (idRuche, numero)
RUCHE                               0,n ── ENVOYER ── 1,1   MESURE (idMesure, horodatage, poids, temperature)
RUCHE                               0,n ── SUBIR ── 1,1     INTERVENTION (idInter, dateInter, typeInter)
APICULTEUR                          0,n ── REALISER ── 1,n  INTERVENTION
~~~
b)
- Apiculteur(**idApi**, nom, telephone)
- Rucher(**idRucher**, nom, commune, latitude, longitude, #idApi)
- Ruche(**idRuche**, numero, #idRucher)
- Mesure(**idMesure**, horodatage, poids, temperature, #idRuche)
- Intervention(**idInter**, dateInter, typeInter, #idRuche)
- Realiser(**#idApi, #idInter**) ← seule association n-n
c)
~~~sql
SELECT Rucher.nom, AVG(Mesure.poids) AS poidsMoyen
FROM Mesure
JOIN Ruche  ON Mesure.idRuche = Ruche.idRuche
JOIN Rucher ON Ruche.idRucher = Rucher.idRucher
WHERE DATE(Mesure.horodatage) = '2026-06-01'
GROUP BY Rucher.idRucher, Rucher.nom;
~~~`,5]
]);
})();

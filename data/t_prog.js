/* ===================== PROGRAMMATION C++ / PYTHON ===================== */
REV.add('prog',{
name:'Programmation C++ & Python',abbr:'CODE',color:'#34d399',cov:'part',
desc:'Classes, attributs, constructeur, accesseurs / mutateurs, public / private, héritage, vector / listes, boucles, opérateurs bit à bit et masques, lecture et correction de code, tests unitaires. Tes cours : fiche n°12 (classe Led), C struct & union, compilation, ASCII, interruptions.',
fiche:[
{h:'Classes et objets',cov:'cours',
simple:R`Une **classe** est **un plan de maison** ; un **objet** est **une maison construite** avec ce plan. On peut construire plusieurs maisons (objets) avec le même plan.
- **Attributs** = les **caractéristiques** (couleur, nombre de pièces) → les **variables** de l’objet.
- **Méthodes** = ce que l’objet **sait faire** (ouvrir la porte) → les **fonctions** de l’objet.
- **Constructeur** = la **méthode lancée à la construction** : elle initialise les attributs. En C++ elle porte **le nom de la classe** ; en Python c’est [[__init__]].
- **private** = **à l’intérieur de la maison** (seules les méthodes de la classe y touchent). **public** = **la façade** (accessible de partout).
- **Accesseur (getter)** = une **fenêtre** pour **lire** un attribut privé ; **mutateur (setter)** = un **guichet** pour le **modifier**, qui peut **refuser** une valeur absurde.
C’est exactement ta classe [[Led]] : attribut privé [[broche]], constructeur [[Led(int pin)]], méthodes [[allumer()]], [[eteindre()]], [[basculer()]], objet [[maLed(13)]] {{cours:Fiche savoir n°12}}.`,
exam:R`- « **Compléter la déclaration de la classe** » à partir d’un diagramme UML.
- « **Écrire le constructeur / l’accesseur / le mutateur** ».
- « **Expliquer pourquoi l’attribut est privé** » → **encapsulation** : on contrôle les modifications (validation), on peut changer l’implémentation sans casser le reste.
- « **Instancier** un objet et appeler une méthode ».`,
memo:R`~~~cpp
class Capteur {
  private:
    int adresse;
    float valeur;
  public:
    Capteur(int adr) : adresse(adr), valeur(0.0) {}   // constructeur
    float getValeur() const { return valeur; }         // accesseur
    void setValeur(float v) {                          // mutateur
        if (v >= -40 && v <= 125) valeur = v;
    }
};
Capteur c1(11);          // instanciation
c1.setValeur(21.5);
float t = c1.getValeur();
~~~
~~~python
class Capteur:
    def __init__(self, adresse):          # constructeur
        self.__adresse = adresse          # __ = "privé"
        self.__valeur = 0.0
    def get_valeur(self):                 # accesseur
        return self.__valeur
    def set_valeur(self, v):              # mutateur
        if -40 <= v <= 125:
            self.__valeur = v

c1 = Capteur(11)
c1.set_valeur(21.5)
~~~
| C++ | Python |
|---|---|
| [[private:]] | [[__attr]] (convention, « name mangling ») |
| [[protected:]] | [[_attr]] (convention) |
| [[this->x]] | [[self.x]] |
| [[Classe::methode()]] (définition hors classe) | méthodes définies dans la classe |`,
pieges:R`!! Le constructeur C++ **n’a pas de type de retour** (même pas void).
!! En Python, oublier [[self]] en premier paramètre de chaque méthode.
!! Accéder à un attribut privé depuis [[main()]] → **erreur de compilation** en C++.
!! Point-virgule après l’accolade fermante d’une classe C++ : [[};]]`},
{h:'Héritage et polymorphisme',cov:'part',
simple:R`L’**héritage**, c’est **un enfant qui hérite de ses parents** : la classe **fille** récupère **tous** les attributs et méthodes de la classe **mère**, et **en ajoute** ou en **modifie**. Une [[Camera]] **est un** [[Equipement]] : elle sait faire [[ping()]] comme tout équipement, et en plus [[capturer()]].
Le **polymorphisme**, c’est **dire « fais ton bruit » à une ferme entière** : chaque animal répond à sa manière. Une liste d’équipements, la même méthode [[decrire()]], chacun répond différemment.`,
memo:R`~~~cpp
class Equipement {
  protected:
    std::string nom;
  public:
    Equipement(std::string n) : nom(n) {}
    virtual std::string decrire() { return "Equipement " + nom; }
    virtual ~Equipement() {}
};
class Camera : public Equipement {
    int resolution;
  public:
    Camera(std::string n, int r) : Equipement(n), resolution(r) {}  // appel du constructeur parent
    std::string decrire() override { return "Camera " + nom; }
};
~~~
~~~python
class Equipement:
    def __init__(self, nom):
        self._nom = nom
    def decrire(self):
        return "Equipement " + self._nom

class Camera(Equipement):
    def __init__(self, nom, resolution):
        super().__init__(nom)          # appel du constructeur parent
        self._resolution = resolution
    def decrire(self):                 # redéfinition
        return "Camera " + self._nom
~~~`,
pieges:R`!! Oublier d’appeler le constructeur de la mère ([[: Equipement(n)]] / [[super().__init__(nom)]]).
!! Un attribut **private** de la mère n’est **pas** accessible dans la fille : il faut **protected** (ou un accesseur).
!! Sans [[virtual]] en C++, pas de polymorphisme via un pointeur sur la mère.`},
{h:'Collections et boucles : vector, listes',cov:'part',
simple:R`Un **vector** (C++) ou une **liste** (Python), c’est **un train de wagons** : on peut **ajouter un wagon au bout** ([[push_back]] / [[append]]), connaître **le nombre de wagons** ([[size()]] / [[len()]]) et aller au wagon numéro **i** (**en comptant à partir de 0**).`,
memo:R`| Action | C++ (std::vector) | Python (list) |
|---|---|---|
| Créer | [[std::vector<float> v;]] | [[v = []]] |
| Ajouter à la fin | [[v.push_back(3.5);]] | [[v.append(3.5)]] |
| Taille | [[v.size()]] | [[len(v)]] |
| Élément i | [[v[i]]] | [[v[i]]] (et [[v[-1]]] = dernier) |
| Dernier | [[v.back()]] | [[v[-1]]] |
| Parcourir | [[for (float x : v) {…}]] | [[for x in v:]] |
| Boucle compteur | [[for (int i = 0; i < 10; i++)]] | [[for i in range(10):]] |
| Tant que | [[while (cond) {…}]] | [[while cond:]] |
| Dictionnaire | [[std::map<std::string,int>]] | [[d = {"a": 1}]] |
- [[range(a, b)]] va de a à **b − 1**. [[break]] sort de la boucle, [[continue]] passe au tour suivant.`,
pieges:R`!! Indice de 0 à **taille − 1** : [[i <= v.size()]] déborde.
!! En Python 3, [[7 / 2 = 3.5]] mais [[7 // 2 = 3]] ; en C++ [[7 / 2 = 3]] (division entière entre int).`},
{h:'Opérateurs bit à bit et masques',cov:'cours',
simple:R`Un octet, c’est **8 interrupteurs** (bits 7 à 0). Les opérateurs bit à bit permettent de **toucher un seul interrupteur sans déranger les autres**, grâce à un **masque** (un pochoir) :
- **[[|]] (OU)** = **allumer** : [[reg |= (1 << n)]] met le bit n à 1.
- **[[&]] (ET)** avec un masque inversé [[~]] = **éteindre** : [[reg &= ~(1 << n)]] met le bit n à 0.
- **[[^]] (OU exclusif)** = **inverser** : [[reg ^= (1 << n)]].
- **[[&]]** pour **tester** : [[if (reg & (1 << n))]] → vrai si le bit n est à 1.
- **[[<<]] / [[>>]]** = **décaler** : [[1 << 3]] = 0b00001000 = 8 ; [[x >> 4]] = diviser par 16.
Ton cours sur les interruptions l’utilise : [[DDRD |= (1 << PD3)]] met la broche D3 en sortie, [[DDRD &= ~(1 << PD3)]] la remet en entrée {{cours:Fiche savoir n°4}}.`,
exam:R`- « **Donner la valeur** de la variable après l’instruction » → poser le calcul en **binaire**.
- « **Écrire l’instruction** qui met à 1 le bit … sans modifier les autres ».
- « **Extraire** le champ de bits … » → décaler puis masquer : [[(mot >> 12) & 0x0F]].`,
memo:R`| Opération | A = 1100, B = 1010 | Résultat |
|---|---|---|
| A & B | ET | 1000 |
| A \| B | OU | 1110 |
| [[A ^ B]] | OU exclusif | 0110 |
| ~A (sur 4 bits) | NON | 0011 |
| A << 1 | décalage à gauche (× 2) | 11000 |
| A >> 2 | décalage à droite (÷ 4) | 0011 |
| But | Instruction |
|---|---|
| Mettre le bit n à 1 | [[x \|= (1 << n);]] |
| Mettre le bit n à 0 | [[x &= ~(1 << n);]] |
| Inverser le bit n | [[x ^= (1 << n);]] |
| Tester le bit n | [[(x >> n) & 1]] ou [[x & (1 << n)]] |
| Garder les 4 bits de poids faible | [[x & 0x0F]] |
| Extraire les bits 15 à 12 | [[(x >> 12) & 0x0F]] |`,
pieges:R`!! Confondre [[&]] (bit à bit) et [[&&]] (ET logique), [[|]] et [[||]].
!! [[^]] n’est **pas** la puissance en C/C++/Python (puissance : [[pow()]] / [[**]]).
!! Les bits se numérotent **à partir de 0**, en partant de la **droite** (LSB).
!! [[~]] sur un [[uint8_t]] est promu en [[int]] : penser à re-masquer avec [[& 0xFF]].`},
{h:'Lire, exécuter et corriger du code',cov:'cours',
simple:R`Lire du code, c’est **suivre une recette ligne par ligne** avec un **tableau de suivi** des variables (une colonne par variable, une ligne par étape).
**Compilé** (C, C++) : le code est **traduit une fois pour toutes** en exécutable (préprocesseur → compilateur → éditeur de liens) ; les erreurs de syntaxe sont trouvées **avant** l’exécution. **Interprété** (Python, PHP) : le code est **lu et exécuté au fur et à mesure** {{cours:1 Compilation interprétation}}.
Types C utiles en réseau/embarqué : [[uint8_t]] (0-255), [[uint16_t]] (0-65 535, ports), [[uint32_t]] (adresse IPv4) {{cours:Langage C struct & union}}. Table ASCII : [['5']] vaut **53** (0x35), [['A']] = 65 {{cours:2 - La table ASCII}}.`,
memo:R`| Erreur fréquente | Exemple | Correction |
|---|---|---|
| = au lieu de == | [[if (x = 5)]] | [[if (x == 5)]] |
| débordement de tableau | [[for (i = 0; i <= 5; i++)]] sur 5 cases | [[i < 5]] |
| point-virgule oublié | [[int max = 0]] | [[int max = 0;]] |
| division entière | [[float m = somme / n;]] (int) | [[(float)somme / n]] |
| variable non initialisée | [[int total;]] puis [[total += x]] | [[int total = 0;]] |
| indentation Python | bloc mal aligné | 4 espaces cohérents |
| dépassement uint8_t | [[uint8_t a = 250; a += 10;]] → 4 | type plus grand |`},
{h:'Tests unitaires',cov:'hors',
simple:R`{{hors}}
Un test unitaire, c’est **le contrôle qualité d’une seule pièce** avant de monter la voiture : on appelle **une fonction** avec des entrées choisies et on **vérifie** que la sortie est celle attendue. Si un jour on modifie la fonction et qu’on casse quelque chose, le test **devient rouge**.
On teste toujours **trois sortes de cas** :
- **nominal** (cas normal) : 0 °C → 32 °F ;
- **limites** (bords) : valeur minimale, maximale, liste vide, 255/256 ;
- **erreurs** (entrées invalides) : texte au lieu d’un nombre, valeur négative interdite.`,
exam:R`« **Proposer des cas de test** pour la fonction … » → tableau **Entrée | Résultat attendu | Type de cas**. « **Écrire le test** » → [[assert]] (Python/pytest) ou une macro de test en C++.`,
memo:R`~~~python
# fichier test_conversion.py — lancer : pytest
import pytest
from conversion import c_vers_f

def test_nominal():
    assert c_vers_f(0) == 32

def test_limite_egalite():
    assert c_vers_f(-40) == -40

def test_decimal():
    assert c_vers_f(37) == pytest.approx(98.6)   # comparaison de flottants

def test_erreur():
    with pytest.raises(TypeError):
        c_vers_f("trente")
~~~
- Comparer des **flottants** avec une tolérance ([[pytest.approx]]), jamais avec [[==]] strict.
- Un test = **une** idée ; nom explicite ; indépendant des autres.`}
],
docs:{},
ex:[
/* 🟢 6 */
[1,'Vocabulaire objet','',R`~~~cpp
class Led {
  private:
    int broche;
  public:
    Led(int pin) { broche = pin; pinMode(broche, OUTPUT); }
    void allumer() { digitalWrite(broche, HIGH); }
};
Led maLed(13);
~~~
Identifier : la classe, l’attribut, le constructeur, une méthode, l’objet, l’instanciation.`,R`Retrouve chaque mot dans le code.`,R`Fiche savoir n°12.`,R`- **Classe** : [[Led]] ; **attribut** : [[broche]] (privé) ; **constructeur** : [[Led(int pin)]] ; **méthode** : [[allumer()]] ; **objet** : [[maLed]] ; **instanciation** : [[Led maLed(13);]] (le constructeur s’exécute avec pin = 13).`,1],
[1,'Accès à un attribut privé','',R`Avec la classe Led ci-dessus, on écrit dans [[loop()]] : [[maLed.broche = 5;]]
Que se passe-t-il ? Pourquoi est-ce voulu ?`,R`Que veut dire private ?`,R`Encapsulation.`,R`**Erreur de compilation** : [[broche]] est **private**, inaccessible hors de la classe.
C’est voulu (**encapsulation**) : on empêche de changer la broche **après** que le constructeur l’a configurée en sortie ; seules les méthodes publiques modifient l’état de façon cohérente.`,1],
[1,'Première classe Python','',R`Écrire une classe Python [[Badge]] avec un constructeur qui reçoit un [[uid]] (texte) et met l’attribut [[actif]] à [[True]], et une méthode [[desactiver()]].`,R`__init__, self, une méthode.`,R`N’oublie pas self partout.`,R`~~~python
class Badge:
    def __init__(self, uid):
        self.uid = uid
        self.actif = True

    def desactiver(self):
        self.actif = False

b = Badge("04A1B2C3D4E5F6")
b.desactiver()
print(b.actif)   # False
~~~`,2],
[1,'Calculs bit à bit','',R`Avec [[a = 0b1100]] (12) et [[b = 0b1010]] (10), calculer en binaire et en décimal : [[a & b]], [[a | b]], [[a ^ b]], [[a << 2]], [[a >> 2]].`,R`Pose les bits les uns sous les autres.`,R`ET : 1 si les deux sont à 1 ; OU : 1 si au moins un ; XOR : 1 si différents.`,R`| Opération | Binaire | Décimal |
|---|---|---|
| a & b | 1000 | **8** |
| a \| b | 1110 | **14** |
| [[a ^ b]] | 0110 | **6** |
| a << 2 | 110000 | **48** (×4) |
| a >> 2 | 0011 | **3** (÷4) |`,2],
[1,'Que fait ce vector ?','',R`~~~cpp
std::vector<int> v = {4, 8, 15};
v.push_back(16);
v.push_back(23);
std::cout << v.size() << " " << v[1] << " " << v.back();
~~~
Qu’affiche le programme ?`,R`Compte les éléments après les ajouts ; v[1] est le 2ᵉ.`,R`Les indices commencent à 0.`,R`Après les deux [[push_back]] : {4, 8, 15, 16, 23}.
Affichage : **5 8 23** (taille 5, v[1] = 8, dernier = 23).`,1],
[1,'Compilé ou interprété ?','',R`Classer C, C++, Python, PHP en langage **compilé** ou **interprété**. Citer les étapes de la chaîne de compilation d’un programme C.`,R`Traduit avant ou pendant l’exécution ?`,R`Préprocesseur, compilateur, éditeur de liens.`,R`- **Compilés** : C, C++ ; **interprétés** : Python, PHP.
- Chaîne C : **préprocesseur** (traite les [[#include]], [[#define]]) → **compilateur** (analyse lexicale, syntaxique, sémantique, génération du code) → **éditeur de liens** (assemble les .o et les bibliothèques) → **exécutable** {{cours:1 Compilation interprétation}}.`,1],
/* 🟠 12 */
[2,'Accesseur et mutateur C++','',R`Compléter la classe pour que la consigne de chauffage ne puisse **jamais** sortir de [5 ; 30] °C. Le mutateur renvoie [[true]] si la valeur est acceptée.
~~~cpp
class Thermostat {
  private:
    float consigne;
  public:
    Thermostat();
    float getConsigne();
    bool setConsigne(float c);
};
~~~
Écrire les trois définitions (constructeur à 19 °C).`,R`Définitions hors de la classe avec Thermostat::.`,R`Le mutateur teste puis affecte.`,R`~~~cpp
Thermostat::Thermostat() {
    consigne = 19.0;
}
float Thermostat::getConsigne() {
    return consigne;
}
bool Thermostat::setConsigne(float c) {
    if (c >= 5.0 && c <= 30.0) {
        consigne = c;
        return true;
    }
    return false;          // valeur refusée, consigne inchangée
}
~~~`,3],
[2,'Classe Python avec contrôle','',R`Écrire la classe Python [[CompteurImpulsions]] : attribut privé [[__nb]] (0 au départ), méthodes [[incrementer()]], [[get_nb()]], [[remettre_a_zero()]] et [[volume(litres_par_impulsion)]] qui renvoie le volume total. Donner le résultat après 250 impulsions avec 0,5 L par impulsion.`,R`\(V = n \times \text{litres par impulsion}\).`,R`self.__nb += 1`,R`~~~python
class CompteurImpulsions:
    def __init__(self):
        self.__nb = 0
    def incrementer(self):
        self.__nb += 1
    def get_nb(self):
        return self.__nb
    def remettre_a_zero(self):
        self.__nb = 0
    def volume(self, litres_par_impulsion):
        return self.__nb * litres_par_impulsion

c = CompteurImpulsions()
for _ in range(250):
    c.incrementer()
print(c.volume(0.5))    # 125.0
~~~
\(250 \times 0{,}5\) = **125 L**.`,3],
[2,'Héritage : Led clignotante','',R`À partir de la classe [[Led]] (fiche n°12, avec [[basculer()]] publique), écrire une classe [[LedClignotante]] qui **hérite** de [[Led]] et ajoute la méthode [[clignoter(int n, int periode_ms)]] qui fait clignoter la LED n fois.`,R`class Fille : public Mere ; le constructeur appelle celui de la mère.`,R`Un clignotement = basculer deux fois.`,R`~~~cpp
class LedClignotante : public Led {
  public:
    LedClignotante(int pin) : Led(pin) {}      // appel du constructeur de Led
    void clignoter(int n, int periode_ms) {
        for (int i = 0; i < n; i++) {
            allumer();                         // méthode héritée
            delay(periode_ms / 2);
            eteindre();
            delay(periode_ms / 2);
        }
    }
};
LedClignotante alarme(12);
// alarme.clignoter(5, 400);
~~~
Une [[LedClignotante]] **est une** [[Led]] : elle peut aussi [[allumer()]], [[eteindre()]], [[basculer()]].`,3],
[2,'Manipuler un registre','',R`[[uint8_t reg = 0b01100101;]] (0x65). Donner la valeur (binaire et hexa) après **chaque** instruction exécutée **dans l’ordre** :
1. [[reg |= (1 << 3);]]
2. [[reg &= ~(1 << 5);]]
3. [[reg ^= (1 << 0);]]
4. Que vaut [[(reg >> 6) & 1]] ? et [[(reg >> 7) & 1]] ?`,R`Repère le bit visé à chaque ligne (bit 0 à droite).`,R`1<<3 = 0b00001000 ; 1<<5 = 0b00100000.`,R`| Étape | Binaire | Hexa |
|---|---|---|
| départ | 0110 0101 | 0x65 |
| 1. bit 3 à 1 | 0110 **1**101 | **0x6D** |
| 2. bit 5 à 0 | 01**0**0 1101 | **0x4D** |
| 3. bit 0 inversé | 0100 110**0** | **0x4C** |
4. bit 6 = **1** ; bit 7 = **0**.`,3],
[2,'Extraire des champs de bits','',R`Un capteur renvoie un mot de 16 bits : bits **15 à 12** = code d’état, bits **11 à 0** = mesure. Valeur reçue : **0xA3F4**.
a) Écrire les deux instructions C qui extraient le code et la mesure. b) Donner leurs valeurs en décimal.`,R`Décale puis masque.`,R`0x0FFF garde les 12 bits de poids faible.`,R`a)
~~~c
uint8_t  code   = (mot >> 12) & 0x0F;
uint16_t mesure = mot & 0x0FFF;
~~~
b) 0xA3F4 → code = **0xA = 10** ; mesure = **0x3F4** = \(3 \times 256 + 15 \times 16 + 4\) = **1012**.`,3],
[2,'Interrupteurs DIP d’adresse','',R`Une carte esclave Modbus se configure avec 8 interrupteurs DIP (interrupteur 1 = bit 0, ON = 1). On veut l’adresse **0x2B**.
a) Convertir en binaire et en décimal. b) Quels interrupteurs mettre sur ON ?`,R`Un chiffre hexa = 4 bits.`,R`2 = 0010, B = 1011.`,R`a) 0x2B = **0010 1011** = 32 + 8 + 2 + 1 = **43**.
b) Bits à 1 : 0, 1, 3, 5 → interrupteurs **1, 2, 4 et 6** sur ON (les autres OFF).`,2],
[2,'Moyenne et maximum d’un vector','',R`Écrire une fonction C++ [[void analyser(const std::vector<float>& t, float& moy, float& maxi)]] qui calcule la moyenne et le maximum. Que faire si le vector est vide ?`,R`Une boucle, une somme, un max initialisé au premier élément.`,R`Ne pas initialiser maxi à 0 (températures négatives).`,R`~~~cpp
void analyser(const std::vector<float>& t, float& moy, float& maxi) {
    if (t.empty()) { moy = 0; maxi = 0; return; }   // cas limite
    float somme = 0;
    maxi = t[0];                                    // et non 0
    for (float x : t) {
        somme += x;
        if (x > maxi) maxi = x;
    }
    moy = somme / t.size();
}
~~~
- Liste vide : éviter la **division par zéro** (retour d’une valeur par défaut ou d’un code d’erreur).`,3],
[2,'Listes et dictionnaires Python','',R`~~~python
mesures = [21.5, 65, 19.0, 850, 23.1, 18.2, 24.8]
~~~
a) Écrire en une ligne la liste des valeurs **comprises entre 15 et 30** (températures plausibles). b) Écrire le code qui compte, dans [[types = ["temp", "hum", "temp", "co2", "temp"]]], le nombre de chaque type dans un dictionnaire.`,R`Compréhension de liste ; dictionnaire avec get().`,R`d[t] = d.get(t, 0) + 1`,R`a) [[temps = [m for m in mesures if 15 <= m <= 30]]] → [21.5, 19.0, 23.1, 18.2, 24.8]
b)
~~~python
compte = {}
for t in types:
    compte[t] = compte.get(t, 0) + 1
print(compte)    # {'temp': 3, 'hum': 1, 'co2': 1}
~~~`,3],
[2,'Corriger un code C++','',R`Ce code doit trouver le maximum du tableau. Trouver **4 erreurs** et corriger.
~~~cpp
int tab[5] = {3, 7, 1, 9, 4};
int max = 0
for (int i = 0; i <= 5; i++) {
    if (tab[i] = max) {
        max = tab[i];
    }
}
~~~`,R`Syntaxe, bornes de boucle, comparaison, initialisation.`,R`Un tableau de 5 cases va de 0 à 4.`,R`~~~cpp
int tab[5] = {3, 7, 1, 9, 4};
int max = tab[0];                     // 1) ; manquant  2) init au 1er élément
for (int i = 1; i < 5; i++) {         // 3) i < 5 (tab[5] n'existe pas)
    if (tab[i] > max) {               // 4) comparaison > (et non affectation =)
        max = tab[i];
    }
}
// max = 9
~~~`,3],
[2,'Suivre l’exécution','',R`Qu’affiche ce programme ? Faire un tableau de suivi.
~~~python
total = 0
for i in range(1, 10):
    if i % 2 == 0:
        continue
    if i > 7:
        break
    total += i
print(total)
~~~`,R`continue saute la fin du tour ; break arrête la boucle.`,R`Seuls les impairs ≤ 7 sont ajoutés.`,R`| i | action | total |
|---|---|---|
| 1 | ajouté | 1 |
| 2 | continue | 1 |
| 3 | ajouté | 4 |
| 4 | continue | 4 |
| 5 | ajouté | 9 |
| 6 | continue | 9 |
| 7 | ajouté (7 > 7 faux) | 16 |
| 8 | continue | 16 |
| 9 | 9 > 7 → **break** | 16 |
Affichage : **16**.`,2],
[2,'Écrire des tests unitaires','',R`~~~python
def c_vers_f(c):
    return c * 9 / 5 + 32
~~~
Proposer **4 cas de test** (dont un cas limite) dans un tableau, puis les écrire avec **pytest**.`,R`Valeurs connues : eau qui gèle, qui bout, -40.`,R`37 °C donne un flottant : pytest.approx.`,R`| Entrée | Attendu | Type |
|---|---|---|
| 0 | 32 | nominal |
| 100 | 212 | nominal |
| -40 | -40 | limite (les deux échelles se croisent) |
| 37 | 98,6 | décimal |
~~~python
import pytest
from conversion import c_vers_f

def test_gel():
    assert c_vers_f(0) == 32
def test_ebullition():
    assert c_vers_f(100) == 212
def test_croisement():
    assert c_vers_f(-40) == -40
def test_corps_humain():
    assert c_vers_f(37) == pytest.approx(98.6)
~~~`,3],
[2,'Champs de bits dans une struct','',R`Ton cours C montre :
~~~c
struct Etat {
    unsigned int marche : 1;
    unsigned int mode   : 3;
    unsigned int defaut : 4;
};
~~~
a) Quelles valeurs peut prendre [[mode]] ? b) Que se passe-t-il si on écrit [[e.mode = 9;]] ? c) Combien de bits utiles occupe la structure ?`,R`n bits → \(2^{n}\) valeurs.`,R`3 bits : 0 à 7.`,R`a) 3 bits → **0 à 7**.
b) 9 = 1001 en binaire : seuls les **3 bits de poids faible** sont gardés → [[mode]] vaut **1** (001) (troncature, souvent avec un avertissement du compilateur).
c) 1 + 3 + 4 = **8 bits utiles** (la structure occupe en pratique au moins la taille d’un [[unsigned int]], selon l’alignement) {{cours:Langage C struct & union}}.`,2],
/* 🔴 12 */
[3,'Du diagramme UML au code complet','',R`| Station |
|---|
| - nom : string |
| - capteurs : vector<Capteur> |
| + Station(nom : string) |
| + ajouter(c : Capteur) : void |
| + moyenne() : float |
| + nbAlertes(seuil : float) : int |
La classe [[Capteur]] possède [[float getValeur()]].
**Q.** Écrire la classe [[Station]] en C++ (déclaration + définitions). [[nbAlertes]] compte les capteurs dont la valeur dépasse le seuil.`,R`vector<Capteur> en attribut, push_back, boucles.`,R`moyenne : attention au vector vide.`,R`~~~cpp
#include <string>
#include <vector>
class Station {
  private:
    std::string nom;
    std::vector<Capteur> capteurs;
  public:
    Station(std::string n);
    void ajouter(Capteur c);
    float moyenne();
    int nbAlertes(float seuil);
};

Station::Station(std::string n) : nom(n) {}

void Station::ajouter(Capteur c) {
    capteurs.push_back(c);
}

float Station::moyenne() {
    if (capteurs.empty()) return 0;
    float somme = 0;
    for (size_t i = 0; i < capteurs.size(); i++) {
        somme += capteurs[i].getValeur();
    }
    return somme / capteurs.size();
}

int Station::nbAlertes(float seuil) {
    int n = 0;
    for (Capteur& c : capteurs) {
        if (c.getValeur() > seuil) n++;
    }
    return n;
}
~~~`,6],
[3,'Polymorphisme Python','',R`Écrire en Python : une classe mère [[Equipement(nom, ip)]] avec [[decrire()]] → [["<nom> (<ip>)"]] ; une classe [[Switch]] (attribut [[nb_ports]]) et une classe [[PointAcces]] (attribut [[ssid]]) qui redéfinissent [[decrire()]] en ajoutant leur information. Créer une liste mélangée et afficher la description de chacun en **une seule boucle**.`,R`super().__init__, redéfinition, boucle sur la liste.`,R`Chaque objet appelle SA version de decrire().`,R`~~~python
class Equipement:
    def __init__(self, nom, ip):
        self._nom = nom
        self._ip = ip
    def decrire(self):
        return f"{self._nom} ({self._ip})"

class Switch(Equipement):
    def __init__(self, nom, ip, nb_ports):
        super().__init__(nom, ip)
        self._nb_ports = nb_ports
    def decrire(self):
        return super().decrire() + f" - switch {self._nb_ports} ports"

class PointAcces(Equipement):
    def __init__(self, nom, ip, ssid):
        super().__init__(nom, ip)
        self._ssid = ssid
    def decrire(self):
        return super().decrire() + f" - AP SSID {self._ssid}"

parc = [Switch("SW1", "10.0.0.2", 24), PointAcces("AP1", "10.0.0.10", "PERSO"), Equipement("NAS", "10.0.0.5")]
for e in parc:
    print(e.decrire())      # chacun répond à sa façon : polymorphisme
~~~`,5],
[3,'Somme de contrôle XOR','',R`Un protocole série termine chaque trame par un octet de contrôle = **XOR de tous les octets** de données. Données : [[0x02 0x31 0x35 0x41]].
a) Calculer le contrôle à la main (en binaire). b) Écrire la fonction C [[uint8_t checksum(const uint8_t *t, int n)]]. c) Le récepteur reçoit [[02 31 37 41]] + contrôle [[47]] : que conclut-il ? d) Quelle limite a ce contrôle par rapport au CRC de Modbus ?`,R`XOR deux à deux, de gauche à droite.`,R`[[0x02 ^ 0x31 = 0x33]] ; [[0x33 ^ 0x35 = 0x06]] ; [[0x06 ^ 0x41 = 0x47]].`,R`a) [[0000 0010 ^ 0011 0001 = 0011 0011]] (0x33) ; [[^ 0011 0101 = 0000 0110]] (0x06) ; [[^ 0100 0001 = 0100 0111]] → **0x47**.
b)
~~~c
uint8_t checksum(const uint8_t *t, int n) {
    uint8_t c = 0;
    for (int i = 0; i < n; i++) {
        c ^= t[i];
    }
    return c;
}
~~~
c) Recalcul : [[0x02 ^ 0x31 ^ 0x37 ^ 0x41]] : [[0x33 ^ 0x37 = 0x04]] ; [[0x04 ^ 0x41 = 0x45]] → **0x45 ≠ 0x47** → **trame erronée**, à rejeter.
d) Deux erreurs sur le **même bit** de deux octets se compensent (non détectées) ; le **CRC 16 bits** de Modbus détecte beaucoup plus d’erreurs {{cours:Le bus RS485}}.`,5],
[3,'Décoder un octet d’état','',R`Datasheet d’un capteur — registre STATUS (8 bits) :
| Bit | 7 | 6 | 5 | 4 | 3 | 2 | 1 | 0 |
|---|---|---|---|---|---|---|---|---|
| Rôle | ALARME_HAUTE | ALARME_BASSE | CAPTEUR_HS | — | — | — | CALIB_OK | MESURE_PRETE |
On lit **0xB2**.
**Q.** a) Décoder l’état. b) Écrire en C des **constantes de masques** et une fonction [[bool alarme(uint8_t s)]] vraie si une des deux alarmes est active. c) Écrire l’instruction qui **acquitte** (met à 0) les deux alarmes dans une copie [[s]] sans toucher au reste.`,R`0xB2 = 1011 0010.`,R`Masque des alarmes = (1 << 7) | (1 << 6) = 0xC0.`,R`a) 0xB2 = **1011 0010** → bit 7 **ALARME_HAUTE** = 1, bit 6 = 0, bit 5 **CAPTEUR_HS** = 1, bit 4 = 1 (non utilisé), bit 1 **CALIB_OK** = 1, bit 0 MESURE_PRETE = 0.
b)
~~~c
#define ALARME_HAUTE  (1 << 7)
#define ALARME_BASSE  (1 << 6)
#define CAPTEUR_HS    (1 << 5)
#define CALIB_OK      (1 << 1)
#define MESURE_PRETE  (1 << 0)

bool alarme(uint8_t s) {
    return (s & (ALARME_HAUTE | ALARME_BASSE)) != 0;
}
~~~
c) [[s &= ~(ALARME_HAUTE | ALARME_BASSE);]] → 0xB2 & 0x3F = **0x32**.`,5],
[3,'Empaqueter deux valeurs dans un octet','',R`Pour économiser de la bande passante LoRa, on envoie deux valeurs de 0 à 15 dans **un seul octet** : [[haut]] dans les 4 bits de poids fort, [[bas]] dans les 4 bits de poids faible.
a) Écrire l’expression qui construit l’octet. b) Avec haut = 12 et bas = 5, donner l’octet en binaire, hexa et décimal. c) Écrire le décodage. d) Que se passe-t-il si bas = 18 et comment s’en protéger ?`,R`Décaler haut de 4, combiner avec OU.`,R`(haut << 4) | (bas & 0x0F)`,R`a) [[octet = ((haut & 0x0F) << 4) | (bas & 0x0F);]]
b) 12 = 1100, 5 = 0101 → **1100 0101** = **0xC5** = **197**.
c) [[haut = (octet >> 4) & 0x0F;]] [[bas = octet & 0x0F;]]
d) 18 = 1 0010 : sans masque, le bit 4 « déborde » dans la partie haute (12 << 4 | 18 = 0xD2 → haut lu = 13 !). Le masque **& 0x0F** l’évite (bas devient 2) ; mieux, **vérifier** que 0 ≤ valeur ≤ 15 avant l’envoi.`,4],
[3,'Déboguer et tester une moyenne','',R`~~~python
def moyenne(valeurs):
    total = 0
    for i in range(1, len(valeurs)):
        total = total + valeurs[i]
    return total / len(valeurs)
~~~
a) Que renvoie [[moyenne([10, 20, 30])]] ? Pourquoi ? b) Que se passe-t-il avec une liste vide ? c) Corriger la fonction (liste vide → [[None]]). d) Écrire 3 tests pytest qui auraient détecté ces bugs.`,R`range(1, n) commence à 1.`,R`ZeroDivisionError.`,R`a) La boucle commence à l’indice **1** : elle saute 10 → (20 + 30) / 3 ≈ **16,67** au lieu de 20.
b) [[len([]) = 0]] → **ZeroDivisionError**.
c)
~~~python
def moyenne(valeurs):
    if len(valeurs) == 0:
        return None
    return sum(valeurs) / len(valeurs)
~~~
d)
~~~python
def test_moyenne_simple():
    assert moyenne([10, 20, 30]) == 20
def test_un_seul_element():
    assert moyenne([7]) == 7
def test_liste_vide():
    assert moyenne([]) is None
~~~`,5],
[3,'Octets reçus → valeurs (Modbus)','',R`Un maître Modbus reçoit la réponse : [[01 03 04 01 2C FF 9C]] + CRC (esclave 1, fonction 03, 4 octets de données = 2 registres 16 bits, **big-endian**). Le registre 0 est une température en dixièmes de °C (signée), le registre 1 un décalage en dixièmes (signé).
**Q.** a) Décoder les deux registres. b) Écrire le code Python qui fait ce décodage à partir de [[trame = bytes([...])]]. c) Que donnerait une lecture en little-endian du premier registre ?`,R`Registre 0 = 0x012C ; registre 1 = 0xFF9C (signé).`,R`0xFF9C en complément à 2 sur 16 bits = 0xFF9C − 0x10000.`,R`a) Registre 0 = **0x012C = 300** → **30,0 °C**. Registre 1 = **0xFF9C** : bit de poids fort à 1 → négatif : 65 436 − 65 536 = **−100** → **−10,0**.
b)
~~~python
trame = bytes([0x01, 0x03, 0x04, 0x01, 0x2C, 0xFF, 0x9C])
nb = trame[2]                                    # 4 octets de données
reg0 = int.from_bytes(trame[3:5], "big", signed=True)
reg1 = int.from_bytes(trame[5:7], "big", signed=True)
print(reg0 / 10, reg1 / 10)                      # 30.0 -10.0
~~~
c) 0x2C01 = **11 265** → 1126,5 °C : absurde ; Modbus transmet les registres en **big-endian** (octet de poids fort d’abord).`,5],
[3,'Interruption mal écrite','',R`~~~cpp
int compteur = 0;
void compter() {
    compteur++;
    delay(50);
    Serial.println("impulsion");
}
void setup() {
    Serial.begin(9600);
    pinMode(2, INPUT_PULLUP);
    attachInterrupt(digitalPinToInterrupt(2), compter, FALLING);
}
void loop() {
    Serial.println(compteur);
    delay(1000);
}
~~~
Ce compteur d’impulsions (débitmètre) perd des impulsions et affiche parfois des valeurs fausses. Trouver **3 problèmes** et corriger d’après ta fiche sur les interruptions.`,R`Une ISR doit être la plus courte possible ; variable partagée.`,R`volatile ; pas de delay ni de Serial dans l’ISR ; lecture atomique.`,R`1. [[compteur]] n’est pas **volatile** : le compilateur peut garder une copie en registre dans [[loop()]] → valeur non mise à jour.
2. [[delay()]] et [[Serial.println()]] dans l’**ISR** : une ISR doit être **la plus courte possible** {{cours:Fiche savoir n°4}} ; delay y bloque et des impulsions sont **perdues**.
3. [[compteur]] est un [[int]] (2 octets sur Uno) lu en **deux fois** : une interruption peut survenir au milieu → valeur incohérente → copier sous [[noInterrupts()]].
~~~cpp
volatile unsigned long compteur = 0;
void compter() {
    compteur++;                       // ISR minimale
}
void loop() {
    noInterrupts();
    unsigned long copie = compteur;   // lecture atomique
    interrupts();
    Serial.println(copie);
    delay(1000);
}
~~~`,5],
[3,'Tests d’un validateur de masque','',R`On veut une fonction Python [[est_masque_valide(m)]] qui reçoit une chaîne ("255.255.255.128") et renvoie [[True]] si c’est un masque IPv4 **valide** (des 1 contigus puis des 0).
a) Proposer **6 cas de test** (nominal, limites, erreurs). b) Écrire la fonction (indice : convertir en entier 32 bits, inverser, tester si [[inv & (inv + 1) == 0]]).`,R`Pense à 0.0.0.0, 255.255.255.255, 255.255.255.129, 255.0.255.0, 256, format incorrect.`,R`Un masque inversé valide est de la forme 0…01…1 : en ajoutant 1, on obtient une puissance de 2.`,R`a)
| Entrée | Attendu | Cas |
|---|---|---|
| "255.255.255.0" | True | nominal |
| "255.255.255.128" | True | nominal (/25) |
| "0.0.0.0" / "255.255.255.255" | True | limites (/0, /32) |
| "255.255.255.129" | False | 1 non contigus |
| "255.0.255.0" | False | trou dans les 1 |
| "255.255.255.256" / "255.255.255" | False | erreurs de format |
b)
~~~python
def est_masque_valide(m):
    octets = m.split(".")
    if len(octets) != 4:
        return False
    try:
        vals = [int(o) for o in octets]
    except ValueError:
        return False
    if any(v < 0 or v > 255 for v in vals):
        return False
    n = (vals[0] << 24) | (vals[1] << 16) | (vals[2] << 8) | vals[3]
    inv = (~n) & 0xFFFFFFFF
    return (inv & (inv + 1)) == 0
~~~`,6],
[3,'Encapsulation cassée','',R`~~~cpp
class Reservoir {
  public:
    float niveau;        // en %
    float capacite;      // en litres
    float litres() { return niveau / 100 * capacite; }
};
// ailleurs :
r.niveau = 140;
r.capacite = -50;
~~~
**Q.** a) Quel problème de conception ? b) Réécrire la classe correctement (constructeur, accesseurs, mutateur qui borne le niveau entre 0 et 100). c) Pourquoi la capacité n’a-t-elle pas de mutateur ?`,R`Attributs publics = n’importe qui écrit n’importe quoi.`,R`private + validation dans le mutateur.`,R`a) Attributs **publics** : on peut mettre l’objet dans un **état incohérent** (niveau 140 %, capacité négative) ; aucune validation.
b)
~~~cpp
class Reservoir {
  private:
    float niveau;      // %
    float capacite;    // L, fixée à la construction
  public:
    Reservoir(float cap) : niveau(0), capacite(cap > 0 ? cap : 1) {}
    float getNiveau() const { return niveau; }
    float getCapacite() const { return capacite; }
    void setNiveau(float n) {
        if (n < 0) n = 0;
        if (n > 100) n = 100;
        niveau = n;
    }
    float litres() const { return niveau / 100 * capacite; }
};
~~~
c) La capacité est une **caractéristique physique** fixe : elle est donnée **une fois** au constructeur ; sans mutateur, elle ne peut plus être modifiée par erreur.`,5],
[3,'JSON → objets → tri','',R`~~~python
texte = '[{"nom": "T1", "valeur": 21.5}, {"nom": "T2", "valeur": 27.9}, {"nom": "T3", "valeur": 19.2}]'
~~~
Écrire un programme qui : crée une classe [[Mesure(nom, valeur)]] avec une méthode [[en_alerte(seuil)]] ; transforme le JSON en **liste d’objets** ; affiche les noms **triés par valeur décroissante** ; compte les mesures en alerte au-dessus de 20.`,R`json.loads → liste de dict → objets ; sorted(..., key=..., reverse=True).`,R`key=lambda m: m.valeur`,R`~~~python
import json

class Mesure:
    def __init__(self, nom, valeur):
        self.nom = nom
        self.valeur = valeur
    def en_alerte(self, seuil):
        return self.valeur > seuil

donnees = json.loads(texte)
mesures = [Mesure(d["nom"], d["valeur"]) for d in donnees]

for m in sorted(mesures, key=lambda m: m.valeur, reverse=True):
    print(m.nom)                       # T2, T1, T3

nb = sum(1 for m in mesures if m.en_alerte(20))
print(nb)                              # 2 (T1 et T2)
~~~`,5],
[3,'Pièges de types (uint8_t, ASCII)','',R`Donner l’affichage (et expliquer) de chaque ligne C :
~~~c
uint8_t a = 250;  a = a + 10;        printf("%u\n", a);
char c = '7';                         printf("%d %d\n", c, c - '0');
int x = 7, y = 2; float m = x / y;    printf("%.1f\n", m);
uint8_t r = 0x0F;                     printf("%X\n", (uint8_t)~r);
printf("%d\n", 5 ^ 2);
~~~`,R`Débordement, code ASCII, division entière, complément, XOR.`,R`'7' = 55 en ASCII.`,R`1. **4** : 260 ne tient pas sur 8 bits → 260 − 256 (débordement modulo 256).
2. **55 7** : [['7']] vaut **55** en ASCII ; [['7' - '0']] = 55 − 48 = **7** (conversion caractère → chiffre) {{cours:2 - La table ASCII}}.
3. **3.0** : [[x / y]] est une **division entière** (3) **avant** la conversion en float ; écrire [[(float)x / y]] → 3.5.
4. **F0** : ~0000 1111 = 1111 0000.
5. **7** : [[^]] est le **OU exclusif** ([[0101 ^ 0010 = 0111]]), pas la puissance.`,4]
]});

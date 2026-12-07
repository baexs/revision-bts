/* =====================================================================
   Exercices IoT et bus de terrain, auto-corrigés.
   - « code » : un programme Arduino/ESP32 est exécuté en temps virtuel avec
     un scénario d'entrées (bouton, température, débit, messages MQTT) ; la
     correction examine ce qui s'est réellement passé (broches, série, LCD, MQTT) ;
   - « mqtt » : manipulations du broker (filtres, retain, QoS) ;
   - « modbus » : construire et envoyer des trames à des esclaves virtuels.
   ===================================================================== */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f(require('./board.js'), require('./mqtt.js'), require('./modbus.js'));
  else root.IotEx = f(root.IotBoard, root.IotMqtt, root.IotModbus);
})(this, function (BD, MQ, MB) {
  'use strict';
  const near = (a, b, tol) => Math.abs(a - b) <= tol;
  const num = (s) => { const m = String(s).replace(',', '.').match(/-?\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : null; };
  const ok = (b, why) => ({ ok: !!b, why: b ? '' : why });
  const TEMP_AT = (script, t, t0) => { let v = t0; for (const e of script) if (e.t <= t && e.name) v = e.v; return v; };

  /* ---------------- exercices « code » ---------------- */
  const SKEL = (comment, setup, loop) => '// ' + comment + '\n\nvoid setup() {\n' + (setup || '  \n') + '}\n\nvoid loop() {\n' + (loop || '  \n') + '}\n';
  const LIST = [
    {
      id: 'blink', kind: 'code', lvl: 1, tags: ['GPIO', 'delay'], title: 'Faire clignoter une LED',
      brief: 'Une LED est branchée sur la broche **GPIO 2** de l’ESP32. Fais-la clignoter : **allumée 500 ms, éteinte 500 ms**, sans fin.',
      comps: [{ type: 'led', name: 'LED', pin: 2, color: '#ef4444' }], duration: 4200,
      starter: SKEL('LED sur GPIO 2 : 500 ms allumée, 500 ms éteinte', '  // configure la broche en sortie\n', '  // allume, attends, éteins, attends\n'),
      solution: 'const int LED = 2;\n\nvoid setup() {\n  pinMode(LED, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(LED, HIGH);\n  delay(500);\n  digitalWrite(LED, LOW);\n  delay(500);\n}\n',
      checks: [
        ['La LED change d’état au moins 6 fois en 4 s', (r) => { const w = r.writes(2); return ok(w.length >= 6, w.length + ' changement(s) d’état sur GPIO 2'); }],
        ['Chaque état dure 500 ms (± 10 %)', (r) => { const w = r.writes(2); const d = w.slice(1).map((x, i) => x.t - w[i].t); const bad = d.find((x) => !near(x, 500, 50)); return ok(w.length >= 3 && bad == null, bad != null ? 'un état a duré ' + Math.round(bad) + ' ms' : 'pas assez de changements'); }],
      ],
      hints: ['pinMode(2, OUTPUT) dans setup(), une seule fois.', 'Dans loop() : digitalWrite(2, HIGH); delay(500); digitalWrite(2, LOW); delay(500);'],
    },
    {
      id: 'bouton', kind: 'code', lvl: 1, tags: ['entrée', 'INPUT_PULLUP'], title: 'Allumer une LED avec un bouton',
      brief: 'Le bouton poussoir est câblé entre **GPIO 4** et la **masse** (GND), sans résistance externe. La LED est sur **GPIO 2**. La LED doit être allumée **tant que** le bouton est appuyé.\n\n!! Bouton relié à la masse : appuyé = niveau **LOW**. Il faut activer la résistance de rappel interne.',
      comps: [{ type: 'button', name: 'BP', pin: 4, wire: 'gnd' }, { type: 'led', name: 'LED', pin: 2, color: '#22c55e' }], duration: 4000,
      script: [{ t: 1000, name: 'BP', v: 1 }, { t: 2000, name: 'BP', v: 0 }, { t: 3000, name: 'BP', v: 1 }, { t: 3300, name: 'BP', v: 0 }],
      starter: SKEL('Bouton entre GPIO 4 et GND, LED sur GPIO 2', '  \n', '  \n'),
      solution: 'const int BP = 4;\nconst int LED = 2;\n\nvoid setup() {\n  pinMode(BP, INPUT_PULLUP);   // appuyé = LOW\n  pinMode(LED, OUTPUT);\n}\n\nvoid loop() {\n  if (digitalRead(BP) == LOW) digitalWrite(LED, HIGH);\n  else digitalWrite(LED, LOW);\n}\n',
      checks: [
        ['Entrée en INPUT_PULLUP', (r) => ok(r.b.pins[4] && r.b.pins[4].mode === 'INPUT_PULLUP', 'GPIO 4 doit être en INPUT_PULLUP (sinon l’entrée est « en l’air »)')],
        ['LED éteinte bouton relâché', (r) => ok([500, 2500, 3700].every((t) => r.at(2, t) === 0), 'la LED est allumée alors que le bouton est relâché')],
        ['LED allumée bouton appuyé', (r) => ok([1200, 1900, 3200].every((t) => r.at(2, t) === 1), 'la LED reste éteinte pendant l’appui')],
      ],
      hints: ['pinMode(4, INPUT_PULLUP);', 'if (digitalRead(4) == LOW) { … } else { … }'],
    },
    {
      id: 'pot-pwm', kind: 'code', lvl: 2, tags: ['CAN', 'PWM', 'map'], title: 'Régler la luminosité avec un potentiomètre',
      brief: 'Le potentiomètre est sur l’entrée analogique **GPIO 34** (CAN 12 bits : 0 à 4095). La LED est sur **GPIO 2**. Sa luminosité (PWM, 0 à 255) doit suivre le potentiomètre : utilise [[analogRead]], [[map]] et [[analogWrite]], toutes les 50 ms.',
      comps: [{ type: 'pot', name: 'Potentiomètre', pin: 34, pos: 0 }, { type: 'led', name: 'LED', pin: 2, color: '#facc15' }], duration: 3000,
      script: [{ t: 1000, name: 'Potentiomètre', v: 0.5 }, { t: 2000, name: 'Potentiomètre', v: 1 }],
      starter: SKEL('Potentiomètre sur GPIO 34, LED (PWM) sur GPIO 2'),
      solution: 'void setup() {\n  pinMode(2, OUTPUT);\n}\n\nvoid loop() {\n  int brut = analogRead(34);              // 0 … 4095\n  int pwm = map(brut, 0, 4095, 0, 255);   // 0 … 255\n  analogWrite(2, pwm);\n  delay(50);\n}\n',
      checks: [
        ['Potentiomètre au minimum → PWM ≈ 0', (r) => { const v = r.pwmAt(2, 950); return ok(v != null && v <= 3, 'valeur PWM : ' + v); }],
        ['Potentiomètre à mi-course → PWM ≈ 127', (r) => { const v = r.pwmAt(2, 1950); return ok(v != null && near(v, 127, 3), 'valeur PWM : ' + v); }],
        ['Potentiomètre au maximum → PWM = 255', (r) => { const v = r.pwmAt(2, 2950); return ok(v === 255, 'valeur PWM : ' + v); }],
      ],
      hints: ['map(valeur, 0, 4095, 0, 255) fait une règle de trois.', 'analogWrite(2, pwm) envoie un signal PWM.'],
    },
    {
      id: 'lm35', kind: 'code', lvl: 2, tags: ['capteur', 'CAN', 'conversion'], title: 'Mesurer une température (LM35)',
      brief: 'Un capteur **LM35** (10 mV par °C) est relié à **GPIO 35**. L’ESP32 a un CAN de **12 bits** et une tension de référence de **3,3 V**. Affiche chaque seconde sur le moniteur série : [[Temperature : 21.0 C]] (une décimale).',
      comps: [{ type: 'lm35', name: 'LM35', pin: 35, temp: 21 }], duration: 5200, script: [{ t: 2500, name: 'LM35', v: 27.5 }],
      starter: SKEL('LM35 sur GPIO 35 : 10 mV/°C, CAN 12 bits, 3,3 V', '  Serial.begin(115200);\n'),
      solution: 'const int CAPTEUR = 35;\n\nvoid setup() {\n  Serial.begin(115200);\n}\n\nvoid loop() {\n  int brut = analogRead(CAPTEUR);          // 0 … 4095\n  float tension = brut * 3.3 / 4095.0;     // en volts\n  float temperature = tension * 100.0;     // 10 mV/°C → × 100\n  Serial.print("Temperature : ");\n  Serial.print(temperature, 1);\n  Serial.println(" C");\n  delay(1000);\n}\n',
      checks: [
        ['Au moins 4 mesures affichées', (r) => { const L = r.lines().filter((l) => num(l.text) != null); return ok(L.length >= 4, L.length + ' ligne(s) avec un nombre'); }],
        ['Valeurs justes (± 0,3 °C)', (r) => { const L = r.lines().filter((l) => num(l.text) != null); const bad = L.find((l) => !near(num(l.text), TEMP_AT(r.ex.script, l.t, 21), 0.3)); return ok(L.length && !bad, bad ? 'à ' + Math.round(bad.t) + ' ms tu affiches « ' + bad.text + ' » pour ' + TEMP_AT(r.ex.script, bad.t, 21) + ' °C' : 'aucune mesure'); }],
        ['Une mesure par seconde', (r) => { const L = r.lines().filter((l) => num(l.text) != null); const d = L.slice(1).map((x, i) => x.t - L[i].t); return ok(d.length && d.every((x) => near(x, 1000, 60)), 'écart entre deux mesures : ' + d.map(Math.round).join(', ') + ' ms'); }],
      ],
      hints: ['tension = brut × 3,3 / 4095', 'température = tension / 0,010 = tension × 100', 'Attention à la division entière : écris 4095.0 ou utilise des float.'],
    },
    {
      id: 'alarme', kind: 'code', lvl: 2, tags: ['seuil', 'capteur'], title: 'Alarme de température',
      brief: 'Toujours le LM35 sur **GPIO 35**. Si la température **dépasse 30 °C**, allume la LED d’alarme (**GPIO 2**) et écris [[ALARME]] sur le moniteur série ; sinon éteins la LED. Mesure toutes les 200 ms.',
      comps: [{ type: 'lm35', name: 'LM35', pin: 35, temp: 25 }, { type: 'led', name: 'Alarme', pin: 2, color: '#ef4444' }], duration: 6000,
      script: [{ t: 2000, name: 'LM35', v: 32 }, { t: 4000, name: 'LM35', v: 28 }],
      starter: SKEL('Alarme si T > 30 °C : LED GPIO 2 + « ALARME »', '  Serial.begin(115200);\n  pinMode(2, OUTPUT);\n'),
      solution: 'void setup() {\n  Serial.begin(115200);\n  pinMode(2, OUTPUT);\n}\n\nvoid loop() {\n  float t = analogRead(35) * 3.3 / 4095.0 * 100.0;\n  if (t > 30.0) {\n    digitalWrite(2, HIGH);\n    Serial.println("ALARME");\n  } else {\n    digitalWrite(2, LOW);\n  }\n  delay(200);\n}\n',
      checks: [
        ['LED éteinte à 25 °C', (r) => ok(r.at(2, 1800) === 0, 'la LED est allumée à 25 °C')],
        ['LED allumée à 32 °C', (r) => ok(r.at(2, 3800) === 1, 'la LED reste éteinte à 32 °C')],
        ['LED éteinte quand ça redescend à 28 °C', (r) => ok(r.at(2, 5800) === 0, 'la LED reste allumée à 28 °C')],
        ['« ALARME » affiché pendant le dépassement', (r) => { const L = r.lines().filter((l) => /ALARME/i.test(l.text)); return ok(L.length && L.every((l) => l.t >= 2000 && l.t < 4300), L.length ? '« ALARME » affiché hors de la période de dépassement' : 'aucun « ALARME » affiché'); }],
      ],
      hints: ['Calcule la température comme dans l’exercice LM35, puis un if … else.'],
    },
    {
      id: 'debit', kind: 'code', lvl: 3, tags: ['interruption', 'impulsions'], title: 'Débitmètre : compter des impulsions',
      brief: 'Un débitmètre à effet Hall (type YF-S201) envoie des impulsions sur **GPIO 27** : **f (Hz) = 7,5 × Q (L/min)**. Compte les impulsions avec une **interruption** sur front montant, puis affiche chaque seconde [[Debit : 12.0 L/min]].\n\n++ La variable modifiée dans l’interruption doit être déclarée [[volatile]].',
      comps: [{ type: 'flow', name: 'Débitmètre', pin: 27, lpm: 12, k: 7.5 }], duration: 6200, script: [{ t: 3000, name: 'Débitmètre', v: 4 }],
      starter: 'volatile unsigned long impulsions = 0;\n\n// fonction appelée à chaque front montant\nvoid IRAM_ATTR compter() {\n  \n}\n\nvoid setup() {\n  Serial.begin(115200);\n  pinMode(27, INPUT);\n  // attachInterrupt(…)\n}\n\nvoid loop() {\n  \n}\n',
      solution: 'const int CAPTEUR = 27;\nvolatile unsigned long impulsions = 0;\n\nvoid IRAM_ATTR compter() {\n  impulsions++;\n}\n\nvoid setup() {\n  Serial.begin(115200);\n  pinMode(CAPTEUR, INPUT);\n  attachInterrupt(digitalPinToInterrupt(CAPTEUR), compter, RISING);\n}\n\nvoid loop() {\n  delay(1000);\n  noInterrupts();\n  unsigned long n = impulsions;   // impulsions de la dernière seconde = fréquence en Hz\n  impulsions = 0;\n  interrupts();\n  float debit = n / 7.5;          // L/min\n  Serial.print("Debit : ");\n  Serial.print(debit, 1);\n  Serial.println(" L/min");\n}\n',
      checks: [
        ['Interruption attachée sur GPIO 27', (r) => ok(!!r.b.isr[27], 'aucune attachInterrupt() sur GPIO 27')],
        ['Au moins 5 mesures', (r) => { const L = r.lines().filter((l) => num(l.text.replace(/^[^:]*:/, '')) != null); return ok(L.length >= 5, L.length + ' mesure(s)'); }],
        ['12 L/min mesuré pendant les 3 premières secondes', (r) => { const L = r.lines().filter((l) => l.t <= 3050 && num(l.text) != null); return ok(L.length >= 2 && L.every((l) => near(num(l.text), 12, 0.3)), 'valeurs : ' + L.map((l) => num(l.text)).join(', ')); }],
        ['4 L/min mesuré ensuite', (r) => { const L = r.lines().filter((l) => l.t >= 4050 && num(l.text) != null); return ok(L.length >= 1 && L.every((l) => near(num(l.text), 4, 0.3)), 'valeurs : ' + L.map((l) => num(l.text)).join(', ')); }],
      ],
      hints: ['attachInterrupt(digitalPinToInterrupt(27), compter, RISING);', 'Dans compter() : impulsions++;', 'Toutes les secondes : nombre d’impulsions = fréquence ; débit = fréquence / 7,5, puis remets le compteur à 0.'],
    },
    {
      id: 'lcd', kind: 'code', lvl: 2, tags: ['I2C', 'afficheur'], title: 'Afficher la température sur un écran LCD',
      brief: 'Un écran **LCD 16×2 I2C** (adresse 0x27) et le LM35 (**GPIO 35**). Affiche sur la **première ligne** [[Temp: 23.4 C]], mis à jour chaque seconde. Bibliothèque : [[LiquidCrystal_I2C lcd(0x27, 16, 2);]] puis [[lcd.init()]], [[lcd.backlight()]], [[lcd.setCursor(colonne, ligne)]], [[lcd.print(…)]].',
      comps: [{ type: 'lm35', name: 'LM35', pin: 35, temp: 23.4 }, { type: 'lcd', name: 'LCD 16×2' }], duration: 3500, script: [{ t: 2000, name: 'LM35', v: 25 }],
      starter: '#include <LiquidCrystal_I2C.h>\n\nLiquidCrystal_I2C lcd(0x27, 16, 2);\n\nvoid setup() {\n  \n}\n\nvoid loop() {\n  \n}\n',
      solution: '#include <LiquidCrystal_I2C.h>\n\nLiquidCrystal_I2C lcd(0x27, 16, 2);\n\nvoid setup() {\n  lcd.init();\n  lcd.backlight();\n}\n\nvoid loop() {\n  float t = analogRead(35) * 3.3 / 4095.0 * 100.0;\n  lcd.setCursor(0, 0);\n  lcd.print("Temp: ");\n  lcd.print(t, 1);\n  lcd.print(" C   ");\n  delay(1000);\n}\n',
      checks: [
        ['Écran initialisé et rétroéclairé', (r) => ok(r.b.lcd.on && r.b.lcd.light, 'il manque lcd.init() ou lcd.backlight()')],
        ['Affiche 23.4 C au début', (r) => { const h = r.b.lcd.hist.filter((x) => x.t < 1900).pop(); return ok(h && /Temp:\s*23\.4\s*C/.test(h.buf[0]), 'ligne 1 vers 1,9 s : « ' + (h ? h.buf[0] : '') + ' »'); }],
        ['Affiche 25.0 C après le changement', (r) => ok(/Temp:\s*25\.0\s*C/.test(r.b.lcd.buf[0]), 'ligne 1 à la fin : « ' + r.b.lcd.buf[0] + ' »')],
      ],
      hints: ['lcd.setCursor(0, 0) = colonne 0, ligne 0.', 'lcd.print(t, 1) affiche une décimale ; ajoute des espaces à la fin pour effacer d’anciens caractères.'],
    },
    {
      id: 'mqtt-pub', kind: 'code', lvl: 2, tags: ['MQTT', 'Wi-Fi'], title: 'Publier une mesure sur MQTT',
      brief: 'L’ESP32 de l’aquarium doit publier la température (LM35 sur **GPIO 35**) toutes les **2 secondes** sur le topic [[aquarium/bassin1/temp]], au broker **192.168.1.10** (port 1883).\nWi-Fi : SSID [[BTS-IOT]], clé [[ciel2026]]. Utilise [[WiFi.begin]], [[client.setServer]], [[client.connect]], [[client.publish]] (bibliothèque PubSubClient).',
      comps: [{ type: 'lm35', name: 'LM35', pin: 35, temp: 24.5 }], duration: 7500, script: [{ t: 4500, name: 'LM35', v: 26 }],
      starter: '#include <WiFi.h>\n#include <PubSubClient.h>\n\nWiFiClient espClient;\nPubSubClient client(espClient);\n\nvoid setup() {\n  Serial.begin(115200);\n  // connexion Wi-Fi puis au broker\n}\n\nvoid loop() {\n  client.loop();\n  // toutes les 2 s : mesurer puis publier\n}\n',
      solution: '#include <WiFi.h>\n#include <PubSubClient.h>\n\nWiFiClient espClient;\nPubSubClient client(espClient);\nunsigned long dernier = 0;\n\nvoid setup() {\n  Serial.begin(115200);\n  WiFi.begin("BTS-IOT", "ciel2026");\n  while (WiFi.status() != WL_CONNECTED) delay(250);\n  client.setServer("192.168.1.10", 1883);\n  while (!client.connect("esp32-bassin1")) delay(500);\n}\n\nvoid loop() {\n  client.loop();\n  if (millis() - dernier >= 2000) {\n    dernier = millis();\n    float t = analogRead(35) * 3.3 / 4095.0 * 100.0;\n    client.publish("aquarium/bassin1/temp", String(t, 1).c_str());\n    Serial.println("Publié : " + String(t, 1));\n  }\n}\n',
      checks: [
        ['Connecté au broker', (r) => ok(r.b.mq && r.b.mq.up, 'client.connect() n’a pas réussi (Wi-Fi connecté ? setServer appelé ?)')],
        ['Au moins 3 publications sur aquarium/bassin1/temp', (r) => { const P = r.pubs('aquarium/bassin1/temp'); return ok(P.length >= 3, P.length + ' publication(s) sur ce topic' + (r.b.mqttSeen.length ? ' (topics utilisés : ' + [...new Set(r.b.mqttSeen.map((m) => m.topic))].join(', ') + ')' : '')); }],
        ['Valeurs justes (± 0,3 °C)', (r) => { const P = r.pubs('aquarium/bassin1/temp'); const bad = P.find((m) => num(m.payload) == null || !near(num(m.payload), TEMP_AT(r.ex.script, m.t, 24.5), 0.3)); return ok(P.length && !bad, bad ? 'publié « ' + bad.payload + ' » pour ' + TEMP_AT(r.ex.script, bad.t, 24.5) + ' °C' : 'aucune publication'); }],
        ['Une publication toutes les 2 s', (r) => { const P = r.pubs('aquarium/bassin1/temp'); const d = P.slice(1).map((x, i) => x.t - P[i].t); return ok(d.length && d.every((x) => near(x, 2000, 150)), 'intervalles : ' + d.map(Math.round).join(', ') + ' ms'); }],
      ],
      hints: ['while (WiFi.status() != WL_CONNECTED) delay(250);', 'Avec millis() plutôt qu’un delay(2000), loop() continue d’appeler client.loop().', 'client.publish(topic, String(t, 1).c_str());'],
    },
    {
      id: 'mqtt-sub', kind: 'code', lvl: 3, tags: ['MQTT', 'callback', 'actionneur'], title: 'Commander une pompe par MQTT',
      brief: 'La supervision publie **ON** ou **OFF** sur [[aquarium/bassin1/pompe]]. L’ESP32 doit s’**abonner** à ce topic et piloter le relais de la pompe sur **GPIO 26** (ON → HIGH, OFF → LOW).\nWi-Fi [[BTS-IOT]] / [[ciel2026]], broker **192.168.1.10**. La fonction de réception a la forme [[void callback(char* topic, byte* payload, unsigned int length)]].',
      comps: [{ type: 'relay', name: 'Pompe', pin: 26 }], duration: 6500,
      script: [{ t: 3000, mqtt: { topic: 'aquarium/bassin1/pompe', payload: 'ON' } }, { t: 5000, mqtt: { topic: 'aquarium/bassin1/pompe', payload: 'OFF' } }],
      starter: '#include <WiFi.h>\n#include <PubSubClient.h>\n\nWiFiClient espClient;\nPubSubClient client(espClient);\nconst int POMPE = 26;\n\nvoid callback(char* topic, byte* payload, unsigned int length) {\n  // reconstitue le message reçu, puis pilote la pompe\n}\n\nvoid setup() {\n  Serial.begin(115200);\n  pinMode(POMPE, OUTPUT);\n}\n\nvoid loop() {\n  client.loop();\n}\n',
      solution: '#include <WiFi.h>\n#include <PubSubClient.h>\n\nWiFiClient espClient;\nPubSubClient client(espClient);\nconst int POMPE = 26;\n\nvoid callback(char* topic, byte* payload, unsigned int length) {\n  String msg = "";\n  for (unsigned int i = 0; i < length; i++) msg += (char)payload[i];\n  if (msg == "ON") digitalWrite(POMPE, HIGH);\n  else if (msg == "OFF") digitalWrite(POMPE, LOW);\n}\n\nvoid setup() {\n  Serial.begin(115200);\n  pinMode(POMPE, OUTPUT);\n  WiFi.begin("BTS-IOT", "ciel2026");\n  while (WiFi.status() != WL_CONNECTED) delay(250);\n  client.setServer("192.168.1.10", 1883);\n  client.setCallback(callback);\n  while (!client.connect("esp32-pompe")) delay(500);\n  client.subscribe("aquarium/bassin1/pompe");\n}\n\nvoid loop() {\n  client.loop();\n  delay(10);\n}\n',
      checks: [
        ['Abonné à aquarium/bassin1/pompe', (r) => { const c = r.b.mq && r.b.broker.clients[r.b.mq.id]; return ok(c && c.subs.some((s) => MQ.match(s.filter, 'aquarium/bassin1/pompe')), 'aucun abonnement couvrant ce topic'); }],
        ['Pompe arrêtée au départ', (r) => ok(r.at(26, 2800) === 0, 'la pompe tourne avant l’ordre ON')],
        ['Pompe en marche après « ON »', (r) => ok(r.at(26, 4500) === 1, 'la pompe ne démarre pas après ON')],
        ['Pompe arrêtée après « OFF »', (r) => ok(r.at(26, 6300) === 0, 'la pompe ne s’arrête pas après OFF')],
      ],
      hints: ['client.setCallback(callback) AVANT client.connect().', 'Le message arrive en octets : msg += (char)payload[i];', 'client.loop() doit être appelé souvent dans loop() : c’est lui qui déclenche callback().'],
    },
    /* ---------------- MQTT (broker) ---------------- */
    {
      id: 'mqtt-filtre', kind: 'mqtt', lvl: 1, tags: ['MQTT', 'jokers'], title: 'Filtre d’abonnement avec jokers',
      brief: 'Les capteurs de l’aquarium publient sur ces topics :\n- [[aquarium/bassin1/temp]], [[aquarium/bassin2/temp]], [[aquarium/bassin3/temp]]\n- [[aquarium/bassin1/ph]], [[aquarium/hall/humidite]], [[aquarium/bassin2/niveau/alarme]]\nÉcris le **filtre d’abonnement** qui reçoit **toutes les températures de tous les bassins**, et rien d’autre. Tu peux l’essayer avec le client MQTT ci-dessous.',
      topics: ['aquarium/bassin1/temp', 'aquarium/bassin2/temp', 'aquarium/bassin3/temp', 'aquarium/bassin1/ph', 'aquarium/hall/humidite', 'aquarium/bassin2/niveau/alarme'],
      want: (t) => /\/temp$/.test(t),
      answer: 'aquarium/+/temp',
      hints: ['« + » remplace exactement un niveau.', '« # » remplace tous les niveaux restants : trop large ici.'],
    },
    {
      id: 'mqtt-retain', kind: 'mqtt', lvl: 2, tags: ['MQTT', 'retain', 'QoS'], title: 'Message retenu et QoS 1',
      brief: 'Le capteur de chauffage du bassin 1 se connecte **après** que la supervision a fixé la consigne. Pour qu’il la reçoive dès son abonnement, publie avec le client « supervision » la consigne **26** sur [[aquarium/bassin1/consigne]], en **QoS 1** et avec l’option **retain**.\nPuis connecte un second client « chauffage », abonne-le à ce topic : il doit recevoir la consigne immédiatement.',
      hints: ['Coche « retain » et choisis QoS 1 avant de publier.', 'Avec retain, le broker garde le dernier message du topic et l’envoie à chaque nouvel abonné.'],
    },
    /* ---------------- Modbus ---------------- */
    {
      id: 'modbus-lire', kind: 'modbus', lvl: 2, tags: ['Modbus RTU', 'CRC'], title: 'Lire un registre Modbus RTU',
      brief: 'Sur le bus RS-485, le **débitmètre** a l’adresse **3**. Son registre de maintien **40002** (adresse **1** dans la trame) contient le débit **× 10** (en L/min).\nConstruis la trame **Modbus RTU** qui lit ce **seul** registre (fonction 03), envoie-la, puis donne le **débit en L/min**.',
      slaves: 'aquarium', want: { mode: 'rtu', unit: 3, fc: 3, addr: 1, qty: 1 }, value: (bus) => bus.slave(3).hr[1] / 10, ask: 'Débit lu (L/min)',
      hints: ['Registre 40002 → adresse 1 (on retire 40001).', 'Trame : 03 03 00 01 00 01 + CRC (poids faible en premier).', 'La réponse contient la valeur sur 2 octets : divise par 10.'],
    },
    {
      id: 'modbus-ecrire', kind: 'modbus', lvl: 2, tags: ['Modbus RTU', 'écriture'], title: 'Écrire une consigne Modbus',
      brief: 'L’**automate de chauffage** (adresse **1**) attend sa consigne de température × 10 dans le registre **40005** (adresse **4**). Envoie la trame Modbus RTU qui écrit **25,0 °C** avec la fonction **06** (écriture d’un registre).',
      slaves: 'aquarium', want: { mode: 'rtu', unit: 1, fc: 6, addr: 4 }, check: (bus) => bus.slave(1).hr[4] === 250, checkWhy: (bus) => 'registre 40005 de l’automate : ' + bus.slave(1).hr[4] + ' (attendu 250)',
      hints: ['25,0 °C × 10 = 250 = 0x00FA.', 'Trame : 01 06 00 04 00 FA + CRC.'],
    },
    {
      id: 'modbus-tcp', kind: 'modbus', lvl: 3, tags: ['Modbus TCP', 'MBAP'], title: 'La même lecture en Modbus TCP',
      brief: 'La passerelle Modbus TCP donne accès au même débitmètre (identifiant d’unité **3**). Construis la trame **Modbus TCP** (en-tête MBAP, **sans CRC**) qui lit les registres **40001 et 40002** (2 registres à partir de l’adresse 0) et envoie-la.',
      slaves: 'aquarium', want: { mode: 'tcp', unit: 3, fc: 3, addr: 0, qty: 2 }, value: (bus) => bus.slave(3).hr[1] / 10, ask: 'Débit lu dans le 2e registre (L/min)',
      hints: ['MBAP : identifiant de transaction (2 octets), protocole 00 00, longueur (2 octets), unité.', 'Longueur = 1 (unité) + 5 (PDU) = 6 : 00 01 00 00 00 06 03 03 00 00 00 02.'],
    },
  ];

  /* ---------------- outils de correction ---------------- */
  const SLAVES = {
    aquarium: () => [
      { unit: 1, name: 'Automate de chauffage', hr: [215, 1, 0, 0, 240, 0, 0, 0, 0, 0], ir: [218, 0, 0, 0], coils: [1, 0, 0, 0, 0, 0, 0, 0], labels: { 40001: 'température mesurée × 10', 40002: 'marche (1) / arrêt (0)', 40005: 'consigne × 10' } },
      { unit: 3, name: 'Débitmètre', hr: [3, 126, 0, 0, 0, 0, 0, 0], ir: [126, 4521, 0, 0], labels: { 40001: 'unité (3 = L/min)', 40002: 'débit × 10' } },
      { unit: 5, name: 'Sonde pH', hr: [712, 0, 0, 0], ir: [712, 0], labels: { 40001: 'pH × 100' } },
    ],
  };
  function newBus(kind) { return new MB.Bus(SLAVES[kind || 'aquarium']()); }
  function runCode(ex, code, opts) {
    opts = opts || {};
    const br = new MQ.Broker();
    const b = new BD.Board({ board: 'esp32', comps: ex.comps, script: ex.script || [], broker: br });
    const err = b.load(code);
    if (!err) b.run(opts.ms || ex.duration || 4000);
    const r = {
      ex, b, error: b.error,
      writes: (pin) => b.writes.filter((w) => w.pin === pin),
      at: (pin, t) => b.stateAt(pin, t),
      pwmAt: (pin, t) => { let v = null; for (const w of b.writes) { if (w.t > t) break; if (w.pin === pin && w.pwm) v = w.v; } return v; },
      lines: () => b.serialLines(),
      pubs: (topic) => b.mqttSeen.filter((m) => m.topic === topic),
    };
    return r;
  }
  function grade(ex, r) {
    if (r.error) return { ok: false, res: ex.checks.map((c, i) => ({ label: c[0], ok: false, why: i ? '' : (r.error.compile ? 'Erreur de compilation' : 'Erreur à l’exécution') + (r.error.line ? ' ligne ' + r.error.line : '') + ' : ' + r.error.msg })) };
    const res = ex.checks.map(([label, fn]) => { let x; try { x = fn(r); } catch (e) { x = { ok: false, why: 'Erreur : ' + e.message }; } return { label, ok: x.ok, why: x.why }; });
    return { ok: res.every((x) => x.ok), res };
  }
  // MQTT : filtre
  function gradeFilter(ex, filter) {
    const e = MQ.validFilter(String(filter || '').trim()); if (e) return { ok: false, why: 'Filtre invalide : ' + e };
    const f = String(filter).trim(); const got = ex.topics.filter((t) => MQ.match(f, t)), want = ex.topics.filter(ex.want);
    const extra = got.filter((t) => want.indexOf(t) < 0), miss = want.filter((t) => got.indexOf(t) < 0);
    if (!extra.length && !miss.length) return { ok: true, why: '' };
    return { ok: false, why: (miss.length ? 'ne reçoit pas : ' + miss.join(', ') : '') + (miss.length && extra.length ? ' ; ' : '') + (extra.length ? 'reçoit en trop : ' + extra.join(', ') : '') };
  }
  // MQTT : retain + QoS 1 + réception par un nouveau client
  function gradeRetain(broker) {
    const r = broker.retained['aquarium/bassin1/consigne'];
    const res = [
      { label: 'Consigne 26 retenue par le broker', ok: !!(r && r.payload.trim() === '26'), why: r ? 'message retenu : « ' + r.payload + ' »' : 'aucun message retenu sur aquarium/bassin1/consigne (option retain cochée ?)' },
      { label: 'Publiée en QoS 1 (avec PUBACK)', ok: !!(r && r.qos === 1), why: r ? 'QoS utilisée : ' + r.qos : '' },
      { label: 'Le client « chauffage » l’a reçue à son abonnement', ok: broker.log.some((l) => l.client === 'chauffage' && l.type === 'PUBLISH' && /aquarium\/bassin1\/consigne/.test(l.info) && /retenu/.test(l.info)), why: 'connecte le client « chauffage » et abonne-le au topic après la publication' },
    ];
    return { ok: res.every((x) => x.ok), res };
  }
  // Modbus : la trame attendue a-t-elle été envoyée ?
  function gradeModbus(ex, bus, answer) {
    const w = ex.want;
    const sent = bus.log.filter((o) => o.req && (w.mode === 'tcp' ? o.req.length >= 8 && !o.crcBad : true));
    const good = sent.find((o) => o.unit === w.unit && o.fc === w.fc && !o.exc && o.ok !== false && reqMatch(o, w));
    const res = [{ label: 'Trame envoyée à l’esclave ' + w.unit + ', fonction ' + String(w.fc).padStart(2, '0') + (w.mode === 'tcp' ? ' en Modbus TCP' : ' en Modbus RTU (CRC correct)'), ok: !!good, why: sent.length ? lastWhy(sent[sent.length - 1], w) : 'aucune trame envoyée' }];
    if (ex.check) res.push({ label: 'Registre écrit', ok: ex.check(bus), why: ex.checkWhy(bus) });
    if (ex.value) { const v = num(answer); res.push({ label: ex.ask, ok: v != null && near(v, ex.value(bus), 0.05) && !!good, why: !good ? 'envoie d’abord la bonne trame' : v == null ? 'écris la valeur lue' : 'relis la réponse : 2 octets, puis ÷ 10' }); }
    return { ok: res.every((x) => x.ok), res };
  }
  function reqMatch(o, w) {
    const p = w.mode === 'tcp' ? o.req.slice(7) : o.req.slice(1, -2);
    if (w.mode === 'tcp' && o.req.length !== ((o.req[4] << 8) | o.req[5]) + 6) return false;
    const addr = (p[1] << 8) | p[2], qty = (p[3] << 8) | p[4];
    if (w.addr != null && addr !== w.addr) return false;
    if (w.qty != null && qty !== w.qty) return false;
    return true;
  }
  function lastWhy(o, w) {
    if (o.crcBad) return 'CRC incorrect : l’esclave a ignoré la trame';
    if (o.unit !== w.unit) return 'trame envoyée à l’esclave ' + o.unit + ', pas ' + w.unit;
    if (o.fc !== w.fc) return 'fonction ' + o.fc + ' utilisée au lieu de ' + w.fc;
    if (o.exc) return 'l’esclave a répondu par une exception ' + o.exc;
    const p = w.mode === 'tcp' ? o.req.slice(7) : o.req.slice(1, -2);
    const addr = (p[1] << 8) | p[2];
    if (w.addr != null && addr !== w.addr) return 'adresse de registre ' + addr + ' au lieu de ' + w.addr + ' (registre 4000' + (w.addr + 1) + ' → adresse ' + w.addr + ')';
    return 'quantité ou longueur incorrecte';
  }
  return { LIST, runCode, grade, gradeFilter, gradeRetain, gradeModbus, newBus, SLAVES, num };
});

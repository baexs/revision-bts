/* Bases SQL d'exemple (SQLite) — mêmes schémas que les documents des sujets
   (supervision_serre, controle_acces, parc_informatique) + emprunts de matériel. */
(function () {
  'use strict';
  const DBS = {
    serre: {
      name: 'supervision_serre', label: 'Serres connectées (Serre, Capteur, Mesure)',
      sql: `CREATE TABLE Serre (idSerre INTEGER PRIMARY KEY, nom VARCHAR(30), surface FLOAT);
CREATE TABLE Capteur (idCapteur INTEGER PRIMARY KEY, type VARCHAR(20), adresseModbus INT, idSerre INT REFERENCES Serre(idSerre));
CREATE TABLE Mesure (idMesure INTEGER PRIMARY KEY AUTOINCREMENT, valeur FLOAT, horodatage DATETIME, idCapteur INT REFERENCES Capteur(idCapteur));
INSERT INTO Serre VALUES (1,'Tomates',120.5),(2,'Fraises',80),(3,'Salades',60),(4,'Aromatiques',35);
INSERT INTO Capteur VALUES (1,'temperature',11,1),(2,'humidite',12,1),(3,'temperature',21,2),(4,'co2',22,2),(5,'temperature',31,3),(6,'humidite',32,3),(7,'luminosite',33,3);
INSERT INTO Mesure (valeur,horodatage,idCapteur) VALUES
(21.5,'2026-12-01 08:00:00',1),(65,'2026-12-01 08:00:00',2),(19.0,'2026-12-01 08:00:00',3),(850,'2026-12-01 08:00:00',4),
(23.1,'2026-12-01 09:00:00',1),(18.2,'2026-12-01 09:00:00',3),(24.8,'2026-12-01 10:00:00',1),(17.5,'2026-12-01 09:00:00',5),
(62,'2026-12-01 09:00:00',2),(58,'2026-12-01 10:00:00',2),(920,'2026-12-01 09:00:00',4),(1100,'2026-12-01 10:00:00',4),
(16.9,'2026-12-01 10:00:00',5),(71,'2026-12-01 10:00:00',6),(30.2,'2026-12-02 14:00:00',1),(31.0,'2026-12-02 15:00:00',1),
(20.4,'2026-12-02 14:00:00',3),(450,'2026-12-02 14:00:00',7),(18.8,'2026-12-02 14:00:00',5);`,
    },
    badge: {
      name: 'controle_acces', label: 'Contrôle d’accès (Salarie, Badge, Porte, Droit, Passage)',
      sql: `CREATE TABLE Salarie (idSalarie INTEGER PRIMARY KEY, nom VARCHAR(40), prenom VARCHAR(40), service VARCHAR(30));
CREATE TABLE Badge (uid VARCHAR(14) PRIMARY KEY, actif BOOLEAN, dateEmission DATE, idSalarie INT REFERENCES Salarie(idSalarie));
CREATE TABLE Porte (idPorte INTEGER PRIMARY KEY, libelle VARCHAR(40), batiment CHAR(1));
CREATE TABLE Droit (idSalarie INT REFERENCES Salarie(idSalarie), idPorte INT REFERENCES Porte(idPorte), PRIMARY KEY (idSalarie, idPorte));
CREATE TABLE Passage (idPassage INTEGER PRIMARY KEY AUTOINCREMENT, dateHeure DATETIME, autorise BOOLEAN, uid VARCHAR(14) REFERENCES Badge(uid), idPorte INT REFERENCES Porte(idPorte));
INSERT INTO Salarie VALUES (1,'Martin','Léa','Maintenance'),(2,'Durand','Hugo','Informatique'),(3,'Bernard','Inès','Accueil'),(4,'Petit','Noah','Informatique'),(5,'Moreau','Jade','Direction');
INSERT INTO Badge VALUES ('04A1B2C3D4E5F6',1,'2025-09-01',1),('04B7C8D9E0F1A2',1,'2025-09-01',2),('04C3D4E5F6A7B8',0,'2024-01-15',3),('04D9E0F1A2B3C4',1,'2026-02-10',4),('04E5F6A7B8C9D0',1,'2023-06-30',5);
INSERT INTO Porte VALUES (1,'Entrée principale','A'),(2,'Salle serveurs','B'),(3,'Atelier','B'),(4,'Bureau direction','A');
INSERT INTO Droit VALUES (1,1),(1,3),(2,1),(2,2),(3,1),(4,1),(4,2),(5,1),(5,4);
INSERT INTO Passage (dateHeure,autorise,uid,idPorte) VALUES
('2026-12-01 07:58:12',1,'04A1B2C3D4E5F6',1),('2026-12-01 08:03:40',1,'04B7C8D9E0F1A2',1),('2026-12-01 08:10:05',1,'04B7C8D9E0F1A2',2),
('2026-12-01 08:15:33',0,'04C3D4E5F6A7B8',1),('2026-12-01 09:01:00',0,'04A1B2C3D4E5F6',2),('2026-12-01 09:20:47',1,'04D9E0F1A2B3C4',2),
('2026-12-01 10:05:10',1,'04E5F6A7B8C9D0',4),('2026-12-02 07:55:00',1,'04A1B2C3D4E5F6',1),('2026-12-02 08:00:30',0,'04A1B2C3D4E5F6',4),
('2026-12-02 08:31:02',1,'04A1B2C3D4E5F6',3),('2026-12-02 22:47:51',0,'04D9E0F1A2B3C4',4);`,
    },
    parc: {
      name: 'parc_informatique', label: 'Parc informatique / GLPI (Salle, Equipement, Technicien, Intervention)',
      sql: `CREATE TABLE Salle (idSalle INTEGER PRIMARY KEY, nom VARCHAR(20), etage INT);
CREATE TABLE Equipement (idEquip INTEGER PRIMARY KEY, nom VARCHAR(30), type VARCHAR(20), ip VARCHAR(15), mac VARCHAR(17), idSalle INT REFERENCES Salle(idSalle));
CREATE TABLE Technicien (idTech INTEGER PRIMARY KEY, nom VARCHAR(40));
CREATE TABLE Intervention (idInter INTEGER PRIMARY KEY, dateInter DATE, description VARCHAR(255), duree INT, idEquip INT REFERENCES Equipement(idEquip), idTech INT REFERENCES Technicien(idTech));
INSERT INTO Salle VALUES (1,'B101',1),(2,'B102',1),(3,'Serveurs',0),(4,'C201',2);
INSERT INTO Equipement VALUES (1,'SW-B101','switch','10.0.1.2','00:1A:2B:3C:4D:01',1),(2,'PC-B101-01','pc','10.0.1.11','00:1A:2B:3C:4D:11',1),(3,'PC-B101-02','pc','10.0.1.12','00:1A:2B:3C:4D:12',1),
(4,'SRV-AD','serveur','10.0.0.5','00:1A:2B:3C:4D:05',3),(5,'SRV-WEB','serveur','10.0.0.10','00:1A:2B:3C:4D:10',3),(6,'IMP-B102','imprimante','10.0.1.50','00:1A:2B:3C:4D:50',2),
(7,'PC-C201-01','pc','10.0.2.11','00:1A:2B:3C:4D:21',4),(8,'AP-C201','point d''accès','10.0.2.3','00:1A:2B:3C:4D:23',4);
INSERT INTO Technicien VALUES (1,'Garcia'),(2,'Lefebvre'),(3,'Roux');
INSERT INTO Intervention VALUES (1,'2026-10-02','Remplacement alimentation',45,4,1),(2,'2026-10-15','Mise à jour firmware',30,1,2),(3,'2026-11-03','Bourrage papier',10,6,3),
(4,'2026-11-04','Réinstallation système',120,2,1),(5,'2026-11-20','Changement de toner',5,6,3),(6,'2026-11-28','Certificat HTTPS renouvelé',20,5,2),(7,'2026-12-01','Diagnostic Wi-Fi',35,8,1);`,
    },
    emprunts: {
      name: 'pret_materiel', label: 'Prêt de matériel (Categorie, Materiel, Technicien, Emprunt)',
      sql: `CREATE TABLE Categorie (idCategorie INTEGER PRIMARY KEY, libelle VARCHAR(30));
CREATE TABLE Materiel (idMateriel INTEGER PRIMARY KEY, designation VARCHAR(50), numSerie VARCHAR(20) UNIQUE, idCategorie INT REFERENCES Categorie(idCategorie));
CREATE TABLE Technicien (idTech INTEGER PRIMARY KEY, nom VARCHAR(40), prenom VARCHAR(40));
CREATE TABLE Emprunt (idTech INT REFERENCES Technicien(idTech), idMateriel INT REFERENCES Materiel(idMateriel), dateSortie DATETIME, dateRetour DATETIME, PRIMARY KEY (idTech, idMateriel, dateSortie));
INSERT INTO Categorie VALUES (1,'Mesure'),(2,'Réseau'),(3,'Outillage');
INSERT INTO Materiel VALUES (1,'Oscilloscope 100 MHz','OSC-2291',1),(2,'Multimètre','MUL-0041',1),(3,'Testeur de câbles RJ45','RJ-7710',2),(4,'Switch de test','SW-T-02',2),(5,'Pince à sertir','PS-0003',3),(6,'Analyseur Wi-Fi','WIFI-551',2);
INSERT INTO Technicien VALUES (1,'Garcia','Lucas'),(2,'Lefebvre','Emma'),(3,'Roux','Adam');
INSERT INTO Emprunt VALUES (1,1,'2026-11-02 08:30','2026-11-02 17:00'),(2,3,'2026-11-05 09:00','2026-11-06 12:00'),(1,1,'2026-11-20 08:00','2026-11-21 10:00'),
(3,5,'2026-11-25 13:00',NULL),(2,6,'2026-12-01 08:15',NULL),(1,2,'2026-12-02 10:00','2026-12-02 11:30');`,
    },
  };
  // choisit la base adaptée à un exercice existant (document @serre, @badge, @parc ou mots-clés)
  function guess(text) {
    const t = String(text || '');
    if (/@badge|Badge|Passage|Porte|Salarie/.test(t)) return 'badge';
    if (/@parc|Equipement|Intervention|Salle/.test(t)) return 'parc';
    if (/Emprunt|Materiel|Categorie/.test(t)) return 'emprunts';
    return 'serre';
  }
  function schema(db) {
    const res = db.exec("SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY rowid");
    if (!res.length) return [];
    return res[0].values.map(([name]) => {
      const cols = db.exec('PRAGMA table_info(' + name + ')')[0].values.map((r) => ({ name: r[1], type: r[2], pk: r[5] > 0 }));
      const fks = (db.exec('PRAGMA foreign_key_list(' + name + ')')[0] || { values: [] }).values.map((r) => ({ from: r[3], table: r[2], to: r[4] }));
      return { name, cols, fks };
    });
  }
  window.SqlDB = { DBS, guess, schema };
})();

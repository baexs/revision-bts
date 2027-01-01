/* Le réseau : dans quelle baie va chaque exercice.
   Rattachement fait à la main, en lisant chaque énoncé et chaque correction. Aucun identifiant n'est changé :
   on donne seulement, pour chaque chapitre (dans l'ordre du cours), les numéros des exercices du thème.
   « melange » : l'exercice mêle plusieurs chapitres, ou aucun chapitre ne le couvre vraiment.
   Un thème absent d'ici n'est pas encore rattaché : il ne faut pas répartir ses exercices au hasard. */
export const RATTACHEMENT = {
  proto: {
    chapitres: [
      [1, 2, 5, 29],                 // Modèles OSI et TCP/IP, encapsulation
      [3, 4, 7, 8, 20, 28, 31, 37],  // TCP, UDP, ports et handshake
      [9, 10, 19, 32],               // Lire une trame Wireshark
      [17, 33, 35],                  // ARP, MAC et commutateur
      [11, 12, 21, 27, 34, 36],      // DNS et DHCP
      [13, 14, 24, 25],              // NAT, PAT et redirection de port
      [15, 16, 18, 22, 30, 38],      // VLAN et DMZ
      [6, 26, 39],                   // IPv6 : l'essentiel
      [41, 42, 43, 44, 45, 46],      // Messagerie, supervision, heure, VoIP
    ],
    melange: [23, 40],               // une page web de bout en bout (ARP, DNS, TCP, TLS, HTTP) ; traceroute (TTL et ICMP)
  },
};
export const identifiant = (theme, n) => theme + '-' + String(n).padStart(2, '0');

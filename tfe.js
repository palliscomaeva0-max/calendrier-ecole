/* Le TFE : échéances du support du prof (13/11/2026) et du mail du centre (13/11/2026). Page publique : aucun nom, aucune adresse.
   d : date, a et z : heures, r : 1 = à rendre, info : ce qui est demandé, pas : étapes à cocher [identifiant, texte]. Ne jamais changer un identifiant : la coche y tient. */
const TFE = [
  { id: 'fiche', d: '2027-01-18', r: 1, nom: 'Fiche mémoire', info: 'La fiche en version Word, par mail au secrétariat, au plus tard ce jour-là.', pas: [
    ['sujet', 'Choisir mon sujet et ma question'], ['promoteur', 'Choisir mon promoteur'], ['valide', 'Faire valider mon sujet par le prof, dès la rentrée de janvier'], ['remplir', 'Remplir la fiche : sujet et structure'], ['envoi', 'Envoyer la fiche au secrétariat']] },
  { id: 'structure', d: '2027-01-25', a: '20:00', nom: 'Présenter ma structure', info: 'Au cours de TFE, chacun présente son travail et explique sa structure.', pas: [
    ['expliquer', 'Préparer l’explication de ma structure']] },
  { id: 'intro', d: '2027-02-16', a: '18:15', nom: 'Table des matières et introduction', info: 'État d’avancement au cours de TFE : c’est le minimum à montrer. Les 4 heures servent aussi à écrire sur place.', pas: [
    ['table', 'Faire ma table des matières'], ['introduction', 'Écrire l’introduction : ma question et pourquoi ce sujet']] },
  { id: 'corps', d: '2027-04-20', a: '18:15', nom: 'Corps du travail', info: 'État d’avancement au cours de TFE. Les 4 heures servent aussi à écrire sur place.', pas: [
    ['sources', 'Chercher et noter mes sources'], ['chapitres', 'Écrire mes chapitres'], ['exemple', 'Ajouter un cas pratique ou mon expérience de stage']] },
  { id: 'conclusion', d: '2027-05-24', a: '20:00', nom: 'Conclusion et bibliographie', info: 'État d’avancement au cours de TFE.', pas: [
    ['conclure', 'Écrire la conclusion, avec mon avis en « je »'], ['biblio', 'Finir ma bibliographie']] },
  { id: 'oral', d: '2027-06-14', a: '20:00', nom: 'Présentation de la défense orale', info: 'Dernier cours de TFE.', pas: [
    ['consignes', 'Noter les consignes pour l’oral']] },
  { id: 'remise', d: '2027-08-09', a: '09:00', z: '12:00', r: 1, nom: 'Remise du TFE', info: 'Entre 9 h et 12 h : 2 exemplaires au secrétariat et 1 PDF sur Itslearning. Un retard ferme l’accès à la défense.', pas: [
    ['relire', 'Relire : orthographe, mise en page, sources'], ['couverture', 'Faire la couverture et la page de garde'], ['imprimer', 'Imprimer 2 exemplaires'], ['deposer', 'Déposer le PDF sur Itslearning']] },
  { id: 'defense', d: '', nom: 'Défense orale', info: 'Un samedi, le 4, 11, 18 ou 25 septembre, ou un soir de semaine début septembre. La date est annoncée au plus tard 2 semaines avant. 15 minutes de présentation, puis 25 minutes de questions.', pas: [
    ['support', 'Préparer mon support visuel'], ['repeter', 'Répéter mon exposé de 15 minutes'], ['projecteur', 'Demander le projecteur, 1 semaine avant']] }
];
const PAGES_MIN = 25;

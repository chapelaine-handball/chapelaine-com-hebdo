/**
 * Moteur déterministe de proposition de conclusions pour les matchs à domicile non conclus.
 * - Verrouille strictement les matchs déjà conclus et les forçages commentés.
 * - Propage l'équité des salles Alliance semaine après semaine.
 * - Place en priorité le samedi (13h30–21h00), jeunes du plus jeune au plus âgé,
 *   regroupement de deux Séniors, puis dimanche à partir de 10h00 (pause méridienne).
 * - Détecte les débordements où ouvrir à 09h00 le dimanche débloque la semaine et
 *   demande une confirmation explicite à l'utilisateur avant d'appliquer 09h00.
 */

import { SALLES_AUTOMATIQUES } from './config-defaut.js';
import { horaireVersMinutes, minutesVersHoraireHHMM } from './modele-calendrier.js';
import { construireRegistreActif, evaluerCandidat } from './regles-contraintes.js';

const LARGEUR_FAISCEAU = 18;
const MAX_CANDIDATS_PAR_MATCH = 36;

/**
 * Construit un objet d'occupation de créneau pour le moteur.
 * @param {Object} evt
 * @param {Object} colonne
 * @param {string} salle
 * @param {string} jourSemaine
 * @param {string} horaire
 * @returns {Object}
 */
function creerOccupation(evt, colonne, salle, jourSemaine, horaire) {
  const debutMin = horaireVersMinutes(horaire);
  const duree = evt.dureeMin || colonne?.ligne3?.dureeCreneauMin || 90;
  return {
    cle: evt.cle,
    idColonne: evt.idColonne,
    salle,
    jourSemaine,
    horaire,
    debutMin,
    finMin: debutMin + duree,
    ordreAge: colonne?.ordreAge ?? 15,
    estSenior: Boolean(colonne?.estSenior),
    genre: colonne?.genre || 'X',
  };
}

/**
 * Génère la liste ordonnée des couples (jourSemaine, horaire) autorisés pour la salle.
 * @param {Object} ouvertureSalles
 * @param {boolean} autoriser9hDimanche
 * @returns {Array<{ jourSemaine: string, horaire: string }>}
 */
function genererGrilleHoraires(ouvertureSalles, autoriser9hDimanche) {
  const pas = ouvertureSalles?.pasMinutes || 15;
  const slots = [];

  const samDebut = horaireVersMinutes(ouvertureSalles.samedi.debut);
  const samFin = horaireVersMinutes(ouvertureSalles.samedi.dernierCoupEnvoi);
  for (let t = samDebut; t <= samFin; t += pas) {
    slots.push({ jourSemaine: 'samedi', horaire: minutesVersHoraireHHMM(t) });
  }

  const dimDebut = autoriser9hDimanche
    ? horaireVersMinutes(ouvertureSalles.dimanche.debutSiAutorise)
    : horaireVersMinutes(ouvertureSalles.dimanche.debut);
  const pauseDebut = horaireVersMinutes(ouvertureSalles.dimanche.pauseDebut);
  const pauseFin = horaireVersMinutes(ouvertureSalles.dimanche.pauseFin);
  const dimFin = horaireVersMinutes(ouvertureSalles.dimanche.dernierCoupEnvoi);

  for (let t = dimDebut; t <= pauseDebut; t += pas) {
    slots.push({ jourSemaine: 'dimanche', horaire: minutesVersHoraireHHMM(t) });
  }
  for (let t = pauseFin; t <= dimFin; t += pas) {
    slots.push({ jourSemaine: 'dimanche', horaire: minutesVersHoraireHHMM(t) });
  }
  return slots;
}

/**
 * Clone les compteurs d'équité de salles { idColonne: { coutanciere, jahan, olympie } }.
 * @param {Object} compteurs
 * @returns {Object}
 */
function clonerCompteurs(compteurs) {
  const copie = {};
  Object.keys(compteurs || {}).forEach((k) => {
    copie[k] = { ...compteurs[k] };
  });
  return copie;
}

/**
 * Exécute la recherche en faisceau pour placer les matchs non conclus d'une semaine.
 * @param {Array<Object>} aPlacer
 * @param {Array<Object>} occupationsInitiales
 * @param {Object} compteursInitiaux
 * @param {Object} colonnesParId
 * @param {Object} semaineInfo
 * @param {Object} ouvertureSalles
 * @param {Array<Object>} registre
 * @param {boolean} autoriser9hDimanche
 * @returns {{ propositions: Object, nonPlaces: Array<Object>, compteursFinaux: Object }}
 */
function executerPlacementSemaine(
  aPlacer,
  occupationsInitiales,
  compteursInitiaux,
  colonnesParId,
  semaineInfo,
  ouvertureSalles,
  registre,
  autoriser9hDimanche
) {
  const grille = genererGrilleHoraires(ouvertureSalles, autoriser9hDimanche);

  // Ordre déterministe : les plus contraints en salles d'abord, puis du plus jeune au plus âgé
  const ordonnes = [...aPlacer].sort((a, b) => {
    const colA = colonnesParId.get(a.idColonne);
    const colB = colonnesParId.get(b.idColonne);
    const nbSallesA = colA?.sallesAutorisees?.length || 1;
    const nbSallesB = colB?.sallesAutorisees?.length || 1;
    // Les équipes mono-salle (ex. U11-U14 Chapelaine) ancrent d'abord La Coutancière
    if (nbSallesA !== nbSallesB) return nbSallesA - nbSallesB;
    if ((colA?.ordreAge ?? 15) !== (colB?.ordreAge ?? 15)) {
      return (colA?.ordreAge ?? 15) - (colB?.ordreAge ?? 15);
    }
    return a.idColonne.localeCompare(b.idColonne, 'fr');
  });

  let faisceau = [
    {
      score: 0,
      occupations: [...occupationsInitiales],
      compteurs: clonerCompteurs(compteursInitiaux),
      assignations: {},
      nonPlaces: [],
    },
  ];

  for (const evt of ordonnes) {
    const colonne = colonnesParId.get(evt.idColonne);
    if (!colonne) continue;
    let salles;
    if (colonne.clubPur === 'porterie' || evt.estEquipePorterie) {
      salles = ['jahan'];
    } else {
      const filtrees = (colonne.sallesAutorisees || ['coutanciere']).filter((s) => SALLES_AUTOMATIQUES.includes(s));
      salles = filtrees.length > 0 ? filtrees : ['coutanciere'];
    }
    const suivants = [];

    for (const etat of faisceau) {
      const candidatsValides = [];
      const contexte = {
        evenement: evt,
        colonne,
        semaineInfo,
        ouvertureSalles,
        creneauxOccupes: etat.occupations,
        compteursEquite: etat.compteurs,
        autoriser9hDimanche,
      };

      for (const salle of salles) {
        for (const slot of grille) {
          const candidat = { salle, jourSemaine: slot.jourSemaine, horaire: slot.horaire };
          const evalRes = evaluerCandidat(candidat, contexte, registre);
          if (evalRes.valide) {
            // Léger biais pour privilégier des horaires propres (heures pleines / demi-heures) et tôt
            const mins = horaireVersMinutes(slot.horaire);
            const bonusPropre = mins % 30 === 0 ? 4 : 0;
            const bonusCompact = -mins * 0.01;
            candidatsValides.push({
              ...candidat,
              score: evalRes.scoreSouple + bonusPropre + bonusCompact,
            });
          }
        }
      }

      if (candidatsValides.length === 0) {
        suivants.push({
          ...etat,
          score: etat.score - 5000,
          nonPlaces: [...etat.nonPlaces, evt],
        });
        continue;
      }

      candidatsValides.sort((a, b) => b.score - a.score);
      // Conserver diversité sur les salles autorisées dans le faisceau
      const retenus = [];
      const parSalle = new Map();
      for (const cand of candidatsValides) {
        const nb = parSalle.get(cand.salle) || 0;
        if (nb < 4 || retenus.length < 6) {
          retenus.push(cand);
          parSalle.set(cand.salle, nb + 1);
        }
        if (retenus.length >= Math.min(8, MAX_CANDIDATS_PAR_MATCH)) break;
      }

      for (const cand of retenus) {
        const nouvOcc = [
          ...etat.occupations,
          creerOccupation(evt, colonne, cand.salle, cand.jourSemaine, cand.horaire),
        ];
        const nouvCompteurs = clonerCompteurs(etat.compteurs);
        if (!nouvCompteurs[evt.idColonne]) {
          nouvCompteurs[evt.idColonne] = { coutanciere: 0, jahan: 0, olympie: 0 };
        }
        nouvCompteurs[evt.idColonne][cand.salle] = (nouvCompteurs[evt.idColonne][cand.salle] || 0) + 1;

        suivants.push({
          score: etat.score + cand.score,
          occupations: nouvOcc,
          compteurs: nouvCompteurs,
          assignations: {
            ...etat.assignations,
            [evt.cle]: {
              salle: cand.salle,
              jourSemaine: cand.jourSemaine,
              horaire: cand.horaire,
            },
          },
          nonPlaces: etat.nonPlaces,
        });
      }
    }

    // Conserver les meilleurs états distincts
    suivants.sort((a, b) => b.score - a.score || a.nonPlaces.length - b.nonPlaces.length);
    const vus = new Set();
    faisceau = [];
    for (const s of suivants) {
      const signature = Object.entries(s.assignations)
        .map(([k, v]) => `${k}:${v.salle}:${v.jourSemaine}:${v.horaire}`)
        .join('|');
      if (vus.has(signature)) continue;
      vus.add(signature);
      faisceau.push(s);
      if (faisceau.length >= LARGEUR_FAISCEAU) break;
    }
  }

  const meilleur = faisceau[0];
  return {
    propositions: meilleur.assignations,
    nonPlaces: meilleur.nonPlaces,
    compteursFinaux: meilleur.compteurs,
  };
}

/**
 * Planifie une semaine donnée en respectant les matchs déjà conclus et les forçages.
 * @param {string} semaine
 * @param {Array<Object>} evenementsSemaine
 * @param {Object} config
 * @param {Object} compteursEquiteCourants
 * @param {{ autoriser9h?: boolean }} options
 * @returns {Object}
 */
export function planifierSemaine(semaine, evenementsSemaine, config, compteursEquiteCourants, options = {}) {
  const colonnesParId = new Map((config.colonnes || []).map((c) => [c.id, c]));
  const semaineInfo = (config.semaines || []).find((s) => s.semaine === semaine) || {
    semaine,
    indisponibilitesSalles: [],
    surchargesCategories: {},
  };
  const registre = construireRegistreActif(config.reglesConfig);
  const autoriser9h = options.autoriser9h ?? Boolean(config.semainesAutorisees9h?.[semaine]);

  const occupationsVerrouillees = [];
  const aPlacer = [];

  (evenementsSemaine || []).forEach((evt) => {
    if (!evt.estDomicile) return;
    if (evt.statut === 'conclu' || evt.statut === 'force') {
      const colonne = colonnesParId.get(evt.idColonne);
      if (evt.salleEffectif && evt.jourSemaine && evt.horaireEffectif) {
        occupationsVerrouillees.push(
          creerOccupation(evt, colonne, evt.salleEffectif, evt.jourSemaine, evt.horaireEffectif)
        );
      }
      return;
    }
    if (evt.statut === 'aPlanifier' || evt.statut === 'propose') {
      if (options.respecterLiberes && config.liberesManuellement?.[evt.cle]) {
        return;
      }
      aPlacer.push(evt);
    }
  });

  if (aPlacer.length === 0) {
    return {
      propositions: {},
      nonPlaces: [],
      demandeOuverture9h: null,
      compteursFinaux: clonerCompteurs(compteursEquiteCourants),
    };
  }

  const resBase = executerPlacementSemaine(
    aPlacer,
    occupationsVerrouillees,
    compteursEquiteCourants,
    colonnesParId,
    semaineInfo,
    config.ouvertureSalles,
    registre,
    autoriser9h
  );

  // Si des matchs débordent et que 09h00 n'est pas encore autorisé, tester si 09h00 débloque
  let demandeOuverture9h = null;
  if (resBase.nonPlaces.length > 0 && !autoriser9h) {
    const res9h = executerPlacementSemaine(
      aPlacer,
      occupationsVerrouillees,
      compteursEquiteCourants,
      colonnesParId,
      semaineInfo,
      config.ouvertureSalles,
      registre,
      true
    );
    if (res9h.nonPlaces.length < resBase.nonPlaces.length) {
      demandeOuverture9h = {
        semaine,
        libelleSemaine: semaineInfo.libelle ? semaineInfo.libelle.replace(/\n/g, ' ') : semaine,
        nbDebloques: resBase.nonPlaces.length - res9h.nonPlaces.length,
        matchsDebordement: resBase.nonPlaces.map((m) => ({
          cle: m.cle,
          idColonne: m.idColonne,
          adversaire: m.adversaire,
        })),
      };
    }
  }

  return {
    ...resBase,
    demandeOuverture9h,
  };
}

/**
 * Planifie chronologiquement l'ensemble de la saison en propageant l'équité des salles Alliance.
 * @param {Object} modele
 * @param {Object} config
 * @returns {{ propositions: Object, nonPlaces: Array<Object>, demandesOuverture9h: Array<Object> }}
 */
export function planifierSaison(modele, config, options = {}) {
  // Initialiser les compteurs avec les matchs réellement conclus (Phase 1 + Phase 2) et les forçages
  const compteurs = {};
  (config.colonnes || []).forEach((col) => {
    const aj = config.ajustementsEquite?.[col.id] || {};
    compteurs[col.id] = {
      coutanciere: parseInt(aj.coutanciere) || 0,
      jahan: parseInt(aj.jahan) || 0,
      olympie: parseInt(aj.olympie) || 0,
    };
  });

  (modele.evenements || []).forEach((evt) => {
    if (!evt.estDomicile) return;
    if ((evt.statut === 'conclu' || evt.statut === 'force') && evt.salleEffectif) {
      if (!compteurs[evt.idColonne]) {
        compteurs[evt.idColonne] = { coutanciere: 0, jahan: 0, olympie: 0 };
      }
      compteurs[evt.idColonne][evt.salleEffectif] = (compteurs[evt.idColonne][evt.salleEffectif] || 0) + 1;
    }
  });

  // Regrouper les événements par semaine dans l'ordre chronologique
  const parSemaine = new Map();
  (modele.evenements || []).forEach((evt) => {
    if (!parSemaine.has(evt.semaine)) parSemaine.set(evt.semaine, []);
    parSemaine.get(evt.semaine).push(evt);
  });

  const semainesTriees = [...parSemaine.keys()].sort();
  const propositionsGlobales = {};
  const nonPlacesGlobaux = [];
  const demandesOuverture9h = [];
  let compteursCourants = compteurs;

  semainesTriees.forEach((semaine) => {
    const res = planifierSemaine(semaine, parSemaine.get(semaine), config, compteursCourants, options);
    Object.assign(propositionsGlobales, res.propositions);
    nonPlacesGlobaux.push(...res.nonPlaces);
    if (res.demandeOuverture9h) {
      demandesOuverture9h.push(res.demandeOuverture9h);
    }
    compteursCourants = res.compteursFinaux;
  });

  return {
    propositions: propositionsGlobales,
    nonPlaces: nonPlacesGlobaux,
    demandesOuverture9h,
  };
}

/**
 * Valide un créneau manuel et crée une décision forcée (commentaire obligatoire si violation ou forçage).
 * @param {Object} evenement
 * @param {{ salle: string, jourSemaine: string, horaire: string, commentaire: string, forcerContraintes?: boolean }} choix
 * @param {Object} config
 * @param {Array<Object>} evenementsSemaine
 * @returns {{ ok: boolean, erreur?: string, decision?: Object, violations?: Array<Object> }}
 */
export function validerEtCreerForcage(evenement, choix, config, evenementsSemaine = []) {
  if (evenement.statut === 'conclu') {
    return {
      ok: false,
      erreur: 'Ce match est déjà conclu et ne peut plus être déplacé.',
    };
  }

  const colonnesParId = new Map((config.colonnes || []).map((c) => [c.id, c]));
  const colonne = colonnesParId.get(evenement.idColonne);
  const semaineInfo = (config.semaines || []).find((s) => s.semaine === evenement.semaine) || {
    semaine: evenement.semaine,
    indisponibilitesSalles: [],
  };
  const registre = construireRegistreActif(config.reglesConfig);

  const creneauxOccupes = evenementsSemaine
    .filter((e) => e.cle !== evenement.cle && e.estDomicile && e.salleEffectif && e.jourSemaine && e.horaireEffectif)
    .map((e) => creerOccupation(e, colonnesParId.get(e.idColonne), e.salleEffectif, e.jourSemaine, e.horaireEffectif));

  const contexte = {
    evenement,
    colonne,
    semaineInfo,
    ouvertureSalles: config.ouvertureSalles,
    creneauxOccupes,
    autoriser9hDimanche: Boolean(config.semainesAutorisees9h?.[evenement.semaine]),
  };

  const candidat = {
    salle: choix.salle,
    jourSemaine: choix.jourSemaine,
    horaire: choix.horaire,
  };
  const evaluation = evaluerCandidat(candidat, contexte, registre);
  const violationsNonForcables = evaluation.violationsDures.filter((v) => !v.forcable);
  if (violationsNonForcables.length > 0) {
    return {
      ok: false,
      erreur: violationsNonForcables[0].message,
      violations: evaluation.violationsDures,
      bloquant: true,
    };
  }

  const commentairePropre = (choix.commentaire || '').trim();
  const estForcage = Boolean(choix.forcerContraintes) || !evaluation.valide;

  if (estForcage && !commentairePropre) {
    return {
      ok: false,
      erreur: 'Un commentaire justificatif est obligatoire pour forcer une contrainte.',
      violations: evaluation.violationsDures,
    };
  }

  return {
    ok: true,
    decision: {
      type: 'force',
      salle: choix.salle,
      jourSemaine: choix.jourSemaine,
      horaire: choix.horaire,
      commentaire: commentairePropre,
      contraintesForcees: evaluation.violationsDures.map((v) => `${v.libelle} : ${v.message}`),
      horodatage: new Date().toISOString(),
    },
    violations: evaluation.violationsDures,
  };
}

/**
 * Liste les matchs avec lesquels un événement peut être inversé : même week-end,
 * à domicile, déjà placés (proposés ou forcés), même horaire de coup d'envoi
 * et créneau (salle ou jour) différent. Les matchs conclus ne sont jamais inversables.
 * @param {Object} evenement
 * @param {Array<Object>} evenementsSemaine
 * @returns {Array<Object>}
 */
export function listerInversionsPossibles(evenement, evenementsSemaine = []) {
  if (!estInversible(evenement)) return [];
  return evenementsSemaine.filter(
    (autre) => autre.cle !== evenement.cle
      && autre.semaine === evenement.semaine
      && estInversible(autre)
      && autre.horaireEffectif === evenement.horaireEffectif
      && (autre.salleEffectif !== evenement.salleEffectif || autre.jourSemaine !== evenement.jourSemaine)
  );
}

function estInversible(evt) {
  if (!evt?.estDomicile) return false;
  return (evt.statut === 'propose' || evt.statut === 'force')
    && Boolean(evt.salleEffectif && evt.jourSemaine && evt.horaireEffectif);
}

/**
 * Valide l'inversion des créneaux (salle + jour) de deux matchs ayant le même horaire de coup d'envoi
 * et prépare les deux décisions forcées. Chaque match est évalué sur le créneau de l'autre avec
 * toutes les contraintes : les contraintes non forçables bloquent, les autres exigent un commentaire.
 * @param {Object} evtA
 * @param {Object} evtB
 * @param {{ commentaire?: string }} choix
 * @param {Object} config
 * @param {Array<Object>} evenementsSemaine
 * @returns {{ ok: boolean, erreur?: string, decisions?: Object }}
 */
export function validerEtCreerInversion(evtA, evtB, choix, config, evenementsSemaine = []) {
  if (evtA.statut === 'conclu' || evtB.statut === 'conclu') {
    return { ok: false, erreur: 'Un match déjà conclu ne peut pas être inversé.' };
  }
  if (!listerInversionsPossibles(evtA, [evtB]).length) {
    return {
      ok: false,
      erreur: 'Inversion impossible : les deux matchs doivent être à domicile, placés, du même week-end, '
        + 'avec le même horaire de coup d\'envoi et des créneaux différents.',
    };
  }

  const creneauA = { salle: evtA.salleEffectif, jourSemaine: evtA.jourSemaine, horaire: evtA.horaireEffectif };
  const creneauB = { salle: evtB.salleEffectif, jourSemaine: evtB.jourSemaine, horaire: evtB.horaireEffectif };
  const deplace = (evt, c) => ({ ...evt, salleEffectif: c.salle, jourSemaine: c.jourSemaine, horaireEffectif: c.horaire });
  const commentaire = (choix.commentaire || '').trim();

  const evaluer = (evt, cible, autreDeplace) => validerEtCreerForcage(
    evt,
    { ...cible, commentaire: commentaire || 'Inversion de créneaux', forcerContraintes: false },
    config,
    evenementsSemaine.filter((e) => e.cle !== autreDeplace.cle).concat(autreDeplace)
  );

  const resA = evaluer(evtA, creneauB, deplace(evtB, creneauA));
  const resB = evaluer(evtB, creneauA, deplace(evtA, creneauB));
  const echec = [resA, resB].find((r) => !r.ok);
  if (echec) {
    return { ok: false, erreur: echec.erreur, violations: echec.violations, bloquant: echec.bloquant };
  }

  const violations = [...resA.violations, ...resB.violations];
  if (violations.length > 0 && !commentaire) {
    return {
      ok: false,
      erreur: 'Un commentaire justificatif est obligatoire : l\'inversion viole des contraintes forçables.',
      violations,
    };
  }

  const habiller = (res, autre) => ({
    ...res.decision,
    commentaire: `Inversion avec ${autre.idColonne}${commentaire ? ` — ${commentaire}` : ''}`,
  });
  return {
    ok: true,
    decisions: {
      [evtA.cle]: habiller(resA, evtB),
      [evtB.cle]: habiller(resB, evtA),
    },
    violations,
  };
}

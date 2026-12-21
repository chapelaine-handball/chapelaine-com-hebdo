/**
 * Registre déclaratif et évolutif des contraintes de planification.
 * Sépare nettement les contraintes dures (rejetant un créneau candidat)
 * des contraintes souples pondérées (attribuant un score de préférence).
 * Toute règle peut être activée/désactivée ou repondérée sans modifier le solveur.
 */

import { SALLES_AUTOMATIQUES } from './config-defaut.js';
import { horaireVersMinutes } from './modele-calendrier.js';

/**
 * Vérifie si deux intervalles [d1, f1) et [d2, f2) se chevauchent.
 * @param {number} d1
 * @param {number} f1
 * @param {number} d2
 * @param {number} f2
 * @returns {boolean}
 */
function chevauchent(d1, f1, d2, f2) {
  return d1 < f2 && d2 < f1;
}

/**
 * Indique si l'événement relève de l'École de hand.
 * @param {Object} colonne
 * @param {Object} evenement
 * @returns {boolean}
 */
function estEvenementEcoleDeHand(colonne, evenement) {
  return /^ecole/i.test(colonne?.id || '') || /ecole\s+de\s+hand/i.test(evenement?.competition || '');
}

/**
 * Retourne la tranche kilométrique applicable selon la distance simple (km).
 * @param {Object} ligne3
 * @param {number|null} distanceKm
 * @returns {Object|null}
 */
export function trouverTrancheKm(ligne3, distanceKm) {
  const tranches = ligne3?.tranchesKm || [];
  if (distanceKm === null || distanceKm === undefined || tranches.length === 0) return null;
  for (const tranche of tranches) {
    const max = tranche.maxKm === null || tranche.maxKm === undefined ? Infinity : tranche.maxKm;
    if (distanceKm <= max) return tranche;
  }
  return tranches[tranches.length - 1];
}

/**
 * Retourne la liste ordonnée des règles du registre par défaut.
 * @returns {Array<Object>}
 */
export function creerRegistreContraintesDefaut() {
  return [
    // ===== CONTRAINTES DURES =====
    {
      id: 'match_conclu_immuable',
      libelle: 'Match déjà conclu immuable',
      description: 'Interdit tout déplacement d\'un match déjà conclu dans GestHand.',
      type: 'dure',
      active: true,
      modifiable: false,
      forcable: false,
      evaluer(_candidat, contexte) {
        if (contexte.evenement?.statut === 'conclu') {
          return { ok: false, message: 'Ce match est déjà conclu et ne peut plus être déplacé.' };
        }
        return { ok: true };
      },
    },
    {
      id: 'equipe_porterie_jahan_uniquement',
      libelle: 'Équipes Porterie exclusivement à Jean Jahan',
      description: 'Impose la salle Jean Jahan aux collectifs et plateaux propres à Porterie (ex. U11 Mixte Porterie).',
      type: 'dure',
      active: true,
      modifiable: false,
      forcable: false,
      evaluer(candidat, contexte) {
        if (contexte.colonne?.clubPur === 'porterie' || contexte.evenement?.estEquipePorterie) {
          if (candidat.salle !== 'jahan') {
            return { ok: false, message: 'Les équipes Porterie jouent exclusivement à Jean Jahan.' };
          }
        }
        return { ok: true };
      },
    },
    {
      id: 'ecole_hand_hors_samedi_apres_midi',
      libelle: 'École de hand interdite le samedi après-midi',
      description: 'Empêche toute planification automatique d\'un plateau École de hand le samedi après-midi (>= 12h00).',
      type: 'dure',
      active: true,
      modifiable: true,
      forcable: true,
      evaluer(candidat, contexte) {
        if (!estEvenementEcoleDeHand(contexte.colonne, contexte.evenement)) {
          return { ok: true };
        }
        const debut = horaireVersMinutes(candidat.horaire);
        if (candidat.jourSemaine === 'samedi' && debut !== null && debut >= 12 * 60) {
          return {
            ok: false,
            message: 'Les plateaux École de hand ne doivent pas être planifiés un samedi après-midi.',
          };
        }
        return { ok: true };
      },
    },
    {
      id: 'salle_autorisee_collectif',
      libelle: 'Salle autorisée pour le collectif',
      description: 'Restreint la proposition automatique aux salles autorisées (La Coutancière et Jean Jahan uniquement).',
      type: 'dure',
      active: true,
      modifiable: true,
      forcable: true,
      evaluer(candidat, contexte) {
        if (contexte.colonne?.clubPur === 'porterie' || contexte.evenement?.estEquipePorterie) {
          return { ok: true };
        }
        const autorisees = contexte.colonne?.sallesAutorisees || [];
        if (autorisees.length > 0 && !autorisees.includes(candidat.salle)) {
          return {
            ok: false,
            message: `Salle ${candidat.salle} non autorisée pour ${contexte.evenement.idColonne} (autorisées : ${autorisees.join(', ')}).`,
          };
        }
        return { ok: true };
      },
    },
    {
      id: 'bornes_ouverture_salle',
      libelle: 'Bornes d\'ouverture salle (Samedi 13h30–21h, Dimanche 10h–17h)',
      description: 'Vérifie l\'ouverture de la salle, la coupure méridienne et l\'ouverture conditionnelle à 9h.',
      type: 'dure',
      active: true,
      modifiable: true,
      forcable: true,
      evaluer(candidat, contexte) {
        const ouv = contexte.ouvertureSalles;
        const debut = horaireVersMinutes(candidat.horaire);
        if (debut === null) return { ok: false, message: 'Horaire invalide.' };

        if (candidat.jourSemaine === 'samedi') {
          const min = horaireVersMinutes(ouv.samedi.debut);
          const max = horaireVersMinutes(ouv.samedi.dernierCoupEnvoi);
          if (debut < min || debut > max) {
            return {
              ok: false,
              message: `Coup d'envoi samedi hors ouverture (${ouv.samedi.debut}–${ouv.samedi.dernierCoupEnvoi}).`,
            };
          }
          return { ok: true };
        }

        if (candidat.jourSemaine === 'dimanche') {
          const minBase = contexte.autoriser9hDimanche
            ? horaireVersMinutes(ouv.dimanche.debutSiAutorise)
            : horaireVersMinutes(ouv.dimanche.debut);
          const pauseDebut = horaireVersMinutes(ouv.dimanche.pauseDebut);
          const pauseFin = horaireVersMinutes(ouv.dimanche.pauseFin);
          const max = horaireVersMinutes(ouv.dimanche.dernierCoupEnvoi);

          const dansMatin = debut >= minBase && debut <= pauseDebut;
          const dansApresMidi = debut >= pauseFin && debut <= max;
          if (!dansMatin && !dansApresMidi) {
            const labelDebut = contexte.autoriser9hDimanche ? ouv.dimanche.debutSiAutorise : ouv.dimanche.debut;
            return {
              ok: false,
              message: `Coup d'envoi dimanche hors créneaux (${labelDebut}–${ouv.dimanche.pauseDebut} ou ${ouv.dimanche.pauseFin}–${ouv.dimanche.dernierCoupEnvoi}).`,
            };
          }
          return { ok: true };
        }

        return { ok: false, message: 'Jour invalide (attendu : samedi ou dimanche).' };
      },
    },
    {
      id: 'indisponibilite_salle',
      libelle: 'Indisponibilités ponctuelles de salle',
      description: 'Évite les créneaux bloqués sur la semaine (Volley, BAD…).',
      type: 'dure',
      active: true,
      modifiable: true,
      forcable: false,
      evaluer(candidat, contexte) {
        const debut = horaireVersMinutes(candidat.horaire);
        const fin = debut + (contexte.evenement.dureeMin || 90);
        const indisp = (contexte.semaineInfo?.indisponibilitesSalles || []).filter(
          (i) => i.salle === candidat.salle && i.jourSemaine === candidat.jourSemaine
        );
        for (const bloc of indisp) {
          const bd = horaireVersMinutes(bloc.debut);
          const bf = horaireVersMinutes(bloc.fin);
          if (bd !== null && bf !== null && chevauchent(debut, fin, bd, bf)) {
            return {
              ok: false,
              message: `Salle occupée par ${bloc.motif || 'indisponibilité'} (${bloc.debut}–${bloc.fin}).`,
            };
          }
        }
        return { ok: true };
      },
    },
    {
      id: 'non_chevauchement_salle',
      libelle: 'Non-chevauchement dans une même salle',
      description: 'Interdit d\'occuper un créneau déjà pris (conclu, forcé ou proposé) sans le libérer au préalable.',
      type: 'dure',
      active: true,
      modifiable: false,
      forcable: false,
      evaluer(candidat, contexte) {
        const debut = horaireVersMinutes(candidat.horaire);
        const fin = debut + (contexte.evenement.dureeMin || 90);
        const occupants = (contexte.creneauxOccupes || []).filter(
          (o) => o.salle === candidat.salle
            && o.jourSemaine === candidat.jourSemaine
            && o.cle !== contexte.evenement.cle
        );
        for (const occ of occupants) {
          if (chevauchent(debut, fin, occ.debutMin, occ.finMin)) {
            return {
              ok: false,
              message: `Créneau déjà occupé à ${candidat.salle} par ${occ.idColonne} (${occ.horaire}). Libérez ce créneau avant de forcer.`,
            };
          }
        }
        return { ok: true };
      },
    },
    {
      id: 'plage_categorie_distance',
      libelle: 'Plage horaire catégorie & distance (Ligne 3)',
      description: 'Applique les plages horaires samedi/dimanche et tranches kilométriques de la ligne 3.',
      type: 'dure',
      active: true,
      modifiable: true,
      forcable: true,
      evaluer(candidat, contexte) {
        const l3 = contexte.colonne?.ligne3;
        if (!l3) return { ok: true };
        const debut = horaireVersMinutes(candidat.horaire);
        const tranche = trouverTrancheKm(l3, contexte.evenement.distanceKm);

        if (candidat.jourSemaine === 'samedi') {
          const min = Math.max(
            horaireVersMinutes(l3.samedi.debut) ?? 0,
            tranche ? (horaireVersMinutes(tranche.samedi.debut) ?? 0) : 0
          );
          const max = Math.min(
            horaireVersMinutes(l3.samedi.fin) ?? 1440,
            tranche ? (horaireVersMinutes(tranche.samedi.fin) ?? 1440) : 1440
          );
          if (debut < min || debut > max) {
            const infoKm = tranche ? ` (distance ${contexte.evenement.distanceKm} km)` : '';
            return {
              ok: false,
              message: `Hors plage samedi de la catégorie${infoKm}.`,
            };
          }
          return { ok: true };
        }

        if (candidat.jourSemaine === 'dimanche') {
          const dm = horaireVersMinutes(l3.dimanche.matinDebut) ?? 0;
          const fm = horaireVersMinutes(l3.dimanche.matinFin) ?? 720;
          const da = horaireVersMinutes(l3.dimanche.apresMidiDebut) ?? 720;
          const fa = horaireVersMinutes(l3.dimanche.apresMidiFin) ?? 1440;
          const okBase = (debut >= dm && debut <= fm) || (debut >= da && debut <= fa);
          if (!okBase) {
            return { ok: false, message: 'Hors plage dimanche de la catégorie (Ligne 3).' };
          }
          if (tranche) {
            const tMin = horaireVersMinutes(tranche.dimanche.debut) ?? 0;
            const tMax = horaireVersMinutes(tranche.dimanche.fin) ?? 1440;
            if (debut < tMin || debut > tMax) {
              return {
                ok: false,
                message: `Hors plage dimanche pour distance ${contexte.evenement.distanceKm} km (${tranche.dimanche.debut}–${tranche.dimanche.fin}).`,
              };
            }
          }
          return { ok: true };
        }
        return { ok: true };
      },
    },

    // ===== CONTRAINTES SOUPLE (PONDÉRÉES) =====
    {
      id: 'preference_coutanciere',
      libelle: 'Priorité à La Coutancière quand disponible',
      description: 'Favorise systématiquement La Coutancière dès qu\'un créneau y est libre pour les collectifs hors Porterie.',
      type: 'souple',
      active: true,
      poids: 850,
      evaluer(candidat, contexte) {
        if (contexte.colonne?.clubPur === 'porterie' || contexte.evenement?.estEquipePorterie) {
          return { score: 0 };
        }
        return { score: candidat.salle === 'coutanciere' ? 1 : 0 };
      },
    },
    {
      id: 'equite_salles_alliance',
      libelle: 'Équité des salles partenaires Alliance',
      description: 'Arbitre les débordements vers Jean Jahan selon le cumul réalisé et proposé sur la saison.',
      type: 'souple',
      active: true,
      poids: 1500,
      evaluer(candidat, contexte) {
        if (!contexte.colonne?.estAlliance) return { score: 0 };
        const autorisees = (contexte.colonne.sallesAutorisees || []).filter((s) => SALLES_AUTOMATIQUES.includes(s));
        if (autorisees.length <= 1) return { score: 0 };
        const compteurs = contexte.compteursEquite?.[contexte.evenement.idColonne] || {};
        const valeurs = autorisees.map((s) => compteurs[s] || 0);
        const min = Math.min(...valeurs);
        const cur = compteurs[candidat.salle] || 0;
        const ecart = cur - min;
        if (ecart === 0) return { score: 1 };
        return { score: -Math.min(3, ecart) };
      },
    },
    {
      id: 'preference_samedi',
      libelle: 'Priorité au samedi avant le dimanche',
      description: 'Favorise le remplissage du samedi avant de basculer sur le dimanche.',
      type: 'souple',
      active: true,
      poids: 800,
      evaluer(candidat) {
        return { score: candidat.jourSemaine === 'samedi' ? 1 : -0.4 };
      },
    },
    {
      id: 'ordre_age_croissant',
      libelle: 'Ordre croissant d\'âge (du plus jeune au plus âgé)',
      description: 'Enchaîne les collectifs jeunes puis Séniors par âge croissant dans la même salle.',
      type: 'souple',
      active: true,
      poids: 180,
      evaluer(candidat, contexte) {
        const ageCourant = contexte.colonne?.ordreAge ?? 15;
        const debut = horaireVersMinutes(candidat.horaire);
        const memeJour = (contexte.creneauxOccupes || []).filter(
          (o) => o.salle === candidat.salle
            && o.jourSemaine === candidat.jourSemaine
            && o.cle !== contexte.evenement.cle
        );
        if (memeJour.length === 0) return { score: 0 };

        let bonus = 0;
        memeJour.forEach((o) => {
          const ageAutre = o.ordreAge ?? 15;
          if (o.debutMin < debut) {
            if (ageAutre < ageCourant) bonus += 0.6;
            else if (ageAutre > ageCourant) bonus -= 1.2;
          } else if (o.debutMin > debut) {
            if (ageCourant < ageAutre) bonus += 0.6;
            else if (ageCourant > ageAutre) bonus -= 1.2;
          }
        });
        return { score: Math.max(-2, Math.min(2, bonus)) };
      },
    },
    {
      id: 'regroupement_seniors',
      libelle: 'Regroupement de deux matchs Séniors ensemble',
      description: 'Regroupe deux matchs Séniors consécutifs (même genre privilégié, mixte sinon).',
      type: 'souple',
      active: true,
      poids: 260,
      evaluer(candidat, contexte) {
        if (!contexte.colonne?.estSenior) return { score: 0 };
        const debut = horaireVersMinutes(candidat.horaire);
        const fin = debut + (contexte.evenement.dureeMin || 120);
        const seniorsMemeJour = (contexte.creneauxOccupes || []).filter(
          (o) => o.estSenior
            && o.salle === candidat.salle
            && o.jourSemaine === candidat.jourSemaine
            && o.cle !== contexte.evenement.cle
        );
        if (seniorsMemeJour.length === 0) return { score: 0 };

        let meilleur = -0.3;
        seniorsMemeJour.forEach((s) => {
          const ecart = s.debutMin >= fin ? s.debutMin - fin : debut - s.finMin;
          if (ecart >= 0 && ecart <= 30) {
            const memeGenre = s.genre && s.genre === contexte.colonne.genre;
            if (seniorsMemeJour.length >= 2) {
              meilleur = Math.max(meilleur, memeGenre ? 0.3 : 0.1);
            } else {
              meilleur = Math.max(meilleur, memeGenre ? 1.5 : 1.0);
            }
          }
        });
        return { score: meilleur };
      },
    },
  ];
}

/**
 * Fusionne le registre par défaut avec les personnalisations utilisateur (activation / poids).
 * @param {Object} reglesConfig
 * @returns {Array<Object>}
 */
export function construireRegistreActif(reglesConfig = {}) {
  return creerRegistreContraintesDefaut().map((regle) => {
    const override = reglesConfig?.[regle.id];
    if (!override) return regle;
    return {
      ...regle,
      active: regle.modifiable === false ? true : (override.active ?? regle.active),
      poids: regle.type === 'souple' ? (override.poids ?? regle.poids) : regle.poids,
    };
  });
}

/**
 * Évalue un créneau candidat contre l'ensemble du registre de contraintes.
 * @param {{ salle: string, jourSemaine: string, horaire: string }} candidat
 * @param {Object} contexte
 * @param {Array<Object>} registre
 * @returns {{ valide: boolean, violationsDures: Array<{ id: string, libelle: string, message: string }>, scoreSouple: number, detailsScore: Array<{ id: string, score: number, contribution: number }> }}
 */
export function evaluerCandidat(candidat, contexte, registre) {
  const violationsDures = [];
  const detailsScore = [];
  let scoreSouple = 0;

  registre.forEach((regle) => {
    if (!regle.active) return;
    if (regle.type === 'dure') {
      const res = regle.evaluer(candidat, contexte);
      if (!res.ok) {
        violationsDures.push({
          id: regle.id,
          libelle: regle.libelle,
          message: res.message,
          forcable: Boolean(regle.forcable),
        });
      }
    } else if (regle.type === 'souple') {
      const res = regle.evaluer(candidat, contexte);
      const brut = res.score || 0;
      const contribution = brut * (regle.poids || 0);
      scoreSouple += contribution;
      detailsScore.push({ id: regle.id, score: brut, contribution });
    }
  });

  return {
    valide: violationsDures.length === 0,
    violationsDures,
    scoreSouple,
    detailsScore,
  };
}

/**
 * ============================================================
 *  AREA-96 — CONFIGURATION CENTRALE DU SITE
 * ============================================================
 *  Modifiez ce fichier pour changer les liens, le statut du site
 *  et les informations générales. Toutes les pages sont
 *  régénérées à partir de ces valeurs (`npm run build`).
 *
 *  L'URL publique du site N'EST PAS écrite ici : elle vient de la
 *  variable d'environnement SITE_URL (voir README.md). Sur Vercel,
 *  l'URL de production est détectée automatiquement si SITE_URL
 *  n'est pas définie.
 * ============================================================
 */
export default {
  name: 'Area-96',
  fullName: 'Area-96 — SCP Roleplay',
  tagline: 'Serveur SCP Roleplay sur Roblox',
  description:
    "Area-96 est un jeu SCP Roleplay sur Roblox : incarnez un agent de sécurité, un scientifique, un Classe-D ou un membre des MTF au sein du Site-96 de la Fondation.",
  locale: 'fr_FR',
  themeColor: '#c8242f', // couleur de la barre latérale des aperçus Discord

  links: {
    // Lien du jeu Roblox (ex. https://www.roblox.com/games/1234567890/Area-96).
    // Laissez vide ('') tant que le jeu n'est pas public : le bouton
    // affichera « Bientôt disponible » au lieu d'un lien cassé.
    roblox: 'https://www.roblox.com/fr/games/104175698279121/Area-96-SCP-Roleplay',
    // Invitation Discord permanente.
    discord: 'https://discord.gg/ahd8JJVqsF',
    // Groupe Roblox (facultatif, laissez vide pour masquer le lien).
    robloxGroup: '',
  },

  // Portail Archives : application séparée (Next.js, connexion Discord
  // obligatoire) qui contient les dossiers classés du Site-96.
  archives: {
    // Adresse du portail. C'est la SEULE valeur à changer lors de la
    // migration de domaine (Vercel → IONOS), par exemple :
    //   'https://archives.area96.fr'  → sous-domaine / autre domaine :
    //                                    ouvert dans un nouvel onglet
    //                                    (target="_blank" rel="noopener noreferrer")
    //   '/archives/'                  → chemin sur le même domaine :
    //                                    ouvert dans le même onglet
    //   ''                            → bouton « Portail bientôt disponible »
    url: 'https://archive-area-96.vercel.app',

    // Niveaux de confidentialité et catégories de documents. Ils doivent
    // rester identiques à ceux du portail Archives (src/lib/permissions.ts
    // et src/lib/categories.ts dans le dépôt archive-site-area-96).
    levels: ['Public', 'Interne', 'Confidentiel', 'Secret', 'Très secret', 'Top secret'],
    categories: ['Département', 'Personnel', 'Entité', "Groupe d'intérêt", 'Événement', 'Hors catégorie'],
  },

  // Bandeau de statut affiché dans le Hero et le pied de page.
  // level : 'ok' (vert), 'warn' (ambre) ou 'alert' (rouge).
  status: {
    level: 'ok',
    site: 'Opérationnel',
    containment: 'Confinement stable',
  },
};

/**
 * Compteurs en direct (fonction Vercel) : GET /api/live
 *   { "players": 12, "discordOnline": 340 }
 *
 * - players       : joueurs actuellement sur le jeu Area-96 (API publique Roblox)
 * - discordOnline : membres connectés sur le Discord (API publique des invitations)
 *
 * Une valeur vaut null si le service ne répond pas : le site masque alors ce
 * compteur au lieu d'afficher un chiffre faux. Aucune clé n'est nécessaire.
 */
import config from '../site.config.js';

const count = (n) => (Number.isInteger(n) && n >= 0 ? n : null);

async function getJson(url) {
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`${new URL(url).hostname} : HTTP ${res.status}`);
  return res.json();
}

async function robloxPlayers() {
  const id = config.live.robloxUniverseId;
  if (!id) return null;
  const body = await getJson(`https://games.roblox.com/v1/games?universeIds=${encodeURIComponent(id)}`);
  return count(body.data?.[0]?.playing);
}

async function discordOnline() {
  const code = config.links.discord.split('/').filter(Boolean).pop();
  if (!code) return null;
  const body = await getJson(`https://discord.com/api/v10/invites/${encodeURIComponent(code)}?with_counts=true`);
  return count(body.approximate_presence_count);
}

export default async function handler(_req, res) {
  const [players, online] = await Promise.all(
    [robloxPlayers(), discordOnline()].map((p) =>
      p.catch((error) => {
        console.warn(`[live] ${error.message}`);
        return null;
      }),
    ),
  );

  // Réponse partagée entre les visiteurs pendant 60 s, pour ne pas appeler
  // Roblox et Discord à chaque visite. Plus court si un service est en panne.
  const ttl = players === null || online === null ? 15 : 60;
  res.setHeader('Cache-Control', `public, max-age=0, s-maxage=${ttl}, stale-while-revalidate=120`);
  // Chiffres publics : permet au site de les lire depuis un autre domaine (IONOS).
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.statusCode = 200;
  res.end(JSON.stringify({ players, discordOnline: online }));
}

// Envoie les rappels (eau, marche) vers le téléphone, selon la configuration copiée depuis l'appli.
import webpush from 'web-push';
const raw = process.env.PUSH_CONFIG;
if (!raw) { console.log('Pas de configuration PUSH_CONFIG : rien à envoyer.'); process.exit(0); }
const c = JSON.parse(raw);
const p = Object.fromEntries(new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  .formatToParts(new Date()).filter(x => x.type !== 'literal').map(x => [x.type, Number(x.value)]));
// Créneau le plus proche (:00 ou :30), pour tolérer les retards de déclenchement.
let tot = p.hour * 60 + p.minute; tot = Math.round(tot / 30) * 30 % 1440;
const h = Math.floor(tot / 60), slot = tot % 60, mins = tot;
const force = process.env.FORCE === '1';
if (!force && (h < (c.debut ?? 8) || h >= (c.fin ?? 21))) { console.log(`Hors plage horaire (${h} h).`); process.exit(0); }
const eau = force || (c.eau === 30) || (c.eau === 60 && slot === 0);
const marche = force || (c.marche > 0 && mins % c.marche === 0);
if (!eau && !marche) { console.log('Pas de rappel à ce créneau.'); process.exit(0); }
const pick = a => a[Math.floor(Math.random() * a.length)];
const E = ['Un verre d’eau ?', 'Pense à boire un peu d’eau.', 'Petite gorgée : ton objectif d’eau t’attend.'];
const M = ['Lève-toi et marche 5 minutes.', 'Petit tour : 5 minutes debout, ça compte.', 'Pause marche : fais quelques pas.'];
const body = eau && marche ? `${pick(M)} Et bois un verre d’eau.` : eau ? pick(E) : pick(M);
webpush.setVapidDetails('https://adrienlompre-byte.github.io/la-forge/', c.pub, c.priv);
try {
  // Même étiquette pour un même créneau : si deux déclencheurs passent, la 2e notification remplace la 1re sans re-sonner.
const day = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(new Date());
await webpush.sendNotification(c.sub, JSON.stringify({ title: 'La Forge', body, tag: force ? 'test' : `rappel-${day}-${mins}`, until: Date.now() + 40 * 60000, debut: force ? 0 : (c.debut ?? 8), fin: force ? 24 : (c.fin ?? 21) }), { TTL: 1500, urgency: 'high' });
  console.log('Rappel envoyé :', body);
} catch (e) {
  console.error('Échec de l’envoi', e.statusCode || '', e.body || e.message);
  if (e.statusCode === 404 || e.statusCode === 410) console.error('L’abonnement a expiré : réactive les notifications dans l’appli et recopie la configuration.');
  process.exit(1);
}

// Envoie les rappels (eau, marche) vers le téléphone, selon la configuration copiée depuis l'appli.
import webpush from 'web-push';
const raw = process.env.PUSH_CONFIG;
if (!raw) { console.log('Pas de configuration PUSH_CONFIG : rien à envoyer.'); process.exit(0); }
const c = JSON.parse(raw);
const p = Object.fromEntries(new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  .formatToParts(new Date()).filter(x => x.type !== 'literal').map(x => [x.type, Number(x.value)]));
const h = p.hour, slot = p.minute < 30 ? 0 : 30, mins = h * 60 + slot;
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
  await webpush.sendNotification(c.sub, JSON.stringify({ title: 'La Forge', body, tag: eau && !marche ? 'eau' : 'marche' }), { TTL: 1500 });
  console.log('Rappel envoyé :', body);
} catch (e) {
  console.error('Échec de l’envoi', e.statusCode || '', e.body || e.message);
  if (e.statusCode === 404 || e.statusCode === 410) console.error('L’abonnement a expiré : réactive les notifications dans l’appli et recopie la configuration.');
  process.exit(1);
}

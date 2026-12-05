// Genera un par de llaves VAPID para las notificaciones push.
// Uso: npm run vapid  -> copia la salida a tu archivo .env.local
const webpush = require('web-push');

const { publicKey, privateKey } = webpush.generateVAPIDKeys();
console.log('# Pega estas líneas en .env.local (y en las variables de entorno de Vercel)');
console.log(`NEXT_PUBLIC_VAPID_PUBLIC_KEY=${publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${privateKey}`);
console.log('VAPID_SUBJECT=mailto:equipo@stockfacil.mx');

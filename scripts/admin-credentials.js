'use strict';
const {randomBytes,scryptSync}=require('node:crypto');
const password=randomBytes(24).toString('base64url'),salt=randomBytes(16).toString('hex');
console.log('Benutzer: admin\nPasswort (sicher aufbewahren, niemals auf GitHub): '+password+'\n\nUmgebungsvariablen für Vercel:\nWESTHOFF_ADMIN_USER=admin\nWESTHOFF_ADMIN_PASSWORD_HASH='+salt+':'+scryptSync(password,salt,64).toString('hex')+'\nWESTHOFF_SESSION_SECRET='+randomBytes(32).toString('hex'));

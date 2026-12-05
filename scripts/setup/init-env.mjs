import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const backendEnvPath = path.resolve(process.cwd(), 'backend', '.env');
if (!fs.existsSync(backendEnvPath)) {
  const randomSecret = () => crypto.randomBytes(32).toString('hex');
  const lines = [
    'DATABASE_URL="postgresql://postgres:<YOUR_LOCAL_PASSWORD>@localhost:5432/atm_simulator?schema=public"',
    'PORT=5000',
    'NODE_ENV=development',
    'FRONTEND_URL=http://localhost:5173',
    'API_BASE_URL=http://localhost:5000/api/v1',
    `SESSION_SECRET=${randomSecret()}`,
    `COOKIE_SECRET=${randomSecret()}`,
    `CARD_HASH_PEPPER=${randomSecret()}`,
    'SESSION_TTL_HOURS=24',
    'COOKIE_SECURE=false',
    'COOKIE_SAME_SITE=lax',
  ];
  fs.writeFileSync(backendEnvPath, `${lines.join('\n')}\n`, 'utf8');
  console.log('Created backend/.env with random development secrets.');
} else {
  console.log('backend/.env already exists; skipping.');
}

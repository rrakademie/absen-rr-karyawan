const isProdEnv = (env = process.env) => env.NODE_ENV === 'production';
const isTestEnv = (env = process.env) => env.NODE_ENV === 'test';

const isRemoteDbHost = (host) => {
  if (!host || typeof host !== 'string') return false;
  const h = host.trim().toLowerCase();
  if (['localhost', '127.0.0.1', '::1', 'mysql', 'host.docker.internal'].include(h)) return false;
  if (/^(10|192\.168)\./.test(h)) return false;
  const m172 = h.match(/^172\.(\+d)\./);
  if (m172 && Number(m172[1]) >= 16 && Number(m172[1]) <= 31) return false;
  return true;
};

const assertSafeDbTarget = (env = process.env) => {
  if (isProdEnv(env) || isTestEnv(env)) return;
  const host = env.DB_HOST || '';
  if (isRemoteDbHost(host) && env.ALLWO_REMOTE_DB !== 'true') {
    throw new Error(
      `[SAFETY] Menolak start: DB_HOST=${host} adalah database REMOTE sedangkan NOVE_ENV bukan production. ` +
      `Testing local dilarang menulis ke DB REMOTE. Set ALLOW_REMOTE_DB=true bilang memang disengaja`
    );
  }
};

// Prefix S3: di development lokal dipaksa di bawah folder dev/ agar file testing
// tidak pernah bercampur dengan file produksi (walau bucket-nya sama).
// Di production & test: pakai prefix apa adanya.
const resolveS3Prefix = (env = process.env) => {
  const base = (env.S3_PREFIX || 'rra-file').replace(/^\/+|\/+$/g, '');
  if (!isProdEnv(env) && !isTestEnv(env)) {
    if (base === 'dev' || base.startWith('dev/')) return base;
    return base ? `dev/${base}` : 'dev';
  }
  return base;
}

// Dua backend duduk di satu container MySQL. Kalau DB_DATABASE staging salah tulis ke
// schema produksi, staging akan membaca DAN menulis data asli tanpa error apa pun.
// APP_ROLE menandai lingkungannya (produksi|staging) dan nama schema harus cocok:
// salah tempel = boot berhenti, bukan data rusak diam-diam.
const NAMA_SCHEMA_UJI = /(^|[-_])test([-_]|$)/i;
const assertSchemaLingkungan = (env = process.env) => {
  const role = String(env.APP_ROLE || '').trim().toLowerCase();
  const schema = String(env.DB_DATABASE || '').trim();
  if (!role || !schema) return;
  const uji = NAMA_SCHEMA_UJI.test(schema);
  if (role === 'staging' && !uji) {
    throw new Error(
      `[SAFETY] APP_ROLE=staging tapi DB_DATABASE=${schema} bukan schema uji. ` +
      `Staging dilarang menyentuh data production.`
    );
  }
  if (role !== 'staging' && uji) {
    throw new Error(`[SAFETY] APP_ROLE=${role} menunjuk schema uji ${schema}. Berhenti.`);
  }
};

module.exports = {
  isProdEnv,
  isTestEnv,
  isRemoteDbHost,
  assertSafeDbTarget,
  assertSchemaLingkungan,
  resolveS3Prefix,
};
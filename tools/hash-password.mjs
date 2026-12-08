// Makes the value for the ADMIN_PASSWORD_HASH secret from a password.
//   npm run admin:hash          (asks for the password; nothing is shown or saved)
// Output: pbkdf2$<iterations>$<salt>$<hash>  (base64url). Only this goes to
// Cloudflare; the password itself is never stored anywhere.
import { pbkdf2Sync, randomBytes } from 'node:crypto';
import { createInterface } from 'node:readline';

const ITERATIONS = 100_000; // Cloudflare's runtime allows at most 100,000 for PBKDF2.

function hash(password) {
  const salt = randomBytes(16);
  const key = pbkdf2Sync(password, salt, ITERATIONS, 32, 'sha256');
  return `pbkdf2$${ITERATIONS}$${salt.toString('base64url')}$${key.toString('base64url')}`;
}

const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
// Hide what's typed.
rl._writeToOutput = (s) => {
  if (s.includes('Password')) rl.output.write(s);
};
rl.question('Password: ', (pw) => {
  rl.close();
  process.stdout.write('\n');
  if (pw.length < 8) {
    console.error('Use at least 8 characters.');
    process.exit(1);
  }
  console.log(hash(pw));
});

import { randomBytes, scryptSync } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

const terminal = createInterface({ input: stdin, output: stdout });
try {
  const password = await terminal.question('Enter a strong owner password (minimum 14 characters): ');
  if (password.length < 14 || password.length > 256) {
    throw new Error('Password must be between 14 and 256 characters.');
  }
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  console.log('\nCopy this value into Netlify as OWNER_PASSWORD_HASH:\n' + salt + ':' + hash);
} finally {
  terminal.close();
}

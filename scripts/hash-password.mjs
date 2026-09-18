// Usage: npm run hash-password  → prompts for a password, prints ADMIN_PASSWORD_HASH.
import { randomBytes, scryptSync } from "node:crypto";
import { createInterface } from "node:readline/promises";

const rl = createInterface({ input: process.stdin, output: process.stderr });
const password = await rl.question("Nowe hasło: ");
rl.close();
if (password.length < 12) {
  console.error("Hasło musi mieć min. 12 znaków.");
  process.exit(1);
}
const salt = randomBytes(16);
const hash = scryptSync(password, salt, 64);
console.log(`ADMIN_PASSWORD_HASH=scrypt:${salt.toString("base64url")}:${hash.toString("base64url")}`);

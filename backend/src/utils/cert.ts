import { readFileSync } from "node:fs";
import path from "node:path";

const isProduction = process.env.NODE_ENV === "production";

const privateKeyPath = isProduction
  ? "/etc/secrets/private-key.pem"
  : path.resolve("cert/private-key.pem");

const publicKeyPath = isProduction
  ? "/etc/secrets/public-key.pub"
  : path.resolve("cert/public-key.pub");

export const PRIVATE_KEY = readFileSync(privateKeyPath);
export const PUBLIC_KEY = readFileSync(publicKeyPath);
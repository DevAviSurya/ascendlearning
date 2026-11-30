#!/usr/bin/env node
// Generates the SHA-256 hash to put in PUBLIC_CERT_GEN_PASSPHRASE_HASH
// (see .env.example). Run this yourself so the plaintext passphrase never
// has to be typed anywhere but your own terminal.
//
// Usage: node scripts/hash-passphrase.mjs "your passphrase"
import { createHash } from 'node:crypto';

const passphrase = process.argv.slice(2).join(' ');

if (!passphrase) {
  console.error('Usage: node scripts/hash-passphrase.mjs "your passphrase"');
  process.exit(1);
}

console.log(createHash('sha256').update(passphrase, 'utf8').digest('hex'));

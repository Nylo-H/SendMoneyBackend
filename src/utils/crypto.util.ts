// src/utils/crypto.util.ts
import * as crypto from 'crypto';

const ALGO = 'aes-256-gcm';
const IV_LENGTH = 16;

// Vérification de la variable d'environnement
if (!process.env.WALLET_SECRET) {
  throw new Error('❌ WALLET_SECRET environment variable is missing');
}

// Génération clé 32 octets
const KEY = crypto.scryptSync(process.env.WALLET_SECRET, 'wallet_salt', 32);

interface EncryptedBigIntPayload {
  v: number; // version
  data: string; // données chiffrées en hex
  iv: string; // vecteur initialisation
  tag: string; // auth tag
}

/**
 * Chiffre un BigInt
 */
export function encryptBigInt(value: bigint): string {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGO, KEY, iv);

  // encode BigInt en hex
  let hexStr = value.toString(16) || '0';
  if (hexStr.length % 2 !== 0) hexStr = '0' + hexStr; // longueur paire
  const buf = Buffer.from(hexStr, 'hex');

  const encrypted = Buffer.concat([cipher.update(buf), cipher.final()]);
  const tag = cipher.getAuthTag();

  return JSON.stringify({
    v: 1,
    data: encrypted.toString('hex'),
    iv: iv.toString('hex'),
    tag: tag.toString('hex'),
  });
}

/**
 * Déchiffre un BigInt
 */
export function decryptBigInt(payload?: string): bigint {
  if (!payload || payload.trim() === '') {
    throw new Error('❌ decryptBigInt: payload vide ou absent');
  }

  let parsed: EncryptedBigIntPayload;
  try {
    parsed = JSON.parse(payload);
  } catch {
    throw new Error('❌ decryptBigInt: payload JSON invalide');
  }

  const { data, iv, tag } = parsed;

  if (!data || !iv || !tag) {
    throw new Error('❌ decryptBigInt: payload incomplet');
  }

  try {
    const decipher = crypto.createDecipheriv(ALGO, KEY, Buffer.from(iv, 'hex'));
    decipher.setAuthTag(Buffer.from(tag, 'hex'));

    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(data, 'hex')),
      decipher.final(),
    ]);

    const hexStr = decrypted.toString('hex') || '0';
    return BigInt('0x' + hexStr);
  } catch (err) {
    throw new Error('❌ decryptBigInt: échec du déchiffrement');
  }
}

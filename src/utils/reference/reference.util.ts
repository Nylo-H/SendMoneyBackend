/**
 * Génère une référence unique et traçable
 * @param baseRef - identifiant de base (ex: userId, providerId, etc.)
 * @param suffix - suffixe métier (ex: IN, OUT, TRANSFER)
 */
export function generateReference(baseRef: string, suffix: string): string {
  const now = new Date();

  // Format YYYYMMDD_HHmmss
  const formatted =
    now.getFullYear().toString() +
    String(now.getMonth() + 1).padStart(2, '0') +
    String(now.getDate()).padStart(2, '0') +
    '_' +
    String(now.getHours()).padStart(2, '0') +
    String(now.getMinutes()).padStart(2, '0') +
    String(now.getSeconds()).padStart(2, '0');

  return `${baseRef}_${suffix}_${formatted}`;
}

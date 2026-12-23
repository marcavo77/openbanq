
export const generateCardNumber = (): string => {
  const parts = [];
  for (let i = 0; i < 4; i++) {
    parts.push(Math.floor(1000 + Math.random() * 9000).toString());
  }
  return parts.join(' ');
};

export const generateExpiry = (): string => {
  const now = new Date();
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  const year = (now.getFullYear() + 5).toString().slice(-2);
  return `${month}/${year}`;
};

export const generateCVC = (): string => {
  return Math.floor(100 + Math.random() * 899).toString();
};

export const generateSecurityCode = (): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `SEC-${result}`;
};

/**
 * Generates a valid ISO 13616 (MOD-97) and French RIB-compliant IBAN,
 * formatted in groups of 4 characters (e.g. "FR76 3000 6000 0112 3456 7890 123").
 */
export const generateIBAN = (_countryCode: string = 'FR'): string => {
  const bankCode = '30006';
  const branchCode = '00001';
  // Generate an 11-digit account number
  let accountNum = '';
  for (let i = 0; i < 11; i++) {
    accountNum += Math.floor(Math.random() * 10).toString();
  }
  // Avoid leading all-zeros
  if (accountNum === '00000000000') {
    accountNum = '10482930175';
  }
  // French RIB key: 97 - ((89 * bank + 15 * branch + 3 * account) % 97)
  const ribKeyNum =
    97n -
    ((89n * BigInt(bankCode) + 15n * BigInt(branchCode) + 3n * BigInt(accountNum)) % 97n);
  const ribKey = ribKeyNum.toString().padStart(2, '0');
  const bban = `${bankCode}${branchCode}${accountNum}${ribKey}`;
  // ISO 13616 check digits for 'FR' (F=15, R=27 -> "152700")
  const checkNum = 98n - (BigInt(`${bban}152700`) % 97n);
  const checkDigits = checkNum.toString().padStart(2, '0');
  const raw = `FR${checkDigits}${bban}`;
  return raw.replace(/(.{4})/g, '$1 ').trim();
};

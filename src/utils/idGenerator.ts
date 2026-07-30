/**
 * Génère le prochain identifiant membre au format lettre(s) + 4 chiffres.
 * Ex : A0001 → A0002 … A9999 → B0001 … Z9999 → AA0001
 */
export function generateNextId(lastId: string): string {
  if (!lastId) return 'A0001';

  const prefix = lastId.match(/[A-Z]+/)?.[0] || 'A';
  const number = parseInt(lastId.match(/\d+/)?.[0] || '0', 10);

  if (number >= 9999) {
    const nextPrefix =
      prefix === 'Z'
        ? 'AA'
        : prefix.length > 1
        ? incrementLetters(prefix)
        : String.fromCharCode(prefix.charCodeAt(0) + 1);
    return `${nextPrefix}0001`;
  }

  return `${prefix}${(number + 1).toString().padStart(4, '0')}`;
}

function incrementLetters(str: string): string {
  const chars = str.split('');
  let i = chars.length - 1;
  while (i >= 0) {
    if (chars[i] === 'Z') {
      chars[i] = 'A';
      i--;
    } else {
      chars[i] = String.fromCharCode(chars[i].charCodeAt(0) + 1);
      return chars.join('');
    }
  }
  return 'A'.repeat(chars.length + 1);
}

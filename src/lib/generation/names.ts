/** Clé de comparaison d'un intitulé de module : sans accents, sans ponctuation. */
export function moduleKey(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Deux intitulés désignent la même fonction lorsqu'ils partagent au moins 60 %
 * de leurs mots significatifs. « Alerte précoce d'insuffisance rénale aiguë » et
 * « Alerte précoce de l'insuffisance rénale aiguë » sont donc un doublon.
 */
export function similarName(a: string, b: string): boolean {
  const left = moduleKey(a);
  const right = moduleKey(b);
  if (left === right) return true;
  const leftWords = new Set(left.split(" ").filter(Boolean));
  const rightWords = new Set(right.split(" ").filter(Boolean));
  if (leftWords.size === 0 || rightWords.size === 0) return false;
  let common = 0;
  for (const word of leftWords) if (rightWords.has(word)) common += 1;
  return common / Math.max(leftWords.size, rightWords.size) >= 0.6;
}

/** Paires de modules qui désignent la même fonction. */
export function findDuplicates(names: string[]): Array<[string, string]> {
  const pairs: Array<[string, string]> = [];
  for (let i = 0; i < names.length; i += 1) {
    for (let j = i + 1; j < names.length; j += 1) {
      if (similarName(names[i], names[j])) pairs.push([names[i], names[j]]);
    }
  }
  return pairs;
}

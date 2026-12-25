// Invented people must not be real ones: every name of the list against everything the film says and shows.
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const plain = (s) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ');

/** real: one name on each line, first and last. A first name alone is nobody. */
export function realNames(text, real) {
  const hay = ` ${plain(text)} `;
  return [...new Set(real.split('\n').map((l) => l.trim()).filter((l) => plain(l).trim().includes(' ')))].filter((l) => hay.includes(` ${plain(l).trim()} `));
}

export function namesOf(project, listPath) {
  const texts = ['script.md', 'scenes.mjs', 'film.json'].map((f) => readFileSync(project.at(f), 'utf8'));
  const dir = project.at('recordings');
  if (existsSync(dir)) for (const flow of readdirSync(dir)) if (existsSync(`${dir}/${flow}/words.txt`)) texts.push(readFileSync(`${dir}/${flow}/words.txt`, 'utf8'));
  return realNames(texts.join('\n'), readFileSync(listPath, 'utf8'));
}

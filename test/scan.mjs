// npm run scan: nothing private in any version of any file, nor in the history's names and messages.
// LANTERN_PRIVATE_WORDS=<file outside the repository>, one word on each line, adds your own.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1e9 });
const PATTERNS = {
  'an email address': String.raw`[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}`,
  'a home folder': String.raw`/(home|Users)/[a-z][a-z0-9_-]+`,
  'a key': String.raw`(sk-|pk_live|ghp_|gho_|github_pat_|xox[abp]-|AKIA|hf_)[A-Za-z0-9_-]{16,}|BEGIN [A-Z ]*PRIVATE KEY`,
  'a password': String.raw`(password|passwd|secret|token)["']? *[:=] *["'][^"']{6,}`,
  'an address in a private net': String.raw`\b(100\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])|192\.168|10\.[0-9]+)\.[0-9]+\.[0-9]+\b|[a-z0-9-]+\.ts\.net`,
};
const ALLOWED = /noreply@anthropic\.com|@users\.noreply\.github\.com|hello@example\.com|"resolved": |"integrity": |docrepair-fonts|\.playwright|@fontsource/;

const revisions = git('rev-list', '--all').trim().split('\n');
const problems = new Set();
const search = (what, args) => {
  const r = spawnSync('git', ['grep', '-I', '-n', ...args, ...revisions, '--', ':!test/scan.mjs'], { encoding: 'utf8', maxBuffer: 1e9 });
  for (const line of r.stdout.split('\n').filter(Boolean)) if (!ALLOWED.test(line)) problems.add(`${what}: ${line.slice(line.indexOf(':') + 1, 220)}`);
};
for (const [what, re] of Object.entries(PATTERNS)) search(what, ['-P', re]);

const own = process.env.LANTERN_PRIVATE_WORDS;
if (own && !existsSync(own)) throw new Error(`no such file: ${own}`);
const words = own ? readFileSync(own, 'utf8').split('\n').map((w) => w.trim()).filter(Boolean) : [];
const names = git('log', '--all', '--name-only', '--format=%an <%ae>%n%cn <%ce>%n%B');
for (const word of words) {
  search('a private word', ['-i', '-F', '-e', word]);
  if (names.toLowerCase().includes(word.toLowerCase())) problems.add(`a private word in the history's names or messages: ${word}`);
}
for (const [mail] of names.matchAll(/[\w.+-]+@[\w.-]+/g)) if (!/^noreply@anthropic\.com$|@users\.noreply\.github\.com$/.test(mail)) problems.add(`the history shows ${mail}`);
for (const file of git('ls-files').split('\n')) if (/\.(mp3|wav|m4a|ogg|flac|onnx|pt|safetensors|bin|env)$/i.test(file)) problems.add(`a sound, model or settings file: ${file}`);

problems.forEach((p) => console.error(`  x ${p}`));
console.log(problems.size ? `${problems.size} found` : `nothing private in ${revisions.length} versions${own ? `, ${words.length} own words among what was looked for` : ''}`);
process.exitCode = problems.size ? 1 : 0;

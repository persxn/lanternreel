// Pictures by HyperFrames, one file for each chapter; a chapter that did not change is not drawn again.
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { TOOLKIT, fail } from './project.mjs';
import { browserPath } from './browser.mjs';

export const seconds = (file) => Number(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' }).trim().split(/[\n,]/)[0]);

export function render(project, n, quality) {
  const dir = project.at('build', n), page = readFileSync(join(dir, 'index.html'), 'utf8');
  const hash = createHash('sha1').update(quality + page);
  for (const file of new Set(page.match(/(pictures|recordings|fonts)\/[\w./-]+\.\w+/g) ?? [])) if (existsSync(join(dir, file))) hash.update(readFileSync(join(dir, file)));
  const key = hash.digest('hex'), out = project.at('out', 'chapters', `${n}.mp4`), note = `${out}.key`;
  mkdirSync(project.at('out', 'chapters'), { recursive: true });
  if (existsSync(out) && existsSync(note) && readFileSync(note, 'utf8') === key) return { n, same: true };
  const fresh = out.replace('.mp4', '.new.mp4'), start = Date.now();
  const command = [...(process.env.LANTERN_WRAP?.split(' ') ?? []), process.execPath, join(TOOLKIT, 'node_modules', 'hyperframes', 'bin', 'hyperframes.mjs'), 'render', dir, '-q', quality, '--quiet', '-o', fresh];
  const run = spawnSync(command[0], command.slice(1), { encoding: 'utf8', env: { HYPERFRAMES_BROWSER_PATH: browserPath(), HYPERFRAMES_NO_TELEMETRY: '1', DO_NOT_TRACK: '1', ...process.env } });
  if (run.status !== 0 || !existsSync(fresh)) fail(`chapter ${n} was not drawn:\n${`${run.stdout}${run.stderr}`.trim().split('\n').slice(-12).join('\n')}`);
  renameSync(fresh, out);
  writeFileSync(note, key);
  return { n, film: seconds(out), took: (Date.now() - start) / 1000 };
}

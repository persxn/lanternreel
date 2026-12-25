// What runs on its own. No output means no tokens: outside a film, and in a film where nothing is wrong.
import { mkdirSync, readFileSync, writeFileSync, writeSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { filmAt, finishedCuts, isOurs, staleFilm, whereItStands } from '../lib/state.mjs';

const MOST = 5;
const tell = (hookEventName, additionalContext) => writeSync(1, JSON.stringify({ hookSpecificOutput: { hookEventName, additionalContext } }));

const events = {
  start({ cwd }) {
    const film = filmAt(cwd);
    if (film) tell('SessionStart', whereItStands(cwd, film));
  },

  /** The rules that need no browser. scenes.mjs is code: it runs only in a film lantern has worked in on this computer. */
  async edited({ tool_input: { file_path: file = '' } = {} }) {
    if (!['script.md', 'scenes.mjs'].includes(basename(file))) return;
    const dir = dirname(file);
    if (!filmAt(dir)) return;
    const { loadProject, parseScript } = await import('../lib/project.mjs');
    let problems;
    if (isOurs(dir)) {
      const { quickCheck } = await import('../lib/build.mjs');
      const write = process.stdout.write;
      process.stdout.write = () => true; // what the rows print is not for Claude
      try { problems = quickCheck(await loadProject(dir)); } catch (e) { problems = [e.plain ? e.message : `scenes.mjs does not load: ${e.message.split('\n')[0]}`]; } finally { process.stdout.write = write; }
    } else {
      const { NO_ROW, checkScript } = await import('../lib/rules.mjs');
      problems = checkScript(parseScript(readFileSync(join(dir, 'script.md'), 'utf8')), {}).filter((p) => !p.endsWith(NO_ROW));
    }
    if (!problems.length) return;
    const shown = problems.length > MOST ? [...problems.slice(0, MOST - 1), `and ${problems.length - MOST + 1} more: lantern build --draft lists them`] : problems;
    tell('PostToolUse', shown.map((p) => p.slice(0, 220)).join('\n'));
  },

  /** Only when Claude's last words name a finished film that is behind its own words and rows. Once for each state, never twice in a row. */
  stop({ cwd, session_id: session, stop_hook_active: again, last_assistant_message: words = '' }) {
    if (again || !/\.mp4\b/.test(words)) return;
    const film = filmAt(cwd);
    if (!film) return;
    const cuts = finishedCuts(cwd, film), named = cuts.filter((cut) => words.includes(`${cut}.mp4`));
    const cut = named.find((c) => staleFilm(cwd, film, c));
    if (!cut) return;
    const why = `out/${cut}/${cut}.mp4 is behind: ${staleFilm(cwd, film, cut)}. "lantern make ${cut}" brings it up to date.`;
    const note = join(process.env.CLAUDE_PLUGIN_DATA ?? tmpdir(), 'lantern-told.txt'), key = `${session} ${cwd} ${why}`;
    try { if (readFileSync(note, 'utf8') === key) return; } catch { /* nothing said yet */ }
    mkdirSync(dirname(note), { recursive: true });
    writeFileSync(note, key); // if this cannot be written, nothing is said: better silent than twice
    tell('Stop', why);
  },
};

// A fault of ours must never stand in somebody's way: it goes to Claude Code's debug log.
try {
  if (process.env.LANTERN_HOOKS !== 'off') await events[process.argv[2]](JSON.parse(readFileSync(0, 'utf8')));
} catch (e) { console.error(`lanternreel hook: ${e.message}`); }
process.exit(0);

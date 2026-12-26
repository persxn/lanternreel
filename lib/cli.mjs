// lantern <command>: plain lines out, 0 when all is well, 1 when something must be put right.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { TOOLKIT, fail, loadProject, pickChapters, readJson } from './project.mjs';
import { noteCheck, remember } from './state.mjs';

const HELP = `lantern: a film about a product, from words and rows

  setup                      once: packages, browser, ffmpeg check
  init <folder> [--blank]    a new film: a copy of the example, or almost empty
  make [cut]                 capture what is missing, voice, build, check, render, join
  prompts                    pictures.mjs -> build/prompts.html, with copy buttons
  cut <sheet> --as who:pose,pose   one green sheet -> separate pictures (things:loaf,cup for things; --sits)
  capture <flow.mjs>         plays the product, keeps stills and clicks.json
  voice                      speaks what changed; "voice takes" speaks the name in several spellings
  build [chapter ...]        rows -> pages, all checks; --draft goes on in spite of them
  look <chapter> [scene]     a contact sheet of twelve small pictures
  render [chapter ...]       pages -> video; --draft for a quick sketch
  join [cut]                 chapters -> film with sound and subtitles, measured
  verify <film.mp4>          black, frozen, loud: any video
  phone <film.mp4>           a copy under 28 MB
  names <list.txt>           stops when a person of the film is on a list of real ones
  names <list.txt> --people <invented.txt>   no part of an invented name may be a real one's: before the test data is used`;

const say = (line) => console.log(line);
const list = (problems) => { problems.forEach((p) => console.error(`  x ${p}`)); return problems.length; };
const loaded = () => existsSync(join(TOOLKIT, 'node_modules', 'playwright')) || fail('the toolkit has no packages yet. Run: lantern setup');

const commands = {
  async setup() {
    const run = (cmd, args) => { if (spawnSync(cmd, args, { cwd: TOOLKIT, stdio: 'inherit', shell: process.platform === 'win32' }).status !== 0) fail(`${cmd} ${args.join(' ')} did not work`); };
    if (Number(process.versions.node.split('.')[0]) < 22) fail(`Node 22 or newer is needed, this is ${process.versions.node}`);
    for (const tool of ['ffmpeg', 'ffprobe']) if (spawnSync(tool, ['-version']).status !== 0) fail(`${tool} is missing. Install ffmpeg with your package manager`);
    run('npm', ['ci', '--no-audit', '--no-fund']);
    run(process.execPath, [join('node_modules', 'playwright', 'cli.js'), 'install', 'chromium']);
    say('ready. Next: lantern init my-film');
  },

  async init([dir], { blank }) {
    if (!dir) fail('lantern init <folder>');
    const to = resolve(dir);
    // pictures or notes may be there before the film; a film is never written over
    for (const name of ['film.json', 'script.md', 'scenes.mjs']) if (existsSync(join(to, name))) fail(`${to} already holds a film (${name})`);
    mkdirSync(to, { recursive: true });
    const from = join(TOOLKIT, 'examples', 'ovenlist'), leave = new Set(['build', 'out', 'voice', ...(blank ? ['site', 'flows', 'recordings', 'pictures', 'figures.json', 'pictures.mjs', 'script.md', 'scenes.mjs'] : [])]);
    for (const name of readdirSync(from)) if (!leave.has(name)) cpSync(join(from, name), join(to, name), { recursive: true, force: false });
    if (blank) {
      const film = readJson(join(from, 'film.json'));
      writeFileSync(join(to, 'film.json'), `${JSON.stringify({ ...film, name: basename(to), cuts: { film: ['1'] } }, null, 2)}\n`);
      writeFileSync(join(to, 'script.md'), '# The film\n\nOne line: \n\n## 1 First chapter\n\n### 1.1 First scene · DRAWN\n> Somebody has a trouble.\n- Moves: "trouble": what moves, and why\n');
      writeFileSync(join(to, 'scenes.mjs'), "export const rooms = {};\n\nexport default {\n  1.1: { world: 'before', layers: [{ c: 'words', box: [120, 380, 1680], lines: [{ t: 'Somebody', at: 'somebody' }] }] },\n};\n");
    }
    remember(to);
    say(`${to}\n  film.json   settings: voice, music, colours, fonts, cuts\n  script.md   the words, scene by scene\n  scenes.mjs  what is seen while they are said`);
  },

  async prompts() {
    const project = await loadProject();
    const { promptPage } = await import('./prompts.mjs');
    say(await promptPage(project));
  },

  async cut([sheet], { as, sits }) {
    loaded();
    if (!sheet || !as) fail('lantern cut <sheet.png> --as who:pose,pose  or  --as things:name,name');
    const { cutSheet } = await import('./cut.mjs');
    say(await cutSheet(await loadProject(), sheet, as, { sits }));
  },

  async capture([file]) {
    loaded();
    if (!file) fail('lantern capture <flow.mjs>');
    const { capture } = await import('./capture.mjs');
    const { name, steps, problems } = await capture(await loadProject(), file);
    say(`recordings/${name}: ${steps} pictures`);
    return list(problems);
  },

  async voice([what], { again }) {
    const { speak, takes } = await import('./voice.mjs');
    const project = await loadProject();
    return what === 'takes' ? say(takes(project)) : list(speak(project, { say, again }));
  },

  async build(names, { draft }) {
    loaded();
    const { build } = await import('./build.mjs');
    const project = await loadProject(), chapters = pickChapters(project.chapters, names);
    const { built, problems } = build(project, chapters);
    built.forEach((b) => say(`chapter ${b.n}: ${b.dur.toFixed(1)} s, ${b.scenes} scenes`));
    const { check } = await import('./check.mjs');
    const all = [...problems, ...(await check(project, chapters.map((c) => c.n)))];
    noteCheck(project.dir, chapters.map((c) => c.n), !all.length);
    remember(project.dir);
    say(all.length ? `${all.length} to put right` : 'all checks passed');
    return list(all) && !draft;
  },

  async look([n, scene]) {
    loaded();
    const { look } = await import('./look.mjs');
    say(await look(await loadProject(), n ?? fail('lantern look <chapter> [scene]'), { scene }));
  },

  async render(names, { draft }) {
    loaded();
    const { render } = await import('./render.mjs');
    const project = await loadProject();
    for (const c of pickChapters(project.chapters, names)) {
      const r = render(project, c.n, draft ? 'draft' : 'high');
      say(r.same ? `chapter ${r.n}: unchanged` : `chapter ${r.n}: ${r.film.toFixed(1)} s of film in ${r.took.toFixed(0)} s`);
    }
  },

  async join([name]) {
    const { join: joinFilm } = await import('./join.mjs');
    const project = await loadProject();
    const { film, dur, problems } = joinFilm(project, name ?? Object.keys(project.film.cuts)[0]);
    say(`${film}\n${dur.toFixed(1)} s, ${problems.length ? 'with faults' : 'sound, length, subtitles and stillness checked'}`);
    return list(problems);
  },

  async verify([file]) {
    const { verify } = await import('./join.mjs');
    return list(verify({ film: { voice: {} } }, file ?? fail('lantern verify <film.mp4>'))) || say('nothing black, frozen or too loud');
  },

  async phone([file]) {
    const { phone } = await import('./join.mjs');
    say(phone(file ?? fail('lantern phone <film.mp4>')));
  },

  async names([path], { people }) {
    const { namesOf, sharedParts } = await import('./names.mjs');
    if (people) {
      const read = (file) => readFileSync(file ?? fail('lantern names <real.txt> --people <invented.txt>, one name on each line'), 'utf8');
      return list(sharedParts(read(people), read(path)).map((n) => `${n}: a part of this name is a real person's too`)) || say('no invented name shares a part with a real one');
    }
    const hits = namesOf(await loadProject(), path ?? fail('lantern names <list.txt>, one real name on each line'));
    return list(hits.map((n) => `${n} is a real person`)) || say('no name of the film is on the list');
  },

  async make([name], options) {
    const project = await loadProject(), cut = name ?? Object.keys(project.film.cuts)[0];
    const chapters = project.film.cuts[cut] ?? fail(`film.json has no cut "${cut}"`);
    const flows = existsSync(project.at('flows')) ? readdirSync(project.at('flows')) : [];
    for (const f of flows) if (!existsSync(project.at('recordings', f.replace(/\.m?js$/, ''), 'clicks.json')) && await commands.capture([project.at('flows', f)])) return 1;
    for (const step of [() => project.film.voice.engine !== 'quiet' && commands.voice([], {}), () => commands.build(chapters, options), () => commands.render(chapters, options), () => commands.join([cut])]) {
      if (await step()) return 1;
    }
  },
};

export async function main(argv) {
  const [name, ...rest] = argv, args = [], options = {};
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === '--as' || rest[i] === '--people') options[rest[i].slice(2)] = rest[++i];
    else if (rest[i].startsWith('--')) options[rest[i].slice(2)] = true;
    else args.push(rest[i]);
  }
  if (!commands[name]) { say(HELP); process.exitCode = name && name !== 'help' && name !== '--help' ? 1 : 0; return; }
  try {
    if (await commands[name](args, options)) process.exitCode = 1;
  } catch (e) {
    if (!e.plain) throw e;
    console.error(`x ${e.message}`);
    process.exitCode = 1;
  }
}

// pictures.mjs -> a page with one copy button for each picture. The rules that made pictures usable stand in every prompt.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { fail } from './project.mjs';

const GREEN = 'BACKGROUND: one completely flat pure green #00FF00, and green nowhere else. Every piece stands alone with wide empty green around it. Nothing touches, overlaps or is cut off by the edge. Keep the lower right corner empty.';
const NEVER = 'NEVER: text, letters, numbers, logos, watermarks, arrows, shadows.';
const FORMAT = '16:9, the highest resolution you can make.';
const WHOLE = 'HOW TO DRAW: separate drawings of the same person side by side, all in the same size, wide empty space between them. Each is ONE complete drawing: head, neck, shoulders, arms and hands belong together naturally, no loose parts and no visible joints. Natural slim shoulders. Small simple hands with five fingers. Same face, hair, clothes and line in all of them.';
const STANDS = 'Whole figures from head to shoes, nothing cut off.';
const SITS = 'Each time the person sits at a table that is NOT drawn. Cut the drawing off in one straight horizontal line at the height of the table.';
const list = (parts) => Object.values(parts).map((what, i) => `${i + 1}) ${what}`).join('\n');

const KINDS = {
  style: (p) => [`STYLE PICTURE for a film. ${p.what}`],
  poses: (p) => [`POSES. The person: ${p.person}`, WHOLE, p.sits ? SITS : STANDS, `The poses:\n${list(p.parts)}`, GREEN],
  things: (p) => [`OBJECTS. Separate objects in an even grid, seen from the front, all about the same size:\n${list(p.parts)}`, GREEN],
  room: (p) => [`ROOM, empty, without people. ${p.what}`, 'Seen straight from the front, eye level, a wide free floor in the lower third where somebody can stand. Furniture that a person will sit or stand behind is NOT drawn: it comes as an object of its own.', 'Keep the lower right corner plain: it will lie outside the frame.'],
};

export function promptOf(p, style) {
  const say = KINDS[p.kind] ?? fail(`pictures.mjs: "${p.id}" has the kind "${p.kind}" (${Object.keys(KINDS).join(', ')})`);
  if (p.kind === 'poses' && Object.keys(p.parts ?? {}).length > 3) fail(`pictures.mjs: "${p.id}" asks for more than three poses on one sheet: hands and faces get worse. Make two sheets`);
  return [...say(p), `STYLE: ${style}`, NEVER, FORMAT].join('\n\n');
}
const cutLine = (p) => (p.parts ? `lantern cut pictures/in/${p.id}.png --as ${p.kind === 'poses' ? p.who : 'things'}:${Object.keys(p.parts).join(',')}${p.sits ? ' --sits' : ''}` : '');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export async function promptPage(project) {
  if (!existsSync(project.at('pictures.mjs'))) fail('no pictures.mjs: it lists the pictures the film needs');
  const { style, default: pictures } = await import(pathToFileURL(project.at('pictures.mjs')).href);
  const { before, after } = project.film.look.worlds, { name } = project.film;
  const cards = pictures.map((p) => `<article id="${esc(p.id)}"><label><input type="checkbox"> <b>${esc(p.title)}</b></label><p>${esc(p.why)}</p>${p.attach ? `<p><strong>Attach first:</strong> ${esc(p.attach)}</p>` : ''}<pre tabindex="0">${esc(promptOf(p, style))}</pre><div><button>Copy the prompt</button><span>Send it back as <code>${esc(p.id)}.png</code></span></div></article>`).join('\n');
  mkdirSync(project.at('build'), { recursive: true });
  writeFileSync(project.at('build', 'prompts.html'), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(name)} Pictures</title>
<style>
:root{--ground:${before.ground};--ink:${before.ink};--paper:${after.paper};--on:${after['on-paper']};--accent:${after.accent};--on-accent:${after['on-accent']}}
*{box-sizing:border-box}body{margin:0;background:var(--ground);color:var(--ink);font:400 17px/1.5 system-ui,sans-serif}
main{max-width:720px;margin:0 auto;padding:28px 16px 64px;display:grid;gap:20px}h1{font-size:2rem;line-height:1.1;margin:0}ol{margin:0;padding-left:1.3em}p{margin:0}
article{background:var(--paper);color:var(--on);border-radius:14px;padding:18px;display:grid;gap:12px;min-width:0}article.done{opacity:.55}
label{display:flex;gap:10px;align-items:center;min-height:44px;font-size:1.15rem}input{width:24px;height:24px;accent-color:var(--accent)}
pre{margin:0;max-height:11em;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;font:400 .85rem/1.5 ui-monospace,monospace;padding:12px;border:1px solid currentColor;border-radius:8px}
article div{display:flex;flex-wrap:wrap;gap:12px;align-items:center}button{font:600 1rem system-ui,sans-serif;min-height:48px;padding:0 20px;border:0;border-radius:10px;background:var(--accent);color:var(--on-accent);cursor:pointer}
button:focus-visible,input:focus-visible,pre:focus-visible{outline:3px solid var(--on);outline-offset:2px}
</style></head><body><main><h1>Pictures for ${esc(name)}</h1>
<ol><li>Copy a prompt, paste it into Gemini or another picture maker, attach what the card names.</li><li>Look at hands, faces and the edges before you keep it. If it is wrong, say only what is wrong, and ask again.</li><li>Download it in full size.</li></ol>
<p id="count" aria-live="polite"></p>
${cards}</main><script>
const key='pictures',read=()=>{try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}},done=read(),all=[...document.querySelectorAll('article')];
const show=()=>{all.forEach(a=>{a.classList.toggle('done',!!done[a.id]);a.querySelector('input').checked=!!done[a.id]});count.textContent=all.filter(a=>done[a.id]).length+' of '+all.length+' done'};
all.forEach(a=>{a.querySelector('input').onchange=e=>{done[a.id]=e.target.checked;try{localStorage.setItem(key,JSON.stringify(done))}catch{}show()};
const b=a.querySelector('button'),pre=a.querySelector('pre');b.onclick=async()=>{try{await navigator.clipboard.writeText(pre.textContent);b.textContent='Copied'}catch{getSelection().selectAllChildren(pre);b.textContent='Selected: copy it now'}setTimeout(()=>b.textContent='Copy the prompt',2000)}});show();
</script></body></html>\n`);
  return `${project.at('build', 'prompts.html')}: ${pictures.length} pictures\n${pictures.map(cutLine).filter(Boolean).map((l) => `  ${l}`).join('\n')}`;
}

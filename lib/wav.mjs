// ffmpeg, and sound as numbers: one channel, 48000 a second.
import { spawnSync } from 'node:child_process';
import { fail } from './project.mjs';
import { RATE } from './sound.mjs';

export const RAW = ['-f', 'f32le', '-ar', String(RATE), '-ac', '1'];
export const bytes = (x) => Buffer.from(x.buffer, x.byteOffset, x.byteLength);

export function ff(args, input) {
  const run = spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...args], { input, maxBuffer: 2 ** 31 - 1 });
  if (run.status !== 0) fail(`ffmpeg: ${(run.error?.message ?? run.stderr.toString()).trim().split('\n').slice(-4).join(' ')}`);
  return run;
}
export function load(path) {
  const { stdout } = ff(['-v', 'error', '-i', path, ...RAW, '-']);
  return new Float32Array(stdout.buffer.slice(stdout.byteOffset, stdout.byteOffset + stdout.byteLength));
}
export const saveWav = (path, x, channels = 1) => ff(['-v', 'error', '-y', ...RAW, '-i', '-', '-ac', String(channels), '-c:a', 'pcm_s16le', path], bytes(x));

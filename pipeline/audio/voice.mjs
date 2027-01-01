// Records the narrator (game/src/story/voice.json) with the local ZONOS3-Mini build. Only missing or changed lines are recorded.
// Env: ZONOS3_CLI, ZONOS3_ROOT. Usage: node pipeline/audio/voice.mjs [id ...]
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const cli = process.env.ZONOS3_CLI, zr = process.env.ZONOS3_ROOT; if (!cli || !zr) throw new Error('set ZONOS3_CLI (the program) and ZONOS3_ROOT (the ZONOS3-Mini folder)');
const voice = 'Rupert_en-British_M_1', model = zr + '/servers/ggml/gguf/backbone-ptq.gguf', emb = `${zr}/assets/default_voices/English/${voice}.embedding.npy`;
const lines = JSON.parse(fs.readFileSync(root + '/game/src/story/voice.json', 'utf8'));
const raw = root + '/pipeline/raw/voice', out = root + '/game/public/assets/voice'; fs.mkdirSync(raw, { recursive: true }); fs.mkdirSync(out, { recursive: true });
const pcm = f => { const r = spawnSync('ffmpeg', ['-nostdin', '-v', 'error', '-i', f, '-ac', '1', '-ar', '16000', '-f', 's16le', 'pipe:1'], { maxBuffer: 1 << 26 }); return new Int16Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length >> 1); };
const rms = (a, s, e) => { let x = 0; for (let i = s; i < e; i++) x += a[i] * a[i]; return Math.sqrt(x / Math.max(1, e - s)) / 32768; };
const only = process.argv.slice(2);
for (const [id, text] of Object.entries(lines)) {
  if (only.length && !only.includes(id)) continue;
  const tag = createHash('sha256').update(voice + text).digest('hex').slice(0, 10), keep = `${raw}/${id}-${tag}.wav`;
  if (!fs.existsSync(keep)) {
    let best = null;
    for (const [seed, rate] of [[7, 11], [21, 11], [42, 10.5], [5, 12], [99, 10]]) {
      const f = `${raw}/take.wav`; fs.rmSync(f, { force: true });
      const r = spawnSync(cli, [model, '--gpu', '--tts', text, f, '--speaker-embedding', emb, '--seed', String(seed), '--speaking-rate', String(rate)], { encoding: 'utf8', windowsHide: true, timeout: 120000 });
      if (r.status !== 0 || !fs.existsSync(f)) { console.log(id, 'failed', (r.stderr || '').slice(-200)); continue; }
      const a = pcm(f), sec = a.length / 16000, want = Buffer.byteLength(text) * .8 / rate, tail = rms(a, a.length - 1600, a.length), body = rms(a, 0, a.length);
      const good = sec > want * .55 && sec < want * 1.9 + 1 && tail < body * .25;
      if (good) { fs.renameSync(f, keep); best = { seed, sec }; break; }
      console.log(id, 'rejected take', seed, sec.toFixed(2), 'want', want.toFixed(2), 'tail/body', (tail / body).toFixed(2));
    }
    if (!best) { console.log(id, 'NO CLEAN TAKE'); continue; }
    console.log(id, best.sec.toFixed(2) + 's seed', best.seed);
  }
  // Warm, slightly wooden: gentle low lift, a short case-like room, level matched.
  spawnSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-i', keep, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,highpass=f=70,equalizer=f=180:t=q:w=1:g=2.5,equalizer=f=3200:t=q:w=1.2:g=-1.5,aecho=0.9:0.35:23|37|61:0.16|0.11|0.07,loudnorm=I=-18:TP=-2:LRA=7,apad=pad_dur=0.15', '-ac', '1', '-ar', '48000', '-c:a', 'libopus', '-b:a', '56k', `${out}/${id}.webm`]);
}
const dur = Object.fromEntries(Object.keys(lines).filter(id => fs.existsSync(`${out}/${id}.webm`)).map(id => [id, +(+spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', `${out}/${id}.webm`], { encoding: 'utf8' }).stdout).toFixed(2)]));
fs.writeFileSync(root + '/game/src/story/voice-durations.json', JSON.stringify(dur, null, 1));
console.log('recorded', Object.keys(dur).length, 'of', Object.keys(lines).length);

// Menus: pages, options and one way of moving through them for mouse, keyboard and gamepad. The focused element is always the marked one.
import { G } from '../core/ctx'; import { ACTIONS, bind, gamepad, keyName, mayBind, rebind } from '../core/input'; import { CHAPTERS } from '../levels'; import { clock } from './hud'; import type { Director } from './director';
type Pick = [any, string][]; const ONOFF: Pick = [[true, 'On'], [false, 'Off']], PICKS: Record<string, Pick> = { quality: [[0, 'Low'], [1, 'Medium'], [2, 'High']], text: [[0, 'Normal'], [1, 'Large'], [2, 'Very large']], once: [[false, 'Hold the button'], [true, 'Press once']] };
/** Pages behind the options lead back there. */
const UP: Record<string, string> = { comfort: 'options', keys: 'comfort' };
export class Menu {
  page = ''; from: Record<string, string> = {}; held: boolean[] = []; next = 0; way = ''; blipC: AudioContext | null = null;
  /** A start that would give up the saved place, waiting for a yes. */
  ask: { a: string; from: string } | null = null; private offered = false;
  constructor(public D: Director) {
    const M = G.hud.menu; const more = () => M.classList.toggle('more', M.scrollHeight - M.scrollTop - M.clientHeight > 6); M.addEventListener('scroll', more); addEventListener('resize', more); this.more = more; addEventListener('keydown', e => this.key(e)); addEventListener('mousedown', e => { if (!this.grab) return; e.preventDefault(); e.stopPropagation(); this.take('Mouse' + e.button); }, true); M.addEventListener('click', e => { if (performance.now() < this.drop) { e.preventDefault(); e.stopPropagation(); } }, true);
    // the pointer moves the same mark as the keys do, but only when it really moves
    M.addEventListener('pointermove', (e: PointerEvent) => { if (!e.movementX && !e.movementY) return; const t = (e.target as HTMLElement).closest('button,label') as any, el = t?.tagName === 'LABEL' ? t.querySelector('input') : t; if (el && !el.disabled && el !== document.activeElement) el.focus({ preventScroll: true }); });
  }
  more: () => void;
  get items() { return [...G.hud.menu.querySelectorAll('button:not(:disabled),input')] as any[]; }
  get back() { return UP[this.page] ?? this.root; } get root() { return G.state === 'play' ? 'pause' : 'title'; }
  open(p: string) {
    if (this.newPic && p && p !== 'options') { this.picture(p); return; }
    const M: HTMLElement = G.hud.menu, was = this.page; this.grab = null; if (p && was) this.from[was] = (document.activeElement as any)?.dataset?.a ?? ''; this.page = p; M.classList.toggle('on', !!p); G.hud.root.classList.toggle('paused', !!p && G.state === 'play'); if (!p) { this.from = {}; M.innerHTML = ''; return; }
    if (!was) this.held = gamepad()?.buttons.map((b: any) => b.pressed) ?? []; const S = this.D.save, o = G.opts, n = this.D.nButtons(), btn = (a: string, t: string, d = false) => `<button data-a="${a}" ${d ? 'disabled' : ''}>${t}</button>`, back = btn(this.back, 'Back');
    const rng = (k: string, t: string, a: number, b: number) => `<label><span>${t}</span><input type="range" data-r="${k}" min="${a}" max="${b}" step=".05" value="${o[k]}"></label>`, pick = (k: string, t: string) => `<button class="opt" data-o="${k}"><span>${t}</span><span class="val"></span></button>`;
    const H: Record<string, () => string> = {
      title: () => `<h1>Seven<br>Seeds</h1><p class="sub">Five miles every night, and he had never gone anywhere.</p>${this.D.noStore ? '<p class="sub">This browser keeps no saves here. The night will be forgotten when the page closes.</p>' : ''}${S.ch || S.beat ? btn('continue', `Continue <small>${CHAPTERS[S.ch]?.name ?? ''}</small>`) : ''}${btn('new', S.ch || S.beat || S.done ? 'Begin the night again' : 'Begin the night')}${S.done ? btn('quick', `The night again, quicker${S.night ? ` <small>${clock(S.night)}</small>` : ''}`) : ''}${S.max > 0 || S.done ? btn('chapters', 'Chapters') : ''}${btn('options', 'Options')}${btn('controls', 'Controls')}${btn('credits', 'Credits')}`,
      sure: () => `<h1>Give up<br>your place?</h1><p class="sub">It is marked in ${CHAPTERS[S.ch].name}. A new start moves the mark. Chapters and brass buttons stay.</p>${btn('no', 'Keep my place')}${btn('yes', 'Start anyway')}`,
      pause: () => `<h1>Paused</h1><p class="sub">The clock has stopped counting. It is being polite.</p>${btn('resume', 'Back to the night')}${btn('retry', 'Start this part again')}${this.D.react.losses >= 3 && (!o.gentle || this.offered) ? (this.offered = true, pick('gentle', 'Whiskers never run out')) : ''}${btn('options', 'Options')}${btn('controls', 'Controls')}${btn('quit', 'Leave to title')}`,
      chapters: () => `<h1>Chapters</h1><p class="sub">${n ? `${n} brass button${n === 1 ? '' : 's'} found.` : 'No brass buttons found yet.'}</p>${CHAPTERS.map((c, i) => btn('ch' + i, `${c.name} <small>${c.time ?? ''}${(S.btn[i] ?? []).length ? ` · ${S.btn[i].length} of ${c.buttons ?? 3} buttons` : ''}</small>${this.record(i)}`, i > S.max && !S.done)).join('')}${back}`,
      options: () => `<h1>Options</h1>${pick('quality', 'Picture')}${rng('music', 'Music', 0, 1)}${rng('sfx', 'Effects', 0, 1)}${rng('voice', 'Narrator', 0, 1)}${pick('subs', 'Captions')}${rng('sens', 'Camera speed', .3, 2.5)}${rng('auto', 'Camera follows', 0, 2)}${rng('shake', 'Camera shake', 0, 1)}${pick('invertY', 'Invert camera')}${pick('gentle', 'Whiskers never run out')}${btn('comfort', 'Seeing, hearing, holding')}${back}`,
      comfort: () => `<h1>Seeing, hearing,<br>holding</h1>${pick('text', 'Size of the words')}${pick('hear', 'Sounds in words')}${pick('once', 'To sniff and to work')}${pick('calm', 'Fewer flashes')}${pick('mark', 'Bright edge on dangers')}${btn('keys', 'Choose the keys')}${back}`,
      keys: () => `<h1>Keys</h1><p class="sub">Choose a line, then press the new key or mouse button.</p>${Object.entries(ACTIONS).filter(([, a]) => a.name).map(([k, a]) => `<button class="opt" data-k="${k}"><span>${a.name}</span><span class="val"></span></button>`).join('')}${btn('usual', 'Back to the usual keys')}${back}`,
      controls: () => `<h1>Controls</h1><table>${Object.entries(ACTIONS).filter(([, a]) => a.text).map(([k, a]) => `<tr><td>${G.hud.key(k, true)}</td><td>${a.text}</td></tr>`).join('')}</table>${back}`,
      credits: () => `<h1>Credits</h1><div class="sub wide"><p>Story, engine, animals and score made for this game.</p><p>Furniture and surfaces: Poly Haven (CC0).<br>Orchestra: VSCO 2 Community Edition, Versilian Studios (CC0).<br>The clock's voice: computer speech, ZONOS3-Mini.<br>Letters: IM Fell English by Igino Marini, Mali by Cadson Demak (Open Font License).<br>Running on three.js and Rapier.</p></div>${back}` };
    M.innerHTML = `<div class="in ${p}">${(H[p] ?? H.title)()}</div>`; M.scrollTop = 0; this.items.forEach(b => { if (b.dataset.a) b.onclick = () => { this.blip(); this.act(b.dataset.a); }; else if (b.dataset.k) { this.showKey(b); b.onclick = () => this.ask4(b); } else if (b.dataset.o) { this.show(b); b.onclick = () => this.turn(b, 1, true); } else b.oninput = () => { o[b.dataset.r] = +b.value; this.apply(b.dataset.r); }; });
    const f = this.from[p]; ((f && M.querySelector(`[data-a="${f}"]:not(:disabled)`) || this.items[0]) as any)?.focus({ preventScroll: true }); this.more();
  }
  /** The best of a chapter, in one small line. */
  private record(i: number) { const b = this.D.save.best[i]; return b ? `<small class="rec">${clock(b.t)}${CHAPTERS[i].tally === false ? '' : ` · ${b.c} crumb${b.c === 1 ? '' : 's'} · ${b.l ? `${b.l} fresh start${b.l === 1 ? '' : 's'}` : 'never lost his whiskers'}`}</small>` : ''; }
  // ------------------------------------------------------------- options
  private show(b: HTMLElement) { const k = b.dataset.o!; b.querySelector('.val')!.textContent = (PICKS[k] ?? ONOFF).find(q => q[0] === G.opts[k])?.[1] ?? ''; }
  private showKey(b: HTMLElement) { const v = b.querySelector('.val')!; v.textContent = b === this.grab ? 'press a key' : keyName(ACTIONS[b.dataset.k!].keys![0]); v.classList.toggle('wait', b === this.grab); }
  /** A line of the keys page that waits for its new key. */
  private grab: HTMLElement | null = null; private drop = 0;
  private ask4(b: HTMLElement) { const o = this.grab; if (performance.now() < this.drop) return; this.grab = b; if (o) this.showKey(o); this.showKey(b); this.blip(); }
  /** Takes the key for the waiting line; Escape leaves it as it was. */
  private take(c: string) { const b = this.grab!; if (c !== 'Escape' && !mayBind(c)) return; this.grab = null; this.drop = performance.now() + 400; if (c !== 'Escape') { G.opts.keys = rebind(G.opts.keys, b.dataset.k!, c); this.D.store('opts'); this.blip(); } G.hud.device(); for (const q of G.hud.menu.querySelectorAll('[data-k]')) this.showKey(q); b.focus({ preventScroll: true }); }
  /** Next or previous value of an option; `loop` lets a click walk round and round. */
  private turn(b: HTMLElement, d: number, loop = false) { const k = b.dataset.o!, L = PICKS[k] ?? ONOFF, i = L.findIndex(q => q[0] === G.opts[k]), j = loop ? (i + d + L.length) % L.length : Math.max(0, Math.min(L.length - 1, i + d)); this.blip(); if (j === i) return; G.opts[k] = L[j][0]; this.apply(k); this.show(b); }
  private apply(k: string) { if (k === 'text' || k === 'calm') G.hud.size(); if (k === 'once') G.input.clear(); if (k === 'quality') this.newPic = true; const o = G.opts; if (k === 'subs' && !G.opts.subs) G.hud.clock.classList.remove('on'); G.player.gentle = !!G.opts.gentle; G.audio.levels(); this.D.store('opts'); if (k === 'gentle' && G.state === 'play') { if (o.gentle) this.D.react.want('r8', 5); else this.D.react.unwant('r8'); } }
  /** Another picture quality takes a moment, so it waits until the options are left, and says so. */
  newPic = false; private async picture(p: string) { this.newPic = false; const D = this.D, M: HTMLElement = G.hud.menu; this.page = 'wait'; M.innerHTML = '<div class="in"><h1>One moment</h1><p class="sub">The night is being painted again.</p></div>'; await new Promise(f => setTimeout(f, 80)); D.busy = true; try { G.resize?.(); if (G.level) { G.post.build(G.level.moon); await G.post.warm(); } } finally { D.busy = false; } this.open(p); }
  /** The game's sound stands still during a pause, so the menu brings its own tick. */
  blip() { if (!G.paused) { G.audio.resume(); G.audio.sfx('ui'); return; } try { const c = this.blipC ??= new AudioContext(), t = c.currentTime, o = c.createOscillator(), g = c.createGain(); c.resume(); o.frequency.setValueAtTime(620, t); o.frequency.exponentialRampToValueAtTime(780, t + .06); g.gain.setValueAtTime(.06 * G.opts.sfx + 1e-4, t); g.gain.exponentialRampToValueAtTime(1e-4, t + .06); o.connect(g).connect(c.destination); o.start(t); o.stop(t + .08); } catch { } }
  // ------------------------------------------------------------- moving about
  move(d: number) { const L = this.items, i = L.indexOf(document.activeElement); const e = L[i < 0 ? 0 : (i + d + L.length) % L.length]; e?.focus({ preventScroll: true }); if (e === L[0]) G.hud.menu.scrollTop = 0; else e?.scrollIntoView({ block: 'nearest' }); }
  side(d: number) { const e = document.activeElement as any; if (!G.hud.menu.contains(e)) return; if (e.type === 'range') { if (d > 0) e.stepUp(); else e.stepDown(); e.oninput(); } else if (e.dataset.o) this.turn(e, d); }
  ok() { const e = document.activeElement as any; if (G.hud.menu.contains(e) && e.tagName === 'BUTTON') e.click(); else this.move(0); }
  esc() { if (this.page === 'pause') this.act('resume'); else if (this.page === 'sure') this.act('no'); else if (this.page && this.page !== 'title' && this.page !== 'wait') { this.blip(); this.open(this.back); } }
  key(e: KeyboardEvent) {
    if (this.grab) { e.preventDefault(); if (!e.repeat) this.take(e.code); return; } if (e.ctrlKey || e.altKey || e.metaKey) return; const c = e.code; if (!this.page) { if ((c === 'Escape' || (c === 'KeyP' && ACTIONS.pause.keys!.includes(c))) && !e.repeat) this.D.pause(true); return; }
    const f = c === 'ArrowUp' || c === 'KeyW' ? () => this.move(-1) : c === 'ArrowDown' || c === 'KeyS' ? () => this.move(1) : c === 'ArrowLeft' || c === 'KeyA' ? () => this.side(-1) : c === 'ArrowRight' || c === 'KeyD' ? () => this.side(1) : (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') && !e.repeat ? () => this.ok() : (c === 'Escape' || c === 'Backspace' || (c === 'KeyP' && this.page === 'pause')) && !e.repeat ? () => this.esc() : null;
    if (f || c === 'Space' || c === 'Enter') e.preventDefault(); f?.();
  }
  /** Called every frame while a page is open. */
  pad(now: number) {
    const g = gamepad(); if (!g) return; const b = g.buttons.map((q: any) => q.pressed), hit = (i: number) => b[i] && !this.held[i], x = g.axes[0] + (b[15] ? 1 : 0) - (b[14] ? 1 : 0), y = g.axes[1] + (b[13] ? 1 : 0) - (b[12] ? 1 : 0), w = Math.abs(y) > .5 && Math.abs(y) >= Math.abs(x) ? (y > 0 ? 'd' : 'u') : Math.abs(x) > .5 ? (x > 0 ? 'r' : 'l') : '', on = hit(0), off = hit(1), start = hit(9); this.held = b;
    if (w || on || off || start) { G.input.device(true); if (!G.paused) G.audio.resume(); } if (w && (w !== this.way || now > this.next)) { this.next = now + (w === this.way ? 120 : 380); if (w === 'u' || w === 'd') this.move(w === 'd' ? 1 : -1); else this.side(w === 'r' ? 1 : -1); } this.way = w;
    if (this.grab) { if (on || off || start) this.take('Escape'); return; } if (on) this.ok(); else if (off || (start && this.page === 'pause')) this.esc();
  }
  act(a: string) {
    const D = this.D; if (a === 'no') { const f = this.ask!.from; this.ask = null; this.open(f); return; } if (a === 'yes') a = this.ask!.a; else if (a === 'new' || a === 'quick' || /^ch\d$/.test(a)) { D.merge(); const S = D.save; if ((S.ch || S.beat) && !(a === 'ch' + S.ch && !S.beat)) { this.ask = { a, from: this.page }; this.open('sure'); return; } }
    if (a === 'continue' || a === 'new' || a === 'quick' || /^ch\d$/.test(a)) { G.input.lock(); if (a === 'continue') D.play(D.save.ch, D.save.beat); else { D.save.quick = a === 'quick' ? 0 : -1; D.play(a[0] === 'c' ? +a[2] : 0); } }
    else if (a === 'resume') { this.offered = false; D.pause(false); } else if (a === 'retry') { D.pause(false); D.again(); } else if (a === 'usual') { G.opts.keys = {}; bind({}); D.store('opts'); G.hud.device(); this.open('keys'); } else if (a === 'quit') D.leave(); else this.open(a);
  }
}

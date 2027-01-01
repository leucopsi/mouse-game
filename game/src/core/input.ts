// Keyboard, mouse (pointer lock) and gamepad merged into named actions. Edge presses are buffered for one simulation tick or longer.
import { G } from './ctx'; import { clamp } from './math';
/** The one table of what the player can do: key codes, pad buttons, the symbols shown for each device, and the line on the controls page. */
export type Action = { keys?: string[]; pad?: number[]; show: [string, string]; /** Other keys, named on the controls page only. */ also?: string; text?: string; /** Its name on the page where keys are chosen. */ name?: string };
export const ACTIONS: Record<string, Action> = {
  move: { show: ['', '<k>left stick</k>'], text: 'Scurry. Long clean runs fill the wheel.' }, up: { keys: ['KeyW', 'ArrowUp'], show: ['', '<k>left stick</k>'], name: 'Forwards' }, down: { keys: ['KeyS', 'ArrowDown'], show: ['', '<k>left stick</k>'], name: 'Backwards' }, left: { keys: ['KeyA', 'ArrowLeft'], show: ['', '<k>left stick</k>'], name: 'Left' }, right: { keys: ['KeyD', 'ArrowRight'], show: ['', '<k>left stick</k>'], name: 'Right' }, run: { show: ['', '<k>left stick up</k>'] },
  look: { show: ['<k>mouse</k>', '<k>right stick</k>'], text: 'Look around' },
  jump: { keys: ['Space'], pad: [0], show: ['', '<k>A</k>'], name: 'Jump', text: 'Jump. Again in the air: scramble higher' },
  use: { keys: ['Mouse0', 'KeyE', 'KeyJ', 'Enter'], pad: [2, 5, 7], show: ['', '<k>X</k>'], name: 'Paws and teeth', text: 'Paws and teeth: gnaw, dig, carry, push. Hold when it takes work' },
  dash: { keys: ['ShiftLeft', 'ShiftRight', 'KeyK', 'Mouse1'], pad: [1], show: ['', '<k>B</k>'], name: 'Dart', text: 'Dart, costs one mile' },
  squeak: { keys: ['KeyQ'], pad: [3], show: ['', '<k>Y</k>'], name: 'Squeak', text: 'Squeak, costs one mile' },
  zoom: { keys: ['KeyF'], pad: [4], show: ['', '<k>LB</k>'], name: 'Zoomies', text: 'Zoomies, at five miles' },
  snout: { keys: ['Mouse2', 'KeyC'], pad: [6], show: ['', '<k>LT</k>'], name: 'Sniff', text: 'Hold to look and sniff up close' },
  pause: { keys: ['Escape', 'KeyP'], pad: [9], show: ['<k>esc</k>', '<k>start</k>'], text: 'Pause' },
};
const FIRST = Object.fromEntries(Object.entries(ACTIONS).filter(([, a]) => a.keys).map(([k, a]) => [k, a.keys!])), KEYS: Record<string, string> = {}, PAD: [number, string][] = []; for (const [k, a] of Object.entries(ACTIONS)) a.pad?.forEach(b => PAD.push([b, k]));
/** Letters on this keyboard, where the browser tells them; the keys themselves are found by place. */
let layout: any = null, own: Record<string, string> = {}; try { (navigator as any).keyboard?.getLayoutMap?.().then((m: any) => { layout = m; bind(own); G.hud?.device?.(); }, () => {}); } catch { }
const NAME: Record<string, string> = { Mouse0: 'left mouse', Mouse1: 'middle mouse', Mouse2: 'right mouse', Mouse3: 'mouse 4', Mouse4: 'mouse 5', Space: 'space', ShiftLeft: 'shift', ShiftRight: 'right shift', ControlLeft: 'ctrl', ControlRight: 'right ctrl', AltLeft: 'alt', AltRight: 'right alt', ArrowUp: '\u2191', ArrowDown: '\u2193', ArrowLeft: '\u2190', ArrowRight: '\u2192', Enter: 'enter', Escape: 'esc', Backspace: 'backspace', Tab: 'tab', Minus: '-', Equal: '=', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\', Backquote: '`' };
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const keyName = (c: string | undefined) => !c ? 'none' : NAME[c] && !(layout?.get(c) && c !== 'Space') ? NAME[c] : (layout?.get(c) ?? c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'pad ')).replace(/^\p{L}$/u, (q: string) => q.toUpperCase());
/** Keys that can be given to an action. */
export const mayBind = (c: string) => /^(Key[A-Z]|Digit\d|Numpad\w+|Mouse[0-4]|Arrow\w+|Shift\w+|Alt\w+)$/.test(c) || (Object.hasOwn(NAME, c) && c !== 'Escape' && !c.startsWith('Control') /* with W it closes the tab */) || /^Intl\w+$/.test(c);
/** Lays the player's own keys over the usual ones. A key works for one action only; every symbol on the screen follows. */
export function bind(o: Record<string, string>) {
  own = o; const taken = new Map(Object.entries(o).map(([a, c]) => [c, a])); for (const k in KEYS) delete KEYS[k]; for (const a in FIRST) { const k = FIRST[a].filter(c => (taken.get(c) ?? a) === a && c !== o[a]); ACTIONS[a].keys = o[a] ? [o[a], ...k] : k; for (const c of ACTIONS[a].keys!) KEYS[c] = a; }
  const K = (a: string) => `<k>${esc(keyName(ACTIONS[a].keys![0]))}</k>`; for (const a in FIRST) { const q = ACTIONS[a], c = q.keys!; q.show[0] = K(a); const more = (a === 'use' || a === 'snout') && /^Mouse/.test(c[0] ?? '') ? c.find(x => !/^Mouse/.test(x)) : undefined; q.also = more ? `<k>${esc(keyName(more))}</k>` : ''; } ACTIONS.move.show[0] = K('up') + K('left') + K('down') + K('right'); ACTIONS.run.show[0] = K('up');
}
/** Gives `code` to action `a`. If another action would be left without any key, it gets the old one of `a`. */
export function rebind(o: Record<string, string>, a: string, code: string) { const old = ACTIONS[a].keys![0], b = KEYS[code], n = { ...o, [a]: code }; if (b && b !== a) { if (n[b] === code) delete n[b]; const left = FIRST[b].filter(c => c !== code && !Object.entries(n).some(([q, x]) => x === c && q !== b)); if (!left.length && old) n[b] = old; } if (FIRST[a][0] === code) delete n[a]; bind(n); return n; }
/** Takes from stored keys only what can be used. */
export const readKeys = (r: any) => { const n: Record<string, string> = {}, used = new Set<string>(); if (r && typeof r === 'object') for (const a in FIRST) { const c = r[a]; if (a !== 'pause' && typeof c === 'string' && mayBind(c) && !used.has(c)) { used.add(c); n[a] = c; } } return n; };
bind({});
/** Not game keys, but the browser would act on them in the middle of a run (focus, quick search, menu bar). */
const GUARD = ['Tab', 'Slash', 'Quote', 'AltLeft', 'Backspace'];
export const gamepad = () => { try { return [...(navigator.getGamepads?.() ?? [])].find(p => p && p.connected && p.mapping === 'standard') ?? null; } catch { return null; } };
const SONY: Record<string, string> = { A: '✕', B: '○', X: '□', Y: '△', LB: 'L1', RB: 'R1', LT: 'L2', RT: 'R2', start: 'options' };
export const label = (html: string, pad: boolean) => { const sony = pad && /054c|playstation|dualsense|dualshock|sony/i.test(gamepad()?.id ?? ''); return html.replace(/<k>([^<]+)<\/k>/g, (_, t) => `<k>${sony && SONY[t] || t}</k>`); };
export class Input {
  h: Record<string, boolean> = {}; pad: Record<string, boolean> = {}; at: Record<string, number> = {}; lx = 0; ly = 0; mx = 0; mz = 0; t = 0; /** When each action was last pressed, and when anything was. */ since: Record<string, number> = {}; last = 0; usingPad = false; locked = false; /** The browser will not hand over the mouse: clicks act, and dragging looks around. */ refused = false; private asking: (() => void) | null = null; enabled = true; lastLook = 0; bot: { x: number; z: number } | null = null; drive: { x: number; z: number } | null = null;
  constructor(public el: HTMLElement) {
    addEventListener('keydown', e => { const k = KEYS[e.code]; if (G.state !== 'boot' && !G.dir?.page && (k || GUARD.includes(e.code)) && (e.target as any)?.tagName !== 'BUTTON') e.preventDefault(); this.device(false); if (e.key === 'Meta') this.h = {}; if (!e.repeat) this.last = this.t; if (!k) return; if (!e.repeat) this.down(k); else if (G.state === 'play' && !G.paused) this.h[k] = true; });
    addEventListener('keyup', e => { const k = KEYS[e.code]; if (e.code === 'AltLeft' && !G.dir?.page) e.preventDefault(); if (e.key === 'Meta') this.h = {}; if (k) this.h[k] = false; }); addEventListener('blur', () => { this.h = {}; G.dir?.pause?.(true); });
    addEventListener('mousedown', e => { this.device(false); if (G.state === 'tally') this.at.use = this.t; if (G.state !== 'play' || G.paused) return; if (!this.locked) { this.lock(!this.refused); if (!this.refused) return; } const k = KEYS['Mouse' + e.button]; if (k) { this.down(k); if (e.button > 2) e.preventDefault(); } }); addEventListener('mouseup', e => { const k = KEYS['Mouse' + e.button]; if (k) this.h[k] = false; if (e.button > 2 && G.state === 'play') e.preventDefault(); }); addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 3) this.device(false); if (!this.locked) { G.hud?.free?.(); if (!this.refused || !e.buttons || G.state !== 'play' || G.paused) return; } this.lx += clamp(e.movementX, -200, 200) * .0022; this.ly += clamp(e.movementY, -200, 200) * .0022; this.lastLook = this.t; });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === el; if (this.locked) { this.asking = null; this.refused = false; } if (this.locked && G.dir?.page) document.exitPointerLock(); G.hud?.free?.(); if (!this.locked && !G.opts.test) G.dir?.pause?.(true); }); document.addEventListener('pointerlockerror', () => this.asking?.());
  }
  /** Asks for the mouse. Browsers refuse for about a second after Escape, so one later try follows; after that the game does without. */
  lock(again = true) {
    if (this.locked || this.usingPad || this.asking) return; const no = this.asking = () => { if (this.asking !== no) return; this.asking = null; if (this.locked) return; if (again) setTimeout(() => { if (G.state === 'play' && !G.dir?.page) this.lock(false); }, 1400); else { this.refused = true; G.hud?.free?.(); } };
    try { (this.el.requestPointerLock as any)()?.catch?.(no); } catch { no(); } setTimeout(no, 1200);
  }
  /** Notes which device was used last; the prompts on screen follow it. */
  device(pad: boolean) { if (pad === this.usingPad) return; this.usingPad = pad; document.body.classList.toggle('pad', pad); G.hud?.device?.(); }
  down(k: string) { this.tog[k] = !this.tog[k]; this.h[k] = true; this.at[k] = this.since[k] = this.last = this.t; }
  /** The button itself is down now. */
  raw(k: string) { return !!(this.h[k] || this.pad[k]); }
  /** Sniffing and work: with "press once" one press begins and the next one ends it. */
  held(k: string) { return G.opts.once && (k === 'snout' || k === 'use') ? !!this.tog[k] : this.raw(k); } private tog: Record<string, boolean> = {};
  /** True once per press, up to `buf` seconds after it happened. */
  hit(k: string, buf = .1) { if (this.at[k] !== undefined && this.t - this.at[k] <= buf) { delete this.at[k]; return true; } return false; }
  /** Forgets presses. A pad button that is down now counts again only after it was let go. */
  clear() { this.at = {}; this.tog = {}; this.lx = this.ly = 0; const g = gamepad(); for (const [i] of PAD) this.pad['b' + i] = !!g?.buttons[i]?.pressed; for (const [, k] of PAD) this.pad[k] = false; }
  poll(dt: number) {
    this.t += dt; let x = +this.held('right') - +this.held('left'), z = +this.held('up') - +this.held('down'); const g = gamepad();
    if (g) { const dz = (v: number) => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84, ax = dz(g.axes[0]), az = -dz(g.axes[1]), rx = dz(g.axes[2]), ry = dz(g.axes[3]); if (ax || az || rx || ry) this.device(true); x += ax; z += az; this.lx += rx * Math.abs(rx) * dt * 3.6; this.ly += ry * Math.abs(ry) * dt * 2.6; if (rx || ry) this.lastLook = this.t; for (const [i, k] of PAD) { const b = !!g.buttons[i]?.pressed; if (b && !this.pad['b' + i]) { this.device(true); this.tog[k] = !this.tog[k]; this.at[k] = this.since[k] = this.last = this.t; } this.pad['b' + i] = b; } for (const [, k] of PAD) this.pad[k] = PAD.some(([i, q]) => q === k && this.pad['b' + i]); } else for (const k in this.pad) this.pad[k] = false;
    const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } if (this.bot) { x = this.bot.x; z = this.bot.z; } if (this.drive) z = this.drive.z, x *= this.drive.x; if (G.opts.once) { const P = G.player, T = this.tog; if (T.use && this.t - (this.since.use ?? 0) > .3 && (!P?.chore?.busy || Math.hypot(x, z) > .5)) T.use = false; if (T.snout && G.dir.cine) T.snout = false; } this.mx = this.enabled ? x : 0; this.mz = this.enabled ? z : 0;
  }
}

// The clock notices: a few lines about what this player does. A line of the story always wins, and what cannot be said now is not said later.
import { G } from '../core/ctx'; import type { Director } from '../game/director';
/** Seconds between two remarks, and how many a chapter may hear. */
const GAP = 40, MOST = 3;
export class Reactions {
  /** Game time until which a remark is being spoken: a line of the story cuts it short. */ until = 0; private last = -1e9; private n = 0; private falls = 0; private empties = 0; private zoomed = false; /** Losses in the present beat. */ losses = 0; private beat = -1; private wait: { id: string; t: number } | null = null;
  constructor(public D: Director) {}
  chapter() { this.n = this.falls = this.empties = this.losses = 0; this.beat = -1; this.wait = null; this.zoomed = false; this.until = 0; this.last = Math.min(this.last, G.time - GAP + 12); }
  /** True while nothing else has the player's ear or his nerves. */
  private calm(loss: boolean) {
    const D = this.D, L = G.level, P = G.player; if (G.state !== 'play' || D.cine || D.busy || D.ending || D.skip.on || P.busy || P.dying || P.ride || P.pace || L.creep || G.hud.verbK || D.sayEnd > G.time || G.hud.tt > .3 || G.hud.cardT > 0) return false;
    return loss || !(G.hud.boss.classList.contains('on') || L.actors.some((a: any) => a.hunts?.()));
  }
  /** Says it within `s` seconds or not at all. Each line belongs to one night. */
  want(id: string, s = 4) { if (this.D.save.told.includes(id) || this.wait) return; this.wait = { id, t: s }; }
  unwant(id: string) { if (this.wait?.id === id) this.wait = null; }
  died() { const b = G.level.beat; if (b !== this.beat) { this.beat = b; this.losses = 0; } if (++this.losses >= 3) this.want('r2', 7); else this.want('r1', 7); }
  fell() { if (++this.falls >= 3) this.want('r5', 6); }
  empty() { if (++this.empties >= 3) this.want('r6'); }
  tick(dt: number) {
    const P = G.player, L = G.level, I = G.input, D = this.D; if (G.state !== 'play' || !L) return; if (L.beat !== this.beat) { this.beat = L.beat; this.losses = 0; }
    const z = P.zoom > 0; if (z && !this.zoomed && L.id > 0) this.want('r3', 2); this.zoomed = z;
    if (P.idle > 45 && I.t - Math.max(I.last, I.lastLook) > 45) this.want('r4', 1);
    const w = this.wait; if (!w) return; if ((w.t -= dt) < 0) { this.wait = null; return; } const loss = w.id === 'r1' || w.id === 'r2'; if (!this.calm(loss)) return; this.wait = null; if (this.n >= MOST || (w.id !== 'r8' && G.time - this.last < GAP)) return;
    this.n++; this.last = G.time; D.save.told.push(w.id); D.store(); D.say(w.id); this.until = D.sayEnd;
  }
}

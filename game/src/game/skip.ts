// Scenes play once. Holding the action button, or a second try at a beat, runs the rest of a scene behind the closed iris: every step of
// the simulation still happens, only faster than the clock on the wall, so skipping leaves exactly what watching leaves.
import { G } from '../core/ctx'; import { failed } from './hud'; import type { Director } from './director';
const STEP = 1 / 60, ch = new MessageChannel(); let go = () => {}; ch.port1.onmessage = () => go(); /** Lets everything that waits on the last step run before the next one. */ const turn = () => new Promise<void>(ok => { go = ok; ch.port2.postMessage(0); });
export class Skip {
  /** True from the closing of the iris until it opens again. */ on = false; /** The ordinary loop stands still while this one runs. */ fast = false; tick = (() => {}) as () => void; view = (() => {}) as (dt: number, a: number) => void;
  private from = 0; private hold = 0; private show = 0; private seen = false; private want = false; private heard = 0; /** The button was seen let go since the scene began. */ private loose = false; /** Seconds the last one took, for tests. */ took = 0; steps = 0;
  private calm = -1;
  constructor(public D: Director) {}
  /** A scene begins; one that was seen to its end before a loss is over in a moment. */
  enter(seen: boolean) { this.from = this.heard = G.input.t; this.hold = 0; this.loose = false; seen ||= this.D.save.quick >= 0; /* the quicker night hurries through every scene */ this.seen = seen; if (seen) void this.run(); }
  /** The big word waits for the player. Nothing hurries past it. */
  private get asks() { return !!G.hud.verbK; }
  /** Looks at the button; called with real time, once per picture. */
  real(dt: number) {
    const I = G.input, live = this.D.cine > 0 && G.state === 'play' && !G.player.dying && !this.on; if (!live) { this.hold = this.show = 0; G.hud.skip(false); return; } if (this.asks) { this.calm = this.from = I.t; this.hold = this.show = 0; } /* the press that answers the big word asks for nothing else */ if (I.last > this.heard) { if (I.t > this.calm + .4) this.show = 3; this.heard = I.last; }
    // a press that began before the scene, or that answered it, is not meant for skipping
    const HOLD = 1.2; if (!I.raw('use')) this.loose = true; this.hold = this.loose && I.raw('use') && I.since.use > this.from ? this.hold + dt : 0; this.show -= dt; G.hud.skip(this.show > 0 || this.hold > 0, this.hold / HOLD); if (this.hold > HOLD) void this.run();
  }
  private async run() {
    if (this.on) return; this.on = true; this.want = !this.seen; const D = this.D, L = G.level, live = () => G.level === L && !L.closed && G.state === 'play' && !failed(); G.hud.skip(false); await D.lens(0, G.post.u.iris.value < .05 ? 0 : .16); if (!live()) { this.on = false; return; }
    this.fast = true; G.audio.quiet = true; G.audio.hush(); const t0 = performance.now(); let n = 0;
    while (live() && n < 9000 && !this.asks) {
      if (G.paused) { await new Promise(f => setTimeout(f, 60)); continue; }
      // one scene may lead straight into the next
      if (!D.cine) { for (let i = 0; i < 4 && !D.cine; i++) await turn(); if (!D.cine || !(this.seen || (this.want && G.input.raw('use')))) break; }
      D.real(STEP); G.hitstop = 0; this.tick(); if (++n % 4 === 0) this.view(STEP * 4, 1); await turn();
    }
    this.fast = false; G.audio.quiet = false; this.took = (performance.now() - t0) / 1000; this.steps = n; if (live()) { D.still(); G.fx.clear(); G.slow = 1; G.cam.shake = 0; if (G.cam.out < 1) G.cam.out = 1; G.input.clear(); G.input.h.use = false; this.view(1e-4, 1); }
    this.on = false; this.from = G.input.t; this.hold = this.show = 0; G.post.u.iris.value = 0; await D.lens(1, .28);
  }
}

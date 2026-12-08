// The arrival demo's clock. A station supplies pose(u) for u in [0, 1]; u = 1 is the resting (finished) look.
export const DEMO_SECONDS = { full: 3.2, short: 1.2 };

export function createDemo(pose) {
  let run = null; // { t, dur, resolve }
  const finish = () => { if (!run) return; const r = run; run = null; pose(1); r.resolve(); };
  pose(1);
  return {
    playDemo(mode) {
      finish();
      return new Promise(resolve => { run = { t: 0, dur: DEMO_SECONDS[mode], resolve }; pose(0); });
    },
    update(dt) {
      if (!run) return;
      run.t += dt;
      if (run.t >= run.dur) finish(); else pose(run.t / run.dur);
    },
    reset: finish,
    get playing() { return !!run; },
  };
}

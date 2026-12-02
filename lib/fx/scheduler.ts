/**
 * One shared requestAnimationFrame loop for all act backgrounds.
 * Only jobs of acts that are on screen are registered (IntersectionObserver in the component),
 * the loop stops completely when no job is registered or the tab is hidden, and dt is clamped
 * so returning to the tab never produces a jump.
 */
export type FrameJob = (t: number, dt: number) => void;

const jobs = new Set<FrameJob>();
let raf = 0;
let last = 0;
let time = 0;
let listening = false;

function loop(now: number) {
  raf = 0;
  const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60;
  last = now;
  time += dt;
  for (const j of jobs) j(time, dt);
  if (jobs.size && !document.hidden) raf = requestAnimationFrame(loop);
}

function start() {
  if (raf || !jobs.size || document.hidden) return;
  last = 0;
  raf = requestAnimationFrame(loop);
}

function stop() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  last = 0;
}

function onVisibility() {
  if (document.hidden) stop();
  else start();
}

export function addFrameJob(job: FrameJob) {
  if (!listening && typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisibility);
    listening = true;
  }
  jobs.add(job);
  start();
  return () => {
    jobs.delete(job);
    if (!jobs.size) stop();
  };
}

/** Current ambient time (s), used for static redraws so they match the running clock. */
export const now = () => time;

// Live preview: index.html?play plays the film in real time with the mixed soundtrack (out/mix.wav), no render needed.
// Space play/pause · ←/→ ±1 s (shift ±5 s) · [ and ] jump to the previous/next act change · click the bar to seek.
// ?play&t=36 starts at 36 s; add &act=3 to watch one act alone; &nosub hides captions.
export function startPlayer(render, DUR, marks) {
  const q = new URLSearchParams(location.search);
  const fit = () => { const s = Math.min(innerWidth / 1920, (innerHeight - 56) / 1080); document.body.style.transform = `scale(${s})`; document.body.style.transformOrigin = '0 0'; };
  const audio = new Audio('out/mix.wav'); audio.preload = 'auto';
  const ui = document.createElement('div');
  ui.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:56px;display:flex;align-items:center;gap:12px;padding:0 14px;box-sizing:border-box;background:#1b2233;color:#eef1f7;font:600 15px PM,monospace;z-index:9';
  ui.innerHTML = '<button id="pp" style="font:inherit;width:70px;height:34px;border:0;border-radius:6px;background:#2f5bb5;color:#fff;cursor:pointer">play</button><span id="tm" style="width:120px">0.00 s</span><div id="bar" style="flex:1;height:14px;background:#38425a;border-radius:7px;position:relative;cursor:pointer"><div id="fill" style="position:absolute;left:0;top:0;bottom:0;background:#2f5bb5;border-radius:7px"></div></div>';
  document.documentElement.appendChild(ui); document.documentElement.style.overflow = 'hidden';
  const bar = ui.querySelector('#bar'), fill = ui.querySelector('#fill'), pp = ui.querySelector('#pp'), tm = ui.querySelector('#tm');
  for (const m of marks) { const d = document.createElement('div'); d.style.cssText = `position:absolute;top:-3px;bottom:-3px;width:2px;background:#e8743b;left:${m / DUR * 100}%`; bar.appendChild(d); }
  let t = +(q.get('t') || 0), playing = false, t0 = 0, w0 = 0;
  const now = () => playing ? (audio.readyState >= 2 && !audio.paused ? audio.currentTime : w0 + (performance.now() - t0) / 1000) : t;
  const seek = v => { t = Math.max(0, Math.min(DUR, v)); audio.currentTime = t; w0 = t; t0 = performance.now(); };
  const toggle = () => { playing = !playing; if (playing) { seek(t); audio.play().catch(() => {}); } else { t = now(); audio.pause(); } pp.textContent = playing ? 'pause' : 'play'; };
  pp.onclick = toggle;
  bar.onclick = e => { const r = bar.getBoundingClientRect(); seek((e.clientX - r.left) / r.width * DUR); };
  addEventListener('keydown', e => {
    if (e.code === 'Space') { e.preventDefault(); toggle(); }
    else if (e.code === 'ArrowRight') seek(now() + (e.shiftKey ? 5 : 1));
    else if (e.code === 'ArrowLeft') seek(now() - (e.shiftKey ? 5 : 1));
    else if (e.key === ']') seek((marks.find(m => m > now() + .05) ?? DUR) - .3);
    else if (e.key === '[') seek(([...marks].reverse().find(m => m < now() - .4) ?? 0) - .3);
  });
  addEventListener('resize', fit); fit();
  const loop = () => { let v = now(); if (v >= DUR) { v = DUR; if (playing) toggle(); t = DUR; } render(v); fill.style.width = (v / DUR * 100) + '%'; tm.textContent = v.toFixed(2) + ' s'; requestAnimationFrame(loop); };
  loop();
}

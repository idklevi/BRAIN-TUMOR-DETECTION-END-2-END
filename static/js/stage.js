// Home page: switch, zoom and rotate the sample scans.
(() => {
  const $ = (id) => document.getElementById(id);
  const stage = $('stage');
  const view = stage.querySelector('.stage-view');
  const specimen = $('specimen');
  const img = $('specimen-img');
  const hotspot = $('hotspot');
  const callout = $('callout');
  const closeUp = $('callout-img');
  const leader = $('leader');
  const rotate = $('rotate');
  const pills = [...stage.querySelectorAll('.pill')];
  const CLOSE_UP = 2.6; // magnification of the callout background

  let zoom = 1;

  stage.querySelectorAll('[data-needs-js]').forEach((el) => { el.hidden = false; });

  // Keep the line attached to the hotspot while the scan moves.
  function drawLeader() {
    const box = view.getBoundingClientRect();
    const dot = hotspot.getBoundingClientRect();
    const card = callout.getBoundingClientRect();
    const x = dot.left + dot.width / 2 - box.left;
    const y = dot.top + dot.height / 2 - box.top;
    const left = card.left - box.left;
    const top = card.top - box.top;
    leader.setAttribute('x1', x);
    leader.setAttribute('y1', y);
    leader.setAttribute('x2', Math.min(Math.max(x, left), left + card.width));
    leader.setAttribute('y2', Math.min(Math.max(y, top), top + card.height));
  }

  let followUntil = 0;
  function follow() {
    drawLeader();
    if (performance.now() < followUntil) requestAnimationFrame(follow);
  }

  function update() {
    const degrees = Number(rotate.value);
    specimen.style.transform = `rotate(${degrees}deg) scale(${zoom})`;
    $('dial-knob').setAttribute('transform', `rotate(${-degrees * 26.4 / 45} 210 -310)`);
    $('zoom-in').disabled = zoom >= 1.6;
    $('zoom-out').disabled = zoom <= 0.7;
    followUntil = performance.now() + 400;
    requestAnimationFrame(follow);
  }

  function show(pill) {
    const { sample, src, x, y } = pill.dataset;
    pills.forEach((p) => p.setAttribute('aria-pressed', String(p === pill)));
    img.src = src;
    img.alt = `Sample brain MRI slice ${sample}, tinted blue`;
    hotspot.style.left = `${x}%`;
    hotspot.style.top = `${y}%`;
    const position = (p) => `${((p / 100) * CLOSE_UP - 0.5) / (CLOSE_UP - 1) * 100}%`;
    closeUp.style.backgroundImage = `url("${src}")`;
    closeUp.style.backgroundSize = `${CLOSE_UP * 100}%`;
    closeUp.style.backgroundPosition = `${position(x)} ${position(y)}`;
    $('callout-title').textContent = `Scan ${sample}`;
    callout.href = `/uimg?sample=${sample}`;
    update();
  }

  const setZoom = (value) => { zoom = Math.min(1.6, Math.max(0.7, value)); update(); };
  $('zoom-in').addEventListener('click', () => setZoom(zoom + 0.15));
  $('zoom-out').addEventListener('click', () => setZoom(zoom - 0.15));
  $('zoom-reset').addEventListener('click', () => { rotate.value = 0; setZoom(1); });
  rotate.addEventListener('input', update);
  pills.forEach((pill) => pill.addEventListener('click', () => show(pill)));
  new ResizeObserver(drawLeader).observe(view);

  show(pills[0]);
})();

// Focus geometry works for pointer, keyboard, touch and programmatic focus.
// The scene owns the gaze envelope and pose. No form text leaves this adapter.
export function contactFocusTarget(field, head) {
  const x = field.left + Math.min(field.width * .35, 160);
  const y = field.top + Math.min(field.height / 2, 24);
  const dx = x - (head.left + head.width / 2);
  const dy = y - (head.top + head.height / 2);
  const clamp = value => Math.max(-1, Math.min(1, value));
  return {x: clamp(dx / 220), y: clamp(Math.atan2(dy, Math.max(100, Math.abs(dx))) / (Math.PI / 3))};
}

export function bindContactFocus(form, host, player) {
  if (!form || !host) return () => {};
  let active = null, measurement = 0, animation = 0, previous = 0, disposed = false;
  let current = {x: 1, y: -.5}, target = {...current};
  const isField = value => value?.matches?.('input:not([tabindex="-1"]),textarea') && form.contains(value);
  function animate(now) {
    animation = 0;
    if (disposed) return;
    const step = previous ? Math.min(1, (now - previous) / 70) : .35;
    previous = now;
    let moving = false;
    for (const axis of ['x', 'y']) {
      current[axis] += (target[axis] - current[axis]) * step;
      if (Math.abs(target[axis] - current[axis]) < .003) current[axis] = target[axis];
      else moving = true;
      player.controller.setInput('wwzard', 'focus' + axis.toUpperCase(), current[axis]);
    }
    if (player.controller.reducedMotion) player.setInput('wwzard', 'focusY', current.y);
    if (moving) animation = requestAnimationFrame(animate);
    else previous = 0;
  }
  function measure() {
    measurement = 0;
    if (disposed || !active || document.hidden) return;
    const neck = host.querySelector('[data-part="neck"]');
    if (!neck) return;
    target = contactFocusTarget(active.getBoundingClientRect(), neck.getBoundingClientRect());
    if (!animation) animation = requestAnimationFrame(animate);
  }
  function layout() { if (active && !measurement) measurement = requestAnimationFrame(measure); }
  const resize = new ResizeObserver(layout);
  resize.observe(form); resize.observe(host);
  function focus(event) {
    if (!isField(event.target)) return;
    if (active) resize.unobserve(active);
    active = event.target; resize.observe(active);
    measure(); player.dispatch('field-focus');
  }
  function blur(event) {
    if (isField(event?.relatedTarget)) return;
    if (active) resize.unobserve(active);
    active = null; player.dispatch('field-blur');
    cancelAnimationFrame(measurement); cancelAnimationFrame(animation);
    measurement = animation = previous = 0;
  }
  const visibility = () => { if (document.hidden) blur(); else if (isField(document.activeElement)) focus({target: document.activeElement}); };
  form.addEventListener('focusin', focus); form.addEventListener('focusout', blur);
  window.addEventListener('blur', blur); window.addEventListener('resize', layout);
  document.addEventListener('scroll', layout, true); document.addEventListener('visibilitychange', visibility);
  if (isField(document.activeElement)) focus({target: document.activeElement});
  return () => {
    disposed = true; blur(); resize.disconnect();
    form.removeEventListener('focusin', focus); form.removeEventListener('focusout', blur);
    window.removeEventListener('blur', blur); window.removeEventListener('resize', layout);
    document.removeEventListener('scroll', layout, true); document.removeEventListener('visibilitychange', visibility);
  };
}

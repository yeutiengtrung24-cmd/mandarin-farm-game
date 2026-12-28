// Orbit camera controls (mouse drag + touch pinch/drag): enables free 3D rotation on top of quarter-turns.
// Integrates with existing camera.orbit() API from render/camera.js (wave 4 wish H).
//
// Usage:
//   const controls = createOrbitControls({ camera, canvas, element })
//   controls.enable()
//   controls.disable()
//   controls.update(dt) // call in render loop if needed for inertia

const ORBIT_CONFIG = Object.freeze({
  // Mouse: right-drag rotates, wheel zooms
  mouseButton: 2, // right button
  // Touch: two-finger drag rotates, pinch zooms, single-finger pan (existing controller handles pan)
  touchRotate: 2, // two fingers
  touchZoom: true, // pinch
  // Sensitivity
  rotateSpeed: 0.005, // radians per pixel
  zoomSpeed: 0.001, // radians per pixel (pitch) or distance multiplier
  pinchZoomFactor: 0.001, // distance multiplier per pixel delta
  // Damping for smooth feel
  damping: 0.1, // inertia factor (0 = no damping, 1 = instant)
  minDistance: 18, // from camera.js CAM.minDist
  maxDistance: 90, // from camera.js CAM.maxDist
});

function createOrbitControls({ camera, canvas, element = canvas, config = {} }) {
  const cfg = { ...ORBIT_CONFIG, ...config };
  let enabled = false;
  
  // State
  let lastPointer = null; // { x, y, type, buttons }
  let pointers = new Map(); // pointerId -> { x, y }
  let targetYaw = 0;
  let targetPitch = 0;
  let targetDist = camera.get().dist;
  let velocity = { yaw: 0, pitch: 0, dist: 0 };
  let isRotating = false;
  let isZooming = false;
  let initialPinchDist = 0;
  let initialDist = 0;

  function getPointerPos(e) {
    const rect = element.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function onMouseDown(e) {
    if (!enabled) return;
    if (e.button !== cfg.mouseButton) return;
    e.preventDefault();
    lastPointer = { x: e.clientX, y: e.clientY, type: 'mouse', buttons: e.buttons };
    isRotating = true;
    velocity = { yaw: 0, pitch: 0, dist: 0 };
  }

  function onMouseMove(e) {
    if (!enabled || !isRotating || !lastPointer) return;
    if (e.buttons !== cfg.mouseButton) { isRotating = false; return; }
    e.preventDefault();
    
    const dx = e.clientX - lastPointer.x;
    const dy = e.clientY - lastPointer.y;
    
    // Apply rotation
    camera.orbit(-dx * cfg.rotateSpeed, dy * cfg.rotateSpeed);
    
    lastPointer = { x: e.clientX, y: e.clientY, type: 'mouse', buttons: e.buttons };
  }

  function onMouseUp(e) {
    if (!enabled) return;
    if (e.button === cfg.mouseButton) {
      isRotating = false;
      lastPointer = null;
    }
  }

  function onPointerDown(e) {
    if (!enabled) return;
    pointers.set(e.pointerId, getPointerPos(e));
    
    // Two-finger drag = rotate
    if (pointers.size === cfg.touchRotate) {
      isRotating = true;
      velocity = { yaw: 0, pitch: 0, dist: 0 };
      // Calculate initial center
      const pts = Array.from(pointers.values());
      lastPointer = {
        x: (pts[0].x + pts[1].x) / 2,
        y: (pts[0].y + pts[1].y) / 2,
        type: 'touch'
      };
    }
  }

  function onPointerMove(e) {
    if (!enabled) return;
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, getPointerPos(e));
    
    // Two-finger rotate
    if (pointers.size === cfg.touchRotate && isRotating) {
      const pts = Array.from(pointers.values());
      const cx = (pts[0].x + pts[1].x) / 2;
      const cy = (pts[0].y + pts[1].y) / 2;
      
      if (lastPointer) {
        const dx = cx - lastPointer.x;
        const dy = cy - lastPointer.y;
        camera.orbit(-dx * cfg.rotateSpeed, dy * cfg.rotateSpeed);
      }
      
      lastPointer = { x: cx, y: cy, type: 'touch' };
    }
    
    // Pinch zoom
    if (pointers.size === 2 && cfg.touchZoom) {
      const pts = Array.from(pointers.values());
      const dx = pts[0].x - pts[1].x;
      const dy = pts[0].y - pts[1].y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      if (initialPinchDist === 0) {
        initialPinchDist = dist;
        initialDist = camera.get().dist;
      } else {
        const delta = dist - initialPinchDist;
        const factor = 1 + delta * cfg.pinchZoomFactor;
        const newDist = clamp(initialDist / factor, cfg.minDistance, cfg.maxDistance);
        const zoomFactor = newDist / camera.get().dist;
        camera.zoom(zoomFactor);
      }
    }
  }

  function onPointerUp(e) {
    if (!enabled) return;
    pointers.delete(e.pointerId);
    
    if (pointers.size < cfg.touchRotate) {
      isRotating = false;
      lastPointer = null;
    }
    
    if (pointers.size < 2) {
      initialPinchDist = 0;
      initialDist = 0;
    }
  }

  function onWheel(e) {
    if (!enabled) return;
    // Let existing controller handle wheel zoom if they want, or intercept here
    // For now, let controller handle it (it already does via camera.zoom)
    // Uncomment to override:
    // e.preventDefault();
    // const factor = e.deltaY > 0 ? 1.12 : 1 / 1.12;
    // camera.zoom(factor);
  }

  function clamp(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }

  function enable() {
    if (enabled) return;
    enabled = true;
    
    // Mouse
    element.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    
    // Touch (pointer events for better mobile support)
    element.addEventListener('pointerdown', onPointerDown);
    element.addEventListener('pointermove', onPointerMove);
    element.addEventListener('pointerup', onPointerUp);
    element.addEventListener('pointercancel', onPointerUp);
    element.addEventListener('pointerleave', onPointerUp);
    
    // Wheel
    element.addEventListener('wheel', onWheel, { passive: false });
  }

  function disable() {
    if (!enabled) return;
    enabled = false;
    
    element.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);
    
    element.removeEventListener('pointerdown', onPointerDown);
    element.removeEventListener('pointermove', onPointerMove);
    element.removeEventListener('pointerup', onPointerUp);
    element.removeEventListener('pointercancel', onPointerUp);
    element.removeEventListener('pointerleave', onPointerUp);
    
    element.removeEventListener('wheel', onWheel);
    
    pointers.clear();
    isRotating = false;
    lastPointer = null;
  }

  function update(dt) {
    // Optional: apply inertia if we add it later
    // Currently camera.js handles its own damping
  }

  function reset() {
    camera.resetOrbit();
  }

  return {
    enable,
    disable,
    update,
    reset,
    get enabled() { return enabled; },
    get isRotating() { return isRotating; },
  };
}

export { createOrbitControls };

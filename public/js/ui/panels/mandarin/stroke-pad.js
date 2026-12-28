// StrokePad — bảng viết chữ Hán tương tác: tô theo đúng thứ tự nét trên canvas.
// Dữ liệu nét: char.strokes[].d là SVG path; char.vb = viewBox của path (mặc định 200 —
// 8 chữ khóa học của data.js; chunk /strokes/chunk-NN.json dùng 1024 — makemeahanzi).
// Cơ chế chấm điểm: lấy mẫu ~28 điểm dọc mỗi path (SVGPathElement.getPointAtLength),
// nét được coi là "xong" khi >=62% điểm mẫu có mực vẽ trong bán kính cho phép,
// tính trên các điểm mực vẽ SAU khi nét trước hoàn thành -> ép đúng thứ tự nét.
// DOM: mount vào popup .mft-pop; pointer events hỗ trợ chuột + cảm ứng.

const SAMPLES = 28;             // điểm mẫu mỗi nét
const COVER = 0.62;             // tỉ lệ điểm mẫu phải có mực

const SVGNS = 'http://www.w3.org/2000/svg';

/** Sample `n` điểm dọc path `d` (toạ độ VB). Trả về [] nếu path lỗi. */
function samplePath(d, n = SAMPLES) {
  try {
    const svg = document.createElementNS(SVGNS, 'svg');
    const p = document.createElementNS(SVGNS, 'path');
    p.setAttribute('d', d);
    svg.append(p);
    document.body.append(svg);
    const len = p.getTotalLength();
    const pts = [];
    for (let i = 0; i < n; i++) pts.push(p.getPointAtLength((len * i) / (n - 1)));
    svg.remove();
    return pts;
  } catch { return []; }
}

/**
 * Tạo StrokePad.
 * @param {object} char { hanzi, pinyin, meaning, strokes: [{d,label}] }
 * @param {object} opts { onDone(ok:boolean), onClose() }
 * @returns {HTMLElement}
 */
export function createStrokePad(char, { onDone, onClose } = {}) {
  const vb = char.vb ?? 200;                    // viewBox của path data (200 khóa học / 1024 makemeahanzi)
  const HIT_R = vb * 0.1;                       // bán kính chấp nhận mực (tỉ lệ viewBox)
  const LINE_W = vb * 0.07;                     // độ dày nét user vẽ
  const strokes = (char.strokes ?? []).filter((s) => s?.d);
  const samples = strokes.map((s) => samplePath(s.d));
  const usable = samples.every((p) => p.length > 1);

  const el = document.createElement('div');
  el.className = 'mft-pad';
  el.innerHTML = `
    <div class="mft-pad-head">
      <span class="mft-pad-hanzi">${char.hanzi}</span>
      <span class="mft-pad-info">${char.pinyin ?? ''}${char.meaning ? ` · ${char.meaning}` : ''}</span>
      <button type="button" class="mft-x" data-act="close" aria-label="Đóng">✕</button>
    </div>
    <div class="mft-pad-stage">
      <canvas class="mft-pad-canvas" width="440" height="440"></canvas>
      <div class="mft-pad-hint" data-hint></div>
    </div>
    <div class="mft-pad-foot">
      <span class="mft-pad-step" data-step></span>
      <button type="button" class="mft-pad-clear" data-act="clear">↺ Xóa nét</button>
      <button type="button" class="mft-pad-skip" data-act="skip">Bỏ qua</button>
    </div>`;

  const canvas = el.querySelector('.mft-pad-canvas');
  const ctx2d = canvas.getContext('2d');
  const hintEl = el.querySelector('[data-hint]');
  const stepEl = el.querySelector('[data-step]');
  const SCALE = canvas.width / vb;

  // ---- state ----------------------------------------------------------------------------------
  const ink = [];               // [{x,y}] — mọi điểm user vẽ (toạ độ VB)
  const done = new Array(strokes.length).fill(false);
  let cur = 0;                  // nét đang cần vẽ
  let inkStart = 0;             // mực bắt đầu tính cho nét hiện tại
  let drawing = false;
  let finished = false;

  // ---- vẽ --------------------------------------------------------------------------------------
  function drawGuide() {
    // nét hiện tại: path mờ đứt nét + chấm khởi đầu
    ctx2d.save();
    ctx2d.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx2d.clearRect(0, 0, vb, vb);
    ctx2d.lineCap = 'round'; ctx2d.lineJoin = 'round';
    // lưới mờ
    ctx2d.strokeStyle = 'rgba(67,48,43,0.06)'; ctx2d.lineWidth = 1;
    ctx2d.strokeRect(8, 8, vb - 16, vb - 16);
    // các nét đã xong: tô đậm màu accent
    for (let i = 0; i < strokes.length; i++) {
      if (!done[i] || !samples[i].length) continue;
      ctx2d.beginPath();
      ctx2d.moveTo(samples[i][0].x, samples[i][0].y);
      for (const p of samples[i]) ctx2d.lineTo(p.x, p.y);
      ctx2d.strokeStyle = 'rgba(255,122,26,0.85)';
      ctx2d.lineWidth = LINE_W * 0.8;
      ctx2d.stroke();
    }
    // nét hiện tại: guide đứt nét + mũi tên hướng
    if (cur < strokes.length && samples[cur].length) {
      const pts = samples[cur];
      ctx2d.beginPath();
      ctx2d.moveTo(pts[0].x, pts[0].y);
      for (const p of pts) ctx2d.lineTo(p.x, p.y);
      ctx2d.setLineDash([7, 7]);
      ctx2d.strokeStyle = 'rgba(67,48,43,0.35)';
      ctx2d.lineWidth = 3;
      ctx2d.stroke();
      ctx2d.setLineDash([]);
      // chấm đầu nét
      ctx2d.beginPath();
      ctx2d.arc(pts[0].x, pts[0].y, 6, 0, Math.PI * 2);
      ctx2d.fillStyle = 'rgba(255,122,26,0.9)';
      ctx2d.fill();
    }
    ctx2d.restore();
  }

  function drawInk() {
    ctx2d.save();
    ctx2d.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx2d.lineCap = 'round'; ctx2d.lineJoin = 'round';
    ctx2d.strokeStyle = '#43302B';
    ctx2d.lineWidth = LINE_W;
    ctx2d.beginPath();
    ink.forEach((p, i) => { if (i === 0) ctx2d.moveTo(p.x, p.y); else ctx2d.lineTo(p.x, p.y); });
    ctx2d.stroke();
    ctx2d.restore();
  }

  function repaint() { drawGuide(); drawInk(); }

  function paintHint() {
    if (cur < strokes.length) {
      const s = strokes[cur];
      hintEl.textContent = `Nét ${cur + 1}/${strokes.length}${s.label ? `: ${s.label}` : ''} — tô theo đường đứt nét`;
      stepEl.textContent = `✍️ ${done.filter(Boolean).length}/${strokes.length} nét`;
    } else {
      hintEl.textContent = '✓ Hoàn thành chữ!';
      stepEl.textContent = '🌸';
    }
  }

  // ---- chấm nét -------------------------------------------------------------------------------
  function dist2(a, b) { const dx = a.x - b.x, dy = a.y - b.y; return dx * dx + dy * dy; }
  const HIT2 = HIT_R * HIT_R;

  /** coverage của nét i trên mực kể từ inkStart (ép thứ tự). */
  function coverage(i) {
    const pts = samples[i];
    const fresh = ink.slice(inkStart);
    if (!fresh.length) return 0;
    let hit = 0;
    for (const sp of pts) {
      for (const ip of fresh) if (dist2(sp, ip) < HIT2) { hit++; break; }
    }
    return hit / pts.length;
  }

  function checkStrokes() {
    let advanced = false;
    while (cur < strokes.length && coverage(cur) >= COVER) {
      done[cur] = true;
      cur++;
      inkStart = ink.length;
      advanced = true;
    }
    if (advanced) {
      repaint(); paintHint();
      if (cur >= strokes.length && !finished) {
        finished = true;
        el.classList.add('mft-pad-done');
        setTimeout(() => onDone?.(true), 450);
      }
    }
  }

  // ---- pointer --------------------------------------------------------------------------------
  function toVB(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * vb,
      y: ((e.clientY - r.top) / r.height) * vb,
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (finished || cur >= strokes.length) return;
    drawing = true;
    canvas.setPointerCapture(e.pointerId);
    const p = toVB(e);
    ink.push(p);
    repaint();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drawing || finished) return;
    const p = toVB(e);
    const last = ink[ink.length - 1];
    // nội suy để nét nhanh không bị đứt
    const steps = Math.max(1, Math.ceil(Math.hypot(p.x - last.x, p.y - last.y) / (vb / 60)));
    for (let i = 1; i <= steps; i++) {
      ink.push({ x: last.x + ((p.x - last.x) * i) / steps, y: last.y + ((p.y - last.y) * i) / steps });
    }
    repaint();
    checkStrokes();
  });
  const endStroke = () => { drawing = false; checkStrokes(); };
  canvas.addEventListener('pointerup', endStroke);
  canvas.addEventListener('pointercancel', endStroke);

  // ---- nút ------------------------------------------------------------------------------------
  el.querySelector('[data-act="close"]').addEventListener('click', () => { onClose?.(); });
  el.querySelector('[data-act="skip"]').addEventListener('click', () => { onDone?.(false); onClose?.(); });
  el.querySelector('[data-act="clear"]').addEventListener('click', () => {
    ink.length = 0; inkStart = 0;
    done.fill(false); cur = 0; finished = false;
    el.classList.remove('mft-pad-done');
    repaint(); paintHint();
  });

  if (!usable) {
    // thiếu path data: báo nhẹ, vẫn cho tô tự do
    hintEl.textContent = 'Chữ này chưa có dữ liệu nét — thử chữ khác nhé';
  }
  repaint(); paintHint();
  return el;
}

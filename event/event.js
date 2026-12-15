(() => {
  'use strict';
  const ENDPOINT = 'https://ops.dbartera.com/';
  const SITE = 'doan-riverpark';
  const { W, H, LINE, path } = window.doanSign;
  const $ = id => document.getElementById(id);
  const form = $('form'), state = $('state'), canvas = $('canvas'), submit = $('submit');
  const stamp = new Intl.DateTimeFormat('ko-KR', {timeZone:'Asia/Seoul', dateStyle:'long', timeStyle:'short'});
  let strokes = [], drawing = null, sending = false, requestId = '';

  async function request(url, options, milliseconds) {
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), milliseconds);
    try {
      const response = await fetch(url, {...options, signal:controller.signal, credentials:'omit', referrerPolicy:'no-referrer', cache:'no-store'});
      return await response.json();
    } finally { clearTimeout(timer); }
  }
  const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('');

  // ── 서명 칸: 좌표를 가로 1000 · 세로 500 기준 정수로 둔다(화면을 돌리거나 크기가 바뀌어도 그대로)
  function draw() {
    const box = canvas.getBoundingClientRect(), ratio = window.devicePixelRatio || 1;
    const w = Math.round(box.width * ratio), h = Math.round(box.height * ratio);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const pen = canvas.getContext('2d');
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, w, h);
    pen.setTransform(w / W, 0, 0, h / H, 0, 0);
    pen.lineWidth = LINE; pen.lineCap = pen.lineJoin = 'round'; pen.strokeStyle = '#17201b';
    pen.stroke(new Path2D(path(strokes)));
  }
  function point(event) {
    const box = canvas.getBoundingClientRect();
    const at = (value, size, max) => Math.min(max, Math.max(0, Math.round(value / size * max)));
    return [at(event.clientX - box.left, box.width, W), at(event.clientY - box.top, box.height, H)];
  }
  function extend(event) {
    const list = event.getCoalescedEvents?.() || [];
    for (const e of list.length ? list : [event]) {
      const [x, y] = point(e), n = drawing.length;
      if (Math.hypot(x - drawing[n - 2], y - drawing[n - 1]) >= 3) drawing.push(x, y);
    }
  }
  function signLength() {
    let sum = 0;
    for (const s of strokes) for (let i = 2; i < s.length; i += 2) sum += Math.hypot(s[i] - s[i - 2], s[i + 1] - s[i - 1]);
    return sum;
  }
  function clearSign() {
    strokes = []; drawing = null; $('pad-hint').hidden = false; $('clear').disabled = true; draw();
  }
  canvas.addEventListener('pointerdown', event => {
    if (drawing || sending || event.button > 0) return;
    event.preventDefault();
    if (strokes.length >= 150) return;
    document.activeElement?.blur?.();
    canvas.setPointerCapture(event.pointerId);
    drawing = point(event); drawing.pointer = event.pointerId; strokes.push(drawing);
    $('pad-hint').hidden = true; $('clear').disabled = false; fail('sign', ''); draw();
  });
  canvas.addEventListener('pointermove', event => {
    if (!drawing || event.pointerId !== drawing.pointer) return;
    extend(event); draw();
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(name, event => {
    if (drawing && event.pointerId === drawing.pointer) drawing = null;
  });
  canvas.addEventListener('touchstart', event => event.preventDefault(), {passive:false});
  $('clear').addEventListener('click', clearSign);
  new ResizeObserver(draw).observe(canvas);

  // ── 입력 확인
  function fail(field, message) {
    const note = $(field + '-error'); note.textContent = message; note.hidden = !message;
    const target = field === 'sign' ? $('pad') : $(field);
    if (message) target.setAttribute('aria-invalid', 'true'); else target.removeAttribute('aria-invalid');
    return message ? target : null;
  }
  const digits = () => $('phone').value.replace(/\D/g, '').replace(/^82(?=1)/, '0');
  function check() {
    const bad = [
      fail('name', $('name').value.trim() ? '' : '이름을 적어 주세요.'),
      fail('phone', /^0\d{8,10}$/.test(digits()) ? '' : '연락받을 전화번호를 적어 주세요.'),
      fail('agree', $('agree').checked ? '' : '동의해 주셔야 등록할 수 있습니다.'),
      fail('sign', signLength() >= W * .25 ? '' : strokes.length ? '서명을 조금 더 크게 써 주세요.' : '서명해 주세요.')
    ].find(Boolean);
    if (!bad) return true;
    bad.scrollIntoView({block:'center'});
    bad.focus?.({preventScroll:true});
    return false;
  }
  $('name').addEventListener('input', () => fail('name', ''));
  $('phone').addEventListener('input', () => fail('phone', ''));
  $('agree').addEventListener('change', () => fail('agree', ''));

  // 서명할 때 화면에 떠 있던 동의서 글을 그대로 함께 보낸다
  const text = el => el.textContent.replace(/\s+/g, ' ').trim();
  const consent = () => ({
    title: text($('doc-title')),
    rows: [...$('doc').querySelectorAll('dl > div')].map(row => [text(row.querySelector('dt')), text(row.querySelector('dd')), row.classList.contains('strong') ? 1 : 0]),
    notes: [...$('doc').querySelectorAll('.note')].map(text),
    agree: text($('agree-text')), option: text($('mkt-text'))
  });

  function say(message) { state.textContent = message; state.hidden = !message; }
  function close(message) { form.hidden = true; $('retry').hidden = false; say(message); }
  async function connect() {
    $('retry').hidden = true; say('등록 화면을 준비하고 있습니다.');
    try {
      const status = await request(ENDPOINT + '?a=status&site=' + SITE, {}, 8000);
      if (status.ok !== true || status.status !== 'active' || status.sign !== true) throw new Error('unavailable');
      say(''); form.hidden = false; requestId = newId(); draw();
    } catch { close('지금은 온라인 등록을 받을 수 없습니다. 1551-5329로 전화해 주세요.'); }
  }
  $('retry').addEventListener('click', connect);

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending || !check()) return;
    sending = true; submit.disabled = $('clear').disabled = true; submit.textContent = '등록하고 있습니다'; form.setAttribute('aria-busy', 'true'); say('');
    const name = $('name').value.trim();
    const data = {
      kind:'invest', subject:'이벤트 등록', page:'이벤트 등록', name, phone:digits(), agree:true, mkt:$('mkt').checked,
      brief:'개인정보 수집·이용 동의서에 서명', req:requestId, doc:consent(), sign:{w:W, h:H, s:strokes.map(s => [...s])}
    };
    try {
      const saved = await request(ENDPOINT, {method:'POST', headers:{'Content-Type':'text/plain;charset=UTF-8'}, body:JSON.stringify({a:'inq', site:SITE, data})}, 15000);
      if (saved.ok !== true || saved.signed !== true) {
        if (saved.err === 'closed') return close('지금은 온라인 등록을 받을 수 없습니다. 1551-5329로 전화해 주세요.');
        say(saved.err === 'busy' ? '등록하는 분이 많습니다. 잠시 뒤 다시 눌러 주세요.' : saved.err === 'sign' ? '서명을 지우고 다시 써 주세요.' : saved.err === 'invalid' ? '이름과 연락처를 확인해 주세요.' : '등록하지 못했습니다. 잠시 뒤 다시 눌러 주세요.');
        return;
      }
      $('done-name').textContent = name; $('done-id').textContent = saved.id; $('done-at').textContent = stamp.format(new Date(saved.at));
      form.reset(); clearSign(); form.hidden = true; $('done').hidden = false; requestId = '';
      document.body.classList.add('is-done'); window.scrollTo(0, 0); $('done-title').focus({preventScroll:true});
    } catch {
      // 응답을 못 받은 경우: 같은 번호(req)로 다시 보내므로 이미 저장됐어도 두 건이 되지 않는다
      say('연결이 끊겨 등록을 확인하지 못했습니다. 등록하기를 다시 눌러 주세요.');
    } finally {
      sending = false; submit.disabled = false; submit.textContent = '등록하기'; $('clear').disabled = !strokes.length; form.removeAttribute('aria-busy');
      if (state.textContent && !form.hidden) state.scrollIntoView({block:'center'});
    }
  });
  $('again').addEventListener('click', () => {
    $('done').hidden = true; document.body.classList.remove('is-done');
    for (const id of ['done-name', 'done-id', 'done-at']) $(id).textContent = '';
    connect().then(() => { if (!form.hidden) $('name').focus(); });
  });
  connect();
})();

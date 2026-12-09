/* Đồng bộ tiến độ theo tài khoản + ghi số liệu thống kê (DAC-TA mục 6).

   localStorage vẫn là bản làm việc của phần ôn tập (js/practice/ontap.js, khoá cccm.<uid>.<môn>_<loại>).
   Lớp này giữ thêm "bản chung" (base) = nội dung máy chủ ở lần đồng bộ gần nhất (cccm.<uid>.__base.<môn>)
   và gộp 3 bên: base / máy này / máy chủ — nên đồng bộ bao nhiêu lần cũng không cộng trùng, và thao tác
   xoá trên máy này (bỏ đánh dấu, "Xóa tiến độ") cũng xoá được trên máy chủ.

   Cách gộp theo loại dữ liệu (giống quy tắc gopVeThietBi() của bản cũ, thêm phần "đã xoá"):
     stats      cộng dồn: máy chủ + (máy này − base), từng câu, từng trường số
     history    hợp các lượt thi, bỏ lượt máy này đã xoá, mới nhất trước, tối đa 100
     bookmarks, marks   tập hợp: thêm mục mới của máy này, bỏ mục máy này đã xoá
     overrides  từng câu: máy này đổi thì lấy máy này, không thì lấy máy chủ
     resume, session, cài đặt   lấy bản mới nhất (máy này đổi → máy này, trừ khi máy chủ cũng đổi và mới hơn)

   Máy chủ: users/{uid}/progress/{môn} = {v, sid, data: chuỗi JSON, tóm tắt, updatedAt}; cài đặt chung ở progress/_app.
   Thống kê ghi theo từng lần trả lời / nộp bài (hàng chờ cccm.<uid>.__q), đẩy cùng tiến độ trong 1 transaction:
     activity/{uid}_{yyyymmdd}   số câu làm / đúng trong ngày, theo môn
     qstats/{môn}                số lượt làm / sai từng câu, toàn hệ thống
     exams/{uid}_{môn}_{lúc bắt đầu}   mỗi bài thi thử: điểm, thời gian, các câu sai

   Lúc nào đồng bộ: mở app (kéo về trước khi phần ôn tập chạy) · ~5 phút sau thay đổi đầu tiên (chỉ đổi vị trí đang học: ~10 phút) ·
   ngay sau khi nộp bài thi ·
   khi ẩn tab · trước khi đăng xuất · bấm "Đồng bộ ngay". Lỗi mạng thì dữ liệu vẫn ở máy này và tự gửi lại lần sau. */

const SUBJ_KINDS = { history: 'hist', stats: 'sum', overrides: 'obj', bookmarks: 'set', marks: 'set', resume: 'lww', session: 'lww' };
const APP = '_app';
const APP_KINDS = { lastProgram: 'lww', luyenView: 'lww', examView: 'lww', discCollapsed: 'lww' };
const kindsOf = sid => (sid === APP ? APP_KINDS : SUBJ_KINDS);
const SUBJ_RE = new RegExp('^(.+)_(' + Object.keys(SUBJ_KINDS).join('|') + ')$');

const PUSH_DELAY = 5 * 60e3;     // gom thay đổi ~5 phút một lần (hạn mức ghi của gói Spark: ~3 lượt ghi / lần gửi)
const SOON = 4e3;                // sau khi nộp bài / khi mở app còn thay đổi chưa gửi
const LAZY = 10 * 60e3;          // chỉ đổi vị trí đang học / cài đặt (resume, session…): không vội, đi kèm lượt gửi khác
const PULL_TIMEOUT = 10e3;       // mở app: chờ kéo tiến độ tối đa 10 giây rồi chạy bằng dữ liệu trên máy

/* ======================= gộp 3 bên (hàm thuần) ======================= */
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
export function norm(kind, v) {
  if (kind === 'sum' || kind === 'obj') return isObj(v) ? v : {};
  if (kind === 'hist' || kind === 'set') return Array.isArray(v) ? v : [];
  return v === undefined ? null : v;
}
const isEmpty = v => v == null || (Array.isArray(v) ? !v.length : isObj(v) && !Object.keys(v).length);
/* so sánh không phụ thuộc thứ tự khoá */
export function stable(v) {
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  if (isObj(v)) return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}
const histId = h => (isObj(h) ? [h.date, h.correct, h.total, h.pct].join('|') : stable(h));
/* mốc thời gian của resume / session (bài thi dở, phiên luyện đề) */
function tsOf(v) {
  if (!isObj(v)) return 0;
  const l = v.luyen, e = v.exam;
  return Math.max(+v.ts || 0, (isObj(l) && +l.ts) || 0, (isObj(e) && (+e.ts || +e.start)) || 0);
}

export function merge3(kind, base, local, server) {
  base = norm(kind, base); local = norm(kind, local); server = norm(kind, server);
  switch (kind) {
    case 'sum': {
      const out = {};
      for (const id of new Set([...Object.keys(server), ...Object.keys(local), ...Object.keys(base)])) {
        const b = isObj(base[id]) ? base[id] : {}, l = isObj(local[id]) ? local[id] : {}, s = isObj(server[id]) ? server[id] : {};
        const r = Object.assign({}, s, id in local ? l : {});
        let any = false;
        for (const f of new Set([...Object.keys(b), ...Object.keys(l), ...Object.keys(s)])) {
          if (typeof b[f] !== 'number' && typeof l[f] !== 'number' && typeof s[f] !== 'number') continue;
          r[f] = Math.max(0, (+s[f] || 0) + (+l[f] || 0) - (+b[f] || 0));
          if (r[f]) any = true;
        }
        if (any) out[id] = r;
      }
      return out;
    }
    case 'hist':
    case 'set': {
      const key = kind === 'hist' ? histId : stable;
      const bk = new Set(base.map(key)), lk = new Set(local.map(key));
      const seen = new Set(), out = [];
      const add = x => { const k = key(x); if (!seen.has(k)) { seen.add(k); out.push(x); } };
      server.forEach(x => { const k = key(x); if (!(bk.has(k) && !lk.has(k))) add(x); });   // bỏ mục máy này đã xoá
      local.forEach(x => { if (!bk.has(key(x))) add(x); });                               // thêm mục mới của máy này
      if (kind === 'hist') { out.sort((a, b) => ((b && b.date) || 0) - ((a && a.date) || 0)); out.splice(100); }
      return out;
    }
    case 'obj': {
      const out = { ...server };
      for (const k of new Set([...Object.keys(base), ...Object.keys(local)])) {
        if (stable(local[k]) === stable(base[k])) continue;
        if (local[k] === undefined) delete out[k]; else out[k] = local[k];
      }
      return out;
    }
    default: {
      const L = stable(local), B = stable(base);
      if (L === B) return server;
      if (stable(server) !== B && tsOf(server) > tsOf(local)) return server;
      return local;
    }
  }
}
export function mergeDoc(sid, base, local, server) {
  const out = {};
  for (const [k, kind] of Object.entries(kindsOf(sid))) {
    const v = merge3(kind, base && base[k], local && local[k], server && server[k]);
    if (!isEmpty(v)) out[k] = v;
  }
  return out;
}
export function sameDoc(sid, a, b) {
  return Object.entries(kindsOf(sid)).every(([k, kind]) => stable(norm(kind, a && a[k])) === stable(norm(kind, b && b[k])));
}
function summaryOf(sid, d) {
  if (sid === APP) return {};
  const h = norm('hist', d.history), s = norm('sum', d.stats);
  let seen = 0, correct = 0;
  Object.values(s).forEach(x => { if (isObj(x)) { seen += +x.seen || 0; correct += +x.correct || 0; } });
  return { exams: h.length, best: h.reduce((m, x) => Math.max(m, (x && +x.pct) || 0), 0), practiced: Object.keys(s).length, seen, correct };
}

/* ======================= đồng bộ một tài khoản ======================= */
export function createSync(be, uid) {
  const pre = 'cccm.' + uid + '.';
  const BASE = pre + '__base.', QKEY = pre + '__q';
  const st = { stopped: false, timer: null, due: 0, busy: null, again: false, last: 0, error: '', pulling: false, pending: false, denied: false };
  const hooks = () => window.__CCCM_PRACTICE || {};
  const LSx = window.localStorage;

  /* ---- đọc / ghi localStorage ---- */
  const lkey = (sid, k) => pre + (sid === APP ? k : sid + '_' + k);
  function readLocal(sid) {                     // null = có giá trị hỏng → không đồng bộ môn này (tránh xoá nhầm trên máy chủ)
    const o = {};
    for (const k of Object.keys(kindsOf(sid))) {
      const raw = LSx.getItem(lkey(sid, k));
      if (raw == null) continue;
      try { o[k] = JSON.parse(raw); } catch (e) { return null; }
    }
    return o;
  }
  /* ghi bản đã gộp; trả về các khoá (theo cách gọi của ontap.js) thật sự đổi nội dung */
  function writeLocal(sid, doc) {
    const changed = [];
    for (const k of Object.keys(kindsOf(sid))) {
      const key = lkey(sid, k), raw = LSx.getItem(key), v = doc[k];
      let old = null;
      if (raw != null) { try { old = JSON.parse(raw); } catch (e) { old = undefined; } }
      if (old !== undefined && stable(isEmpty(old) ? null : old) === stable(isEmpty(v) ? null : v)) continue;
      if (isEmpty(v)) LSx.removeItem(key); else LSx.setItem(key, JSON.stringify(v));
      changed.push(sid === APP ? k : sid + '_' + k);
    }
    return changed;
  }
  function readBase(sid) { try { return JSON.parse(LSx.getItem(BASE + sid)) || null; } catch (e) { return null; } }
  function writeBase(sid, doc) { if (isEmpty(doc)) LSx.removeItem(BASE + sid); else LSx.setItem(BASE + sid, JSON.stringify(doc)); }
  function allSids() {
    const s = new Set();
    for (let i = 0; i < LSx.length; i++) {
      const k = LSx.key(i);
      if (!k || !k.startsWith(pre)) continue;
      const rest = k.slice(pre.length);
      if (rest.startsWith('__base.')) { s.add(rest.slice(7)); continue; }
      if (rest.startsWith('__')) continue;
      if (rest in APP_KINDS) { s.add(APP); continue; }
      const m = SUBJ_RE.exec(rest);
      if (m) s.add(m[1]);
    }
    return [...s];
  }
  const dirtySids = () => allSids().filter(sid => { const L = readLocal(sid); return L && !sameDoc(sid, readBase(sid), L); });

  /* ---- hàng chờ thống kê ---- */
  const emptyQ = () => ({ act: {}, qs: {}, ex: [] });
  function readQ() { try { const q = JSON.parse(LSx.getItem(QKEY)); return q && q.act ? q : emptyQ(); } catch (e) { return emptyQ(); } }
  function writeQ(q) { if (!Object.keys(q.act).length && !Object.keys(q.qs).length && !q.ex.length) LSx.removeItem(QKEY); else LSx.setItem(QKEY, JSON.stringify(q)); }
  const qEmpty = q => !Object.keys(q.act).length && !Object.keys(q.qs).length && !q.ex.length;
  function today() { const d = new Date(); return String(d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate()); }
  function addAnswer(q, sid, qid, ok) {
    const day = today();
    const a = ((q.act[day] = q.act[day] || {})[sid] = q.act[day][sid] || { n: 0, c: 0 });
    a.n++; if (ok) a.c++;
    const e = ((q.qs[sid] = q.qs[sid] || {})[qid] = q.qs[sid][qid] || { n: 0, w: 0 });
    e.n++; if (!ok) e.w++;
  }
  /* sau khi gửi xong: trừ phần đã gửi khỏi hàng chờ hiện tại (có thể đã có thêm câu trả lời trong lúc gửi) */
  function subtractQ(sent) {
    const q = readQ();
    for (const [day, subj] of Object.entries(sent.act)) for (const [sid, v] of Object.entries(subj)) {
      const a = q.act[day] && q.act[day][sid]; if (!a) continue;
      a.n -= v.n; a.c -= v.c;
      if (a.n <= 0) delete q.act[day][sid];
      if (!Object.keys(q.act[day]).length) delete q.act[day];
    }
    for (const [sid, m] of Object.entries(sent.qs)) for (const [qid, v] of Object.entries(m)) {
      const e = q.qs[sid] && q.qs[sid][qid]; if (!e) continue;
      e.n -= v.n; e.w -= v.w;
      if (e.n <= 0) delete q.qs[sid][qid];
      if (!Object.keys(q.qs[sid]).length) delete q.qs[sid];
    }
    const ids = new Set(sent.ex.map(x => x.id));
    q.ex = q.ex.filter(x => !ids.has(x.id));
    writeQ(q);
  }
  function statsOut(q) {
    return {
      activity: Object.entries(q.act).map(([day, subjects]) => ({ day, subjects })),
      qstats: q.qs,
      exams: q.ex,
    };
  }

  /* ---- khoá giữa các tab cùng tài khoản (2 tab đồng bộ cùng lúc sẽ cộng trùng) ---- */
  const withLock = fn => (navigator.locks && navigator.locks.request ? navigator.locks.request('cccm-sync:' + uid, fn) : fn());

  function refresh(keys) { const f = hooks().refresh; if (keys.length && typeof f === 'function') { try { f(keys); } catch (e) { console.warn(e); } } }

  /* ---- kéo về khi mở app ---- */
  async function pull() {
    st.pulling = true; paint();
    try {
      await withLock(async () => {
        const server = await be.getProgress(uid);
        const keys = [];
        for (const sid of new Set([...Object.keys(server), ...allSids()])) {
          const L = readLocal(sid);
          if (!L) continue;
          const V = mergeDoc(sid, null, null, server[sid] || {});   // chuẩn hoá
          keys.push(...writeLocal(sid, mergeDoc(sid, readBase(sid), L, V)));
          writeBase(sid, V);
        }
        refresh(keys);
      });
      st.last = Date.now(); st.error = '';
      if (dirtySids().length || !qEmpty(readQ())) { st.pending = true; schedule(SOON); }
    } catch (e) {
      console.warn('Kéo tiến độ:', e);
      st.error = errText(e);
      if (isDenied(e)) st.denied = true;
      schedule(PUSH_DELAY);
    } finally { st.pulling = false; paint(); }
  }

  /* ---- đẩy lên ---- */
  async function doPush() {
    const sids = dirtySids(), q0 = readQ();
    if (!sids.length && qEmpty(q0)) return;
    const snap = {}, bases = {};
    sids.forEach(s => { snap[s] = readLocal(s); bases[s] = readBase(s); });
    const out = await be.commitProgress(uid, sids, server => {
      const docs = {};
      for (const s of sids) {
        const data = mergeDoc(s, bases[s], snap[s], server[s] || {});
        docs[s] = { data, summary: summaryOf(s, data) };
      }
      return { docs, ...statsOut(q0) };
    });
    const keys = [];
    for (const s of sids) {
      const M = out.docs[s].data;
      const L2 = readLocal(s);                        // máy này có thể đã đổi thêm trong lúc gửi
      keys.push(...writeLocal(s, L2 ? mergeDoc(s, snap[s], L2, M) : M));
      writeBase(s, M);
    }
    subtractQ(q0);
    refresh(keys);
  }
  async function push() {
    clearTimeout(st.timer); st.timer = null; st.due = 0;
    if (st.stopped) return;
    if (st.busy) { st.again = true; return st.busy; }
    st.busy = (async () => {
      try {
        await withLock(doPush);
        st.last = Date.now(); st.error = ''; st.denied = false;
        st.pending = !!(dirtySids().length || !qEmpty(readQ()));
      } catch (e) {
        console.warn('Đồng bộ tiến độ:', e);
        st.error = errText(e);
        st.denied = isDenied(e);
        if (!st.denied) schedule(PUSH_DELAY);           // lỗi mạng: thử lại sau; bị từ chối: chờ thay đổi tiếp theo / bấm lại
      } finally {
        st.busy = null; paint();
        if (st.again) { st.again = false; schedule(SOON); }
      }
    })();
    paint();
    return st.busy;
  }
  function schedule(ms) {
    if (st.stopped) return;
    const at = Date.now() + ms;
    if (st.timer && st.due <= at) return;
    clearTimeout(st.timer);
    st.due = at;
    st.timer = setTimeout(push, ms);
  }

  /* ---- trạng thái hiện ở thẻ "Tiến độ & sao lưu" (#syncStatus trong ontap.html) ---- */
  function paint() {
    const el = document.getElementById('syncStatus');
    if (!el) return;
    const hm = t => new Date(t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    let s;
    if (st.pulling) s = 'Đang tải tiến độ từ máy chủ…';
    else if (st.busy) s = 'Đang đồng bộ…';
    else if (st.error) s = `⚠️ Chưa đồng bộ được: ${st.error}. Tiến độ vẫn lưu trên máy này${st.denied ? '' : ' và sẽ tự gửi lại'}.`;
    else if (st.last) s = `✓ Đã đồng bộ lúc ${hm(st.last)}.` + (st.pending ? ' Có thay đổi mới — sẽ tự gửi trong vài phút.' : '');
    else s = st.pending ? 'Có thay đổi chưa gửi — sẽ tự gửi trong vài phút.' : '';
    el.textContent = s;
    el.classList.toggle('warn', !!st.error);
  }
  function errText(e) {
    if (isDenied(e)) return 'tài khoản không còn quyền ghi (hết hạn / bị chặn?)';
    if (e && (e.code === 'unavailable' || e.code === 'deadline-exceeded' || !navigator.onLine)) return 'mất kết nối mạng';
    return (e && (e.code || e.message)) || 'lỗi không rõ';
  }
  const isDenied = e => !!(e && e.code === 'permission-denied');

  /* ---- các điểm nối với ontap.js (qua window.__CCCM_PRACTICE) ---- */
  function onChange(k) {
    if (st.stopped) return;
    if (!(k in APP_KINDS) && !SUBJ_RE.test(k)) return;      // feedback… không thuộc tiến độ
    if (!st.pending) { st.pending = true; paint(); }
    const m = SUBJ_RE.exec(k), lww = !m || SUBJ_KINDS[m[2]] === 'lww';
    schedule(m && m[2] === 'history' ? SOON : lww ? LAZY : PUSH_DELAY);
  }
  function onAnswer(sid, qid, ok) {
    if (st.stopped) return;
    const q = readQ(); addAnswer(q, String(sid), String(qid), !!ok); writeQ(q);
    if (!st.pending) { st.pending = true; paint(); }
    schedule(PUSH_DELAY);
  }
  function onExam(sid, r) {
    if (st.stopped) return;
    const q = readQ();
    (r.results || []).forEach(([qid, ok]) => addAnswer(q, String(sid), String(qid), !!ok));
    q.ex.push({
      id: `${uid}_${sid}_${r.start}`, sid: String(sid), start: r.start, date: r.date,
      correct: r.correct, total: r.total, pct: r.pct, pass: !!r.pass, dur: r.dur, answered: r.answered,
      wrong: (r.results || []).filter(x => !x[1]).map(x => x[0]),
    });
    writeQ(q);
    if (!st.pending) { st.pending = true; paint(); }
    schedule(SOON);
  }

  const onHide = () => { if (document.visibilityState === 'hidden' && st.pending) setTimeout(push, 0); };   // sau khi ontap.js ghi nốt phiên
  const onClick = e => { if (e.target && e.target.closest && e.target.closest('#syncNow')) { st.pending = true; push(); } };

  return {
    /* mở app: kéo tiến độ về trước khi phần ôn tập chạy; quá PULL_TIMEOUT thì chạy tiếp, lượt kéo vẫn hoàn tất sau */
    start() {
      document.addEventListener('visibilitychange', onHide);
      document.addEventListener('click', onClick);
      return Promise.race([pull(), new Promise(r => setTimeout(r, PULL_TIMEOUT))]);
    },
    stop() {
      st.stopped = true; clearTimeout(st.timer);
      document.removeEventListener('visibilitychange', onHide);
      document.removeEventListener('click', onClick);
    },
    /* trước khi đăng xuất */
    async flush() {
      if (st.busy) await st.busy;
      if (st.pending || dirtySids().length || !qEmpty(readQ())) await push();
    },
    onChange, onAnswer, onExam, paint,
  };
}

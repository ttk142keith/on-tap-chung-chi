/* Ngân hàng câu hỏi trên Firestore (DAC-TA mục 4–5).

   Bản cũ (một file index.html) khai báo 5 khối dữ liệu:
     SUBJECTS      danh sách môn CCCM (id, tên, biểu tượng…)
     META          {build: 'yyyy-mm-dd'}
     DATA          { <môn CCCM>: {questions, chapters, …} }
     CCHN_DATA     { luatQuestions, luatChapters, luatMarks, cmQuestions, cmChapters, cmMarks, formulas, review, … }
     CCHNQLQ_DATA  { luat: {excludeTopics, keepIds, add}, cmImport, formulas, review, marksExtra, … }
   Bản online giữ NGUYÊN cấu trúc này: chia thành các "phần" (chunk) lưu ở bank/{id}, mỗi phần là chuỗi JSON
   (< CHUNK_LIMIT byte). App tải các phần được phép rồi ghép lại đúng 5 biến trên.

   Quyền đọc theo kỳ thi (trường `programs` của mỗi phần, xem firestore.rules):
     DATA.<môn>         cccm (+ cchnqlq nếu là môn Quản lý quỹ hoặc có câu được CCHN QLQ lấy qua cmImport)
     CCHN_DATA.luat*    cchn + cchnqlq (bài Luật QLQ dựng từ bộ CCHN Luật)
     CCHN_DATA.<khác>   cchn
     CCHNQLQ_DATA.*     cchnqlq
     SUBJECTS, META     [] = mọi tài khoản đang hoạt động */

export const SETS = ['SUBJECTS', 'META', 'DATA', 'CCHN_DATA', 'CCHNQLQ_DATA'];
const KEYED = new Set(['DATA', 'CCHN_DATA', 'CCHNQLQ_DATA']);   // luôn tách theo khoá cấp 1
export const CHUNK_LIMIT = 700 * 1024;                        // Firestore: tối đa ~1 MiB / bản ghi

const enc = new TextEncoder();
export const byteLen = s => enc.encode(s).length;
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);

/* ======================= 1. Đọc dữ liệu từ index.html bản cũ ======================= */
/* Không dùng eval: tự đọc cú pháp "dữ liệu thuần" của JavaScript (object, mảng, chuỗi, số, true/false/null).
   Gặp biểu thức khác (gọi hàm, phép cộng…) thì báo lỗi kèm số dòng. */
class LiteralParser {
  constructor(s, i) { this.s = s; this.i = i; }
  fail(msg) {
    let line = 1;
    for (let k = this.s.indexOf('\n'); k >= 0 && k < this.i; k = this.s.indexOf('\n', k + 1)) line++;
    throw new Error(`${msg} (dòng ${line})`);
  }
  ws() {
    const s = this.s; let i = this.i;
    for (;;) {
      const c = s.charCodeAt(i);
      if (c === 32 || c === 9 || c === 10 || c === 13 || c === 0xA0 || c === 0xFEFF || c === 0x2028 || c === 0x2029) { i++; continue; }
      if (c === 47) {                                         // '/'
        const d = s.charCodeAt(i + 1);
        if (d === 47) { const e = s.indexOf('\n', i); i = e < 0 ? s.length : e + 1; continue; }
        if (d === 42) { const e = s.indexOf('*/', i + 2); if (e < 0) { this.i = i; this.fail('Chú thích chưa đóng'); } i = e + 2; continue; }
      }
      break;
    }
    this.i = i;
  }
  value() {
    this.ws();
    const c = this.s[this.i];
    if (c === '{') return this.obj();
    if (c === '[') return this.arr();
    if (c === '"' || c === "'" || c === '`') return this.str();
    if (c === '-' || c === '+' || c === '.' || (c >= '0' && c <= '9')) return this.num();
    const w = /^[A-Za-z_$][\w$]*/.exec(this.s.slice(this.i, this.i + 32));
    const LIT = { true: true, false: false, null: null, undefined: undefined, NaN: NaN, Infinity: Infinity };
    if (w && Object.prototype.hasOwnProperty.call(LIT, w[0])) { this.i += w[0].length; return LIT[w[0]]; }
    return this.fail('Gặp biểu thức không phải dữ liệu thuần' + (w ? ` ("${w[0]}")` : ''));
  }
  obj() {
    this.i++;
    const o = {};
    for (;;) {
      this.ws();
      let c = this.s[this.i];
      if (c === '}') { this.i++; return o; }
      let k;
      if (c === '"' || c === "'") k = this.str();
      else if (c >= '0' && c <= '9') k = String(this.num());
      else {
        const m = /^[A-Za-z_$À-￿][\w$À-￿]*/.exec(this.s.slice(this.i, this.i + 200));
        if (!m) this.fail('Tên khoá không hợp lệ');
        k = m[0]; this.i += k.length;
      }
      this.ws();
      if (this.s[this.i] !== ':') this.fail(`Thiếu dấu ":" sau khoá "${k}"`);
      this.i++;
      const v = this.value();
      if (k === '__proto__') Object.defineProperty(o, k, { value: v, enumerable: true, writable: true, configurable: true });
      else o[k] = v;
      this.ws();
      c = this.s[this.i];
      if (c === ',') { this.i++; continue; }
      if (c === '}') { this.i++; return o; }
      this.fail('Thiếu dấu "," hoặc "}"');
    }
  }
  arr() {
    this.i++;
    const a = [];
    for (;;) {
      this.ws();
      let c = this.s[this.i];
      if (c === ']') { this.i++; return a; }
      a.push(this.value());
      this.ws();
      c = this.s[this.i];
      if (c === ',') { this.i++; continue; }
      if (c === ']') { this.i++; return a; }
      this.fail('Thiếu dấu "," hoặc "]"');
    }
  }
  str() {
    const s = this.s, q = s[this.i];
    let i = this.i + 1, start = i, out = '';
    for (;;) {
      const c = s[i];
      if (c === undefined) this.fail('Chuỗi chưa đóng');
      if (c === q) { out += s.slice(start, i); this.i = i + 1; return out; }
      if (q === '`' && c === '$' && s[i + 1] === '{') { this.i = i; this.fail('Chuỗi mẫu có biểu thức ${…}'); }
      if ((c === '\n' || c === '\r') && q !== '`') { this.i = i; this.fail('Chuỗi bị xuống dòng'); }
      if (c !== '\\') { i++; continue; }
      out += s.slice(start, i);
      const e = s[i + 1];
      i += 2;
      switch (e) {
        case 'n': out += '\n'; break;
        case 't': out += '\t'; break;
        case 'r': out += '\r'; break;
        case 'b': out += '\b'; break;
        case 'f': out += '\f'; break;
        case 'v': out += '\v'; break;
        case '0': out += '\0'; break;
        case 'x': out += String.fromCharCode(parseInt(s.substr(i, 2), 16)); i += 2; break;
        case 'u':
          if (s[i] === '{') { const j = s.indexOf('}', i); out += String.fromCodePoint(parseInt(s.slice(i + 1, j), 16)); i = j + 1; }
          else { out += String.fromCharCode(parseInt(s.substr(i, 4), 16)); i += 4; }
          break;
        case '\r': if (s[i] === '\n') i++; break;            // nối dòng
        case '\n': case ' ': case ' ': break;
        default: out += e;
      }
      start = i;
    }
  }
  num() {
    const m = /^[-+]?(?:0[xX][0-9a-fA-F]+|(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)/.exec(this.s.slice(this.i, this.i + 64));
    if (!m) this.fail('Số không hợp lệ');
    this.i += m[0].length;
    return Number(m[0]);
  }
}

/* Đọc 5 khối dữ liệu. Trả {datasets, found: [tên khối], warnings: [...]} */
export function extractOldApp(text) {
  const datasets = {}, found = [], warnings = [];
  for (const name of SETS) {
    const m = new RegExp('(?:^|[\\s;{}])(?:const|var|let)\\s+' + name + '\\s*=\\s*', 'm').exec(text);
    if (!m) { warnings.push(`Không thấy khối ${name}.`); continue; }
    const p = new LiteralParser(text, m.index + m[0].length);
    try { datasets[name] = p.value(); } catch (e) { throw new Error(`Khối ${name}: ${e.message}`); }
    found.push(name);
  }
  const D = datasets.DATA;
  if (!isObj(D) || !Object.values(D).some(s => s && Array.isArray(s.questions))) {
    throw new Error('File không có khối DATA chứa câu hỏi — có phải file index.html của app ôn tập bản cũ không?');
  }
  if (!Array.isArray(datasets.SUBJECTS)) warnings.push('Thiếu danh sách môn (SUBJECTS) — tên môn sẽ lấy theo mã.');
  return { datasets, found, warnings };
}

/* ======================= 2. Chia phần để lưu ======================= */
export function programsFor(set, path, ds) {
  if (set === 'DATA') {
    const sid = path[0], qlq = (ds && ds.CCHNQLQ_DATA) || {};
    const forQlq = sid === 'quanlyquy' || (qlq.cmImport || []).some(m => m && m.from === sid);
    return forQlq ? ['cccm', 'cchnqlq'] : ['cccm'];
  }
  if (set === 'CCHN_DATA') return /^luat/.test(path[0] || '') ? ['cchn', 'cchnqlq'] : ['cchn'];
  if (set === 'CCHNQLQ_DATA') return ['cchnqlq'];
  return [];
}

const idPart = x => String(x).replace(/[^A-Za-z0-9_-]/g, c => '~' + c.charCodeAt(0).toString(16));
export const chunkId = (set, path, part, parts) => [set, ...path].map(idPart).join('.') + (parts > 1 ? '.p' + part : '');

async function sha(s) {
  const buf = await crypto.subtle.digest('SHA-256', enc.encode(s));
  return Array.from(new Uint8Array(buf).slice(0, 12), b => b.toString(16).padStart(2, '0')).join('');
}
const countOf = v => (Array.isArray(v) ? v.length : isObj(v) && Array.isArray(v.questions) ? v.questions.length : null);

/* datasets -> [{id, set, path, part, parts, programs, bytes, count, hash, data}] theo đúng thứ tự khoá gốc */
export async function makeChunks(ds, limit = CHUNK_LIMIT) {
  const out = [];
  const push = (set, path, json, bytes, part, parts, count) =>
    out.push({ id: chunkId(set, path, part, parts), set, path, part, parts, programs: programsFor(set, path, ds), bytes, count, data: json });

  const split = (set, path, v) => {
    const json = JSON.stringify(v);
    if (json === undefined) return;                              // undefined / hàm: bỏ như JSON
    const b = byteLen(json);
    if (b <= limit) return push(set, path, json, b, 0, 1, countOf(v));
    if (Array.isArray(v)) {
      const parts = [];
      let cur = [], size = 2;
      for (const el of v) {
        const j = JSON.stringify(el === undefined ? null : el), eb = byteLen(j);
        if (eb + 2 > limit) throw new Error(`Một phần tử trong ${set}.${path.join('.')} quá lớn (${eb} byte).`);
        if (cur.length && size + eb + 1 > limit) { parts.push(cur); cur = []; size = 2; }
        size += eb + (cur.length ? 1 : 0); cur.push(j);
      }
      if (cur.length) parts.push(cur);
      parts.forEach((p, i) => { const s = '[' + p.join(',') + ']'; push(set, path, s, byteLen(s), i, parts.length, p.length); });
      return;
    }
    if (isObj(v)) { for (const k of Object.keys(v)) split(set, path.concat(k), v[k]); return; }
    throw new Error(`Giá trị ${set}.${path.join('.')} quá lớn (${b} byte).`);
  };

  for (const set of SETS) {
    if (!(set in ds)) continue;
    const v = ds[set];
    if (KEYED.has(set) && isObj(v) && Object.keys(v).length) for (const k of Object.keys(v)) split(set, [k], v[k]);
    else split(set, [], v);
  }
  await Promise.all(out.map(async c => { c.hash = await sha(c.data); }));
  return out;
}

/* ======================= 3. Ghép lại ======================= */
/* entries: [{set, path, part, parts, data (chuỗi JSON)}] theo thứ tự đã lưu */
export function assemble(entries) {
  const ds = {}, pending = new Map();
  const setAt = (set, path, v) => {
    if (!path.length) { ds[set] = v; return; }
    let o = ds[set] && typeof ds[set] === 'object' ? ds[set] : (ds[set] = {});
    for (let i = 0; i < path.length - 1; i++) o = o[path[i]] && typeof o[path[i]] === 'object' ? o[path[i]] : (o[path[i]] = {});
    o[path[path.length - 1]] = v;
  };
  for (const e of entries) {
    const v = JSON.parse(e.data);
    if (e.parts > 1) {
      const key = e.set + '\u0000' + e.path.join('\u0000');
      if (!pending.has(key)) { pending.set(key, { set: e.set, path: e.path, slices: [] }); setAt(e.set, e.path, null); }
      pending.get(key).slices[e.part] = v;
    } else setAt(e.set, e.path, v);
  }
  for (const p of pending.values()) {
    if (p.slices.length !== p.slices.filter(Boolean).length) throw new Error(`Thiếu phần của ${p.set}.${p.path.join('.')}`);
    setAt(p.set, p.path, [].concat(...p.slices));
  }
  return ds;
}

/* Kiểm tra chia/ghép không làm sai dữ liệu (so theo JSON) */
export function roundTripOk(ds, chunks) {
  const back = assemble(chunks);
  return SETS.every(s => JSON.stringify(ds[s]) === JSON.stringify(back[s]));
}

/* ======================= 4. Tóm tắt theo kỳ thi (giống cách app cũ dựng môn) ======================= */
export function programView(ds) {
  const D = (ds && ds.DATA) || {}, C = (ds && ds.CCHN_DATA) || {}, Q = (ds && ds.CCHNQLQ_DATA) || {};
  const len = a => (Array.isArray(a) ? a.length : 0);
  const subjMeta = new Map((Array.isArray(ds && ds.SUBJECTS) ? ds.SUBJECTS : []).map(s => [s.id, s]));
  const cccm = Object.keys(D).map(id => {
    const s = subjMeta.get(id) || {};
    return { id, icon: s.icon || '📘', name: s.name || id, questions: len(D[id] && D[id].questions), chapters: len(D[id] && D[id].chapters) };
  });
  const out = [{ id: 'cccm', subjects: cccm }];
  if (C && (C.luatQuestions || C.cmQuestions)) {
    out.push({ id: 'cchn', subjects: [
      { id: 'cchn-luat', icon: '⚖️', name: 'Pháp luật về chứng khoán', questions: len(C.luatQuestions), chapters: len(C.luatChapters) },
      { id: 'cchn-chuyenmon', icon: '📈', name: 'Chuyên môn (Môi giới & Phân tích)', questions: len(C.cmQuestions), chapters: len(C.cmChapters) },
    ] });
  }
  if (Q && Q.luat) {
    const L = Q.luat;
    const luat = (C.luatQuestions || []).filter(q => (L.excludeTopics || []).indexOf(q.topic) < 0 || (L.keepIds || []).indexOf(q.id) >= 0).length + len(L.add);
    const imp = (Q.cmImport || []).filter(m => ((D[m.from] && D[m.from].questions) || []).some(x => x.id === m.id)).length;
    out.push({ id: 'cchnqlq', subjects: [
      { id: 'cchnqlq-luat', icon: '⚖️', name: 'Pháp luật (quỹ, CTQLQ, chào bán…)', questions: luat, chapters: len(C.luatChapters) },
      { id: 'cchnqlq-cm', icon: '💼', name: 'Chuyên môn Quản lý quỹ', questions: len(D.quanlyquy && D.quanlyquy.questions) + imp, chapters: len(D.quanlyquy && D.quanlyquy.chapters) },
    ] });
  }
  out.forEach(p => { p.questions = p.subjects.reduce((n, s) => n + s.questions, 0); });
  return out;
}

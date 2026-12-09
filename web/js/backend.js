/* Chọn lớp backend: Firebase thật, hoặc demo giả lập (chỉ trên localhost, mở bằng ?demo=1).

   Cả hai cùng một giao diện — trang đăng nhập / quản trị chỉ gọi các hàm dưới đây:

   be.mode                         'firebase' | 'demo'
   be.onAuth(cb) -> huỷ            cb(user | null); user = {uid, email, emailVerified, provider: 'google'|'password'}
   be.redirectError()              Promise<lỗi | null> của lần đăng nhập Google kiểu chuyển trang
   be.signInGoogle()
   be.signInEmail(email, pw)
   be.signUpEmail(email, pw)       tạo tài khoản + gửi email xác minh
   be.sendVerification()
   be.refreshUser() -> user        tải lại trạng thái xác minh + làm mới token
   be.resetPassword(email)
   be.signOut()
   be.watchProfile(uid, cb, onErr) -> huỷ      cb(hồ sơ | null). Mốc thời gian luôn là số mili-giây.
   be.submitDeclaration(decl, mode)            mode: 'create' | 'resubmit' | 'edit'
   be.touchActive()                            ghi lastActiveAt
   -- admin / QTV --
   be.watchPending(cb, onErr) -> huỷ
   be.listUsers() -> [hồ sơ]                   chỉ admin
   be.approve(target, opts, me)                opts (chỉ admin): {expiresAt, programs}
   be.reject(target, reason, me)
   be.updateUser(target, patch, me, action)    chỉ admin
   be.createAccount(data, me) -> {uid}         chỉ admin: tạo tài khoản + gửi email đặt mật khẩu
   be.sendResetTo(email)
   be.deleteUser(target, me) -> {removed}      chỉ admin, không tự xoá: xoá hồ sơ + tiến độ + lịch sử học (Firestore).
                                               Bản ghi Firebase Authentication phải xoá tay trên console (gói Spark).
   be.projectId                                để dựng link tới Firebase console (demo: null)
   Chặn đăng nhập = updateUser(..., {status: 'locked', lockReason, ...}, me, 'lock')

   Ngân hàng câu hỏi (định dạng & cách chia phần: bank-format.js):
   be.getBankMeta() -> null | {version, build, source, view, totals, chunks: [{id, set, path, part, parts, programs, bytes, count, hash}], importedAt, importedByName}
   be.getBankChunk(id) -> {…, data: chuỗi JSON}   luật bảo mật chỉ cho đọc phần thuộc kỳ thi được mở
   be.saveBank({chunks, upload, remove, meta}, me, onProgress(n, total))   admin/QTV: ghi phần đổi → mục lục → xoá phần thừa

   Tiến độ & thống kê (cách gộp: progress-sync.js):
   be.getProgress(uid) -> {môn: {history, stats, …}}          tiến độ của chính mình trên máy chủ
   be.commitProgress(uid, sids, build) -> kết quả build        1 transaction: đọc tiến độ các môn sids → build(bản máy chủ)
        trả {docs: {môn: {data, summary}}, activity: [{day: 'yyyymmdd', subjects: {môn: {n, c}}}],
             qstats: {môn: {câu: {n, w}}}, exams: [{id, sid, …}]} → ghi tiến độ, cộng dồn activity / qstats, tạo exams
*/
import { firebaseConfig } from './firebase-config.js';

const DEMO_KEY = 'cccm_demo';

export function isLocalHost() {
  const h = location.hostname;
  return h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h.endsWith('.localhost');
}

export function demoRequested() {
  if (!isLocalHost()) return false;
  try {
    const q = new URLSearchParams(location.search).get('demo');
    if (q === '1') sessionStorage.setItem(DEMO_KEY, '1');
    if (q === '0') sessionStorage.removeItem(DEMO_KEY);
    if (q !== null) history.replaceState(null, '', location.pathname + location.hash);
    return sessionStorage.getItem(DEMO_KEY) === '1';
  } catch (e) { return false; }
}

export function isConfigured() {
  return !!(firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
}

/* Trả về backend, hoặc null nếu chưa dán cấu hình Firebase */
export async function loadBackend() {
  if (demoRequested()) {
    const m = await import('./backend-demo.js');
    return m.createBackend();
  }
  if (!isConfigured()) return null;
  const m = await import('./backend-firebase.js');
  return m.createBackend(firebaseConfig);
}

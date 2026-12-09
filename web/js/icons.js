/* Bộ biểu tượng theo design system TTK (TTK-Hoc-Vien.html): khung 24×24, nét 1,65, đầu nét tròn,
   nét chính theo màu chữ (currentColor), chi tiết nhấn theo --ttk-accent nên tự đổi màu theo giao diện sáng/tối.
   28 icon đầu chép nguyên từ design system; sun / user / logout / mail vẽ thêm cùng quy chuẩn.
   Dùng: ic('cap') → <svg class="ttk-icon">…</svg>. Sprite được chèn một lần vào <body> khi nạp common.js. */
const SYMBOLS = `
<symbol id="ttk-bookmark" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M6 3.5h12v17l-6-4-6 4z"/><path stroke="var(--ttk-accent, currentColor)" d="M9 7.5h6"/></g></symbol>
<symbol id="ttk-broker" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M3 5h14v9H9l-4 3v-3H3z"/><path stroke="var(--ttk-accent, currentColor)" d="M9 17v1h6l4 3v-3h2V9h-1"/></g></symbol>
<symbol id="ttk-candles" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M5 7v3m0 7v3m-2-10h4v7H3z M19 5v2m0 7v3m-2-10h4v7h-4z"/><path stroke="var(--ttk-accent, currentColor)" d="M12 2.5v3m0 7v4m-2-11h4v7h-4z"/></g></symbol>
<symbol id="ttk-cap" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M2 8l10-5 10 5-10 5z M5.5 10v6c4 3.8 9 3.8 13 0v-6"/><path stroke="var(--ttk-accent, currentColor)" d="M22 8v7"/></g></symbol>
<symbol id="ttk-certificate" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M12.6 16H3V4h18v7 M6 8h8m-8 4h3"/><path stroke="var(--ttk-accent, currentColor)" d="M19.8 14a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 1 1 6.4 0Z M14.3 16.3l-.6 4.7 2.9-1.8 2.9 1.8-.6-4.7"/></g></symbol>
<symbol id="ttk-dashboard" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M3 3.5h7v8H3z M14 12h7v8.5h-7z M3 15.5h7v5H3z"/><path stroke="var(--ttk-accent, currentColor)" d="M14 3.5h7v4.5h-7z"/></g></symbol>
<symbol id="ttk-exam-review" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M4 3h12v6m-12-6v17h7 M7 7h5m-5 4h3"/><path stroke="var(--ttk-accent, currentColor)" d="M20 14.5a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0Zm-1.5 3.4 3.3 3.5"/></g></symbol>
<symbol id="ttk-exam" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M12 5.5a7.8 7.8 0 1 1-.1 0Z M9.5 2.4h5m-2.5 0v3m6.4 1.7 1.8-1.9"/><path stroke="var(--ttk-accent, currentColor)" d="M12 9.1v4.6l3.4 1.5"/></g></symbol>
<symbol id="ttk-feedback" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M3 4h18v13H9l-6 4z"/><path stroke="var(--ttk-accent, currentColor)" d="M7 8h10m-10 5h6"/></g></symbol>
<symbol id="ttk-filter" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M3 6h7m4 0h7M3 17h11m4 0h3"/><path stroke="var(--ttk-accent, currentColor)" d="M12 3v6m4 5v6"/></g></symbol>
<symbol id="ttk-financials" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M5 2.8h10l4 4.3V21H5z M14 3v5h4.7"/><path stroke="var(--ttk-accent, currentColor)" d="M8.5 17.7v-3.2m3.6 3.2v-6.5m3.6 6.5V13"/></g></symbol>
<symbol id="ttk-flag" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M5 21V3"/><path stroke="var(--ttk-accent, currentColor)" d="M5 4c5-3 9 3 15 0v9c-6 3-10-3-15 0"/></g></symbol>
<symbol id="ttk-formula" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M13 4H6l5 8-5 8h7"/><path stroke="var(--ttk-accent, currentColor)" d="M15 10l6 7m0-7-6 7"/></g></symbol>
<symbol id="ttk-fund" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M3 8h18v12H3z M8 8V4h8v4"/><path stroke="var(--ttk-accent, currentColor)" d="M3 12c5 3 13 3 18 0m-10 2v2h2v-2"/></g></symbol>
<symbol id="ttk-law" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M12 3v17m-4 1h8 M4 6.5h16 M6 7l-3.4 7h6.8z M18 7l-3.4 7h6.8z"/><path stroke="var(--ttk-accent, currentColor)" d="M2.7 14.1c.6 3.2 6 3.2 6.6 0m5.4 0c.6 3.2 6 3.2 6.6 0"/></g></symbol>
<symbol id="ttk-lesson" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M12 6c-2-2-6-2.7-9-2v14c3-.8 7-.1 9 2 2-2.1 6-2.8 9-2V4c-3-.7-7 0-9 2Zm0 0v14"/><path stroke="var(--ttk-accent, currentColor)" d="M6 8.5l3 .7m-3 3 3 .7"/></g></symbol>
<symbol id="ttk-milestones" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M3 18h18M5 18V6h14v12"/><path stroke="var(--ttk-accent, currentColor)" d="M8 7v4m4-4v6m4-6v4"/></g></symbol>
<symbol id="ttk-moon" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M19.9 15.4A8.8 8.8 0 0 1 8.7 3.2 9.1 9.1 0 1 0 19.9 15.4Z"/><path stroke="var(--ttk-accent, currentColor)" d="M16.8 3.5v4m-2-2h4"/></g></symbol>
<symbol id="ttk-order-book" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M3 4h18v16H3z M3 8h18m-9 0v12 M5.7 11.7h3.6m-3.6 4.5h2.1"/><path stroke="var(--ttk-accent, currentColor)" d="M14.7 11.7h1.9m-1.9 4.5h3.5"/></g></symbol>
<symbol id="ttk-portfolio" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M10 3.7a8.5 8.5 0 1 0 10.3 10.5H10z"/><path stroke="var(--ttk-accent, currentColor)" d="M13.3 2.8v8.1h8a9.1 9.1 0 0 0-8-8.1Z"/></g></symbol>
<symbol id="ttk-practice" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M11 4H5q-1.5 0-1.5 1.5v14Q3.5 21 5 21h14q1.5 0 1.5-1.5v-6 M7 17.5h3"/><path stroke="var(--ttk-accent, currentColor)" d="M10 14l1-4L18.5 2.5l3 3L14 13z M16.6 4.4l3 3"/></g></symbol>
<symbol id="ttk-progress" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M3.5 13a8.5 8.5 0 1 0 8.5-9"/><path stroke="var(--ttk-accent, currentColor)" d="M4.2 9.3l.6-1.2m2-2.1 1.3-.7 M8.3 12.6l2.6 2.6 5-5.6"/></g></symbol>
<symbol id="ttk-questions" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M3.2 16V5.5q0-2 2-2H16 M7 8q0-1.3 1.3-1.3h11q1.3 0 1.3 1.3v12q0 1.3-1.3 1.3h-11Q7 21.3 7 20Z"/><path stroke="var(--ttk-accent, currentColor)" d="M11.4 11.8c.2-3.1 5.8-3.1 5.2.3-.3 1.8-2.6 1.8-2.6 3.6m0 2.3v.1"/></g></symbol>
<symbol id="ttk-results" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M8 4.5H5v17h14v-17h-3 M9 3h6v3H9z M8 16.8h6"/><path stroke="var(--ttk-accent, currentColor)" d="M8.5 11.8l2 2 4.6-4.4"/></g></symbol>
<symbol id="ttk-review" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M3.3 9A9 9 0 1 1 3.7 16m-.6-11v4.7h4.8"/><path stroke="var(--ttk-accent, currentColor)" d="M9.4 9.7l5.2 5.2m0-5.2-5.2 5.2"/></g></symbol>
<symbol id="ttk-risk" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M12 2.5c3 2.1 5.6 3 8 3.4v5.8c0 4.8-4.1 8.2-8 10-3.9-1.8-8-5.2-8-10V5.9c2.4-.4 5-1.3 8-3.4Z"/><path stroke="var(--ttk-accent, currentColor)" d="M12 8v5.3m0 3v.1"/></g></symbol>
<symbol id="ttk-roadmap" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M5 19h10a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h4 M16 10V2.8l5 2.1-5 2.2"/><path stroke="var(--ttk-accent, currentColor)" d="M6.8 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z"/></g></symbol>
<symbol id="ttk-video" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M4.5 4.5h15q2 0 2 2v11q0 2-2 2h-15q-2 0-2-2v-11q0-2 2-2Z"/><path stroke="var(--ttk-accent, currentColor)" d="M10 8.5v7l5-3.5z"/></g></symbol>
<symbol id="ttk-sun" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z"/><path stroke="var(--ttk-accent, currentColor)" d="M12 2.5v2m0 15v2M2.5 12h2m15 0h2M5.3 5.3l1.4 1.4m10.6 10.6 1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></g></symbol>
<symbol id="ttk-user" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M15.5 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Z M4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6"/><path stroke="var(--ttk-accent, currentColor)" d="M10 14.8l2 2.2 2-2.2"/></g></symbol>
<symbol id="ttk-logout" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M10.5 3.5h-6v17h6"/><path stroke="var(--ttk-accent, currentColor)" d="M9 12h11.5m-4-4 4 4-4 4"/></g></symbol>
<symbol id="ttk-mail" viewBox="0 0 24 24"><g fill="none" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="M3 5.5h18v13H3z"/><path stroke="var(--ttk-accent, currentColor)" d="M3.5 6.2l8.5 6.8 8.5-6.8"/></g></symbol>
`;

export function injectIcons() {
  if (typeof document === 'undefined' || document.getElementById('ttk-sprite')) return;
  const d = document.createElement('div');
  d.innerHTML = `<svg id="ttk-sprite" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"
    style="position:absolute;width:0;height:0;overflow:hidden">${SYMBOLS}</svg>`;
  document.body.prepend(d.firstElementChild);
}

/* icon trang trí (đi kèm chữ) — luôn aria-hidden */
export const ic = (name, cls = '') =>
  `<svg class="ttk-icon${cls ? ' ' + cls : ''}" aria-hidden="true" focusable="false"><use href="#ttk-${name}"/></svg>`;

/* icon cho môn học (id / tên môn lấy từ ngân hàng câu hỏi bản cũ) */
const SUBJECT_ICON = {
  coban: 'lesson', phapluat: 'law', moigioi: 'broker', phantich: 'candles', baolanh: 'certificate',
  bctc: 'financials', quanlyquy: 'portfolio', qtct: 'dashboard', phaisinh: 'order-book',
};
export function subjectIcon(id = '', name = '') {
  if (SUBJECT_ICON[id]) return SUBJECT_ICON[id];
  const n = (name || '').toLowerCase();
  if (/luật|pháp/.test(n)) return 'law';
  if (/phái sinh/.test(n)) return 'order-book';
  if (/báo cáo tài chính|bctc|kế toán/.test(n)) return 'financials';
  if (/quỹ|danh mục/.test(n)) return 'portfolio';
  if (/môi giới|tư vấn/.test(n)) return 'broker';
  if (/rủi ro/.test(n)) return 'risk';
  if (/phân tích|đầu tư/.test(n)) return 'candles';
  return 'lesson';
}

/* hình nến trang trí ở đầu trang (design system: .motif) */
export const MOTIF = `
<svg class="motif" viewBox="0 0 180 86" aria-hidden="true"><g stroke="currentColor" stroke-width="1" opacity=".22"><path d="M0 20h180M0 43h180M0 66h180"/></g><g fill="var(--ttk-rise)" stroke="var(--ttk-rise)" stroke-width="2"><path d="M24 42v37m30-51v42m60-49v37"/><path d="M19 49h10v20H19zM49 37h10v22H49zM109 32h10v14h-10z"/></g><g fill="var(--ttk-accent)" stroke="var(--ttk-accent)" stroke-width="2"><path d="M84 16v40m60-52v42"/><path d="M79 25h10v20H79zM139 13h10v23h-10z"/></g></svg>
`;

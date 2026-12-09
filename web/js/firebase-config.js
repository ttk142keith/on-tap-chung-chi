/* Cấu hình Firebase của project.
   Lấy ở: Firebase console → ⚙️ Project settings → General → Your apps → Web app → "SDK setup and configuration" → Config.
   Dán đè các giá trị bên dưới (giữ nguyên tên trường). Các giá trị này KHÔNG phải bí mật —
   việc bảo vệ dữ liệu do firestore.rules đảm nhiệm.

   authDomain: lúc đầu để "<tên-project>.firebaseapp.com" như console đưa.
   Sau khi đã đưa web lên Firebase Hosting, nên đổi thành "<tên-project>.web.app" (cùng tên miền với app)
   để đăng nhập Google chạy ổn trên Safari / iPhone và các trình duyệt chặn cookie bên thứ ba. */
export const firebaseConfig = {
  apiKey: 'AIzaSyCn3F12hWSg5_DJwiYH0h1MY6WJRL8K-_A',
  authDomain: 'securities-certificate.firebaseapp.com',
  projectId: 'securities-certificate',
  storageBucket: 'securities-certificate.firebasestorage.app',
  messagingSenderId: '963575528442',
  appId: '1:963575528442:web:b66eeb0f83dc7cef304243',
  measurementId: 'G-C2XE81FHRD',   // Google Analytics — chỉ ghi khi chạy trên tên miền thật, không ghi trên localhost
};

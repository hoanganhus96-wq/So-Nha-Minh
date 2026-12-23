# Sổ Nhà Mình: đưa vào dùng thật

**Cách nhanh nhất là dùng ngay trang Sổ Nhà Mình trên Claude:** hai vợ chồng cùng vào một sổ online, không phải cài gì (xem **Cài đặt > Mời vợ hoặc chồng dùng chung sổ** trong trang đó).

Tài liệu này dành cho cách thứ hai: tự đưa app lên địa chỉ riêng, không cần tài khoản Claude. Làm lần lượt 3 phần, chỉ cần trình duyệt trên máy tính.

## Phần 1. Tạo Firebase (nơi hai máy gặp nhau)

Dùng gói **Spark** miễn phí, không cần thẻ.

1. **Tạo dự án.** Mở https://console.firebase.google.com, bấm **Create a project**, đặt tên bất kỳ, tắt Google Analytics.
2. **Tạo 2 tài khoản đăng nhập.** Vào **Authentication**, bấm **Get started**, chọn **Email/Password** và bật. Sang thẻ **Users**, bấm **Add user** hai lần, cho chồng và cho vợ. Mật khẩu nên từ 10 ký tự.
3. **Tạo cơ sở dữ liệu.** Vào **Firestore**, bấm **Create database**, chọn **Standard edition**, vị trí **asia-southeast1 (Singapore)**, chế độ **Production mode**.
4. **Chỉ cho hai người vào.** Trong Firestore, mở thẻ **Rules**, xóa hết, dán đoạn dưới, thay hai email bằng email ở bước 2 (viết thường), bấm **Publish**.

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       // Chỉ hai tài khoản này được đọc và ghi
       function laNguoiNha() {
         return request.auth != null
           && request.auth.token.email in ['email-chong@gmail.com', 'email-vo@gmail.com'];
       }
       match /families/{family}/{document=**} {
         allow read, write: if laNguoiNha();
       }
     }
   }
   ```

   Phải tạo đủ hai tài khoản ở bước 2 **trước** bước này. Nếu để trống một email, người khác có thể đăng ký trước bằng email đó.

5. **Lấy cấu hình.** Bấm bánh răng, **Project settings**, kéo xuống **Your apps**, chọn biểu tượng `</>`, đặt tên, bấm **Register app**. Giữ lại đoạn `firebaseConfig` hiện ra cho Phần 2.

## Phần 2. Đưa app lên mạng

Mở file `docs/config.json` bằng Notepad hoặc TextEdit, điền cấu hình vừa lấy theo đúng mẫu sau. Tên khóa phải nằm trong dấu ngoặc kép:

```json
{
  "firebase": {
    "apiKey": "...",
    "authDomain": "ten-du-an.firebaseapp.com",
    "projectId": "ten-du-an",
    "appId": "1:123:web:abc"
  }
}
```

Cách nhanh hơn: trong app, vào **Cài đặt > Hướng dẫn kết nối Firebase**, dán nguyên đoạn `firebaseConfig` ở bước 5, rồi bấm **Chép nội dung cho docs/config.json**.

### Cách A: GitHub Pages

1. Đăng nhập https://github.com, bấm **New repository**, đặt tên `so-nha-minh`, chọn **Public** (tài khoản miễn phí chỉ dùng được Pages với kho công khai).
2. Bấm **uploading an existing file**, kéo toàn bộ nội dung thư mục đã giải nén vào, bấm **Commit changes**.
3. Vào **Settings > Pages**. Ở **Source** chọn **Deploy from a branch**, nhánh **main**, thư mục **/docs**, bấm **Save**.
4. Đợi 1 đến 2 phút. Địa chỉ app là `https://TEN-GITHUB.github.io/so-nha-minh/`.

### Cách B: Vercel (nếu muốn giữ mã nguồn riêng tư)

1. Làm bước 1 và 2 ở trên, nhưng chọn **Private**.
2. Vào https://vercel.com, đăng nhập bằng GitHub, bấm **Add New > Project**, chọn kho `so-nha-minh`, bấm **Deploy**. File `vercel.json` đã cấu hình sẵn.

## Phần 3. Cài ra màn hình chính

- **iPhone:** mở địa chỉ app bằng **Safari**, bấm **Chia sẻ**, chọn **Thêm vào MH chính**.
- **Android:** mở bằng **Chrome**, bấm nút ba chấm, chọn **Thêm vào màn hình chính** hoặc **Cài đặt ứng dụng**.

Mở app từ biểu tượng vừa cài rồi mới đăng nhập, vì trên iPhone app đã cài không dùng chung đăng nhập với Safari.

Người mở đầu tiên bấm **Bắt đầu sổ mới** và nhập số tiền mỗi người đang có. Người thứ hai chỉ cần đăng nhập và chọn "Máy này của ai". Sau đó mỗi người vào **Cài đặt** đặt mã PIN riêng.

## Nhập bằng giọng nói

Bấm **+** rồi bấm **Nói** (máy tính: phím **G**), sau đó nói, ví dụ "hôm qua đi chợ 150 nghìn, cà phê ba lăm nghìn việc riêng". App tự tách số tiền, danh mục, người chi, ngày; bạn xem lại rồi bấm **Lưu**.

- **Android, máy tính:** dùng Chrome, cho phép micro ở lần đầu.
- **iPhone, app cài ra màn hình chính:** nếu app không mở được micro, hãy bấm micro trên bàn phím rồi nói vào ô chữ. Bật ở **Cài đặt > Cài đặt chung > Bàn phím > Đọc chính tả**, và thêm bàn phím Tiếng Việt.
- **Dạy thêm từ:** lưu một khoản với ghi chú nào đó, lần sau nói đúng ghi chú ấy app sẽ dùng lại danh mục cũ. Danh sách từ khóa nằm ở `src/lib/voice.js`.
- **Âm thanh** do trình duyệt hoặc bàn phím chuyển thành chữ, có thể qua máy chủ của Google hoặc Apple. App chỉ nhận phần chữ và không lưu âm thanh.

## Khoản cố định hằng tháng

Vào **Cài đặt > Khoản cố định hằng tháng** để khai báo tiền nhà, internet, học phí. Từ 3 ngày trước hạn, khoản đó hiện ở **Tổng quan**. Bấm **Đã trả** là ghi vào sổ; chạm vào tên khoản nếu tháng này số tiền khác; bấm dấu X để bỏ qua tháng này.

Số "mỗi ngày" ở Tổng quan đã trừ sẵn các khoản cố định chưa trả trong tháng.

## Đổi tên mục ngân sách

Ở **Tổng quan**, thẻ **Cần chú ý**, bấm **Sửa**. Chạm vào tên mục (ví dụ "Thiết yếu cố định") để đổi. Mở từng mục ra để đổi tên, thêm, ẩn danh mục hoặc chuyển sang mục khác. Giao dịch cũ tự hiện theo tên mới, và máy kia cũng đổi theo.

## Hỏi nhanh

**`config.json` công khai có lộ sổ thu chi không?** Không. Đây là địa chỉ của dự án, không phải mật khẩu. Muốn đọc dữ liệu phải đăng nhập đúng một trong hai tài khoản trong Rules. GitHub có thể gửi email báo thấy "Google API key"; với cấu hình web của Firebase thì đó là điều bình thường.

**Mã PIN bảo vệ được gì?** PIN chặn người cầm điện thoại của bạn mở app. Nó không mã hóa bản sao dữ liệu trên máy. Lớp bảo vệ chính là đăng nhập và Rules ở trên.

**Quên mật khẩu?** Vào Firebase, **Authentication > Users**, bấm ba chấm cạnh tài khoản, chọn **Reset password**.

**Có vượt gói miễn phí không?** Firestore miễn phí 50,000 lượt đọc và 20,000 lượt ghi mỗi ngày. App chỉ tải phần thay đổi nên hai người dùng khó chạm tới mức này.

**Muốn đăng nhập bằng Google?** Trong **Authentication > Sign-in method** bật **Google**, rồi thêm địa chỉ web của bạn (ví dụ `TEN-GITHUB.github.io`) vào **Settings > Authorized domains**. Nên chọn một cách đăng nhập và dùng cố định. Với app cài trên iPhone, email và mật khẩu ổn định hơn vì không cần mở cửa sổ phụ.

## Cho người sửa mã

React + Tailwind CSS, đóng gói bằng Vite. Bản chạy nằm trong `docs/`, mã nguồn trong `src/`.

```
npm install
npm run dev      # chạy thử
npm test         # kiểm tra phép tính và xuất file
npm run build    # đóng gói lại vào docs/ (không ghi đè docs/config.json)
```

- `src/lib/finance.js`: mọi công thức tài chính
- `src/lib/categories.js`: mục và danh mục mặc định (người dùng tự sửa được trong app)
- `src/data/store.js`: lưu trên máy; `src/data/firebase.js`, `src/data/claude.js`: đồng bộ online
- `src/lib/legacy.js`: quy đổi sổ cũ còn Quỹ chung

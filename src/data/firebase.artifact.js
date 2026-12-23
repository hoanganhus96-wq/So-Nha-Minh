// Bản xem trước trên Claude không được phép kết nối ra ngoài, nên không đóng gói Firebase vào đó.
export const openFirebase = async () => { throw new Error('Không dùng được trong bản xem trước'); };

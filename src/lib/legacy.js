// Sổ tạo từ bản đầu có thêm "Quỹ chung". Nay chỉ còn ví của từng người, nên các bản ghi cũ được quy đổi
// lúc đọc (bản gốc vẫn giữ nguyên trong sổ và trong file sao lưu):
// - thu, chi qua Quỹ chung: tính cho người đã ghi khoản đó
// - chuyển ra vào Quỹ chung: bỏ qua, vì tiền vẫn là của hai vợ chồng
// - số dư ban đầu của Quỹ chung: cộng vào ví chồng, sửa lại được trong Cài đặt
// Tổng tiền hai vợ chồng vì thế không đổi.
export const foldTx = (t) => {
  if (t.type === 'chuyen') return t.wallet === 'chung' || t.toWallet === 'chung' ? null : t;
  return t.wallet === 'chung' ? { ...t, wallet: t.who } : t;
};
export const foldAll = (bag) => Object.values(bag).map(foldTx).filter(Boolean);
export const foldOpening = (o) => ({ chong: (o?.chong || 0) + (o?.chung || 0), vo: o?.vo || 0 });

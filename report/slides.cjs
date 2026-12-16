// Tạo slide bảo vệ: node report/slides.cjs  ->  report/BaoVe_NguyenMinhTuyen.pptx
// Mở và chỉnh được bằng LibreOffice Impress hoặc PowerPoint. Font Arial để hiển thị giống nhau trên mọi máy.
const path = require('path');
const fs = require('fs');
const pptxgen = require('pptxgenjs');

const APPLY_THEME = process.env.APPLY_THEME_JS; // tùy chọn: ghi bảng màu vào theme của file
const OUT = path.join(__dirname, 'BaoVe_NguyenMinhTuyen.pptx');
const DIAG = path.join(__dirname, '..', 'docs', 'diagrams');
const IMG = path.join(__dirname, 'img');

const THEME = {
  name: 'CleanHandover',
  headFontFace: 'Arial',
  bodyFontFace: 'Arial',
  colors: {
    dk1: '1B2A24', lt1: 'FFFFFF', dk2: '15382C', lt2: 'EDF3EF',
    accent1: '1F7A4D', accent2: 'B42318', accent3: '2E9E5B', accent4: '5E6E67',
    accent5: 'C9DDD1', accent6: '0E5A8A', hlink: '1F7A4D', folHlink: '15382C',
  },
};
const HEX = THEME.colors;

const pres = new pptxgen();
pres.layout = 'LAYOUT_16x9'; // 10 x 5.625 in
pres.author = 'Nguyễn Minh Tuyền';
pres.company = 'Trường Đại học Thủ Dầu Một';
pres.title = 'CleanHandover - Báo cáo tốt nghiệp';
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;

const W = 10, H = 5.625, M = 0.5;

// ── Layouts ──
pres.defineSlideMaster({
  title: 'DARK',
  background: { color: HEX.dk2 },
  objects: [],
});
pres.defineSlideMaster({
  title: 'CONTENT',
  background: { color: HEX.lt1 },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: M, y: 0.3, w: W - 2 * M, h: 0.75, fontSize: 26, bold: true, color: C.text2, valign: 'middle', align: 'left', margin: 0 }, text: '' } },
    { text: { text: 'CleanHandover · Nguyễn Minh Tuyền', options: { x: M, y: H - 0.38, w: 5, h: 0.25, fontSize: 9, color: C.accent4, margin: 0 } } },
  ],
  slideNumber: { x: W - M - 0.5, y: H - 0.38, w: 0.5, h: 0.25, fontSize: 9, color: C.accent4, align: 'right' },
});

let n = 0;
const content = (section, title, notes) => {
  const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle: section });
  s.addText(title, { placeholder: 'title' });
  if (notes) s.addNotes(notes);
  n++;
  return s;
};
const png = (file, dir = DIAG) => {
  const p = path.join(dir, file);
  const b = fs.readFileSync(p);
  return { path: p, ratio: b.readUInt32BE(16) / b.readUInt32BE(20) };
};
// ảnh vừa khung (x, y, w, h) giữ tỉ lệ, căn giữa
const fit = (s, img, x, y, w, h, extra = {}) => {
  let iw = w, ih = w / img.ratio;
  if (ih > h) { ih = h; iw = h * img.ratio; }
  s.addImage({ path: img.path, x: x + (w - iw) / 2, y: y + (h - ih) / 2, w: iw, h: ih, ...extra });
};
const card = (s, x, y, w, h, fill = C.background2) =>
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: fill }, line: { color: fill }, rectRadius: 0.08 });
const tag = (s, text, x, y, fill, color = C.background1, w = 0.55) =>
  s.addText(text, { shape: pres.shapes.ROUNDED_RECTANGLE, x, y, w, h: 0.3, rectRadius: 0.06, fill: { color: fill }, color, fontSize: 11, bold: true, align: 'center', valign: 'middle', margin: 0, isTextBox: true });

// ── 1. Trang bìa ──
pres.addSection({ title: 'Mở đầu' });
{
  const s = pres.addSlide({ masterName: 'DARK', sectionTitle: 'Mở đầu' });
  s.addText('TRƯỜNG ĐẠI HỌC THỦ DẦU MỘT · VIỆN CÔNG NGHỆ SỐ', { x: M, y: 0.45, w: 9, h: 0.3, fontSize: 11, color: C.accent5, bold: true, charSpacing: 1, margin: 0, isTextBox: true });
  s.addText('BÁO CÁO TỐT NGHIỆP', { x: M, y: 1.15, w: 9, h: 0.3, fontSize: 13, color: C.accent5, margin: 0, isTextBox: true });
  s.addText('Xây dựng hệ thống chuyển giao quyền kiểm soát ví đa chữ ký CleanHandover', { x: M, y: 1.5, w: 8.6, h: 1.5, fontSize: 32, bold: true, color: C.background1, valign: 'top', margin: 0, isTextBox: true });
  s.addText([
    { text: 'Sinh viên: ', options: { color: C.accent5 } }, { text: 'Nguyễn Minh Tuyền · 2124801040049 · D21HTTT01', options: { breakLine: true } },
    { text: 'Giảng viên hướng dẫn: ', options: { color: C.accent5 } }, { text: 'ThS. Hồ Đắc Hưng' },
  ], { x: M, y: 3.7, w: 9, h: 0.75, fontSize: 15, color: C.background1, margin: 0, paraSpaceAfter: 4, isTextBox: true });
  s.addText('Bình Dương, 2026', { x: M, y: 4.85, w: 4, h: 0.3, fontSize: 11, color: C.accent5, margin: 0, isTextBox: true });
  s.addNotes('Kính chào hội đồng. Em là Nguyễn Minh Tuyền, lớp D21HTTT01. Đề tài của em là xây dựng hệ thống CleanHandover: chuyển giao quyền kiểm soát một ví đa chữ ký Safe giữa người bán và người mua mà không cần bên trung gian.');
}

// ── 2. Vấn đề ──
{
  const s = content('Mở đầu', 'Mua một ví Safe là mua cả những gì giấu trong ví',
    'Ví Safe có thể đang giữ tài sản, NFT, quyền owner của hợp đồng, nên có nhu cầu bán cả ví. Khó ở chỗ quyền kiểm soát không chỉ nằm ở danh sách owner: người bán có thể để lại các cửa hậu bên trái. Guard và fallback handler còn không có hàm đọc công khai. Sự cố Bybit cho thấy chỉ một thay đổi cấu hình là mất toàn bộ ví.');
  const items = [
    ['Owner ẩn', 'Người bán giữ lại một owner phụ'],
    ['Module', 'Thực thi giao dịch không cần chữ ký owner'],
    ['Guard', 'Chặn mọi giao dịch của người mua'],
    ['Fallback handler', 'Giả mạo chữ ký thay ví (EIP-1271)'],
    ['Rút tài sản', 'Ví trống ngay trước lúc bàn giao'],
  ];
  items.forEach(([h, d], i) => {
    const y = 1.25 + i * 0.72;
    tag(s, '!', M, y + 0.08, C.accent2, C.background1, 0.36);
    s.addText(h, { x: M + 0.55, y, w: 4.6, h: 0.3, fontSize: 15, bold: true, color: C.text1, margin: 0, isTextBox: true });
    s.addText(d, { x: M + 0.55, y: y + 0.3, w: 4.6, h: 0.3, fontSize: 13, color: C.accent4, margin: 0, isTextBox: true });
  });
  card(s, 6.0, 1.25, 3.5, 3.45, C.background2);
  s.addText('1,5 tỷ USD', { x: 6.2, y: 1.55, w: 3.1, h: 0.8, fontSize: 38, bold: true, color: C.accent2, margin: 0, isTextBox: true });
  s.addText('Bybit, 02/2025: các bên ký phê duyệt một giao dịch trên giao diện bị chèn mã độc; giao dịch thay hợp đồng logic của ví Safe.', { x: 6.2, y: 2.4, w: 3.1, h: 1.5, fontSize: 13, color: C.text1, valign: 'top', margin: 0, isTextBox: true });
  s.addText('Nguồn: Sygnia (2025); FBI, PSA I-022625', { x: 6.2, y: 4.2, w: 3.1, h: 0.3, fontSize: 10, color: C.accent4, margin: 0, isTextBox: true });
}

// ── 3. Mục tiêu ──
{
  const s = content('Mở đầu', 'Mục tiêu: tiền chỉ đến người bán khi ví đã sạch',
    'Mục tiêu tổng quát bám theo đề cương: hệ thống phi tập trung, không cần trung gian, kiểm chứng trên blockchain. Sáu mục tiêu cụ thể tương ứng sáu ô.');
  const goals = [
    ['Hợp đồng ký quỹ', 'Xác minh "bàn giao sạch" nguyên tử tại thời điểm giải ngân'],
    ['Xác minh tài sản', 'ETH, ERC-20, ERC-721, quyền owner theo Ownable'],
    ['Kiến trúc hai trục', 'Trục loại ví và trục loại tài sản, cắm thêm được'],
    ['Mô hình nguy cơ', '13 kịch bản tấn công và bộ kiểm thử chứng minh'],
    ['Dapp và trợ lý', 'Chỉ ra từng điều kiện chưa đạt và cách khắc phục'],
    ['Công khai', 'Chạy trên Sepolia, mã nguồn xác minh trên Etherscan, tự kiểm chứng được'],
  ];
  const cw = 2.85, ch = 1.55, gx = 0.225, gy = 0.3;
  goals.forEach(([h, d], i) => {
    const x = M + (i % 3) * (cw + gx), y = 1.3 + Math.floor(i / 3) * (ch + gy);
    card(s, x, y, cw, ch);
    s.addText(String(i + 1).padStart(2, '0'), { x: x + 0.2, y: y + 0.15, w: 1, h: 0.35, fontSize: 18, bold: true, color: C.accent1, margin: 0, isTextBox: true });
    s.addText(h, { x: x + 0.2, y: y + 0.52, w: cw - 0.4, h: 0.32, fontSize: 15, bold: true, color: C.text2, margin: 0, isTextBox: true });
    s.addText(d, { x: x + 0.2, y: y + 0.86, w: cw - 0.4, h: 0.6, fontSize: 12, color: C.text1, valign: 'top', margin: 0, isTextBox: true });
  });
}

// ── 4. Bàn giao sạch ──
pres.addSection({ title: 'Thiết kế' });
{
  const s = content('Thiết kế', '"Bàn giao sạch" và 13 kịch bản tấn công',
    'Định nghĩa trung tâm của đề tài: ví được coi là bàn giao sạch khi đồng thời thỏa bảy điều kiện cấu hình và người mua còn nhận đủ tài sản mình kỳ vọng. Guard, module guard và fallback handler không có hàm đọc, verifier đọc thẳng khe lưu trữ qua getStorageAt. Bên phải là các kịch bản còn lại của mô hình nguy cơ, mỗi kịch bản có cơ chế phòng thủ và ca kiểm thử riêng. T13 là giới hạn đã biết: allowance cấp từ trước không lộ ra khi đọc trạng thái ví.');
  const conds = [
    ['T7', 'Ví chạy mã Safe chính thức'], ['T1', 'Owner đúng bằng tập mới'], ['T2', 'Ngưỡng ký đúng thỏa thuận'],
    ['T3', 'Không còn module nào'], ['T4', 'Không có guard'], ['T4b', 'Không có module guard'], ['T5', 'Fallback handler hợp lệ'],
  ];
  conds.forEach(([t, txt], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = M + col * 3.05, y = 1.3 + row * 0.62;
    tag(s, t, x, y + 0.03, C.text2, C.background1, 0.55);
    s.addText(txt, { x: x + 0.7, y, w: 2.3, h: 0.36, fontSize: 13, color: C.text1, valign: 'middle', margin: 0, isTextBox: true });
  });
  // tài sản
  tag(s, 'T6', M + 3.05, 1.3 + 3 * 0.62 + 0.03, C.accent1, C.background1, 0.55);
  s.addText('Tài sản kỳ vọng còn đủ', { x: M + 3.75, y: 1.3 + 3 * 0.62, w: 2.3, h: 0.36, fontSize: 13, bold: true, color: C.accent1, valign: 'middle', margin: 0, isTextBox: true });
  card(s, 6.75, 1.3, 2.75, 3.4, C.background2);
  s.addText('Kịch bản theo thời gian', { x: 6.93, y: 1.42, w: 2.4, h: 0.32, fontSize: 13, bold: true, color: C.text2, margin: 0, isTextBox: true });
  [['T8', 'Bọc bàn giao trong lệnh ví'], ['T9', 'Đổi điều kiện phút chót'], ['T10', 'Ôm tiền, kéo dài'],
   ['T11', 'Người mua phá ví sau nhận'], ['T12', 'Reentrancy'], ['T13', 'Allowance cấp từ trước']].forEach(([t, txt], i) => {
    const y = 1.85 + i * 0.46, lim = t === 'T13';
    tag(s, t, 6.93, y + 0.02, lim ? C.accent4 : C.text2, C.background1, 0.5);
    s.addText(txt, { x: 7.5, y, w: 1.95, h: 0.34, fontSize: 11, color: lim ? C.accent4 : C.text1, valign: 'middle', margin: 0, isTextBox: true });
  });
  s.addText('Guard, module guard, fallback handler không có hàm đọc: verifier đọc thẳng khe lưu trữ (getStorageAt). T13: giới hạn đã biết.', { x: M, y: 4.3, w: 6.1, h: 0.45, fontSize: 10, color: C.accent4, valign: 'top', margin: 0, isTextBox: true });
}

// ── 5. Phương án ban đầu ──
{
  const s = content('Thiết kế', 'Phương án đầu tiên bị kiểm thử fuzz phá',
    'Ban đầu người bán tự bàn giao bằng một giao dịch của ví, hợp đồng chỉ kiểm tra rồi giải ngân. Phương án này qua hết kiểm thử viết tay. Fuzz tìm ra phản ví dụ: người bán gộp lệnh hoàn tất và lệnh gian lận vào một MultiSend; Safe chỉ kiểm chữ ký một lần ở đầu nên lệnh phía sau vẫn chạy sau khi tiền đã giải ngân.');
  fit(s, png('v1-attack.png'), M, 1.2, 3.6, 3.6);
  s.addText([
    { text: 'Người bán tự bàn giao, hợp đồng chỉ kiểm tra', options: { bold: true, color: C.text2, breakLine: true } },
    { text: 'Qua toàn bộ kiểm thử viết tay.', options: { breakLine: true } },
  ], { x: 4.5, y: 1.25, w: 5, h: 0.75, fontSize: 14, color: C.text1, margin: 0, paraSpaceAfter: 4, isTextBox: true });
  s.addText([
    { text: 'Fuzz tìm ra phản ví dụ', options: { bold: true, color: C.accent2, breakLine: true } },
    { text: 'Gộp "hoàn tất" và một lệnh gian lận trong cùng MultiSend. Safe chỉ kiểm chữ ký một lần ở đầu, nên lệnh sau vẫn chạy khi tiền đã giải ngân.' },
  ], { x: 4.5, y: 2.1, w: 5, h: 1.3, fontSize: 14, color: C.text1, valign: 'top', margin: 0, paraSpaceAfter: 4, isTextBox: true });
  card(s, 4.5, 3.6, 5, 1.05, C.background2);
  s.addText('Bài học: chỉ bên giữ quyền điều khiển tới cuối giao dịch mới bảo đảm được trạng thái cuối.', { x: 4.7, y: 3.65, w: 4.6, h: 0.95, fontSize: 14, bold: true, color: C.text2, valign: 'middle', margin: 0, isTextBox: true });
}

// ── 6. Phương án chọn ──
{
  const s = content('Thiết kế', 'Phương án chọn: hợp đồng ký quỹ tự bàn giao',
    'Đảo vai trò: hợp đồng ký quỹ là module duy nhất và tự làm việc bàn giao trong hàm finalizeHandover. Chỗ hở còn lại là người bán bọc finalize trong giao dịch của ví; vì vậy lúc nạp tiền hợp đồng ghi nonce của ví, mọi giao dịch của owner đều làm nonce tăng và khóa bàn giao, người mua được hủy lấy lại tiền.');
  const steps = [
    ['1', 'Chuẩn bị', 'Người bán bật hợp đồng ký quỹ làm module duy nhất của ví'],
    ['2', 'Nạp tiền', 'Người mua nạp; hợp đồng ghi nonce, ví bị khóa'],
    ['3', 'Bàn giao', 'finalizeHandover: thêm owner mới, xóa owner cũ, đặt ngưỡng, tự gỡ module'],
    ['4', 'Giải ngân', 'Kiểm lại toàn bộ điều kiện và tài sản rồi mới ghi có cho người bán'],
  ];
  const sw = 2.0, gap = 0.25;
  steps.forEach(([k, h, d], i) => {
    const x = M + i * (sw + gap);
    card(s, x, 1.3, sw, 2.25, i === 3 ? C.text2 : C.background2);
    const fg = i === 3 ? C.background1 : C.text1;
    s.addText(k, { x: x + 0.18, y: 1.45, w: 0.5, h: 0.45, fontSize: 24, bold: true, color: i === 3 ? C.accent5 : C.accent1, margin: 0, isTextBox: true });
    s.addText(h, { x: x + 0.18, y: 1.92, w: sw - 0.36, h: 0.32, fontSize: 14, bold: true, color: fg, margin: 0, isTextBox: true });
    s.addText(d, { x: x + 0.18, y: 2.27, w: sw - 0.36, h: 1.2, fontSize: 12, color: fg, valign: 'top', margin: 0, isTextBox: true });
  });
  s.addText([
    { text: 'Một giao dịch duy nhất: ', options: { bold: true } }, { text: 'sai một điều kiện thì mọi thay đổi bị hoàn tác.', options: { breakLine: true } },
    { text: 'Khóa nonce: ', options: { bold: true } }, { text: 'ví bị động vào sau khi nạp tiền thì bàn giao bị khóa, người mua hủy để lấy lại tiền.' },
  ], { x: M, y: 3.8, w: 9, h: 0.9, fontSize: 14, color: C.text1, margin: 0, paraSpaceAfter: 6, isTextBox: true });
}

// ── 7. Kiến trúc hai trục ──
{
  const s = content('Thiết kế', 'Kiến trúc hai trục, không khóa quản trị',
    'Hợp đồng ký quỹ không đọc trực tiếp trạng thái của Safe mà hỏi qua giao diện IWalletVerifier; tài sản kiểm qua IAssetChecker. Muốn thêm loại ví hay loại tài sản thì viết thêm một hợp đồng cài giao diện tương ứng. Hợp đồng không có owner, không có hàm quản trị, không có proxy nâng cấp.');
  fit(s, png('architecture.png'), M, 1.2, 9, 1.75);
  const cols = [
    ['Trục ví · IWalletVerifier', 'Adapter tham chiếu SafeWalletVerifier cho Safe 1.3.0, 1.4.1, 1.5.0 (8 singleton chính thức).'],
    ['Trục tài sản · IAssetChecker', 'Bốn bộ kiểm tra: số dư ETH, số dư ERC-20, chủ NFT ERC-721, owner() theo Ownable.'],
    ['Bất biến sau triển khai', 'Không owner, không proxy: không ai đổi được luật, kể cả tác giả. Mở rộng bằng hợp đồng mới đứng cạnh.'],
  ];
  cols.forEach(([h, d], i) => {
    const x = M + i * 3.07;
    card(s, x, 3.15, 2.86, 1.5);
    s.addText(h, { x: x + 0.18, y: 3.27, w: 2.5, h: 0.32, fontSize: 13, bold: true, color: C.text2, margin: 0, isTextBox: true });
    s.addText(d, { x: x + 0.18, y: 3.62, w: 2.5, h: 0.95, fontSize: 12, color: C.text1, valign: 'top', margin: 0, isTextBox: true });
  });
}

// ── 7a. Thuật toán bàn giao ──
pres.addSection({ title: 'Cơ chế' });
const MONO = 'Courier New';
const code = (s, lines, x, y, w, h, size = 11) => {
  card(s, x, y, w, h, C.text2);
  s.addText(lines.map((l, i) => ({ text: l, options: { breakLine: i < lines.length - 1, color: l.trim().startsWith('//') ? HEX.accent5 : HEX.lt1 } })),
    { x: x + 0.15, y: y + 0.1, w: w - 0.3, h: h - 0.2, fontSize: size, fontFace: MONO, valign: 'top', margin: 0, isTextBox: true, paraSpaceAfter: 2 });
};
{
  const s = content('Cơ chế', 'Thuật toán bàn giao finalizeHandover',
    'Toàn bộ bàn giao nằm trong một giao dịch. Bước 1 so nonce: Safe tăng nonce trước khi chạy giao dịch của owner, nên nonce không đổi nghĩa là ví chưa bị đụng tới từ lúc nạp tiền và hàm không bị gọi lồng trong giao dịch của ví. Bước 2 hợp đồng, với vai trò module, gửi lần lượt các lệnh đổi owner. Mẹo danh sách liên kết: addOwner chèn owner mới vào đầu danh sách, nên sau khi thêm, owner cũ đầu tiên luôn đứng ngay sau newOwners[0]; xóa xong một owner cũ thì owner cũ kế tiếp lại đứng sau newOwners[0]. Vì vậy mọi lời gọi removeOwner dùng chung tham số prev, không cần duyệt danh sách. Ngưỡng tạm bằng 1 để việc xóa không vi phạm ràng buộc ngưỡng ≤ số owner. Hợp đồng là module duy nhất nên đứng ngay sau SENTINEL và tự gỡ được bằng disableModule(SENTINEL, this). Bước 3 kiểm lại toàn bộ; mặt nạ khác 0 thì revert, mọi thay đổi bị hoàn tác. Bước 4 chỉ ghi có, người bán tự rút (pull payment).');
  code(s, [
    'require status == FUNDED',
    'require wallet.nonce() == nonceAtFunding   // T8',
    '',
    '// hợp đồng là module: execTransactionFromModule',
    'for o in newOwners: addOwnerWithThreshold(o, 1)',
    'for o in oldOwners: removeOwner(newOwners[0], o, 1)',
    'changeThreshold(threshold)',
    'disableModule(SENTINEL, this)',
    '',
    '(walletMask, assetMask) = checkHandover(...)',
    'if walletMask != 0 or assetMask != 0: revert',
    '',
    'status = COMPLETED',
    'pendingWithdrawals[seller] += price',
  ], M, 1.2, 5.3, 3.55, 11);
  const pts = [
    ['Danh sách liên kết owner', 'addOwner chèn vào đầu, nên owner cũ luôn đứng sau newOwners[0]: xóa O(1) mỗi owner, không phải duyệt.'],
    ['Ngưỡng tạm bằng 1', 'Xóa owner không vi phạm ngưỡng ≤ số owner; đặt ngưỡng thật ở cuối.'],
    ['Nguyên tử', 'Một điều kiện sai là revert cả giao dịch: ví và tiền về đúng trạng thái trước.'],
  ];
  pts.forEach(([h, d], i) => {
    const y = 1.2 + i * 1.2;
    s.addText([{ text: h, options: { bold: true, color: C.text2, breakLine: true } }, { text: d }],
      { x: 6.05, y, w: 3.45, h: 1.1, fontSize: 12, color: C.text1, valign: 'top', margin: 0, isTextBox: true, paraSpaceAfter: 3 });
  });
}

// ── 7b. Đọc cấu hình ẩn ──
{
  const s = content('Cơ chế', 'Đọc cấu hình ẩn của ví thành mặt nạ bit',
    'Bộ xác minh trả về một số nguyên, mỗi bit là một điều kiện chưa đạt; bằng 0 nghĩa là đạt hết. Hợp đồng và giao diện dùng chung con số này nên không thể đánh giá khác nhau. Singleton đọc qua masterCopy(): proxy tự trả lời từ khe 0 nên singleton giả không can thiệp được. Guard, module guard, fallback handler không có hàm đọc; Safe lưu chúng ở khe có địa chỉ là keccak256 của một chuỗi cố định, verifier đọc thẳng bằng getStorageAt. Ví dụ mặt nạ 0x80 nghĩa là chỉ còn thiếu việc bật hợp đồng ký quỹ làm module.');
  const rows = [
    ['Bit', 'Điều kiện', 'Cách đọc'],
    ['0', 'Singleton chính thức (T7)', 'masterCopy() trong danh sách 8 singleton'],
    ['1', 'Owner đúng tập mới (T1)', 'getOwners()'],
    ['2', 'Ngưỡng ký đúng (T2)', 'getThreshold()'],
    ['3', 'Không module lạ (T3)', 'getModulesPaginated(SENTINEL, n)'],
    ['4', 'Không guard (T4)', 'getStorageAt(keccak256("guard_manager.guard.address"))'],
    ['5', 'Không module guard (T4b)', 'getStorageAt(keccak256("module_manager.module_guard.address"))'],
    ['6', 'Fallback handler hợp lệ (T5)', 'getStorageAt(keccak256("fallback_manager.handler.address"))'],
    ['7', 'Hợp đồng ký quỹ đã là module', 'getModulesPaginated(SENTINEL, n)'],
  ].map((r, i) => r.map((t, j) => ({ text: t, options: {
    bold: i === 0, color: i === 0 ? HEX.lt1 : HEX.dk1, fill: { color: i === 0 ? HEX.dk2 : (i % 2 ? HEX.lt1 : HEX.lt2) },
    fontFace: j === 2 && i > 0 ? MONO : 'Arial', fontSize: j === 2 && i > 0 ? 9 : 11, align: j === 0 ? 'center' : 'left', valign: 'middle' } })));
  s.addTable(rows, { x: M, y: 1.15, w: 9, colW: [0.5, 2.9, 5.6], rowH: 0.33, border: { type: 'solid', pt: 0.5, color: HEX.accent5 }, margin: [0, 0.08, 0, 0.08] });
  s.addText([
    { text: 'mask = 0', options: { fontFace: MONO, bold: true, color: C.accent1 } }, { text: '  ví đạt hết.   ' },
    { text: 'mask = 0x80', options: { fontFace: MONO, bold: true, color: C.accent2 } }, { text: '  chỉ thiếu bit 7: chưa bật hợp đồng ký quỹ làm module.' },
  ], { x: M, y: 4.3, w: 9, h: 0.4, fontSize: 12, color: C.text1, margin: 0, isTextBox: true });
}

// ── 7c. Chống gian lận theo thời gian ──
{
  const s = content('Cơ chế', 'Chống gian lận theo thời gian',
    'Bốn cơ chế cho các kịch bản xảy ra theo thời gian. termsHash gắn mạng, địa chỉ hợp đồng, mã giao dịch, người bán và toàn bộ tham số: người mua nạp tiền kèm giá trị băm mình đã xem, người bán đổi điều kiện là lệch hash và giao dịch nạp bị từ chối (T9). Nonce chụp lúc nạp tiền chặn mọi giao dịch của người bán sau đó (T8) và cho người mua quyền hủy. Tập tài sản kỳ vọng phải là tập con của danh sách chào bán, kiểm bằng hai vòng lặp, chặn bởi MAX_ASSETS bằng 20 nên chi phí gas có giới hạn. Tiền không bao giờ được đẩy ra trong lúc bàn giao, chỉ ghi có rồi người nhận tự rút; kết hợp khóa nonReentrant nên không gọi lại được (T12).');
  const items = [
    ['T9', 'Cam kết điều kiện', 'termsHash = keccak256(chainid, contract, id, seller, params)', 'deposit(id, termsHash đã xem): lệch hash là TermsMismatch'],
    ['T8', 'Khóa bằng nonce', 'nonceAtFunding = wallet.nonce()', 'Nonce đổi: không hoàn tất được, người mua hủy lấy lại tiền'],
    ['T6', 'Tài sản kỳ vọng ⊆ chào bán', 'for a in expected: tìm a trong offered', 'Kiểm lúc nạp và lúc bàn giao; tối đa 20 tài sản'],
    ['T12', 'Rút tiền chủ động', 'pendingWithdrawals[x] += v; withdraw()', 'Không chuyển tiền giữa chừng, nonReentrant trên mọi hàm ghi'],
  ];
  items.forEach(([t, h, c, d], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = M + col * 4.6, y = 1.2 + row * 1.75;
    card(s, x, y, 4.4, 1.6, C.background2);
    tag(s, t, x + 0.15, y + 0.15, C.text2, C.background1, 0.55);
    s.addText(h, { x: x + 0.8, y: y + 0.13, w: 3.5, h: 0.34, fontSize: 13, bold: true, color: C.text2, valign: 'middle', margin: 0, isTextBox: true });
    s.addText(c, { x: x + 0.15, y: y + 0.58, w: 4.1, h: 0.45, fontSize: 10.5, fontFace: MONO, color: C.accent1, valign: 'top', margin: 0, isTextBox: true });
    s.addText(d, { x: x + 0.15, y: y + 1.03, w: 4.1, h: 0.5, fontSize: 11, color: C.text1, valign: 'top', margin: 0, isTextBox: true });
  });
}

// ── 7d. Đa chữ ký trên chuỗi ──
{
  const s = content('Cơ chế', 'Ký đa chữ ký ngay trên chuỗi',
    'Dapp soạn sẵn giao dịch chuẩn bị ví theo thứ tự: gỡ guard, gỡ module guard, đổi fallback handler, gỡ từng module lạ, bật hợp đồng ký quỹ. Với mỗi giao dịch, dapp tính safeTxHash bằng getTransactionHash tại nonce hiện tại của ví. Từng owner gọi approveHash(hash), Safe ghi approvedHashes[owner][hash] = 1. Owner cuối cùng gọi execTransaction với chuỗi chữ ký kiểu v = 1: mỗi chữ ký 65 byte gồm địa chỉ owner, 32 byte 0 và byte 01, sắp theo địa chỉ tăng dần; người gửi cũng được tính là một chữ ký. Không cần dịch vụ thu thập chữ ký ngoài chuỗi. Khi gỡ module, phải truyền đúng phần tử đứng trước trong danh sách liên kết; dapp tính từ getModulesPaginated.');
  const steps = [
    ['1', 'Soạn', 'safeTxHash = getTransactionHash(to, data, …, nonce)'],
    ['2', 'Phê duyệt', 'Mỗi owner: approveHash(safeTxHash)'],
    ['3', 'Thực thi', 'Owner cuối: execTransaction(…, sigs)'],
  ];
  steps.forEach(([k, h, d], i) => {
    const x = M + i * 3.07;
    card(s, x, 1.2, 2.86, 1.45, C.background2);
    s.addText(k, { x: x + 0.15, y: 1.28, w: 0.4, h: 0.4, fontSize: 22, bold: true, color: C.accent1, margin: 0, isTextBox: true });
    s.addText(h, { x: x + 0.6, y: 1.3, w: 2.1, h: 0.36, fontSize: 14, bold: true, color: C.text2, valign: 'middle', margin: 0, isTextBox: true });
    s.addText(d, { x: x + 0.15, y: 1.8, w: 2.6, h: 0.75, fontSize: 10, fontFace: MONO, color: C.text1, valign: 'top', margin: 0, isTextBox: true });
  });
  code(s, [
    '// chữ ký kiểu v = 1, 65 byte mỗi owner, sắp theo địa chỉ tăng dần',
    'sig = pad32(owner) ‖ 0x00…00 (32 byte) ‖ 0x01',
    '// Safe chấp nhận nếu approvedHashes[owner][hash] == 1 hoặc owner == msg.sender',
  ], M, 2.85, 9, 1.0, 11);
  s.addText('Gỡ module lạ: disableModule(prev, module), với prev là phần tử đứng trước trong danh sách liên kết của Safe (SENTINEL = 0x…01 nếu đứng đầu).',
    { x: M, y: 4.0, w: 9, h: 0.6, fontSize: 12, color: C.text1, valign: 'top', margin: 0, isTextBox: true });
}

// ── 8. Dapp ──
pres.addSection({ title: 'Ứng dụng' });
{
  const s = content('Ứng dụng', 'Dapp: ví Safe, trợ lý bàn giao và kiểm tra ví',
    'Dapp chạy hoàn toàn trong trình duyệt, không có máy chủ. Bên trái là trợ lý của người bán: đọc mặt nạ bit hợp đồng trả về nên giao diện và hợp đồng không thể đánh giá khác nhau; người dùng tạo ví Safe, xem ví của mình và chuẩn bị ví ngay trong dapp, các owner phê duyệt rồi thực thi bằng approveHash, không cần mở Safe{Wallet}. Bên phải là màn kiểm tra ví: dán một địa chỉ Safe bất kỳ là thấy ví có module lạ, guard hay không, dùng chính hàm checkReadiness của verifier, không cần kết nối ví. Người mua dùng để xem ví trước khi mua và xác nhận lại sau bàn giao.');
  const shadow = { shadow: { type: 'outer', color: '000000', opacity: 0.18, blur: 6, offset: 2, angle: 90 } };
  const shots = [
    ['02-ban-vua-tao-gd.png', 'Trợ lý chỉ điều kiện chưa đạt, bấm nút để chuẩn bị ví'],
    ['12-kiem-tra-vi.png', 'Kiểm tra ví sau bàn giao: ví sạch, owner là người mua'],
  ];
  shots.forEach(([f, cap], i) => {
    const x = M + i * 4.6;
    fit(s, png(f, IMG), x, 1.15, 4.4, 2.6, shadow);
    s.addText(cap, { x, y: 3.8, w: 4.4, h: 0.25, fontSize: 10, color: C.accent4, align: 'center', margin: 0, isTextBox: true });
  });
  const pts = [
    ['Một nguồn sự thật', 'Kết quả đọc từ hợp đồng; mỗi điều kiện gắn mã T và cách khắc phục'],
    ['Không giữ khóa', 'Mọi thao tác do ví người dùng ký; mô phỏng trước, hộp xác nhận trước khi chuyển tiền'],
    ['Tra cứu công khai', 'Danh sách giao dịch, lịch sử theo địa chỉ, kiểm tra ví: không cần kết nối ví'],
  ];
  pts.forEach(([h, d], i) => {
    const x = M + i * 3.07;
    s.addText([{ text: h, options: { bold: true, color: C.text2, breakLine: true } }, { text: d }],
      { x, y: 4.15, w: 2.9, h: 0.8, fontSize: 11, color: C.text1, valign: 'top', margin: 0, isTextBox: true });
  });
}

// ── 9. Kiểm thử ──
pres.addSection({ title: 'Kết quả' });
{
  const s = content('Kết quả', 'Kiểm thử: không vi phạm bất biến nào',
    'Ba lớp kiểm chứng. Kiểm thử theo kịch bản: 38 ca, chạy cả trên Safe 1.4.1 và 1.5.0. Fuzz: 7 seed, mỗi seed 1000 kịch bản ngẫu nhiên, kiểm bốn bất biến sau mỗi kịch bản. Trong đó có 960 lần thử bọc finalize trong giao dịch của người bán, không lần nào thành công. Slither và Mythril không phát hiện lỗi ngoài mô hình nguy cơ.');
  const stats = [['38', 'ca kiểm thử theo kịch bản'], ['7.000', 'kịch bản fuzz, 3 biến thể Safe'], ['0', 'vi phạm bất biến'], ['960 / 0', 'lần gian lận T8 / thành công']];
  stats.forEach(([v, l], i) => {
    const y = 1.2 + i * 0.85;
    s.addText(v, { x: M, y, w: 1.9, h: 0.55, fontSize: 30, bold: true, color: i === 2 ? C.accent1 : C.text2, margin: 0, isTextBox: true });
    s.addText(l, { x: M + 2.0, y: y + 0.1, w: 2.4, h: 0.4, fontSize: 13, color: C.text1, valign: 'middle', margin: 0, isTextBox: true });
  });
  s.addChart(pres.charts.BAR, [{
    name: 'Kịch bản', labels: ['Hoàn tất (ví sạch)', 'Từ chối lúc nạp', 'Từ chối lúc bàn giao, hoàn tiền'], values: [2987, 3296, 717],
  }], {
    x: 5.0, y: 1.15, w: 4.5, h: 3.3, barDir: 'bar',
    chartColors: [HEX.accent1], showValue: true, dataLabelPosition: 'outEnd', dataLabelFontSize: 11, dataLabelColor: HEX.dk1, dataLabelFormatCode: '0',
    showTitle: true, title: 'Kết cục của 7.000 kịch bản fuzz', titleFontSize: 13, titleColor: HEX.dk2, titleFontFace: '+mn-lt',
    catAxisLabelFontSize: 11, catAxisLabelColor: HEX.dk1, catAxisLabelFontFace: '+mn-lt', dataLabelFontFace: '+mn-lt',
    valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, showLegend: false, catAxisOrientation: 'maxMin',
  });
  s.addText('Slither, Mythril: không phát hiện lỗi nằm ngoài mô hình nguy cơ', { x: 5.0, y: 4.45, w: 4.5, h: 0.3, fontSize: 11, color: C.accent4, margin: 0, isTextBox: true });
}

// ── 10. Sepolia ──
{
  const s = content('Kết quả', 'Chạy thật trên Sepolia',
    'Các hợp đồng triển khai bằng Remix và MetaMask, mã nguồn đã xác minh trên Etherscan. Ngày 07/11/2026 một giao dịch thật đã chạy trọn vòng đời trên Sepolia với ví SafeL2 1.5.0, trên hợp đồng bản v2; bản v2.1 hiện hành chỉ thêm tập tài sản kỳ vọng ở hàm deposit, phần bàn giao không đổi. Sau bàn giao: owner duy nhất là người mua, không module, không guard, số dư hợp đồng ký quỹ về 0.');
  const rows = [
    ['Bước', 'Gas'],
    ['Bật hợp đồng ký quỹ làm module', '278.413'],
    ['Tạo giao dịch (createTrade)', '1.501.384'],
    ['Nạp tiền (deposit)', '218.536'],
    ['Hoàn tất bàn giao (finalizeHandover)', '429.632'],
    ['Rút tiền (withdraw)', '40.694'],
  ].map((r, i) => r.map((t, j) => ({ text: t, options: { bold: i === 0, color: i === 0 ? HEX.lt1 : HEX.dk1, fill: { color: i === 0 ? HEX.dk2 : (i % 2 ? HEX.lt1 : HEX.lt2) }, align: j === 1 ? 'right' : 'left', valign: 'middle' } })));
  s.addTable(rows, { x: M, y: 1.25, w: 5.2, colW: [3.8, 1.4], fontSize: 12, fontFace: 'Arial', rowH: 0.42, border: { type: 'solid', pt: 0.5, color: HEX.accent5 }, margin: [0, 0.1, 0, 0.1] });
  s.addText('Giao dịch thực nghiệm #1, 07/11/2026, ví SafeL2 1.5.0, hợp đồng bản v2', { x: M, y: 3.88, w: 5.2, h: 0.3, fontSize: 10, color: C.accent4, margin: 0, isTextBox: true });
  card(s, 6.05, 1.25, 3.45, 2.55, C.background2);
  s.addText([
    { text: 'Hợp đồng hiện hành (v2.1)', options: { bold: true, color: C.text2, breakLine: true } },
    { text: '0xD0a1fed4…c297009c351', options: { fontFace: 'Courier New', breakLine: true } },
    { text: 'Đã xác minh trên Etherscan. Giao dịch #1 chạy trên bản v2, phần bàn giao giống hệt.', options: { color: C.accent1, breakLine: true } },
    { text: ' ', options: { breakLine: true } },
    { text: 'Sau bàn giao', options: { bold: true, color: C.text2, breakLine: true } },
    { text: 'Owner duy nhất là người mua, không module, không guard; hợp đồng ký quỹ không giữ lại đồng nào.' },
  ], { x: 6.25, y: 1.4, w: 3.1, h: 2.3, fontSize: 12, color: C.text1, valign: 'top', margin: 0, isTextBox: true });
}

// ── 11. Demo ──
{
  const s = pres.addSlide({ masterName: 'DARK', sectionTitle: 'Kết quả' });
  n++;
  s.addText('DEMO', { x: M, y: 0.6, w: 9, h: 0.4, fontSize: 14, bold: true, color: C.accent5, charSpacing: 2, margin: 0, isTextBox: true });
  s.addText('nguyenminhtuyentdmu.github.io/websafeexchange', { x: M, y: 1.1, w: 9, h: 0.7, fontSize: 24, bold: true, color: C.background1, margin: 0, isTextBox: true, hyperlink: { url: 'https://nguyenminhtuyentdmu.github.io/websafeexchange/' } });
  const demo = ['Tạo ví Safe, tạo giao dịch, chuẩn bị ví ngay trong dapp', 'Người mua kiểm tra ví rồi nạp tiền: ví bị khóa', 'Hoàn tất: ví sạch, người mua là owner duy nhất', 'Người bán động vào ví sau khi nạp: bàn giao bị chặn, hoàn tiền'];
  demo.forEach((d, i) => {
    const y = 2.2 + i * 0.6;
    s.addText(String(i + 1), { shape: pres.shapes.OVAL, x: M, y, w: 0.42, h: 0.42, fill: { color: C.accent1 }, color: C.background1, fontSize: 14, bold: true, align: 'center', valign: 'middle', margin: 0, isTextBox: true });
    s.addText(d, { x: M + 0.6, y, w: 8, h: 0.42, fontSize: 16, color: C.background1, valign: 'middle', margin: 0, isTextBox: true });
  });
  s.addText('Mã nguồn: github.com/nguyenminhtuyenTDMU/websafeexchange', { x: M, y: 4.85, w: 9, h: 0.3, fontSize: 12, color: C.accent5, margin: 0, isTextBox: true });
  s.addNotes('Chiếu video demo (khoảng 5 phút) hoặc chuyển sang trình duyệt có MetaMask ở mạng Sepolia. Nếu mạng chậm, dùng ảnh chụp trong báo cáo chương 4.');
}

// ── 12. Kết luận ──
pres.addSection({ title: 'Kết luận' });
{
  const s = content('Kết luận', 'Kết luận',
    'Đạt đủ các mục tiêu đề cương. Hạn chế chính là quyền đã ủy thác ra ngoài ví, như allowance hay chữ ký đã lưu, không phát hiện được bằng cách đọc trạng thái ví; hệ thống chưa được kiểm toán độc lập. Hướng phát triển bám đề cương: niêm yết công khai, hồ sơ uy tín, mở rộng loại tài sản và loại ví.');
  const cols = [
    ['Đạt được', C.accent1, ['Hợp đồng ký quỹ bàn giao nguyên tử, không khóa quản trị', 'Kiến trúc hai trục, adapter cho Safe', '13 kịch bản tấn công có bằng chứng kiểm chứng', 'Dapp: ví Safe, trợ lý, tra cứu, kiểm tra ví; chạy trên Sepolia']],
    ['Hạn chế', C.accent2, ['Quyền đã ủy thác ra ngoài ví (allowance, chữ ký đã lưu)', 'Token rebase, thu phí khi chuyển', 'Giới hạn 10 owner, 20 tài sản', 'Chưa kiểm toán độc lập']],
    ['Hướng phát triển', C.accent6, ['Niêm yết công khai, hồ sơ uy tín on-chain', 'Tài sản DeFi, quyền DAO; ví ERC-4337', 'Bàn giao đa mạng', 'Subgraph, WalletConnect, kiểm chứng hình thức']],
  ];
  cols.forEach(([h, col, items], i) => {
    const x = M + i * 3.07;
    card(s, x, 1.25, 2.86, 3.4);
    tag(s, h, x + 0.18, 1.42, col, C.background1, 1.75);
    s.addText(items.map((t, k) => ({ text: t, options: { bullet: true, breakLine: k < items.length - 1 } })),
      { x: x + 0.18, y: 1.9, w: 2.55, h: 2.65, fontSize: 12, color: C.text1, valign: 'top', margin: 0, paraSpaceAfter: 6, isTextBox: true });
  });
}

// ── 13. Cảm ơn ──
{
  const s = pres.addSlide({ masterName: 'DARK', sectionTitle: 'Kết luận' });
  n++;
  s.addText('Em xin cảm ơn quý thầy cô đã lắng nghe', { x: M, y: 1.6, w: 9, h: 0.9, fontSize: 32, bold: true, color: C.background1, margin: 0, isTextBox: true });
  s.addText('Kính mong nhận được câu hỏi và góp ý của hội đồng', { x: M, y: 2.5, w: 9, h: 0.5, fontSize: 18, color: C.accent5, margin: 0, isTextBox: true });
  s.addText([
    { text: 'Dapp: nguyenminhtuyentdmu.github.io/websafeexchange', options: { breakLine: true } },
    { text: 'Mã nguồn: github.com/nguyenminhtuyenTDMU/websafeexchange' },
  ], { x: M, y: 4.3, w: 9, h: 0.7, fontSize: 12, color: C.accent5, margin: 0, paraSpaceAfter: 4, isTextBox: true });
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  if (APPLY_THEME) await require(APPLY_THEME).applyTheme(OUT, THEME);
  console.log(`Đã tạo ${OUT} (${n + 1} slide)`);
})();

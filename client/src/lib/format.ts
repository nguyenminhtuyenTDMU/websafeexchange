import { BaseError, ContractFunctionRevertedError, formatEther } from "viem";

export const shortAddr = (a?: string) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "");
export const eth = (wei: bigint) => `${formatEther(wei)} ETH`;
export const dateTime = (unix: bigint) =>
  new Date(Number(unix) * 1000).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });
export const isExpired = (deadline: bigint) => BigInt(Math.floor(Date.now() / 1000)) > deadline;

export const STATUS_LABEL: Record<string, string> = {
  OPEN: "Đang mở", FUNDED: "Đã nạp tiền", COMPLETED: "Hoàn tất", CANCELLED: "Đã hủy",
};

const ERRORS: Record<string, string> = {
  InvalidParams: "Tham số không hợp lệ (người mua, giá, tập owner mới hoặc ngưỡng ký).",
  UnknownVerifier: "Bộ xác minh ví không tồn tại.",
  UnknownAssetChecker: "Loại tài sản không được hỗ trợ.",
  UnsupportedWallet: "Ví không phải Safe chính thức.",
  NotController: "Tài khoản đang kết nối không phải owner của ví.",
  WalletBusy: "Ví đang có một giao dịch khác chưa kết thúc.",
  AssetNotHeld: "Ví không giữ một tài sản trong danh sách chào bán.",
  AssetNotOffered: "Có tài sản kỳ vọng không nằm trong danh sách người bán chào.",
  InvalidState: "Giao dịch không ở trạng thái cho phép thao tác này.",
  NotSeller: "Chỉ người bán được làm thao tác này.",
  NotBuyer: "Chỉ người mua được làm thao tác này.",
  WrongAmount: "Số tiền nạp không đúng giá.",
  TermsMismatch: "Điều kiện giao dịch đã bị thay đổi so với lúc bạn xem. Hãy tải lại trang.",
  DeadlinePassed: "Đã quá hạn chót.",
  DeadlineNotPassed: "Chưa đến hạn chót.",
  WalletNotReady: "Ví chưa sẵn sàng hoặc thiếu tài sản. Xem phần hướng dẫn bàn giao.",
  WalletChangedSinceFunding: "Ví đã có giao dịch sau khi người mua nạp tiền, không thể bàn giao.",
  HandoverCallFailed: "Một bước đổi owner trong ví thất bại.",
  HandoverNotClean: "Sau khi đổi owner, ví vẫn chưa sạch hoặc thiếu tài sản.",
  NoSuspiciousActivity: "Ví không bị thay đổi và còn đủ tài sản nên chưa thể hủy.",
  NothingToWithdraw: "Không có khoản nào để rút.",
  TransferFailed: "Chuyển tiền thất bại.",
};

// Mã lỗi dạng chuỗi "GSxxx" của hợp đồng Safe
const SAFE_ERRORS: Record<string, string> = {
  GS013: "Lệnh bên trong giao dịch của ví thất bại.",
  GS020: "Chưa đủ chữ ký owner.",
  GS025: "Có owner chưa phê duyệt giao dịch này.",
  GS026: "Chữ ký không phải của owner hoặc sai thứ tự.",
  GS101: "Địa chỉ module không hợp lệ.",
  GS102: "Module này đã được bật.",
  GS103: "Module không nằm ở vị trí khai báo (danh sách module vừa thay đổi, hãy tải lại).",
  GS104: "Chỉ module đã bật mới gọi được.",
  GS200: "Không thể gỡ owner cuối cùng.",
  GS201: "Ngưỡng ký vượt quá số owner.",
  GS202: "Ngưỡng ký phải lớn hơn 0.",
  GS203: "Địa chỉ owner không hợp lệ.",
  GS204: "Owner bị trùng.",
  GS300: "Guard không đúng chuẩn của Safe.",
  GS400: "Không thể đặt chính ví làm fallback handler.",
};

/** Lấy thông báo dễ hiểu từ lỗi revert của hợp đồng hoặc lỗi ví. */
export function errorMessage(e: unknown): string {
  if (e instanceof BaseError) {
    const revert = e.walk((x) => x instanceof ContractFunctionRevertedError) as ContractFunctionRevertedError | null;
    const name = revert?.data?.errorName;
    if (name === "Error") {
      const reason = String(revert?.data?.args?.[0] ?? "");
      return SAFE_ERRORS[reason] ?? reason;
    }
    if (name) return ERRORS[name] ?? name;
    const gs = /GS\d{3}/.exec(e.message)?.[0];
    if (gs && SAFE_ERRORS[gs]) return SAFE_ERRORS[gs];
    if (e.shortMessage?.includes("User rejected")) return "Bạn đã từ chối giao dịch trong ví.";
    return e.shortMessage;
  }
  return e instanceof Error ? e.message : String(e);
}

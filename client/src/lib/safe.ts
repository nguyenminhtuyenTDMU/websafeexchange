// Làm việc trực tiếp với ví Safe ngay trong dapp: tạo ví, liệt kê ví đang sở hữu, và gửi giao dịch của ví
// (bật / gỡ module, gỡ guard…) mà không cần sang app.safe.global.
//
// Giao dịch của ví được ký hoàn toàn trên chuỗi, không cần dịch vụ trung gian:
//   - mỗi owner bấm "Phê duyệt" = gọi approveHash(safeTxHash) từ tài khoản của mình;
//   - owner cuối cùng bấm "Thực thi" = gọi execTransaction với chữ ký loại v = 1
//     ("đã phê duyệt trên chuỗi" hoặc "chính người gửi giao dịch"), không cần ký thông điệp off-chain.
import type { Address, Hex, PublicClient } from "viem";
import { concat, encodeFunctionData, isAddress, pad, parseEventLogs } from "viem";
import { escrowAbi } from "./abi";
import { CHAIN, ESCROW, SAFE, SAFE_API, ZERO } from "./config";
import { readSafe, safeAbi, type SafeState } from "./escrow";

export const SENTINEL = "0x0000000000000000000000000000000000000001" as const;

export const factoryAbi = [
  {
    type: "function", name: "createProxyWithNonce", stateMutability: "nonpayable",
    inputs: [{ name: "singleton", type: "address" }, { name: "initializer", type: "bytes" }, { name: "saltNonce", type: "uint256" }],
    outputs: [{ name: "proxy", type: "address" }],
  },
  {
    type: "event", name: "ProxyCreation",
    inputs: [{ name: "proxy", type: "address", indexed: true }, { name: "singleton", type: "address", indexed: false }],
  },
] as const;

export const safeAdminAbi = [
  {
    type: "function", name: "setup", stateMutability: "nonpayable",
    inputs: [
      { name: "owners", type: "address[]" }, { name: "threshold", type: "uint256" }, { name: "to", type: "address" },
      { name: "data", type: "bytes" }, { name: "fallbackHandler", type: "address" }, { name: "paymentToken", type: "address" },
      { name: "payment", type: "uint256" }, { name: "paymentReceiver", type: "address" },
    ],
    outputs: [],
  },
  { type: "function", name: "VERSION", stateMutability: "view", inputs: [], outputs: [{ type: "string" }] },
  { type: "function", name: "isModuleEnabled", stateMutability: "view", inputs: [{ name: "module", type: "address" }], outputs: [{ type: "bool" }] },
  { type: "function", name: "approvedHashes", stateMutability: "view", inputs: [{ type: "address" }, { type: "bytes32" }], outputs: [{ type: "uint256" }] },
  {
    type: "function", name: "getTransactionHash", stateMutability: "view",
    inputs: [
      { name: "to", type: "address" }, { name: "value", type: "uint256" }, { name: "data", type: "bytes" }, { name: "operation", type: "uint8" },
      { name: "safeTxGas", type: "uint256" }, { name: "baseGas", type: "uint256" }, { name: "gasPrice", type: "uint256" },
      { name: "gasToken", type: "address" }, { name: "refundReceiver", type: "address" }, { name: "nonce", type: "uint256" },
    ],
    outputs: [{ type: "bytes32" }],
  },
  { type: "function", name: "approveHash", stateMutability: "nonpayable", inputs: [{ name: "hashToApprove", type: "bytes32" }], outputs: [] },
  {
    type: "function", name: "execTransaction", stateMutability: "payable",
    inputs: [
      { name: "to", type: "address" }, { name: "value", type: "uint256" }, { name: "data", type: "bytes" }, { name: "operation", type: "uint8" },
      { name: "safeTxGas", type: "uint256" }, { name: "baseGas", type: "uint256" }, { name: "gasPrice", type: "uint256" },
      { name: "gasToken", type: "address" }, { name: "refundReceiver", type: "address" }, { name: "signatures", type: "bytes" },
    ],
    outputs: [{ type: "bool" }],
  },
  { type: "function", name: "enableModule", stateMutability: "nonpayable", inputs: [{ name: "module", type: "address" }], outputs: [] },
  { type: "function", name: "disableModule", stateMutability: "nonpayable", inputs: [{ name: "prevModule", type: "address" }, { name: "module", type: "address" }], outputs: [] },
  { type: "function", name: "setGuard", stateMutability: "nonpayable", inputs: [{ name: "guard", type: "address" }], outputs: [] },
  { type: "function", name: "setModuleGuard", stateMutability: "nonpayable", inputs: [{ name: "moduleGuard", type: "address" }], outputs: [] },
  { type: "function", name: "setFallbackHandler", stateMutability: "nonpayable", inputs: [{ name: "handler", type: "address" }], outputs: [] },
] as const;

const same = (a?: string, b?: string) => !!a && !!b && a.toLowerCase() === b.toLowerCase();

// ───────── Tạo ví ─────────

/** Tham số cho SafeProxyFactory.createProxyWithNonce: ví SafeL2 1.5.0 với fallback handler chính thức. */
export function createSafeArgs(owners: Address[], threshold: number) {
  const initializer = encodeFunctionData({
    abi: safeAdminAbi, functionName: "setup",
    args: [owners, BigInt(threshold), ZERO, "0x", SAFE.handler, ZERO, 0n, ZERO],
  });
  // saltNonce khác nhau mỗi lần để cùng bộ owner vẫn tạo được ví mới
  const salt = BigInt(Date.now()) * 1000n + BigInt(Math.floor(Math.random() * 1000));
  return [SAFE.singleton, initializer, salt] as const;
}

export function createdSafeAddress(logs: Parameters<typeof parseEventLogs>[0]["logs"]): Address | null {
  const [ev] = parseEventLogs({ abi: factoryAbi, eventName: "ProxyCreation", logs });
  return ev ? ev.args.proxy : null;
}

// ───────── Ví đã biết (lưu trong trình duyệt) ─────────

const KNOWN_KEY = `cleanhandover:safes:v1:${CHAIN.id}`;

export function knownSafes(): Address[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KNOWN_KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((a): a is Address => typeof a === "string" && isAddress(a)) : [];
  } catch {
    return [];
  }
}
export function rememberSafe(a: Address) {
  const list = knownSafes().filter((x) => !same(x, a));
  try { localStorage.setItem(KNOWN_KEY, JSON.stringify([a, ...list].slice(0, 50))); } catch { /* bộ nhớ đầy: bỏ qua */ }
}
export function forgetSafe(a: Address) {
  try { localStorage.setItem(KNOWN_KEY, JSON.stringify(knownSafes().filter((x) => !same(x, a)))); } catch { /* bỏ qua */ }
}

/** Danh sách ví Safe mà `owner` đang sở hữu theo Safe Transaction Service. Lỗi mạng thì trả về rỗng. */
async function safesFromService(owner: Address): Promise<Address[]> {
  if (!SAFE_API) return [];
  try {
    const r = await fetch(`${SAFE_API}/api/v1/owners/${owner}/safes/`, { headers: { accept: "application/json" } });
    if (!r.ok) return [];
    const j = await r.json();
    return Array.isArray(j?.safes) ? j.safes.filter((a: unknown): a is Address => typeof a === "string" && isAddress(a)) : [];
  } catch {
    return [];
  }
}

export type SafeSummary = {
  address: Address; version: string; owners: readonly Address[]; threshold: bigint; balance: bigint;
  escrowEnabled: boolean; activeTrade: bigint; isOwner: boolean;
};

/** Tóm tắt một ví; null nếu địa chỉ không phải ví Safe. */
export async function readSafeSummary(client: PublicClient, address: Address, me?: Address): Promise<SafeSummary | null> {
  try {
    const [owners, threshold, version, balance, escrowEnabled, activeTrade] = await Promise.all([
      client.readContract({ address, abi: safeAbi, functionName: "getOwners" }),
      client.readContract({ address, abi: safeAbi, functionName: "getThreshold" }),
      client.readContract({ address, abi: safeAdminAbi, functionName: "VERSION" }).catch(() => "?"),
      client.getBalance({ address }),
      client.readContract({ address, abi: safeAdminAbi, functionName: "isModuleEnabled", args: [ESCROW] }).catch(() => false),
      client.readContract({ address: ESCROW, abi: escrowAbi, functionName: "activeTradeOf", args: [address] }),
    ]);
    return { address, version, owners, threshold, balance, escrowEnabled, activeTrade, isOwner: owners.some((o) => same(o, me)) };
  } catch {
    return null;
  }
}

/**
 * Ví của tôi: gộp danh sách từ Safe Transaction Service với các ví đã tạo / đã thêm trong dapp,
 * rồi đọc lại từng ví trên chuỗi. Chỉ giữ ví mà tài khoản đang kết nối thật sự là owner,
 * nên dịch vụ bên ngoài có trả sai cũng không hiện nhầm.
 */
export async function listMySafes(client: PublicClient, me: Address) {
  const fromService = await safesFromService(me);
  const all = [...new Map([...fromService, ...knownSafes()].map((a) => [a.toLowerCase(), a])).values()];
  const rows = await Promise.all(all.map((a) => readSafeSummary(client, a, me)));
  return {
    safes: rows.filter((r): r is SafeSummary => !!r && r.isOwner),
    serviceUsed: !!SAFE_API,
  };
}

// ───────── Giao dịch của ví ─────────

export type SafeAction = { key: string; label: string; detail?: string; to: Address; data: Hex };

/**
 * Các giao dịch ví cần làm để sẵn sàng bàn giao qua hợp đồng ký quỹ, theo đúng thứ tự:
 * gỡ guard trước (guard có thể chặn mọi giao dịch khác), gỡ module lạ, rồi mới bật hợp đồng ký quỹ.
 * `handler`: fallback handler mà giao dịch chấp nhận; bỏ trống thì không đụng tới handler.
 */
export function prepareActions(wallet: Address, s: SafeState, opts: { enableEscrow: boolean; handler?: Address }): SafeAction[] {
  const call = (fn: "setGuard" | "setModuleGuard" | "setFallbackHandler" | "enableModule" | "disableModule", args: readonly unknown[]) =>
    encodeFunctionData({ abi: safeAdminAbi, functionName: fn, args } as never);
  const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
  const out: SafeAction[] = [];
  if (s.guard !== ZERO) out.push({ key: "guard", label: "Gỡ guard", detail: `setGuard(0x0), guard hiện tại ${short(s.guard)}`, to: wallet, data: call("setGuard", [ZERO]) });
  if (s.moduleGuard !== ZERO) out.push({ key: "moduleGuard", label: "Gỡ module guard", detail: `setModuleGuard(0x0), hiện tại ${short(s.moduleGuard)}`, to: wallet, data: call("setModuleGuard", [ZERO]) });
  if (opts.handler !== undefined && s.fallbackHandler !== ZERO && !same(s.fallbackHandler, opts.handler)) {
    out.push({ key: "handler", label: "Đổi fallback handler", detail: `setFallbackHandler(${short(opts.handler)})`, to: wallet, data: call("setFallbackHandler", [opts.handler]) });
  }
  // gỡ từ cuối danh sách lên: phần tử đứng trước (prevModule) của module cuối không đổi sau mỗi lần gỡ
  const mods = [...s.modules];
  for (let i = mods.length - 1; i >= 0; i--) {
    if (same(mods[i], ESCROW)) continue;
    const prev = i === 0 ? SENTINEL : mods[i - 1];
    out.push({ key: `module-${mods[i]}`, label: `Gỡ module lạ ${short(mods[i])}`, detail: `disableModule(${short(prev)}, ${short(mods[i])})`, to: wallet, data: call("disableModule", [prev, mods[i]]) });
    break; // mỗi lần chỉ gỡ một module, danh sách được đọc lại sau khi thực thi
  }
  if (opts.enableEscrow && !s.modules.some((m) => same(m, ESCROW))) {
    out.push({ key: "escrow", label: "Bật hợp đồng ký quỹ làm module", detail: `enableModule(${short(ESCROW)})`, to: wallet, data: call("enableModule", [ESCROW]) });
  }
  return out;
}

/** Số module lạ còn lại: prepareActions chỉ đưa ra một lệnh gỡ mỗi lần, phần này dùng để hiển thị tổng số. */
export const foreignModules = (s: SafeState) => s.modules.filter((m) => !same(m, ESCROW));

const TX_DEFAULTS = { value: 0n, operation: 0, safeTxGas: 0n, baseGas: 0n, gasPrice: 0n, gasToken: ZERO, refundReceiver: ZERO } as const;

/** Trạng thái phê duyệt của một giao dịch ví tại nonce hiện tại. */
export async function safeTxStatus(client: PublicClient, wallet: Address, action: SafeAction, me?: Address) {
  const s = await readSafe(client, wallet);
  const hash = await client.readContract({
    address: wallet, abi: safeAdminAbi, functionName: "getTransactionHash",
    args: [action.to, TX_DEFAULTS.value, action.data, TX_DEFAULTS.operation, TX_DEFAULTS.safeTxGas, TX_DEFAULTS.baseGas,
      TX_DEFAULTS.gasPrice, TX_DEFAULTS.gasToken, TX_DEFAULTS.refundReceiver, s.nonce],
  });
  const approved = await Promise.all(s.owners.map((o) =>
    client.readContract({ address: wallet, abi: safeAdminAbi, functionName: "approvedHashes", args: [o, hash] }).then((v) => v !== 0n)));
  const approvedBy = s.owners.filter((_, i) => approved[i]);
  const iAmOwner = s.owners.some((o) => same(o, me));
  const iApproved = approvedBy.some((o) => same(o, me));
  // người gửi execTransaction là owner thì tự tính là một chữ ký, không cần phê duyệt trước
  const signers = iAmOwner && !iApproved ? [...approvedBy, me!] : approvedBy;
  return {
    hash, nonce: s.nonce, threshold: s.threshold, owners: s.owners, approvedBy, iAmOwner, iApproved,
    canExecute: BigInt(signers.length) >= s.threshold, signers,
  };
}
export type SafeTxStatus = Awaited<ReturnType<typeof safeTxStatus>>;

/** Chữ ký loại v = 1 của Safe: 32 byte địa chỉ owner, 32 byte 0, 1 byte 0x01; xếp theo địa chỉ owner tăng dần. */
export function approvedSignatures(signers: readonly Address[], threshold: bigint): Hex {
  const sorted = [...signers].sort((a, b) => (BigInt(a) < BigInt(b) ? -1 : 1)).slice(0, Number(threshold));
  return concat(sorted.map((o) => concat([pad(o, { size: 32 }), pad("0x00", { size: 32 }), "0x01"])));
}

export function execArgs(action: SafeAction, signatures: Hex) {
  return [action.to, TX_DEFAULTS.value, action.data, TX_DEFAULTS.operation, TX_DEFAULTS.safeTxGas, TX_DEFAULTS.baseGas,
    TX_DEFAULTS.gasPrice, TX_DEFAULTS.gasToken, TX_DEFAULTS.refundReceiver, signatures] as const;
}

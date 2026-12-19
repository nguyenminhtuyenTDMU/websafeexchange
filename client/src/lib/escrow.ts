import type { Address, Hex, PublicClient } from "viem";
import { createPublicClient, getAbiItem, http, keccak256, toHex, hexToBigInt } from "viem";
import { escrowAbi, verifierAbi } from "./abi";
import { CHAIN, ESCROW, ESCROW_DEPLOY_BLOCK, LOG_SOURCES, ZERO } from "./config";

export const STATUS = ["NONE", "OPEN", "FUNDED", "COMPLETED", "CANCELLED"] as const;
export type StatusName = (typeof STATUS)[number];
export const CANCEL_REASON = ["Người bán hủy", "Người mua hủy", "Ví bị thay đổi sau khi nạp tiền", "Quá hạn"] as const;

export type AssetSpec = { checkerId: number; token: Address; value: bigint };

export const safeAbi = [
  { type: "function", name: "getOwners", stateMutability: "view", inputs: [], outputs: [{ type: "address[]" }] },
  { type: "function", name: "getThreshold", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { type: "function", name: "nonce", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  {
    type: "function", name: "getModulesPaginated", stateMutability: "view",
    inputs: [{ type: "address" }, { type: "uint256" }], outputs: [{ type: "address[]" }, { type: "address" }],
  },
  {
    type: "function", name: "getStorageAt", stateMutability: "view",
    inputs: [{ type: "uint256" }, { type: "uint256" }], outputs: [{ type: "bytes" }],
  },
] as const;

const SLOT = {
  guard: keccak256(toHex("guard_manager.guard.address")),
  moduleGuard: keccak256(toHex("module_manager.module_guard.address")),
  fallbackHandler: keccak256(toHex("fallback_manager.handler.address")),
};

const esc = { address: ESCROW, abi: escrowAbi } as const;

/** Cấu hình hiện tại của ví Safe, để trợ lý chỉ ra cụ thể module / guard / handler nào cần gỡ. */
export async function readSafe(client: PublicClient, wallet: Address) {
  const slot = async (s: Hex): Promise<Address> => {
    try {
      const raw = await client.readContract({ address: wallet, abi: safeAbi, functionName: "getStorageAt", args: [hexToBigInt(s), 1n] });
      return `0x${raw.slice(-40)}` as Address;
    } catch {
      return ZERO;
    }
  };
  const [owners, threshold, nonce, modules, guard, moduleGuard, fallbackHandler] = await Promise.all([
    client.readContract({ address: wallet, abi: safeAbi, functionName: "getOwners" }),
    client.readContract({ address: wallet, abi: safeAbi, functionName: "getThreshold" }),
    client.readContract({ address: wallet, abi: safeAbi, functionName: "nonce" }),
    client.readContract({ address: wallet, abi: safeAbi, functionName: "getModulesPaginated", args: ["0x0000000000000000000000000000000000000001", 10n] }).then((r) => r[0]),
    slot(SLOT.guard),
    slot(SLOT.moduleGuard),
    slot(SLOT.fallbackHandler),
  ]);
  return { owners, threshold, nonce, modules, guard, moduleGuard, fallbackHandler };
}
export type SafeState = Awaited<ReturnType<typeof readSafe>>;

/**
 * Kiểm tra một ví Safe bất kỳ, không cần giao dịch: dùng chính hàm `checkReadiness` của bộ xác minh trên chuỗi,
 * nên kết luận trùng với điều hợp đồng sẽ kiểm tra khi tạo giao dịch và nạp tiền.
 * Fallback handler được truyền là handler hiện tại của ví: hợp đồng không tự phán handler nào là hợp lệ mà
 * ghi đúng handler đó vào điều kiện giao dịch, nên ở đây chỉ báo lỗi khi không đọc được handler.
 */
export async function inspectWallet(client: PublicClient, wallet: Address) {
  const verifier = await client.readContract({ ...esc, functionName: "verifierAt", args: [0n] });
  const [supported, activeTrade] = await Promise.all([
    client.readContract({ address: verifier, abi: verifierAbi, functionName: "isSupportedWallet", args: [wallet] }),
    client.readContract({ ...esc, functionName: "activeTradeOf", args: [wallet] }),
  ]);
  if (!supported) return { wallet, supported, activeTrade, safe: null, mask: 0n };
  const safe = await readSafe(client, wallet);
  const mask = await client.readContract({
    address: verifier, abi: verifierAbi, functionName: "checkReadiness", args: [wallet, ESCROW, safe.fallbackHandler],
  });
  return { wallet, supported, activeTrade, safe, mask };
}
export type WalletInspection = Awaited<ReturnType<typeof inspectWallet>>;

/** Toàn bộ dữ liệu một giao dịch cần cho màn hình chi tiết và trợ lý. */
export async function readTrade(client: PublicClient, id: bigint, me?: Address) {
  const t = await client.readContract({ ...esc, functionName: "trades", args: [id] });
  const [seller, buyer, wallet, verifierId, statusIdx, deadline, price, threshold, allowedFallbackHandler, nonceAtFunding, termsHash] = t;
  const status = STATUS[statusIdx];
  if (status === "NONE") return null;

  const verifier = await client.readContract({ ...esc, functionName: "verifierAt", args: [BigInt(verifierId)] });
  const [newOwners, assets, expectedAssets, readiness, handover, currentNonce, sellerIsOwner, safe, myCredit] = await Promise.all([
    client.readContract({ ...esc, functionName: "getNewOwners", args: [id] }),
    client.readContract({ ...esc, functionName: "getAssets", args: [id] }),
    client.readContract({ ...esc, functionName: "getExpectedAssets", args: [id] }),
    client.readContract({ ...esc, functionName: "getReadiness", args: [id] }),
    client.readContract({ ...esc, functionName: "getHandoverStatus", args: [id] }),
    client.readContract({ address: verifier, abi: verifierAbi, functionName: "txNonce", args: [wallet] }),
    client.readContract({ address: verifier, abi: verifierAbi, functionName: "isController", args: [wallet, seller] }),
    readSafe(client, wallet).catch(() => null),
    me ? client.readContract({ ...esc, functionName: "pendingWithdrawals", args: [me] }) : Promise.resolve(0n),
  ]);

  return {
    id, seller, buyer, wallet, verifier, status, deadline, price, threshold, allowedFallbackHandler,
    nonceAtFunding, termsHash, newOwners, assets: assets as readonly AssetSpec[],
    expectedAssets: expectedAssets as readonly AssetSpec[],
    readinessMask: readiness[0], readinessAssetMask: readiness[1],
    handoverMask: handover[0], handoverAssetMask: handover[1],
    currentNonce, sellerIsOwner, safe, myCredit,
  };
}
export type TradeData = NonNullable<Awaited<ReturnType<typeof readTrade>>>;

// ───────── Quét sự kiện (thay cho máy chủ / CSDL) ─────────

const EV = {
  created: getAbiItem({ abi: escrowAbi, name: "TradeCreated" }),
  funded: getAbiItem({ abi: escrowAbi, name: "TradeFunded" }),
  completed: getAbiItem({ abi: escrowAbi, name: "TradeCompleted" }),
  cancelled: getAbiItem({ abi: escrowAbi, name: "TradeCancelled" }),
  withdrawn: getAbiItem({ abi: escrowAbi, name: "Withdrawn" }),
};

const CONFIRMED = 64n; // ~2 epoch (~13 phút): sau mốc này block trên Sepolia đã được chốt (finalized)
const SHORT_RANGE = 1_000n; // RPC công khai nào cũng cho quét dải cỡ này

const queryLogs = (client: PublicClient, from: bigint, to: bigint) =>
  client.getLogs({ address: ESCROW, events: Object.values(EV), fromBlock: from, toBlock: to });

/** Quét một dải dài từ một nguồn lịch sử, chia đoạn theo giới hạn của nguồn, tối đa 4 đoạn cùng lúc. */
async function queryHistory({ url, step }: (typeof LOG_SOURCES)[number], fromBlock: bigint, toBlock: bigint) {
  const client = createPublicClient({ chain: CHAIN, transport: http(url, { timeout: 15_000 }) }) as PublicClient;
  // nguồn đồng bộ chậm sẽ trả thiếu log mà không báo lỗi: bỏ qua nguồn đó
  if ((await client.getBlockNumber()) + CONFIRMED < toBlock) throw new Error(`${url} chưa đồng bộ kịp`);
  if (!step) return queryLogs(client, fromBlock, toBlock);
  const starts: bigint[] = [];
  for (let from = fromBlock; from <= toBlock; from += step) starts.push(from);
  const parts: Awaited<ReturnType<typeof queryLogs>>[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (next < starts.length) {
      const i = next++;
      const to = starts[i] + step - 1n;
      parts[i] = await queryLogs(client, starts[i], to > toBlock ? toBlock : to);
    }
  }));
  return parts.flat();
}

/** Dải ngắn hỏi RPC chính; dải dài (lần mở đầu tiên) hoặc khi RPC chính lỗi thì lần lượt thử các nguồn lịch sử. */
async function getLogs(client: PublicClient, fromBlock: bigint, toBlock: bigint) {
  let lastError: unknown;
  if (!LOG_SOURCES.length || toBlock - fromBlock < SHORT_RANGE) {
    try { return await queryLogs(client, fromBlock, toBlock); } catch (e) { lastError = e; }
  }
  for (const source of LOG_SOURCES) {
    try { return await queryHistory(source, fromBlock, toBlock); } catch (e) { lastError = e; }
  }
  throw lastError;
}

// ───────── Bộ đệm log: chỉ quét phần block mới (indexer thu nhỏ chạy trong trình duyệt) ─────────
//
// Trước đây mỗi lần làm mới (12 giây) đều quét lại từ block triển khai đến block mới nhất.
// Nay log đã quét được giữ lại; lần sau chỉ hỏi RPC từ block kế tiếp trở đi.
// Chỉ log đã đủ CONFIRMED block xác nhận mới được lưu, phần mới hơn luôn được quét lại
// để một lần reorg ngắn trên Sepolia không làm bộ đệm sai lệch.

type RawLog = Awaited<ReturnType<typeof getLogs>>[number];
type Slim<T> = T extends unknown ? Pick<T, Extract<keyof T, "eventName" | "args" | "blockNumber" | "transactionHash">> : never;
type ScanLog = Slim<RawLog>;
type LogCache = { scannedTo: bigint; logs: ScanLog[] };

const PERSIST = CHAIN.id !== 31337; // node Hardhat local bị reset liên tục nên chỉ giữ trong bộ nhớ
const CACHE_KEY = `cleanhandover:logs:v1:${CHAIN.id}:${ESCROW.toLowerCase()}`;
let memCache: LogCache | null = null;

const slim = (l: RawLog) =>
  ({ eventName: l.eventName, args: l.args, blockNumber: l.blockNumber, transactionHash: l.transactionHash }) as ScanLog;

/** Kiểu JS mà viem trả về cho từng kiểu Solidity của tham số sự kiện. */
function matchesAbiType(type: string, v: unknown) {
  const uint = /^u?int(\d*)$/.exec(type);
  if (uint) return Number(uint[1] || 256) > 48 ? typeof v === "bigint" : typeof v === "number";
  if (type === "address") return typeof v === "string" && /^0x[0-9a-fA-F]{40}$/.test(v);
  if (type === "bool") return typeof v === "boolean";
  if (/^bytes\d*$/.test(type)) return typeof v === "string" && /^0x([0-9a-fA-F]{2})*$/.test(v);
  return false;
}

/** Bộ đệm đọc từ localStorage có thể hỏng hoặc bị sửa: kiểm tra từng log theo đúng ABI sự kiện, sai một chỗ là bỏ cả bộ đệm. */
function isValidCache(c: unknown): c is LogCache {
  if (!c || typeof c !== "object") return false;
  const { scannedTo, logs } = c as Record<string, unknown>;
  if (typeof scannedTo !== "bigint" || !Array.isArray(logs)) return false;
  return logs.every((l) => {
    if (!l || typeof l !== "object") return false;
    const { eventName, args, blockNumber, transactionHash } = l as Record<string, unknown>;
    const item = Object.values(EV).find((e) => e.name === eventName);
    if (!item || typeof blockNumber !== "bigint" || blockNumber > scannedTo) return false;
    if (typeof transactionHash !== "string" || !/^0x[0-9a-fA-F]{64}$/.test(transactionHash)) return false;
    if (!args || typeof args !== "object") return false;
    return item.inputs.every((i) => matchesAbiType(i.type, (args as Record<string, unknown>)[i.name!]));
  });
}

function loadCache(): LogCache | null {
  if (!PERSIST) return null;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    // JSON không có bigint: lưu dưới dạng {"$n":"123"} rồi đổi lại khi đọc
    const parsed: unknown = JSON.parse(raw, (_, v) => (v && typeof v === "object" && typeof v.$n === "string" ? BigInt(v.$n) : v));
    if (isValidCache(parsed)) return parsed;
    localStorage.removeItem(CACHE_KEY);
    return null;
  } catch {
    return null; // JSON hỏng hoặc "$n" không phải số: coi như chưa có bộ đệm, quét lại từ đầu
  }
}

function saveCache(c: LogCache) {
  if (!PERSIST) return;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(c, (_, v) => (typeof v === "bigint" ? { $n: v.toString() } : v)));
  } catch {
    // hết dung lượng hoặc trình duyệt chặn: vẫn chạy được với bộ đệm trong bộ nhớ
  }
}

/** Log của hợp đồng từ lúc triển khai đến `latest`, chỉ gọi RPC cho phần chưa có trong bộ đệm. */
async function getAllLogs(client: PublicClient, latest: bigint): Promise<ScanLog[]> {
  let cache = memCache ?? loadCache();
  // chưa có bộ đệm, hoặc chain bị reset (block mới nhất nhỏ hơn chỗ đã quét): quét lại từ đầu
  if (!cache || cache.scannedTo > latest) cache = { scannedTo: ESCROW_DEPLOY_BLOCK - 1n, logs: [] };

  const fresh = cache.scannedTo < latest ? (await getLogs(client, cache.scannedTo + 1n, latest)).map(slim) : [];

  const stableTo = latest > CONFIRMED ? latest - CONFIRMED : 0n;
  if (stableTo > cache.scannedTo) {
    const next = { scannedTo: stableTo, logs: [...cache.logs, ...fresh.filter((l) => l.blockNumber! <= stableTo)] };
    saveCache(next);
    memCache = next;
  } else {
    memCache = cache;
  }
  return [...cache.logs, ...fresh];
}

export type TradeSummary = {
  id: bigint; seller: Address; buyer: Address; wallet: Address; price: bigint; deadline: bigint;
  status: StatusName; cancelReason?: string;
  events: { kind: string; block: bigint; tx: Hex; detail?: string }[];
};
export type Withdrawal = { account: Address; amount: bigint; block: bigint; tx: Hex };

export async function scanEvents(client: PublicClient) {
  const latest = await client.getBlockNumber({ cacheTime: 0 }); // không dùng số block lưu tạm, kẻo sót sự kiện vừa xảy ra
  const logs = await getAllLogs(client, latest);
  const trades = new Map<bigint, TradeSummary>();
  const withdrawals: Withdrawal[] = [];
  for (const log of logs) {
    const base = { block: log.blockNumber!, tx: log.transactionHash! };
    switch (log.eventName) {
      case "TradeCreated": {
        const a = log.args;
        trades.set(a.tradeId!, {
          id: a.tradeId!, seller: a.seller!, buyer: a.buyer!, wallet: a.wallet!, price: a.price!, deadline: a.deadline!,
          status: "OPEN", events: [{ kind: "Tạo giao dịch", ...base }],
        });
        break;
      }
      case "TradeFunded": {
        const t = trades.get(log.args.tradeId!);
        if (t) { t.status = "FUNDED"; t.events.push({ kind: "Người mua nạp tiền", ...base }); }
        break;
      }
      case "TradeCompleted": {
        const t = trades.get(log.args.tradeId!);
        if (t) { t.status = "COMPLETED"; t.events.push({ kind: "Hoàn tất bàn giao", ...base }); }
        break;
      }
      case "TradeCancelled": {
        const t = trades.get(log.args.tradeId!);
        if (t) {
          t.status = "CANCELLED";
          t.cancelReason = CANCEL_REASON[log.args.reason!];
          t.events.push({ kind: "Hủy giao dịch", detail: t.cancelReason + (log.args.refunded ? ", hoàn tiền cho người mua" : ""), ...base });
        }
        break;
      }
      case "Withdrawn":
        withdrawals.push({ account: log.args.account!, amount: log.args.amount!, ...base });
        break;
    }
  }
  return { trades: [...trades.values()].sort((a, b) => Number(b.id - a.id)), withdrawals, latest };
}

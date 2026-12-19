import { hardhat, sepolia } from "wagmi/chains";

// VITE_CHAIN=local: chạy với node Hardhat trên máy để kiểm thử đầu-cuối (script/e2e). Mặc định là Sepolia.
export const LOCAL = import.meta.env.VITE_CHAIN === "local";

export const CHAIN = LOCAL ? hardhat : sepolia;

// Địa chỉ đã triển khai (docs/DEPLOYMENTS.md)
export const ESCROW = (LOCAL ? import.meta.env.VITE_ESCROW : "0xD0a1fed458bDA47758137EC06aa72c297009c351") as `0x${string}`;
export const ESCROW_DEPLOY_BLOCK = LOCAL ? 0n : 12093575n;

// Bộ hợp đồng Safe 1.5.0 chính thức (github.com/safe-global/safe-deployments, bản canonical trên Sepolia).
// Ví tạo từ dapp dùng SafeL2 1.5.0, một trong các singleton mà SafeWalletVerifier chấp nhận.
export const SAFE = LOCAL ? {
  factory: import.meta.env.VITE_SAFE_FACTORY as `0x${string}`,
  singleton: import.meta.env.VITE_SAFE_SINGLETON as `0x${string}`,
  handler: import.meta.env.VITE_SAFE_HANDLER as `0x${string}`,
} : {
  factory: "0x14F2982D601c9458F93bd70B218933A6f8165e7b",
  singleton: "0xEdd160fEBBD92E350D4D398fb636302fccd67C7e",
  handler: "0x3EfCBb83A4A7AfcB4F68D501E2c2203a38be77f4",
} as const;

// Safe Transaction Service: tra danh sách ví theo owner. Không có trên node local.
export const SAFE_API = LOCAL ? null : "https://api.safe.global/tx-service/sep";

export const CHECKERS = [
  { id: 0, name: "ETH", valueLabel: "Số lượng tối thiểu (ETH)", needsToken: false },
  { id: 1, name: "ERC-20", valueLabel: "Số lượng tối thiểu (đơn vị nhỏ nhất)", needsToken: true },
  { id: 2, name: "ERC-721", valueLabel: "Token ID", needsToken: true },
  { id: 3, name: "Ownable", valueLabel: "", needsToken: true },
] as const;

// RPC công khai để đọc trạng thái hợp đồng và quét các block gần đây; publicnode làm dự phòng
export const RPC_URLS = LOCAL ? ["http://127.0.0.1:8545"] : [
  "https://sepolia.gateway.tenderly.co",
  "https://ethereum-sepolia-rpc.publicnode.com",
];

// Nguồn quét lịch sử: RPC miễn phí thường giới hạn dải block của eth_getLogs hoặc đã xóa log cũ,
// nên dải dài được hỏi ở các nguồn còn giữ đủ log. `step` là số block tối đa mỗi lần hỏi (0: không giới hạn).
export const LOG_SOURCES = LOCAL ? [] : [
  { url: "https://eth-sepolia.blockscout.com/api/eth-rpc", step: 0n },
  { url: "https://rpc.sepolia.ethpandaops.io", step: 9_999n },
];

export const EXPLORER = "https://sepolia.etherscan.io";
export const explorerAddress = (a: string) => `${EXPLORER}/address/${a}`;
export const explorerTx = (h: string) => `${EXPLORER}/tx/${h}`;

export const ZERO = "0x0000000000000000000000000000000000000000" as const;

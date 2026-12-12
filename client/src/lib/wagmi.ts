import { createConfig, fallback, http } from "wagmi";
import { injected } from "wagmi/connectors";
import { CHAIN, RPC_URLS } from "./config";

// Một mạng duy nhất mỗi bản build: Sepolia, hoặc node Hardhat local khi VITE_CHAIN=local
export const config = createConfig({
  chains: [CHAIN],
  connectors: [injected()],
  // Gộp các lệnh readContract gọi cùng lúc thành MỘT lệnh eth_call qua Multicall3
  // (màn hình chi tiết giao dịch: ~20 request còn 3). Chain không có Multicall3 (Hardhat local)
  // thì viem tự quay về gọi từng lệnh như cũ.
  batch: { multicall: true },
  // Hỏi receipt mỗi 2 giây thay vì 4 giây mặc định: báo "đã xác nhận" sớm hơn sau khi gửi giao dịch
  pollingInterval: 2_000,
  transports: {
    [CHAIN.id]: fallback(RPC_URLS.map((url) => http(url))),
  } as Record<typeof CHAIN.id, ReturnType<typeof fallback>>,
});

declare module "wagmi" {
  interface Register {
    config: typeof config;
  }
}

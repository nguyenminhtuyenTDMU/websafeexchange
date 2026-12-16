import { createElement, useState } from "react";
import { useAccount, usePublicClient, useSwitchChain, useWriteContract } from "wagmi";
import { useConnectWallet } from "@/hooks/use-connect-wallet";
import type { Abi, Address, TransactionReceipt } from "viem";
import { useQueryClient } from "@tanstack/react-query";
import { CHAIN, explorerTx } from "@/lib/config";
import { errorMessage } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";

const txLink = (hash: string) =>
  createElement("a", { href: explorerTx(hash), target: "_blank", rel: "noreferrer", className: "underline underline-offset-4" }, "Xem giao dịch");

type Call = { address: Address; abi: Abi; functionName: string; args: readonly unknown[] };

/**
 * Gửi giao dịch tới ví Safe hoặc nhà máy tạo ví, cùng cách làm với useEscrowWrite:
 * mô phỏng trước để báo lỗi rõ ràng mà không tốn gas, gửi, chờ xác nhận, rồi làm mới mọi dữ liệu đang hiển thị.
 */
export function useSafeWrite() {
  const { address, chainId } = useAccount();
  const { connectWallet } = useConnectWallet();
  const client = usePublicClient();
  const { writeContractAsync } = useWriteContract();
  const { switchChainAsync } = useSwitchChain();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  async function send(key: string, c: Call, done: string): Promise<TransactionReceipt | null> {
    if (!address) {
      connectWallet();
      toast({ title: "Kết nối ví rồi bấm lại" });
      return null;
    }
    if (!client) return null;
    setBusy(key);
    try {
      if (chainId !== CHAIN.id) await switchChainAsync({ chainId: CHAIN.id });
      const call = { ...c, account: address } as never;
      await client.simulateContract(call);
      const hash = await writeContractAsync(call);
      toast({ title: "Đã gửi giao dịch", description: "Đang chờ mạng xác nhận…", duration: Infinity });
      const receipt = await client.waitForTransactionReceipt({ hash });
      if (receipt.status !== "success") throw new Error("Giao dịch bị hoàn tác.");
      toast({ title: done, description: txLink(hash) });
      await queryClient.invalidateQueries();
      return receipt;
    } catch (e) {
      toast({ title: "Không thực hiện được", description: errorMessage(e), variant: "destructive", duration: Infinity });
      return null;
    } finally {
      setBusy(null);
    }
  }

  return { send, busy };
}

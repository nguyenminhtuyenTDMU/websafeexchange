import { useQuery } from "@tanstack/react-query";
import { useAccount, usePublicClient } from "wagmi";
import { useConnectWallet } from "@/hooks/use-connect-wallet";
import type { Abi, Address } from "viem";
import { CircleCheck, Loader2, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { readSafe } from "@/lib/escrow";
import { approvedSignatures, execArgs, foreignModules, prepareActions, safeAdminAbi, safeTxStatus } from "@/lib/safe";
import { shortAddr } from "@/lib/format";
import { useSafeWrite } from "@/hooks/use-safe-write";

/**
 * Chuẩn bị ví ngay trong dapp: liệt kê các giao dịch ví còn thiếu (gỡ guard, gỡ module lạ, bật hợp đồng ký quỹ…)
 * và cho owner phê duyệt / thực thi từng giao dịch. Ví 1 chữ ký chỉ cần bấm một lần mỗi bước;
 * ví nhiều chữ ký thì mỗi owner mở cùng trang này để phê duyệt, owner cuối cùng bấm thực thi.
 */
export function SafePrepare({ wallet, enableEscrow, handler, title = "Chuẩn bị ví ngay tại đây" }: {
  wallet: Address; enableEscrow: boolean; handler?: Address; title?: string;
}) {
  const client = usePublicClient();
  const { address: me } = useAccount();
  const { connectWallet, isPending: connecting } = useConnectWallet();
  const { send, busy } = useSafeWrite();

  const state = useQuery({ queryKey: ["safe-state", wallet], queryFn: () => readSafe(client!, wallet), enabled: !!client });
  const s = state.data;
  const actions = s ? prepareActions(wallet, s, { enableEscrow, handler }) : [];
  const next = actions[0];
  const status = useQuery({
    queryKey: ["safe-tx", wallet, next?.key, next?.data, me, s?.nonce.toString()],
    queryFn: () => safeTxStatus(client!, wallet, next!, me),
    enabled: !!client && !!next,
  });
  const st = status.data;

  if (state.isLoading) return <p className="text-sm text-muted-foreground"><Loader2 className="mr-1.5 inline h-4 w-4 animate-spin" aria-hidden />Đang đọc ví…</p>;
  if (!s) return null;
  if (!next) return (
    <p className="flex items-center gap-1.5 text-sm font-medium text-success"><CircleCheck className="h-4 w-4" aria-hidden />
      {enableEscrow ? "Ví đã bật hợp đồng ký quỹ và không còn cửa hậu nào cần gỡ." : "Ví không có module lạ, guard hay module guard."}</p>
  );

  const extraModules = Math.max(0, foreignModules(s).length - 1);
  const exec = () => st && send(`exec-${next.key}`,
    { address: wallet, abi: safeAdminAbi as Abi, functionName: "execTransaction", args: execArgs(next, approvedSignatures(st.signers, st.threshold)) },
    `Ví đã thực hiện: ${next.label.toLowerCase()}`);
  const approve = () => st && send(`approve-${next.key}`,
    { address: wallet, abi: safeAdminAbi as Abi, functionName: "approveHash", args: [st.hash] },
    "Đã phê duyệt giao dịch của ví");

  return (
    <section aria-labelledby="prepare-title" className="space-y-3 rounded-lg border bg-card px-4 py-4">
      <div>
        <h3 id="prepare-title" className="font-semibold">{title}</h3>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Mỗi bước là một giao dịch của ví Safe, cần {s.threshold.toString()}/{s.owners.length} chữ ký owner. Không cần mở app.safe.global.
        </p>
      </div>
      <ol className="space-y-1.5 text-sm">
        {actions.map((a, i) => (
          <li key={a.key} className={cn("flex gap-2", i > 0 && "text-muted-foreground")}>
            <span className="w-4 shrink-0 text-xs font-semibold tabular leading-5">{i + 1}.</span>
            <span><span className={cn(i === 0 && "font-medium")}>{a.label}</span>
              {a.detail && <span className="block font-mono text-[12px] text-muted-foreground">{a.detail}</span>}</span>
          </li>
        ))}
        {extraModules > 0 && <li className="pl-6 text-muted-foreground">Còn {extraModules} module lạ nữa, sẽ hiện sau khi gỡ module trên.</li>}
      </ol>

      {!me ? (
        <Button type="button" variant="outline" disabled={connecting} onClick={connectWallet}>
          <Wallet className="mr-2 h-4 w-4" />Kết nối ví owner
        </Button>
      ) : !st ? (
        <p className="text-sm text-muted-foreground"><Loader2 className="mr-1.5 inline h-4 w-4 animate-spin" aria-hidden />Đang đọc trạng thái phê duyệt…</p>
      ) : !st.iAmOwner ? (
        <p className="text-sm text-destructive">Tài khoản {shortAddr(me)} không phải owner của ví nên không ký được.</p>
      ) : (
        <div className="space-y-2">
          {st.threshold > 1n && (
            <p className="text-sm tabular">
              Bước 1 đã có {st.approvedBy.length}/{st.threshold.toString()} owner phê duyệt
              {st.approvedBy.length > 0 && <span className="text-muted-foreground"> ({st.approvedBy.map((o) => shortAddr(o)).join(", ")})</span>}.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {st.canExecute ? (
              <Button type="button" disabled={!!busy} onClick={exec}>
                {busy === `exec-${next.key}` && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {st.threshold > 1n ? "Thực thi" : next.label}
              </Button>
            ) : !st.iApproved ? (
              <Button type="button" disabled={!!busy} onClick={approve}>
                {busy === `approve-${next.key}` && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Phê duyệt bước 1
              </Button>
            ) : null}
          </div>
          {!st.canExecute && (
            <p className="text-sm text-muted-foreground">
              {st.iApproved ? "Bạn đã phê duyệt. " : ""}Cần thêm {(st.threshold - BigInt(st.approvedBy.length) - (st.iApproved ? 0n : 1n)).toString()} owner phê duyệt.
              Gửi đường dẫn trang này cho các owner còn lại; owner cuối cùng sẽ thấy nút Thực thi.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { usePublicClient } from "wagmi";
import { isAddress, type Address } from "viem";
import { Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Addr, AuditReport, ExternalLinkText, PageHeader } from "@/components/common";
import { inspectWallet } from "@/lib/escrow";
import { walletChecks } from "@/lib/conditions";
import { ZERO, explorerAddress } from "@/lib/config";
import { errorMessage } from "@/lib/format";

/**
 * Kiểm tra ví: dán địa chỉ một ví Safe để xem ví có "cửa hậu" nào (module lạ, guard, module guard, fallback handler)
 * trước khi thương lượng, không cần ai tạo giao dịch. Chỉ đọc từ chuỗi, không gửi giao dịch.
 */
export default function CheckPage({ params }: { params: { address?: string } }) {
  const [, navigate] = useLocation();
  const client = usePublicClient();
  const [input, setInput] = useState(params.address ?? "");
  useEffect(() => { setInput(params.address ?? ""); }, [params.address]); // mở link /check/<địa chỉ khác> thì ô nhập theo
  const target = params.address && isAddress(params.address) ? (params.address as Address) : null;
  const value = input.trim();
  const invalid = value.length > 0 && !isAddress(value);

  const q = useQuery({
    queryKey: ["inspect", target],
    queryFn: () => inspectWallet(client!, target!),
    enabled: !!client && !!target,
  });
  const r = q.data;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <PageHeader title="Kiểm tra ví">
        Dán địa chỉ một ví Safe để xem ví có bị cài sẵn cách nào giữ quyền sau khi bán hay không. Chỉ đọc dữ liệu trên chuỗi,
        không cần kết nối ví, không tốn gas.
      </PageHeader>

      <form className="glass max-w-2xl space-y-1.5 rounded-2xl border p-4 sm:p-5" onSubmit={(e) => { e.preventDefault(); if (isAddress(value)) navigate(`/check/${value}`); }}>
        <label htmlFor="wallet" className="text-sm font-medium">Địa chỉ ví Safe</label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input id="wallet" value={input} onChange={(e) => setInput(e.target.value)} placeholder="0x…" aria-invalid={invalid}
            className="font-mono sm:max-w-xl" />
          <Button type="submit" disabled={!isAddress(value)}>Kiểm tra</Button>
        </div>
        {invalid && <p className="text-sm text-destructive">Địa chỉ phải có dạng 0x và 40 ký tự hex.</p>}
      </form>

      {target && q.isLoading && <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin" aria-label="Đang đọc ví" /></div>}
      {target && q.error && <p className="text-sm text-destructive">Không đọc được ví: {errorMessage(q.error)}</p>}

      {r && (
        <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
          <AuditReport title="Báo cáo kiểm tra ví" items={walletChecks(r)} cleanLabel="Ví sạch" expandPassed />

          <aside className="space-y-4">
            {r.safe && (
              <div className="rounded-lg border bg-card px-5 py-4 shadow-sm">
                <h3 className="font-semibold">Owner hiện tại</h3>
                <p className="mt-0.5 text-sm text-muted-foreground tabular">
                  Ngưỡng ký {r.safe.threshold.toString()}/{r.safe.owners.length} · nonce {r.safe.nonce.toString()}
                </p>
                <ul className="mt-2 space-y-1 text-sm">
                  {r.safe.owners.map((o) => <li key={o}><Addr a={o} /></li>)}
                </ul>
                <p className="mt-3 text-xs text-muted-foreground">
                  Khi bàn giao qua CleanHandover, hợp đồng thay toàn bộ owner và đặt lại ngưỡng ký theo thỏa thuận (T1, T2),
                  nên các owner này không giữ được quyền.
                </p>
                <h3 className="mt-4 font-semibold">Fallback handler</h3>
                {r.safe.fallbackHandler === ZERO
                  ? <p className="mt-0.5 text-sm text-muted-foreground">Ví không dùng fallback handler.</p>
                  : (
                    <>
                      <p className="mt-1 text-sm"><ExternalLinkText href={explorerAddress(r.safe.fallbackHandler)}><span className="font-mono">{r.safe.fallbackHandler.slice(0, 6)}…{r.safe.fallbackHandler.slice(-4)}</span></ExternalLinkText></p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Handler này sẽ được ghi vào điều kiện giao dịch (T5). Mở trên Etherscan để chắc đó là
                        CompatibilityFallbackHandler chính thức của Safe.
                      </p>
                    </>
                  )}
              </div>
            )}
            {r.supported && <div className="rounded-lg border bg-card px-5 py-4 shadow-sm text-sm">
              <h3 className="font-semibold">Giao dịch</h3>
              {r.activeTrade > 0n ? (
                <p className="mt-1">Ví đang ở <Link href={`/trade/${r.activeTrade}`} className="underline underline-offset-4">giao dịch #{r.activeTrade.toString()}</Link>.</p>
              ) : (
                <p className="mt-1 text-muted-foreground">Ví chưa có giao dịch nào đang mở. Người bán tạo giao dịch ở trang <Link href="/sell" className="underline underline-offset-4">Tạo giao dịch</Link>.</p>
              )}
              <p className="mt-2"><Link href={`/history/${r.wallet}`} className="underline underline-offset-4">Xem lịch sử bàn giao của ví</Link></p>
            </div>}
          </aside>
        </div>
      )}
    </div>
  );
}

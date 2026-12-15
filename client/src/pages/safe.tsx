import { useEffect } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useAccount, usePublicClient } from "wagmi";
import { isAddress, type Address } from "viem";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Addr, AuditReport, CopyChip, ExternalLinkText, InfoTip, PageHeader } from "@/components/common";
import { SafePrepare } from "@/components/safe-prepare";
import { inspectWallet } from "@/lib/escrow";
import { TERMS, walletChecks } from "@/lib/conditions";
import { ESCROW, ZERO, explorerAddress } from "@/lib/config";
import { errorMessage, eth, shortAddr } from "@/lib/format";
import { readSafeSummary, rememberSafe } from "@/lib/safe";

function Row({ k, hint, children }: { k: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-2.5 sm:grid-cols-[10rem_1fr]">
      <dt className="flex items-center gap-1 text-sm text-muted-foreground">{k}{hint && <InfoTip text={hint} label={`Giải thích ${k}`} />}</dt>
      <dd className="min-w-0 text-sm">{children}</dd>
    </div>
  );
}

const addrOrNone = (a: string, none: string) => a === ZERO ? <span className="text-muted-foreground">{none}</span> : <Addr a={a} />;

/** Trang một ví Safe: thông tin cơ bản, báo cáo cửa hậu, và các bước chuẩn bị để bán ngay trong dapp. */
export default function SafePage({ params }: { params: { address: string } }) {
  const client = usePublicClient();
  const { address: me } = useAccount();
  const wallet = isAddress(params.address) ? (params.address as Address) : null;

  const info = useQuery({ queryKey: ["safe-summary", wallet, me], queryFn: () => readSafeSummary(client!, wallet!, me), enabled: !!client && !!wallet });
  const insp = useQuery({ queryKey: ["inspect", wallet], queryFn: () => inspectWallet(client!, wallet!), enabled: !!client && !!wallet });
  const s = info.data;
  const r = insp.data;
  useEffect(() => { if (s?.isOwner && wallet) rememberSafe(wallet); }, [s?.isOwner, wallet]);

  if (!wallet) return <div className="mx-auto max-w-6xl px-4 py-8"><p className="text-destructive">Địa chỉ ví không hợp lệ.</p></div>;
  const loading = info.isLoading || insp.isLoading;
  const canSell = !!s?.isOwner && s.activeTrade === 0n;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <PageHeader title={`Ví Safe ${shortAddr(wallet)}`} actions={
        <div className="flex flex-wrap gap-2">
          {canSell && <Button asChild><Link href={`/sell/${wallet}`}>Tạo giao dịch với ví này</Link></Button>}
          <Button asChild variant="outline"><Link href="/safes">Ví của tôi</Link></Button>
        </div>
      }>
        <CopyChip value={wallet} />
      </PageHeader>

      {loading && <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin" aria-label="Đang đọc ví" /></div>}
      {info.error && <p className="text-sm text-destructive">Không đọc được ví: {errorMessage(info.error)}</p>}
      {!loading && !s && <p className="text-sm text-destructive">Địa chỉ này không phải ví Safe.</p>}

      {s && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 space-y-6">
            <section aria-labelledby="info" className="glass rounded-2xl border p-5">
              <h2 id="info" className="text-lg font-semibold">Thông tin ví</h2>
              <dl className="mt-1 divide-y">
                <Row k="Phiên bản">Safe {s.version}</Row>
                <Row k="Số dư">{eth(s.balance)}</Row>
                <Row k="Ngưỡng ký" hint={TERMS.threshold}><span className="tabular">{s.threshold.toString()} / {s.owners.length} owner</span></Row>
                <Row k="Owner">
                  <ul className="space-y-1">{s.owners.map((o) => <li key={o} className="flex items-center gap-2"><Addr a={o} />{me && o.toLowerCase() === me.toLowerCase() && <span className="text-xs font-medium text-primary">bạn</span>}</li>)}</ul>
                </Row>
                {r?.safe && <>
                  <Row k="Nonce" hint={TERMS.nonce}><span className="tabular">{r.safe.nonce.toString()}</span></Row>
                  <Row k="Module" hint={TERMS.module}>
                    {r.safe.modules.length === 0 ? <span className="text-muted-foreground">Không có</span> : (
                      <ul className="space-y-1">{r.safe.modules.map((m) => <li key={m} className="flex items-center gap-2"><Addr a={m} />{m.toLowerCase() === ESCROW.toLowerCase() && <span className="text-xs font-medium text-success">hợp đồng ký quỹ</span>}</li>)}</ul>
                    )}
                  </Row>
                  <Row k="Guard" hint={TERMS.guard}>{addrOrNone(r.safe.guard, "Không có")}</Row>
                  <Row k="Module guard" hint={TERMS.moduleGuard}>{addrOrNone(r.safe.moduleGuard, "Không có")}</Row>
                  <Row k="Fallback handler" hint={TERMS.fallback}>{addrOrNone(r.safe.fallbackHandler, "Không dùng")}</Row>
                </>}
                <Row k="Giao dịch">
                  {s.activeTrade > 0n
                    ? <Link href={`/trade/${s.activeTrade}`} className="underline underline-offset-4">Đang ở giao dịch #{s.activeTrade.toString()}</Link>
                    : <span className="text-muted-foreground">Không có giao dịch đang mở</span>}
                  {" · "}<Link href={`/history/${wallet}`} className="underline underline-offset-4">Lịch sử bàn giao</Link>
                </Row>
              </dl>
              <p className="mt-3"><ExternalLinkText href={explorerAddress(wallet)}>Xem trên Etherscan</ExternalLinkText></p>
            </section>
            {r && <AuditReport title="Báo cáo kiểm tra ví" items={walletChecks(r)} cleanLabel="Ví sạch" />}
          </div>

          <aside className="space-y-4">
            {s.isOwner && s.activeTrade === 0n && (
              <SafePrepare wallet={wallet} enableEscrow title="Chuẩn bị ví để bán" />
            )}
            {s.isOwner && s.activeTrade > 0n && (
              <p className="rounded-lg border bg-card px-4 py-3 text-sm">Ví đang ở <Link href={`/trade/${s.activeTrade}`} className="underline underline-offset-4">giao dịch #{s.activeTrade.toString()}</Link>; làm tiếp các bước ở trang giao dịch.</p>
            )}
            {!s.isOwner && (
              <p className="rounded-lg border bg-card px-4 py-3 text-sm text-muted-foreground">
                {me ? `Tài khoản ${shortAddr(me)} không phải owner của ví này.` : "Kết nối ví owner để chuẩn bị và bán ví này."}
              </p>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}

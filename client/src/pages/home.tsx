import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { ArrowRight, ScanSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Addr, ExternalLinkText, StatusBadge } from "@/components/common";
import { useEvents } from "@/hooks/use-escrow-data";
import { CHAIN, ESCROW, LOCAL, explorerAddress } from "@/lib/config";
import { eth } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Stage } from "@/components/vault-scene";
import poster0 from "@/assets/vault-stage0.webp";
import poster3 from "@/assets/vault-stage3.webp";

// Cảnh 3D chỉ tải ở trang này, các màn làm việc không phải tải three.js
const VaultScene = lazy(() => import("@/components/vault-scene"));

const LIFECYCLE = [
  { step: "Tạo giao dịch", color: "bg-st-listed", text: "text-st-listed", who: "Người bán",
    checks: "Ví là Safe chính thức, người gọi là owner, tài sản chào bán có thật. Ví lúc này còn có thể giấu module lạ và guard." },
  { step: "Chuẩn bị ví", color: "bg-st-prepare", text: "text-st-prepare", who: "Người bán",
    checks: "Người bán gỡ mọi cửa hậu và bật hợp đồng ký quỹ làm module duy nhất; không guard, không handler lạ." },
  { step: "Nạp tiền", color: "bg-st-funded", text: "text-st-funded", who: "Người mua",
    checks: "Tiền nằm trong hợp đồng. Hợp đồng ghi lại nonce của ví: người bán động vào ví là bàn giao bị khóa, người mua lấy lại tiền." },
  { step: "Hoàn tất", color: "bg-st-done", text: "text-st-done", who: "Bất kỳ ai",
    checks: "Hợp đồng tự đổi owner, tự gỡ mình khỏi ví, kiểm tra ví sạch rồi mới trả tiền cho người bán, trong một giao dịch." },
];

function OpenTrades() {
  const { data, isLoading } = useEvents();
  const open = (data?.trades ?? []).filter((t) => t.status === "OPEN" || t.status === "FUNDED").slice(0, 4);
  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-lg font-semibold">Giao dịch đang mở</h2>
        <Link href="/trades" className="text-sm font-medium text-primary hover:underline">Xem tất cả</Link>
      </div>
      {isLoading ? <p className="text-sm text-muted-foreground">Đang quét sự kiện của hợp đồng…</p>
        : open.length === 0 ? (
          <p className="glass rounded-2xl border border-dashed px-4 py-5 text-sm text-muted-foreground">
            Chưa có giao dịch nào đang mở. <Link href="/sell" className="font-medium text-primary hover:underline">Tạo giao dịch đầu tiên</Link>
          </p>
        ) : (
          <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
            {open.map((t) => (
              <li key={t.id.toString()}>
                <Link href={`/trade/${t.id}`} className="grid grid-cols-[3rem_1fr_auto] items-center gap-3 px-4 py-3 hover:bg-accent/60">
                  <span className="font-mono text-sm font-medium">#{t.id.toString()}</span>
                  <span className="min-w-0 truncate font-mono text-sm text-muted-foreground">{t.wallet}</span>
                  <span className="flex items-center gap-4"><span className="font-mono text-sm">{eth(t.price)}</span><StatusBadge status={t.status} /></span>
                </Link>
              </li>
            ))}
          </ul>
        )}
    </section>
  );
}

const STEP_MS = 3600;

class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function hasWebGL() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
}


/** Bốn bước, đồng bộ với cảnh 3D; bấm một bước để xem lại bước đó. */
// ?stage=0..3 giữ cảnh đứng ở một bước (dùng khi chụp ảnh cho báo cáo và video)
const PINNED = (() => { const v = new URLSearchParams(window.location.search).get("stage"); return v && /^[0-3]$/.test(v) ? (Number(v) as Stage) : null; })();

function useStage(still: boolean, running: boolean) {
  const [stage, setStage] = useState<Stage>(PINNED ?? (still ? 3 : 0));
  const pausedUntil = useRef(0);
  useEffect(() => {
    if (still || PINNED !== null || !running) return;
    const id = window.setInterval(() => {
      if (Date.now() < pausedUntil.current) return;
      setStage((s) => ((s + 1) % 4) as Stage);
    }, STEP_MS);
    return () => window.clearInterval(id);
  }, [still, running]);
  const pick = (s: Stage) => { pausedUntil.current = Date.now() + 9000; setStage(s); };
  return [stage, pick] as const;
}

function StageRail({ stage, onPick }: { stage: Stage; onPick: (s: Stage) => void }) {
  const cur = LIFECYCLE[stage];
  return (
    <div className="glass rounded-2xl border p-3 sm:p-4">
      <ol className="grid grid-cols-4 gap-1.5" aria-label="Các bước bàn giao">
        {LIFECYCLE.map((s, i) => {
          const on = i === stage, done = i < stage;
          return (
            <li key={s.step}>
              <button type="button" onClick={() => onPick(i as Stage)} aria-current={on ? "step" : undefined}
                className={cn("group w-full rounded-xl px-2.5 py-2 text-left transition-colors",
                  on ? "bg-background/80 shadow-sm" : "hover:bg-background/50")}>
                <span className="mb-2 block h-1 overflow-hidden rounded-full bg-foreground/10">
                  <span className={cn("block h-full rounded-full transition-[width] ease-out", s.color, on ? "duration-[3600ms]" : "duration-300")}
                    style={{ width: on || done ? "100%" : "0%" }} />
                </span>
                <span className={cn("block text-[13px] font-semibold leading-tight", on ? s.text : done ? "text-foreground" : "text-muted-foreground")}>{s.step}</span>
                <span className="mt-0.5 hidden text-xs text-muted-foreground sm:block">{s.who}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 min-h-[3.75rem] px-1 text-sm leading-relaxed text-foreground/85" aria-live="polite">
        <span className={cn("font-semibold", cur.text)}>{cur.step}. </span>{cur.checks}
      </p>
    </div>
  );
}

/** active = false khi người dùng đang ở trang khác: trang chủ được giữ lại (ẩn) để cảnh 3D không phải dựng lại. */
export default function Home({ active = true }: { active?: boolean }) {
  const [, navigate] = useLocation();
  const [id, setId] = useState("");
  const valid = /^\d+$/.test(id);
  const [still] = useState(() => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
  const [gl] = useState(hasWebGL);
  const [ready, setReady] = useState(false);
  const [stage, pick] = useStage(still, active && ready);
  // ảnh giữ chỗ: chụp sẵn từ chính cảnh 3D, hiện ngay và mờ dần khi cảnh đã vẽ xong; cũng là phương án khi không có WebGL
  const [poster] = useState(() => (stage === 3 ? poster3 : poster0));

  return (
    <div className="mx-auto max-w-7xl px-4">
      <section className="grid grid-cols-[minmax(0,1fr)] items-center gap-8 pb-10 pt-2 sm:pt-8 lg:grid-cols-12 lg:gap-6 lg:pb-14 lg:pt-6">
        <div className="space-y-7 lg:col-span-5">
          <h1 className="text-[38px] font-semibold leading-[1.08] sm:text-[52px]">
            Bàn giao ví Safe, tiền chỉ đi khi ví đã <span className="text-success">sạch</span>
          </h1>
          <p className="max-w-[34rem] text-[17px] leading-relaxed text-muted-foreground">
            Hợp đồng ký quỹ tự đổi owner, tự gỡ mình khỏi ví và kiểm tra lại mọi cửa hậu trong cùng một giao dịch trả tiền.
            Không ai đứng giữa, kể cả người viết hợp đồng.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" className="shadow-[0_10px_24px_-12px_hsl(var(--primary)/.9)]">
              <Link href="/check"><ScanSearch className="mr-1.5 h-4 w-4" />Kiểm tra một ví</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="glass"><Link href="/safes">Ví Safe của bạn</Link></Button>
          </div>
          <form className="max-w-sm space-y-2" onSubmit={(e) => { e.preventDefault(); if (valid) navigate(`/trade/${id}`); }}>
            <label htmlFor="trade-id" className="text-sm font-medium">Đã có mã giao dịch từ người bán?</label>
            <div className="flex gap-2">
              <Input id="trade-id" className="glass" value={id} onChange={(e) => setId(e.target.value.trim())} placeholder="Ví dụ: 1" inputMode="numeric" />
              <Button type="submit" variant="secondary" disabled={!valid}>Mở</Button>
            </div>
          </form>
        </div>

        <div className="order-first lg:order-none lg:col-span-7">
          <div className="relative h-[300px] sm:h-[clamp(340px,56vh,600px)]">
            <img src={poster} alt="" aria-hidden decoding="async" {...{ fetchpriority: "high" }}
              className={cn("pointer-events-none absolute inset-0 h-full w-full select-none object-contain transition-opacity duration-500 ease-out",
                ready ? "opacity-0" : "opacity-100")} />
            {gl && (
              <div data-vault-canvas className={cn("absolute inset-0 transition-opacity duration-700 ease-out", ready ? "opacity-100" : "opacity-0")}>
                <SceneBoundary fallback={null}>
                  <Suspense fallback={null}>
                    <VaultScene stage={stage} still={still} active={active} onReady={() => setReady(true)} />
                  </Suspense>
                </SceneBoundary>
              </div>
            )}
          </div>
          <StageRail stage={stage} onPick={pick} />
        </div>
      </section>

      <section className="grid grid-cols-[minmax(0,1fr)] gap-6 pb-14 lg:grid-cols-12">
        <div className="lg:col-span-7"><OpenTrades /></div>
        <aside className="glass space-y-2 self-start rounded-2xl border p-5 text-sm lg:col-span-5">
          <h2 className="font-display text-lg font-semibold">Hợp đồng ký quỹ trên {CHAIN.name}</h2>
          <p className="text-muted-foreground">Không có owner, không nâng cấp được: không ai sửa được luật sau khi triển khai.</p>
          <Addr a={ESCROW} full className="max-w-full" />
          {LOCAL ? <p className="text-muted-foreground">Bản chạy trên node Hardhat cục bộ để kiểm thử.</p>
            : <p><ExternalLinkText href={`${explorerAddress(ESCROW)}#code`}>Mã nguồn đã xác minh trên Etherscan</ExternalLinkText></p>}
        </aside>
      </section>
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useAccount, usePublicClient } from "wagmi";
import { useConnectWallet } from "@/hooks/use-connect-wallet";
import { isAddress, type Abi, type Address } from "viem";
import { Loader2, Plus, RefreshCw, Trash2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { InfoTip, PageHeader } from "@/components/common";
import { TERMS } from "@/lib/conditions";
import { SAFE } from "@/lib/config";
import { eth, shortAddr } from "@/lib/format";
import { createSafeArgs, createdSafeAddress, factoryAbi, listMySafes, readSafeSummary, rememberSafe, type SafeSummary } from "@/lib/safe";
import { useSafeWrite } from "@/hooks/use-safe-write";

export function useMySafes() {
  const client = usePublicClient();
  const { address: me } = useAccount();
  return useQuery({
    queryKey: ["my-safes", me],
    queryFn: () => listMySafes(client!, me!),
    enabled: !!client && !!me,
  });
}

function SafeRow({ s }: { s: SafeSummary }) {
  return (
    <li>
      <Link href={`/safe/${s.address}`} className="grid gap-x-4 gap-y-1 px-4 py-3 hover:bg-muted/50 sm:grid-cols-[1fr_auto]">
        <span className="min-w-0">
          <span className="block font-mono text-sm">{s.address}</span>
          <span className="block text-sm text-muted-foreground tabular">
            Safe {s.version} · ngưỡng ký {s.threshold.toString()}/{s.owners.length} · {eth(s.balance)}
          </span>
        </span>
        <span className="self-center text-sm">
          {s.activeTrade > 0n
            ? <span className="font-medium text-st-funded">Đang ở giao dịch #{s.activeTrade.toString()}</span>
            : s.escrowEnabled ? <span className="font-medium text-success">Đã bật hợp đồng ký quỹ</span>
            : <span className="text-muted-foreground">Chưa có giao dịch</span>}
        </span>
      </Link>
    </li>
  );
}

function CreateSafe() {
  const [, navigate] = useLocation();
  const { address: me } = useAccount();
  const { send, busy } = useSafeWrite();
  const [owners, setOwners] = useState<string[]>([""]);
  const [threshold, setThreshold] = useState("1");
  // owner đầu tiên mặc định là tài khoản đang kết nối; đổi ví thì đổi theo, trừ khi người dùng đã tự sửa ô này
  const prevMe = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (me && (!owners[0] || owners[0] === prevMe.current)) setOwners([me, ...owners.slice(1)]);
    prevMe.current = me;
  }, [me]);

  const list = owners.map((o) => o.trim());
  const error = list.some((o) => !isAddress(o)) ? "Mỗi owner phải là địa chỉ 0x hợp lệ."
    : new Set(list.map((o) => o.toLowerCase())).size !== list.length ? "Danh sách owner bị trùng." : null;
  const max = Math.max(1, list.length);
  useEffect(() => { if (Number(threshold) > max) setThreshold(String(max)); }, [max]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (error) return;
    const receipt = await send("create", {
      address: SAFE.factory, abi: factoryAbi as Abi, functionName: "createProxyWithNonce",
      args: createSafeArgs(list as Address[], Number(threshold)),
    }, "Đã tạo ví Safe");
    const addr = receipt && createdSafeAddress(receipt.logs);
    if (addr) { rememberSafe(addr); navigate(`/safe/${addr}`); }
  }

  return (
    <form onSubmit={create} noValidate className="space-y-4 rounded-lg border bg-card px-5 py-5 shadow-sm">
      <div>
        <h2 className="font-semibold">Tạo ví Safe mới</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">Ví Safe 1.5.0 chính thức, tạo qua SafeProxyFactory. Hợp đồng ký quỹ nhận bàn giao được ngay.</p>
      </div>
      <fieldset className="space-y-2">
        <legend className="mb-1.5 text-sm font-medium">Owner</legend>
        {owners.map((o, i) => (
          <div key={i} className="flex gap-2">
            <Input aria-label={`Owner ${i + 1}`} value={o} placeholder="0x…" className="font-mono"
              onChange={(e) => setOwners((all) => all.map((x, j) => (j === i ? e.target.value : x)))} />
            {owners.length > 1 && (
              <Button type="button" variant="ghost" size="icon" aria-label={`Xóa owner ${i + 1}`} onClick={() => setOwners((all) => all.filter((_, j) => j !== i))}>
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={() => setOwners((all) => [...all, ""])} disabled={owners.length >= 10}>
          <Plus className="mr-1 h-4 w-4" />Thêm owner
        </Button>
      </fieldset>
      <div className="space-y-1.5">
        <Label htmlFor="new-threshold" className="flex items-center gap-1.5">Ngưỡng ký <InfoTip text={TERMS.threshold} label="Giải thích ngưỡng ký" /></Label>
        <Select value={threshold} onValueChange={setThreshold}>
          <SelectTrigger id="new-threshold" className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>{Array.from({ length: max }, (_, i) => String(i + 1)).map((v) => <SelectItem key={v} value={v}>{v} / {max}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      {error && list.some(Boolean) && <p className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={!!busy || !!error}>
        {busy === "create" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Tạo ví Safe
      </Button>
    </form>
  );
}

function AddExisting({ onAdded }: { onAdded: () => void }) {
  const client = usePublicClient();
  const { address: me } = useAccount();
  const [value, setValue] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  async function add(e: React.FormEvent) {
    e.preventDefault();
    const a = value.trim();
    if (!isAddress(a) || !client) { setMsg("Địa chỉ phải có dạng 0x và 40 ký tự hex."); return; }
    setChecking(true);
    const s = await readSafeSummary(client, a as Address, me);
    setChecking(false);
    if (!s) { setMsg("Địa chỉ này không phải ví Safe."); return; }
    if (!s.isOwner) { setMsg(`Tài khoản ${shortAddr(me)} không phải owner của ví này.`); return; }
    rememberSafe(a as Address); setValue(""); setMsg(null); onAdded();
  }
  return (
    <form onSubmit={add} noValidate className="space-y-1.5">
      <Label htmlFor="add-safe">Thêm ví Safe đã có</Label>
      <div className="flex gap-2">
        <Input id="add-safe" value={value} onChange={(e) => setValue(e.target.value)} placeholder="0x…" className="font-mono" />
        <Button type="submit" variant="outline" disabled={checking}>{checking && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Thêm</Button>
      </div>
      {msg && <p className="text-sm text-destructive">{msg}</p>}
    </form>
  );
}

export default function SafesPage() {
  const { address: me } = useAccount();
  const { connectWallet, isPending: connecting } = useConnectWallet();
  const q = useMySafes();

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <PageHeader title="Ví Safe của tôi">
        Tạo ví Safe, xem các ví bạn đang là owner và chuẩn bị ví để bán, ngay trong ứng dụng.
      </PageHeader>

      {!me ? (
        <div className="glass max-w-2xl space-y-3 rounded-2xl border p-5">
          <p className="text-sm">Kết nối ví để xem các ví Safe mà tài khoản của bạn là owner.</p>
          <Button type="button" disabled={connecting} onClick={connectWallet}>
            <Wallet className="mr-2 h-4 w-4" />{connecting ? "Đang kết nối…" : "Kết nối ví"}
          </Button>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section aria-labelledby="mine" className="glass space-y-4 rounded-2xl border p-5">
            <div className="flex items-center justify-between gap-4">
              <h2 id="mine" className="text-lg font-semibold">Ví đang sở hữu{q.data ? ` (${q.data.safes.length})` : ""}</h2>
              <Button type="button" variant="ghost" size="sm" onClick={() => q.refetch()} disabled={q.isFetching}>
                <RefreshCw className={q.isFetching ? "mr-1.5 h-4 w-4 animate-spin" : "mr-1.5 h-4 w-4"} aria-hidden />Làm mới
              </Button>
            </div>
            {q.isLoading ? <p className="text-sm text-muted-foreground"><Loader2 className="mr-1.5 inline h-4 w-4 animate-spin" aria-hidden />Đang tìm ví…</p>
              : q.data && q.data.safes.length > 0 ? <ul className="divide-y rounded-lg border bg-card">{q.data.safes.map((s) => <SafeRow key={s.address} s={s} />)}</ul>
              : <p className="text-sm text-muted-foreground">Chưa tìm thấy ví nào. Tạo ví mới ở bên phải, hoặc thêm địa chỉ ví bạn đã có.</p>}
            <p className="text-xs text-muted-foreground">
              {q.data?.serviceUsed ? "Danh sách lấy từ Safe Transaction Service cùng các ví đã tạo hoặc thêm trên trình duyệt này; " : "Danh sách gồm các ví đã tạo hoặc thêm trên trình duyệt này; "}
              mỗi ví đều được đọc lại trên chuỗi để chắc bạn đang là owner.
            </p>
            <AddExisting onAdded={() => q.refetch()} />
          </section>
          <aside><CreateSafe /></aside>
        </div>
      )}
    </div>
  );
}

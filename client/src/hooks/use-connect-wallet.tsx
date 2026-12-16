import { useEffect, useSyncExternalStore } from "react";
import { useAccount, useConnect, useConnections, useSwitchAccount, type Connector } from "wagmi";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// Hộp chọn ví dùng chung: mở khi trình duyệt có từ hai ví trở lên (MetaMask, Rabby, Trust Wallet…)
let open = false;
const listeners = new Set<() => void>();
const setOpen = (v: boolean) => { open = v; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

// Ví đã chọn được nhớ theo từng tab (sessionStorage): khi một tab khác cùng trang kết nối ví khác,
// ví đó phát sự kiện "connect" tới mọi tab và wagmi tự chuyển theo; tab này sẽ chuyển lại ví của mình.
const CHOSEN = "cleanhandover:wallet";
const choose = (id: string) => { try { sessionStorage.setItem(CHOSEN, id); } catch { /* chế độ riêng tư */ } };
const chosen = () => { try { return sessionStorage.getItem(CHOSEN); } catch { return null; } };

/** Ví phát hiện qua EIP-6963 có tên và biểu tượng riêng; "injected" chỉ là window.ethereum chung, trùng với một trong số đó. */
function walletsOf(connectors: readonly Connector[]): readonly Connector[] {
  const discovered = connectors.filter((c) => c.id !== "injected");
  return discovered.length ? discovered : connectors;
}

export function useConnectWallet() {
  const { connect, connectors, isPending } = useConnect();
  const connectWallet = () => {
    const wallets = walletsOf(connectors);
    if (wallets.length <= 1) { choose(wallets[0].id); connect({ connector: wallets[0] }); }
    else setOpen(true);
  };
  return { connectWallet, isPending, walletCount: walletsOf(connectors).length, pickWallet: () => setOpen(true) };
}

export function WalletPicker() {
  const isOpen = useSyncExternalStore(subscribe, () => open);
  const { connect, connectors } = useConnect();
  const wallets = walletsOf(connectors);
  const { connector: current } = useAccount();
  const connections = useConnections();
  const { switchAccount } = useSwitchAccount();
  useEffect(() => {
    const id = chosen();
    if (!id || !current || current.id === id) return;
    const mine = connections.find((c) => c.connector.id === id);
    if (mine) switchAccount({ connector: mine.connector });
  }, [current, connections, switchAccount]);
  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Chọn ví</DialogTitle>
          <DialogDescription>Trình duyệt có nhiều ví. Chọn ví bạn muốn dùng trên trang này.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          {wallets.map((c) => (
            <button key={c.uid} type="button" onClick={() => { setOpen(false); choose(c.id); connect({ connector: c }); }}
              className="flex items-center gap-3 rounded-md border px-3 py-2.5 text-left text-sm font-medium transition-colors hover:bg-accent">
              {c.icon ? <img src={c.icon} alt="" className="h-6 w-6 rounded" /> : <span className="h-6 w-6 rounded bg-muted" aria-hidden />}
              {c.name}
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

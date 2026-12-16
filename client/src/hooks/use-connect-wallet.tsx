import { useSyncExternalStore } from "react";
import { useConnect, type Connector } from "wagmi";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// Hộp chọn ví dùng chung: mở khi trình duyệt có từ hai ví trở lên (MetaMask, Rabby, Trust Wallet…)
let open = false;
const listeners = new Set<() => void>();
const setOpen = (v: boolean) => { open = v; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** Ví phát hiện qua EIP-6963 có tên và biểu tượng riêng; "injected" chỉ là window.ethereum chung, trùng với một trong số đó. */
function walletsOf(connectors: readonly Connector[]): readonly Connector[] {
  const discovered = connectors.filter((c) => c.id !== "injected");
  return discovered.length ? discovered : connectors;
}

export function useConnectWallet() {
  const { connect, connectors, isPending } = useConnect();
  const connectWallet = () => {
    const wallets = walletsOf(connectors);
    if (wallets.length <= 1) connect({ connector: wallets[0] });
    else setOpen(true);
  };
  return { connectWallet, isPending };
}

export function WalletPicker() {
  const isOpen = useSyncExternalStore(subscribe, () => open);
  const { connect, connectors } = useConnect();
  const wallets = walletsOf(connectors);
  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Chọn ví</DialogTitle>
          <DialogDescription>Trình duyệt có nhiều ví. Chọn ví bạn muốn dùng trên trang này.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          {wallets.map((c) => (
            <button key={c.uid} type="button" onClick={() => { setOpen(false); connect({ connector: c }); }}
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

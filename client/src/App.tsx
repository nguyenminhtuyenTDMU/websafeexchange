import { Route, Router, Switch, useLocation } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider } from "wagmi";
import { config } from "./lib/wagmi";
import { Toaster } from "@/components/ui/toaster";
import { WalletPicker } from "@/hooks/use-connect-wallet";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { Layout } from "@/components/layout";
import { GuideProvider } from "@/components/guide";
import Home from "@/pages/home";
import SellPage from "@/pages/sell";
import TradesPage from "@/pages/trades";
import TradePage from "@/pages/trade";
import HistoryPage from "@/pages/history";
import CheckPage from "@/pages/check";
import SafesPage from "@/pages/safes";
import SafePage from "@/pages/safe";
import NotFound from "@/pages/not-found";
import { lazy, Suspense, useEffect, useState } from "react";

// Trang xem trước giao diện bằng dữ liệu mẫu: chỉ có khi chạy dev, bị loại khỏi bản build.
const Preview = import.meta.env.DEV ? lazy(() => import("@/pages/preview")) : null;

/**
 * Trang chủ được dựng lần đầu khi người dùng ghé, sau đó chỉ ẩn đi khi sang trang khác:
 * cảnh 3D giữ nguyên ngữ cảnh WebGL và shader đã biên dịch, quay lại là hiện ngay.
 */
function HomeKeeper() {
  const [location] = useLocation();
  const here = location === "/";
  const [seen, setSeen] = useState(here);
  useEffect(() => { if (here) setSeen(true); }, [here]);
  if (!seen) return null;
  return <div hidden={!here}><Home active={here} /></div>;
}

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } },
});

// Định tuyến bằng dấu # để chạy được trên lưu trữ tĩnh (GitHub Pages, IPFS) mà không cần cấu hình máy chủ
export default function App() {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider defaultTheme="light" storageKey="cleanhandover-theme">
          <TooltipProvider>
            <Router hook={useHashLocation}>
              <Toaster />
              <WalletPicker />
              <GuideProvider>
              <Layout>
                <HomeKeeper />
                <Switch>
                  <Route path="/">{null}</Route>
                  <Route path="/sell" component={SellPage} />
                  <Route path="/sell/:wallet" component={SellPage} />
                  <Route path="/safes" component={SafesPage} />
                  <Route path="/safe/:address" component={SafePage} />
                  <Route path="/trades" component={TradesPage} />
                  <Route path="/trade/:id" component={TradePage} />
                  <Route path="/history" component={HistoryPage} />
                  <Route path="/history/:address" component={HistoryPage} />
                  <Route path="/check" component={CheckPage} />
                  <Route path="/check/:address" component={CheckPage} />
                  {Preview && <Route path="/__preview/:state">{(p) => <Suspense fallback={null}><Preview params={p as { state: string }} /></Suspense>}</Route>}
                  <Route component={NotFound} />
                </Switch>
              </Layout>
              </GuideProvider>
            </Router>
          </TooltipProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}

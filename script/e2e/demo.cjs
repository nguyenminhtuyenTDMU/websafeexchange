// Quay video demo tự động trên node Hardhat local (cùng môi trường với run.cjs, xem đầu file đó).
// Một cửa sổ duy nhất, đổi vai người bán / người mua bằng ví giả lập; con trỏ di chuyển, gõ từng ký tự,
// chú thích ở cuối màn hình. Ví giả lập hiện hộp xác nhận (kết nối, giao dịch) giống ví trình duyệt,
// con trỏ bấm Xác nhận rồi giao dịch mới được gửi tới node; không có khóa riêng thật nào.
// Khung hình lấy bằng screencast của Chrome (CDP), ghép bằng ffmpeg trên máy: script/e2e/out/demo/demo.mp4
//   node script/e2e/demo.cjs
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { chromium } = require("playwright-core");
const { ethers } = require("ethers");

const APP = process.env.E2E_APP || "http://localhost:5175";
const RPC = "http://127.0.0.1:8545";
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const OUT = path.join(__dirname, "out", "demo");
const state = JSON.parse(fs.readFileSync(path.join(__dirname, "state.json"), "utf8"));
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const W = 1440, H = 900;
const PRICE = "0.5";
const ROLE = { seller: "Người bán", buyer: "Người mua" };

// Tên thao tác hiện trong hộp xác nhận của ví, tra theo 4 byte đầu của dữ liệu giao dịch
const LABEL = {
  createTrade: "Tạo giao dịch ký quỹ", deposit: "Nạp tiền vào hợp đồng ký quỹ", finalizeHandover: "Hoàn tất bàn giao",
  withdraw: "Rút tiền", cancelBySeller: "Hủy giao dịch", cancelByBuyer: "Hủy giao dịch, lấy lại tiền", cancelExpired: "Hủy giao dịch quá hạn",
  createProxyWithNonce: "Tạo ví Safe", execTransaction: "Thực thi giao dịch của ví Safe", approveHash: "Phê duyệt giao dịch của ví Safe",
  enableModule: "bật module", disableModule: "gỡ module", setGuard: "đặt guard", setModuleGuard: "đặt module guard",
  setFallbackHandler: "đổi fallback handler", addOwnerWithThreshold: "thêm owner", removeOwner: "xóa owner",
};
const SEL = {};
const escrowAbi = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "..", "artifacts", "contracts", "CleanHandoverEscrow.sol", "CleanHandoverEscrow.json"), "utf8")).abi;
new ethers.Interface(escrowAbi).forEachFunction((f) => { if (LABEL[f.name]) SEL[f.selector] = LABEL[f.name]; });
new ethers.Interface([
  "function createProxyWithNonce(address,bytes,uint256)",
  "function execTransaction(address,uint256,bytes,uint8,uint256,uint256,uint256,address,address,bytes)",
  "function approveHash(bytes32)", "function enableModule(address)", "function disableModule(address,address)",
  "function setGuard(address)", "function setModuleGuard(address)", "function setFallbackHandler(address)",
  "function addOwnerWithThreshold(address,uint256)", "function removeOwner(address,address,uint256)",
]).forEachFunction((f) => { SEL[f.selector] = LABEL[f.name]; });
const NAMES = { [state.seller.toLowerCase()]: "Tài khoản 1", [state.buyer.toLowerCase()]: "Tài khoản 2" };

// Ví giả lập lấy tài khoản từ localStorage để đổi vai bằng cách tải lại trang.
// Kèm con trỏ chuột vẽ bằng DOM, dải chú thích và hộp xác nhận của ví, vì video của trình duyệt không ghi con trỏ thật.
const initScript = ({ RPC, ACC, SEL, NAMES }) => {
  const acc = () => localStorage.getItem("demo-acc") || ACC;
  const rpc = async (method, params) => {
    const r = await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method, params: params || [] }) });
    const j = await r.json();
    if (j.error) { const e = new Error(j.error.message); e.code = j.error.code; e.data = j.error.data; throw e; }
    return j.result;
  };
  const short = (a) => a ? a.slice(0, 6) + "…" + a.slice(-4) : "";
  const fmtEth = (wei) => {
    const v = Number(BigInt(wei || 0)) / 1e18;
    return (v === 0 ? "0" : v < 0.0001 ? v.toExponential(2) : v.toLocaleString("vi-VN", { maximumFractionDigits: 6 })) + " ETH";
  };
  // hộp xác nhận: trả về true khi bấm Xác nhận, false khi bấm Từ chối
  const ask = (html, okText) => new Promise((resolve) => {
    const box = document.getElementById("demo-wallet");
    const a = acc().toLowerCase();
    box.innerHTML = `
      <div class="wh"><span class="wl"></span><b>Ví thử nghiệm</b><span class="wn">Hardhat · 31337</span></div>
      <div class="wa"><span class="av"></span><div><b>${NAMES[a] || "Tài khoản"}</b><small>${short(acc())}</small></div></div>
      <div class="wb">${html}</div>
      <div class="wf"><button type="button" class="no">Từ chối</button><button type="button" class="ok">${okText}</button></div>`;
    box.classList.add("on");
    const done = async (v) => {
      if (v) {
        box.querySelector(".wf").innerHTML = '<div class="ws"><span class="sp"></span>Đang gửi tới mạng…</div>';
        await new Promise((r) => setTimeout(r, 900));
      }
      box.classList.remove("on");
      resolve(v);
    };
    box.querySelector(".ok").onclick = () => done(true);
    box.querySelector(".no").onclick = () => done(false);
  });
  const reject = () => { const e = new Error("Người dùng từ chối trong ví"); e.code = 4001; return e; };
  window.ethereum = {
    isMetaMask: true,
    on() {}, removeListener() {},
    async request({ method, params }) {
      if (method === "eth_accounts") return localStorage.getItem("demo-ok:" + acc()) ? [acc()] : [];
      if (method === "eth_requestAccounts") {
        if (!localStorage.getItem("demo-ok:" + acc())) {
          const ok = await ask(`<p class="wt">Kết nối với trang</p><p class="wd">${location.host}</p>
            <p class="wi">Trang sẽ xem được địa chỉ tài khoản và đề nghị giao dịch. Mọi giao dịch vẫn phải được bạn xác nhận trong ví.</p>`, "Kết nối");
          if (!ok) throw reject();
          localStorage.setItem("demo-ok:" + acc(), "1");
        }
        return [acc()];
      }
      if (method === "eth_chainId") return "0x7a69";
      if (method === "net_version") return "31337";
      if (method === "wallet_switchEthereumChain" || method === "wallet_addEthereumChain") return null;
      if (method === "wallet_requestPermissions" || method === "wallet_getPermissions") return [{ parentCapability: "eth_accounts" }];
      if (method === "eth_sendTransaction") {
        const tx = params[0];
        const data = tx.data || tx.input || "0x";
        let title = SEL[data.slice(0, 10)] || (data === "0x" ? "Chuyển ETH" : "Gọi hợp đồng");
        // execTransaction của Safe: đọc thêm lệnh bên trong (to, data) để hiện tên thao tác thật
        if (data.slice(0, 10) === "0x6a761202") {
          const h = data.slice(10), word = (i) => h.slice(64 * i, 64 * i + 64);
          const off = parseInt(word(2), 16) * 2, len = parseInt(h.slice(off, off + 64), 16);
          if (len >= 4) { const inner = SEL["0x" + h.slice(off + 64, off + 72)]; if (inner) title += ": " + inner; }
        }
        let fee = "đang ước tính…";
        try {
          const [gas, price] = await Promise.all([rpc("eth_estimateGas", [tx]), rpc("eth_gasPrice", [])]);
          fee = fmtEth(BigInt(gas) * BigInt(price)) + ` (${Number(BigInt(gas)).toLocaleString("vi-VN")} gas)`;
        } catch { fee = "không ước tính được"; }
        const ok = await ask(`<p class="wt">${title}</p>
          <div class="wr"><span>Tới</span><code>${short(tx.to)}</code></div>
          <div class="wr"><span>Số tiền</span><b>${fmtEth(tx.value)}</b></div>
          <div class="wr"><span>Phí mạng ước tính</span><span>${fee}</span></div>
          <div class="wr"><span>Dữ liệu</span><code>${data.slice(0, 10)}… (${(data.length - 2) / 2} byte)</code></div>`, "Xác nhận");
        if (!ok) throw reject();
      }
      return rpc(method, params);
    },
  };
  const mount = () => {
    if (document.getElementById("demo-cursor")) return;
    const style = document.createElement("style");
    style.textContent = `
      #demo-cursor{position:fixed;z-index:2147483647;left:0;top:0;width:22px;height:22px;pointer-events:none;transform:translate(-3px,-2px)}
      #demo-cursor.down svg{transform:scale(.85)}
      #demo-ring{position:fixed;z-index:2147483646;width:36px;height:36px;margin:-18px 0 0 -18px;border-radius:50%;
        border:3px solid rgba(31,122,77,.7);pointer-events:none;opacity:0;transition:opacity .35s, transform .35s}
      #demo-ring.on{opacity:1;transform:scale(1.4)}
      #demo-cap{position:fixed;z-index:2147483645;left:50%;bottom:22px;transform:translateX(-50%);max-width:1100px;
        background:rgba(21,56,44,.92);color:#fff;font:500 20px/1.4 Arial,sans-serif;padding:12px 22px;border-radius:12px;
        box-shadow:0 6px 24px rgba(0,0,0,.25);pointer-events:none;display:none}
      #demo-cap b{color:#C9DDD1;font-weight:700;margin-right:10px}
      #demo-wallet{position:fixed;z-index:2147483644;top:64px;right:24px;width:380px;background:#fff;color:#17201b;border-radius:16px;
        box-shadow:0 18px 50px rgba(0,0,0,.28);border:1px solid #dfe5e1;font:14px/1.45 Arial,sans-serif;overflow:hidden;
        opacity:0;transform:translateY(-12px);pointer-events:none;transition:opacity .25s,transform .25s}
      #demo-wallet.on{opacity:1;transform:none;pointer-events:auto}
      #demo-wallet .wh{display:flex;align-items:center;gap:8px;padding:12px 16px;background:#f3f6f4;border-bottom:1px solid #e4e9e6}
      #demo-wallet .wl{width:22px;height:22px;border-radius:6px;background:linear-gradient(135deg,#2c6e50,#1b4636)}
      #demo-wallet .wn{margin-left:auto;font-size:12px;background:#e3efe8;color:#22583f;border-radius:99px;padding:2px 9px}
      #demo-wallet .wa{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid #eef1ef}
      #demo-wallet .wa small{display:block;color:#66736b;font-family:monospace}
      #demo-wallet .av{width:30px;height:30px;border-radius:50%;background:conic-gradient(#3b8f68,#c9a640,#3a6fb0,#3b8f68)}
      #demo-wallet .wb{padding:14px 16px}
      #demo-wallet .wt{font-size:18px;font-weight:700;margin:0 0 10px}
      #demo-wallet .wd{margin:0 0 8px;color:#22583f;font-weight:600}
      #demo-wallet .wi{margin:0;color:#4d5a52}
      #demo-wallet .wr{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-top:1px solid #f0f2f1}
      #demo-wallet .wr span:first-child{color:#66736b}
      #demo-wallet .wf{display:flex;gap:10px;padding:12px 16px 16px}
      #demo-wallet .wf button{flex:1;border-radius:99px;padding:10px 0;font:600 14px Arial,sans-serif;cursor:pointer;border:1px solid #2c6e50}
      #demo-wallet .no{background:#fff;color:#2c6e50}
      #demo-wallet .ok{background:#2c6e50;color:#fff}
      #demo-wallet .ws{flex:1;display:flex;align-items:center;justify-content:center;gap:10px;color:#22583f;font-weight:600;padding:10px 0}
      #demo-wallet .sp{width:16px;height:16px;border-radius:50%;border:3px solid #cfe1d6;border-top-color:#2c6e50;animation:demo-spin .8s linear infinite}
      #demo-note{position:fixed;z-index:2147483644;top:64px;right:24px;background:#17201b;color:#fff;border-radius:12px;padding:12px 16px;
        font:600 15px Arial,sans-serif;box-shadow:0 12px 30px rgba(0,0,0,.25);opacity:0;transition:opacity .3s;pointer-events:none}
      #demo-note.on{opacity:1}
      @keyframes demo-spin{to{transform:rotate(360deg)}}`;
    document.head.appendChild(style);
    const c = document.createElement("div");
    c.id = "demo-cursor";
    c.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24"><path d="M3 2l7 19 2.6-7.4L20 11z" fill="#111" stroke="#fff" stroke-width="1.5"/></svg>';
    const ring = document.createElement("div"); ring.id = "demo-ring";
    const cap = document.createElement("div"); cap.id = "demo-cap";
    const wallet = document.createElement("div"); wallet.id = "demo-wallet";
    const note = document.createElement("div"); note.id = "demo-note";
    document.body.append(wallet, note, ring, c, cap);
    window.__note = (text) => { note.textContent = text; note.classList.add("on"); setTimeout(() => note.classList.remove("on"), 2600); };
    const pos = JSON.parse(sessionStorage.getItem("demo-pos") || "[720,450]");
    c.style.left = pos[0] + "px"; c.style.top = pos[1] + "px";
    addEventListener("mousemove", (e) => {
      c.style.left = e.clientX + "px"; c.style.top = e.clientY + "px";
      sessionStorage.setItem("demo-pos", JSON.stringify([e.clientX, e.clientY]));
    }, true);
    addEventListener("mousedown", (e) => {
      c.classList.add("down");
      ring.style.left = e.clientX + "px"; ring.style.top = e.clientY + "px";
      ring.classList.add("on"); setTimeout(() => ring.classList.remove("on"), 350);
    }, true);
    addEventListener("mouseup", () => c.classList.remove("down"), true);
    window.__cap = (role, text) => {
      sessionStorage.setItem("demo-cap", JSON.stringify([role, text]));
      cap.style.display = text ? "block" : "none";
      cap.innerHTML = text ? (role ? `<b>${role}</b>` : "") + text : "";
    };
    const saved = JSON.parse(sessionStorage.getItem("demo-cap") || "null");
    if (saved) window.__cap(saved[0], saved[1]);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
};

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const ctx = await browser.newContext({ viewport: { width: W, height: H } });
  await ctx.addInitScript(initScript, { RPC, ACC: state.seller, SEL, NAMES });
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: new URL(APP).origin });
  const page = await ctx.newPage();
  const FR = path.join(OUT, "frames");
  fs.mkdirSync(FR, { recursive: true });
  const frames = [];
  const cdp = await ctx.newCDPSession(page);
  cdp.on("Page.screencastFrame", async ({ data, metadata, sessionId }) => {
    const file = path.join(FR, `${String(frames.length).padStart(6, "0")}.jpg`);
    fs.writeFileSync(file, Buffer.from(data, "base64"));
    frames.push({ file, t: metadata.timestamp });
    await cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  const startRec = () => cdp.send("Page.startScreencast", { format: "jpeg", quality: 90, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
  const provider = new ethers.JsonRpcProvider(RPC);
  const sellerSigner = await provider.getSigner(state.seller);
  let role = "";

  const pause = (ms) => page.waitForTimeout(ms);
  const cap = async (text, hold = 0) => {
    await page.evaluate(([r, t]) => window.__cap && window.__cap(r, t), [text && role ? ROLE[role] : "", text]);
    if (hold) await pause(hold);
  };
  const moveTo = async (loc) => {
    await loc.scrollIntoViewIfNeeded();
    const b = await loc.boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + Math.min(b.height / 2, 20), { steps: 28 });
    await pause(250);
  };
  const hover = async (loc, hold = 1500) => { await loc.waitFor(); await moveTo(loc); await pause(hold); };
  const tap = async (loc) => { await loc.waitFor(); await moveTo(loc); await loc.click(); await pause(500); };
  const type = async (loc, text) => { await tap(loc); await loc.fill(""); await loc.pressSequentially(text, { delay: 28 }); await pause(300); };
  const scroll = async (dy, steps = 12) => { for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, dy / steps); await pause(40); } await pause(400); };
  const toast = (title) => page.getByText(title).first().waitFor({ timeout: 30_000 });
  const go = async (hash) => { await page.goto(`${APP}/?noguide#${hash}`); await page.waitForLoadState("domcontentloaded"); await page.waitForTimeout(1200); };
  // thao tác phụ: nếu giao diện khác dự kiến thì bỏ qua, không làm hỏng cả video
  const soft = async (name, fn) => { page.setDefaultTimeout(4000); try { await fn(); } catch (e) { console.log(`  (bỏ qua: ${name}: ${e.message.split("\n")[0]})`); } finally { page.setDefaultTimeout(30_000); } };
  // ví giả lập hiện hộp xác nhận: dừng đọc một chút rồi bấm nút
  const approve = async (hold = 2200) => {
    const ok = page.locator("#demo-wallet.on .ok");
    await ok.waitFor({ timeout: 20_000 });
    await pause(hold);
    await tap(ok);
    await page.locator("#demo-wallet.on").waitFor({ state: "detached", timeout: 1 }).catch(() => {});
    await pause(900);
  };
  const connectIfNeeded = async () => {
    const btn = page.getByRole("button", { name: "Kết nối ví", exact: true }).first();
    await page.waitForTimeout(800);
    if (await btn.isVisible().catch(() => false)) {
      await tap(btn);
      if (await page.locator("#demo-wallet.on .ok").waitFor({ timeout: 4000 }).then(() => true, () => false)) await approve(2500);
    }
    await page.getByRole("button", { name: /0x[0-9a-fA-F]{4}…/ }).waitFor();
  };
  const asRole = async (r, hash) => {
    role = r;
    await cap("");
    await page.evaluate((a) => localStorage.setItem("demo-acc", a), state[r]);
    await go(hash);
    await page.reload();
    await page.waitForTimeout(800);
    await page.evaluate((t) => window.__note && window.__note(t), `Ví: đã chuyển sang ${r === "seller" ? "Tài khoản 1 (người bán)" : "Tài khoản 2 (người mua)"}`);
    await connectIfNeeded();
  };

  try {
    console.log("1. Trang chủ");
    await page.goto(`${APP}/#/`);
    await page.getByText("Foreign module").waitFor();
    await pause(500);
    await startRec();
    await cap("CleanHandover: dapp mua bán quyền kiểm soát ví đa chữ ký Safe, tiền chỉ đến người bán khi ví đã sạch", 5000);
    // lần đầu vào trang, hướng dẫn tự mở
    await soft("hướng dẫn", async () => {
      const next = page.getByRole("button", { name: "Tiếp" });
      await next.waitFor({ timeout: 5000 });
      await cap("Lần đầu vào trang, dapp mở hướng dẫn bốn bước", 3500);
      for (let i = 0; i < 3; i++) { await tap(next); await pause(2000); }
      await page.keyboard.press("Escape");
      await pause(800);
    });
    await cap("Cảnh 3D minh họa ví Safe với các cửa hậu: module lạ, guard, chìa khóa của người bán", 4500);
    const steps = page.locator('ol[aria-label="Các bước bàn giao"] button');
    const stepCaps = [
      "Bước 1, người bán tạo giao dịch và chuẩn bị ví",
      "Bước 2, người mua nạp tiền; ví bị khóa để bảo vệ tiền",
      "Bước 3, hợp đồng tự đổi owner và kiểm tra lại ví trong một giao dịch",
      "Bước 4, hoàn tất: ví sạch, người bán nhận tiền",
    ];
    for (let i = 0; i < 4; i++) { await soft(`bước ${i + 1}`, async () => { await tap(steps.nth(i)); await cap(stepCaps[i], 2600); }); }
    await scroll(450);
    await cap("Bên dưới: các giao dịch đang mở và địa chỉ hợp đồng ký quỹ, hợp đồng không có owner, không nâng cấp được", 4500);
    await scroll(-450);
    await soft("giao diện tối", async () => {
      await tap(page.getByRole("button", { name: "Chuyển sang giao diện tối" }));
      await cap("Dapp có giao diện sáng và tối", 2500);
      await tap(page.getByRole("button", { name: "Chuyển sang giao diện sáng" }));
    });

    console.log("2. Kết nối ví, tạo ví Safe");
    role = "seller";
    await cap("Người bán kết nối ví: ví hỏi xác nhận trước khi cho trang xem địa chỉ", 600);
    await connectIfNeeded();
    await tap(page.getByRole("link", { name: "Ví Safe", exact: true }).first());
    await cap("Trang Ví Safe: tạo ví mới, xem các ví mình đang là owner, không cần mở ứng dụng khác", 2500);
    await type(page.getByRole("textbox", { name: "Owner 1", exact: true }), state.seller);
    await cap("Ví 1/1, người bán là owner duy nhất; bấm Tạo ví Safe rồi xác nhận trong ví", 1000);
    await tap(page.getByRole("button", { name: "Tạo ví Safe" }));
    await approve();
    await toast("Đã tạo ví Safe");
    await page.waitForURL(/#\/safe\/0x[0-9a-fA-F]{40}/, { timeout: 30_000 });
    const safeX = page.url().split("/safe/")[1];
    await (await sellerSigner.sendTransaction({ to: safeX, value: ethers.parseEther("1") })).wait();
    await page.reload(); await connectIfNeeded();
    await cap("Ví mới chạy mã Safe 1.5.0 chính thức; người bán nạp vào 1 ETH để bán kèm ví", 3500);
    await scroll(350);
    await cap("Trang ví hiện owner, ngưỡng ký, nonce, module, guard, fallback handler: những gì người mua cần biết", 4500);
    await soft("chú giải", async () => { await hover(page.getByText("Guard", { exact: true }).first(), 1200); });
    await scroll(-350);

    console.log("3. Tạo giao dịch");
    await tap(page.getByRole("link", { name: "Tạo giao dịch với ví này" }));
    await page.getByText("Ví chạy mã Safe chính thức").waitFor();
    await cap("Ngay khi nhập ví, dapp kiểm tra: ví là Safe chính thức, người bán là owner, ví chưa có giao dịch nào đang mở", 4000);
    await type(page.locator("#buyer"), state.buyer);
    await cap("Giao dịch dành cho một người mua xác định, giá tính bằng ETH, có hạn chót", 1500);
    await type(page.locator("#price"), PRICE);
    await cap("Tài sản chào bán kèm ví: ví cam kết giữ ít nhất 0,5 ETH, hợp đồng kiểm tra lại lúc nạp tiền và lúc bàn giao", 800);
    await tap(page.getByRole("button", { name: "Thêm tài sản" }));
    await type(page.getByLabel("Số lượng tối thiểu (ETH)"), "0.5");
    await cap("Cột bên phải tóm tắt điều kiện sắp ký; bấm Tạo giao dịch rồi xác nhận trong ví", 2500);
    await tap(page.getByRole("button", { name: "Tạo giao dịch", exact: true }));
    await approve();
    await page.waitForURL(/#\/trade\/\d+/, { timeout: 30_000 });
    const tradeA = page.url().split("#")[1];
    await page.getByText("Báo cáo kiểm tra ví trước khi nạp tiền").waitFor();

    console.log("4. Chuẩn bị ví");
    await cap("Trang giao dịch: thanh tiến trình bốn bước, báo cáo kiểm tra ví và điều kiện giao dịch", 3500);
    await cap("Trợ lý đọc mặt nạ bit từ hợp đồng: còn 1 điều kiện chưa đạt, hợp đồng ký quỹ chưa là module của ví", 4000);
    await soft("mã T", async () => {
      const t = page.getByRole("button", { name: /^Kịch bản T\d+/ }).first();
      await t.waitFor({ timeout: 3000 }); await moveTo(t); await t.click(); await pause(300);
      await cap("Mỗi điều kiện gắn với một kịch bản tấn công trong mô hình nguy cơ, kèm cách khắc phục", 3500);
    });
    await cap("Bấm nút ngay tại đây: ví Safe gọi enableModule; ví nhiều owner thì từng người phê duyệt", 1000);
    await tap(page.getByRole("button", { name: "Bật hợp đồng ký quỹ làm module" }));
    await approve();
    await toast("Ví đã thực hiện");
    await page.getByText("Ví sẵn sàng").waitFor({ timeout: 30_000 });
    await cap("7/7 điều kiện đạt: ví sẵn sàng", 3000);
    await soft("đường dẫn", async () => {
      await tap(page.getByRole("button", { name: /Sao chép/ }).last());
      await cap("Người bán chép đường dẫn giao dịch gửi cho người mua", 3000);
    });

    console.log("5. Người mua kiểm tra ví, nạp tiền");
    await asRole("buyer", "/check");
    await cap("Người mua mở Kiểm tra ví, dán địa chỉ ví Safe định mua", 800);
    await type(page.locator("#wallet"), safeX);
    await soft("nút kiểm tra", async () => { await tap(page.getByRole("button", { name: "Kiểm tra", exact: true })); });
    await page.getByText("Owner hiện tại").waitFor();
    await cap("Kết quả đọc thẳng từ hợp đồng: không module lạ, không guard, không cần kết nối ví", 4000);
    await scroll(300);
    await cap("Ai cũng dùng được trang này để soi một ví Safe bất kỳ trước khi mua", 3500);
    await scroll(-300);
    await go(tradeA); await connectIfNeeded();
    await page.getByRole("button", { name: /Xem lại và nạp/ }).waitFor();
    await cap("Người mua mở đường dẫn giao dịch, xem điều kiện và chọn tài sản kỳ vọng nhận cùng ví", 3500);
    await soft("chi tiết kỹ thuật", async () => {
      await tap(page.getByText("Chi tiết kỹ thuật").first());
      await cap("Chi tiết kỹ thuật: giá trị băm điều kiện, nonce, verifier; người mua nạp tiền kèm giá trị băm này", 3500);
      await tap(page.getByText("Chi tiết kỹ thuật").first());
    });
    await tap(page.getByRole("button", { name: /Xem lại và nạp/ }));
    const dep = page.getByRole("alertdialog");
    await dep.waitFor();
    await cap("Hộp xem lại: số tiền, owner sau bàn giao, tài sản kỳ vọng, hạn chót; phải tích xác nhận mới nạp được", 3500);
    await tap(dep.getByRole("checkbox"));
    await tap(dep.getByRole("button", { name: `Nạp ${PRICE} ETH` }));
    await cap("Ví hiện số tiền 0,5 ETH sẽ chuyển vào hợp đồng ký quỹ", 300);
    await approve(2800);
    await toast(`Đã nạp ${PRICE} ETH`);
    await page.getByText("Ví đã khóa để bảo vệ tiền của bạn").waitFor({ timeout: 30_000 });
    await cap("Hợp đồng ghi lại nonce của ví: từ giờ người bán động vào ví là bàn giao bị khóa", 4500);

    console.log("6. Hoàn tất bàn giao");
    await cap("Ai cũng gọi được Hoàn tất bàn giao, vì kết quả chỉ có một; ở đây người mua tự bấm", 1200);
    await tap(page.getByRole("button", { name: "Hoàn tất bàn giao" }));
    const fin = page.getByRole("alertdialog");
    await fin.waitFor();
    await cap("Trong một giao dịch: thêm owner mới, xóa owner cũ, đặt ngưỡng, tự gỡ module, kiểm lại toàn bộ", 3000);
    await tap(fin.getByRole("button", { name: "Hoàn tất bàn giao" }));
    await approve();
    await toast("Đã bàn giao ví");
    await page.getByText("Ví đã được bàn giao sạch").waitFor({ timeout: 30_000 });
    await cap("Ví sạch: người mua là owner duy nhất, 8/8 điều kiện đạt", 3500);
    await scroll(500);
    await cap("Nhật ký trên chuỗi: tạo giao dịch, nạp tiền, hoàn tất, mỗi dòng dẫn tới giao dịch gốc", 4000);
    await scroll(-500);

    console.log("7. Người bán rút tiền");
    await asRole("seller", tradeA);
    await cap("Tiền chỉ được ghi có cho người bán; người bán tự rút về ví", 1500);
    await tap(page.getByRole("button", { name: `Rút ${PRICE} ETH` }));
    await approve();
    await toast("Đã rút tiền về ví");
    await pause(2000);

    console.log("8. Giao dịch B: người bán gian lận");
    await cap("");
    await go("/sell"); await connectIfNeeded();
    await cap("Giao dịch B: người bán bán ví thứ hai, lần này sẽ gian lận sau khi người mua nạp tiền", 1500);
    await type(page.locator("#wallet"), state.safe);
    await page.getByText("Ví chạy mã Safe chính thức").waitFor();
    await type(page.locator("#buyer"), state.buyer);
    await type(page.locator("#price"), PRICE);
    await tap(page.getByRole("button", { name: "Thêm tài sản" }));
    await type(page.getByLabel("Số lượng tối thiểu (ETH)"), "0.5");
    await tap(page.getByRole("button", { name: "Tạo giao dịch", exact: true }));
    await approve(1200);
    await page.waitForURL(/#\/trade\/\d+/, { timeout: 30_000 });
    const tradeB = page.url().split("#")[1];
    await tap(page.getByRole("button", { name: "Bật hợp đồng ký quỹ làm module" }));
    await approve(1200);
    await toast("Ví đã thực hiện");
    await page.getByText("Ví sẵn sàng").waitFor({ timeout: 30_000 });

    await asRole("buyer", tradeB);
    await cap("Người mua nạp tiền vào giao dịch B", 800);
    await tap(page.getByRole("button", { name: /Xem lại và nạp/ }));
    const dep2 = page.getByRole("alertdialog");
    await tap(dep2.getByRole("checkbox"));
    await tap(dep2.getByRole("button", { name: `Nạp ${PRICE} ETH` }));
    await approve(1200);
    await toast(`Đã nạp ${PRICE} ETH`);
    await page.getByText("Ví đã khóa để bảo vệ tiền của bạn").waitFor({ timeout: 30_000 });

    // người bán rút 0,2 ETH khỏi ví bằng một giao dịch Safe gửi thẳng tới node, như khi dùng ứng dụng khác
    await cap("Người bán lén rút 0,2 ETH khỏi ví bằng một giao dịch Safe ở ứng dụng khác…", 2500);
    const safeAbi = ["function execTransaction(address,uint256,bytes,uint8,uint256,uint256,uint256,address,address,bytes) payable returns (bool)"];
    const sig = ethers.concat([ethers.zeroPadValue(state.seller, 32), ethers.ZeroHash, "0x01"]);
    await (await new ethers.Contract(state.safe, safeAbi, sellerSigner)
      .execTransaction(state.seller, ethers.parseEther("0.2"), "0x", 0, 0, 0, 0, ethers.ZeroAddress, ethers.ZeroAddress, sig)).wait();
    await pause(1000);
    await page.reload(); await connectIfNeeded();
    await page.getByText("Bàn giao bị khóa").first().waitFor({ timeout: 30_000 });
    await cap("Nonce của ví đã đổi: bàn giao bị khóa, hợp đồng không bao giờ trả tiền cho người bán", 4500);
    await cap("Đây là kịch bản T8 trong mô hình nguy cơ; người mua được quyền hủy và lấy lại tiền", 3500);
    await tap(page.getByRole("button", { name: `Lấy lại ${PRICE} ETH` }));
    const back = page.getByRole("alertdialog");
    await tap(back.getByRole("button", { name: `Lấy lại ${PRICE} ETH` }));
    await approve(1500);
    await toast("Đã hủy giao dịch, tiền được ghi có lại cho người mua");
    await cap("Người mua hủy giao dịch và rút lại toàn bộ tiền", 800);
    await tap(page.getByRole("button", { name: `Rút ${PRICE} ETH` }));
    await approve(1200);
    await toast("Đã rút tiền về ví");
    await pause(1500);

    console.log("9. Tra cứu");
    await cap("");
    await tap(page.getByRole("link", { name: "Giao dịch", exact: true }).first());
    await cap("Danh sách giao dịch đọc từ sự kiện của hợp đồng, không cần máy chủ", 2000);
    await tap(page.getByRole("switch"));
    await page.getByText("#2").first().waitFor();
    await cap("Bật lọc để xem cả giao dịch đã hoàn tất và đã hủy", 3000);
    await tap(page.getByRole("link", { name: "Tra cứu lịch sử", exact: true }).first());
    await type(page.locator("#addr"), state.seller);
    await page.keyboard.press("Enter");
    await pause(1500);
    await cap("Tra cứu lịch sử theo địa chỉ: mọi giao dịch người bán đã tham gia và các lần rút tiền", 4500);
    await tap(page.getByRole("link", { name: "Kiểm tra ví", exact: true }).first());
    await type(page.locator("#wallet"), safeX);
    await soft("nút kiểm tra", async () => { await tap(page.getByRole("button", { name: "Kiểm tra", exact: true })); });
    await page.getByText("Owner hiện tại").waitFor();
    await cap("Kiểm tra lại ví A sau bàn giao: owner duy nhất là người mua, không còn module nào", 4500);
    await tap(page.getByRole("link", { name: "CleanHandover" }).first());
    role = "";
    await cap("Cảm ơn quý thầy cô đã theo dõi", 4000);
    console.log("XONG");
  } catch (e) {
    console.error("LỖI:", e.message);
    await page.screenshot({ path: path.join(OUT, "loi.png") }).catch(() => {});
    process.exitCode = 1;
  } finally {
    await cdp.send("Page.stopScreencast").catch(() => {});
    const end = Date.now() / 1000;
    await ctx.close();
    await browser.close();
    // screencast chỉ gửi khung khi màn hình đổi: mỗi khung giữ tới khi có khung kế tiếp
    const list = frames.map((f, i) => {
      const next = i + 1 < frames.length ? frames[i + 1].t : Math.max(end, f.t + 1);
      return `file '${f.file.replace(/\\/g, "/")}'\nduration ${Math.max(next - f.t, 0.001).toFixed(3)}`;
    });
    if (frames.length) list.push(`file '${frames[frames.length - 1].file.replace(/\\/g, "/")}'`);
    const listFile = path.join(OUT, "frames.txt");
    fs.writeFileSync(listFile, list.join("\n"));
    const mp4 = path.join(OUT, "demo.mp4");
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", listFile,
      "-vf", `fps=30,scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2,format=yuv420p`,
      "-c:v", "libx264", "-crf", "20", "-movflags", "+faststart", mp4]);
    fs.rmSync(FR, { recursive: true, force: true });
    fs.rmSync(listFile, { force: true });
    console.log(`Video: ${mp4} (${frames.length} khung)`);
  }
})();

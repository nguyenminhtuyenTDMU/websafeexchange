// Quay video demo tự động trên node Hardhat local (cùng môi trường với run.cjs, xem đầu file đó).
// Một cửa sổ duy nhất, đổi vai người bán / người mua bằng ví giả lập; con trỏ di chuyển, gõ từng ký tự,
// chú thích ở cuối màn hình. Khung hình lấy bằng screencast của Chrome (CDP), ghép bằng ffmpeg trên máy:
// script/e2e/out/demo/demo.mp4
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

// Ví giả lập lấy tài khoản từ localStorage để đổi vai bằng cách tải lại trang.
// Kèm con trỏ chuột vẽ bằng DOM và dải chú thích, vì video của trình duyệt không ghi con trỏ thật.
const initScript = ({ RPC, ACC }) => {
  const acc = () => localStorage.getItem("demo-acc") || ACC;
  window.ethereum = {
    isMetaMask: true,
    on() {}, removeListener() {},
    async request({ method, params }) {
      if (method === "eth_requestAccounts" || method === "eth_accounts") return [acc()];
      if (method === "eth_chainId") return "0x7a69";
      if (method === "net_version") return "31337";
      if (method === "wallet_switchEthereumChain" || method === "wallet_addEthereumChain") return null;
      if (method === "wallet_requestPermissions" || method === "wallet_getPermissions") return [{ parentCapability: "eth_accounts" }];
      const r = await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method, params: params || [] }) });
      const j = await r.json();
      if (j.error) { const e = new Error(j.error.message); e.code = j.error.code; e.data = j.error.data; throw e; }
      return j.result;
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
      #demo-card{position:fixed;z-index:2147483640;inset:0;background:linear-gradient(135deg,#123528,#1d4d3a);color:#fff;
        display:none;flex-direction:column;justify-content:center;padding:0 120px;font-family:Arial,sans-serif;opacity:0;transition:opacity .5s}
      #demo-card.on{opacity:1}
      #demo-card .k{font-size:18px;letter-spacing:.14em;text-transform:uppercase;color:#9FC9B3;margin-bottom:22px}
      #demo-card h1{font-size:46px;line-height:1.2;margin:0 0 26px;font-weight:700}
      #demo-card p{font-size:24px;line-height:1.55;margin:0 0 14px;color:#E4EFE8}
      #demo-card .g{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin-top:10px}
      #demo-card .g div{background:rgba(255,255,255,.09);border-radius:14px;padding:20px 20px;font-size:20px;line-height:1.45;color:#E4EFE8}
      #demo-card .g b{display:block;font-size:24px;color:#fff;margin-bottom:8px}
      #demo-card .n{font-size:40px;font-weight:700;color:#8FE0B0;display:block}`;
    document.head.appendChild(style);
    const c = document.createElement("div");
    c.id = "demo-cursor";
    c.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24"><path d="M3 2l7 19 2.6-7.4L20 11z" fill="#111" stroke="#fff" stroke-width="1.5"/></svg>';
    const ring = document.createElement("div"); ring.id = "demo-ring";
    const cap = document.createElement("div"); cap.id = "demo-cap";
    const card = document.createElement("div"); card.id = "demo-card";
    document.body.append(card, ring, c, cap);
    window.__card = (html) => {
      if (html) { card.innerHTML = html; card.style.display = "flex"; c.style.visibility = "hidden"; requestAnimationFrame(() => card.classList.add("on")); }
      else { card.classList.remove("on"); c.style.visibility = ""; setTimeout(() => { card.style.display = "none"; }, 500); }
    };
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
  await ctx.addInitScript(initScript, { RPC, ACC: state.seller });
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
  // bắt đầu ghi khi thẻ mở đầu đã hiện, để video không mở bằng màn hình trắng lúc trang đang tải
  const startRec = () => cdp.send("Page.startScreencast", { format: "jpeg", quality: 90, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
  const provider = new ethers.JsonRpcProvider(RPC);
  const sellerSigner = await provider.getSigner(state.seller);
  let role = "";

  const pause = (ms) => page.waitForTimeout(ms);
  const cap = async (text, hold = 0) => {
    await page.evaluate(([r, t]) => window.__cap && window.__cap(r, t), [text && role ? ROLE[role] : "", text]);
    if (hold) await pause(hold);
  };
  const card = async (html, hold, first = false, keep = false) => {
    await page.evaluate((h) => window.__card && window.__card(h), html);
    if (first) { await pause(700); await startRec(); }
    await pause(hold);
    if (keep) return; // thẻ cuối giữ nguyên tới hết video
    await page.evaluate(() => window.__card && window.__card(""));
    await pause(600);
  };
  const moveTo = async (loc) => {
    await loc.scrollIntoViewIfNeeded();
    const b = await loc.boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + Math.min(b.height / 2, 20), { steps: 28 });
    await pause(250);
  };
  const tap = async (loc) => { await loc.waitFor(); await moveTo(loc); await loc.click(); await pause(500); };
  const type = async (loc, text) => { await tap(loc); await loc.fill(""); await loc.pressSequentially(text, { delay: 28 }); await pause(300); };
  const scroll = async (dy, steps = 12) => { for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, dy / steps); await pause(40); } await pause(400); };
  const toast = (title) => page.getByText(title).first().waitFor({ timeout: 30_000 });
  const go = async (hash) => { await page.goto(`${APP}/?noguide#${hash}`); await page.waitForLoadState("domcontentloaded"); await page.waitForTimeout(1200); };
  // không chờ "networkidle": dapp tự làm mới dữ liệu định kỳ nên mạng không bao giờ rảnh, Playwright sẽ đứng chờ 30 giây
  const connectIfNeeded = async () => {
    const btn = page.getByRole("button", { name: "Kết nối ví", exact: true }).first();
    await page.waitForTimeout(800);
    if (await btn.isVisible().catch(() => false)) await tap(btn);
    await page.getByRole("button", { name: /0x[0-9a-fA-F]{4}…/ }).waitFor();
  };
  const asRole = async (r, hash) => {
    role = r;
    await cap("");
    await page.evaluate((a) => localStorage.setItem("demo-acc", a), state[r]);
    await go(hash);
    await page.reload();
    await connectIfNeeded();
  };

  try {
    console.log("0. Mở đầu");
    await page.goto(`${APP}/?noguide#/`);
    await page.getByText("Foreign module").waitFor();
    await card(`<div class="k">Báo cáo tốt nghiệp · Viện Công nghệ số · Trường Đại học Thủ Dầu Một</div>
      <h1>Xây dựng hệ thống chuyển giao quyền kiểm soát<br>ví đa chữ ký CleanHandover</h1>
      <p>Sinh viên: Nguyễn Minh Tuyền · Lớp D21HTTT01</p><p>Giảng viên hướng dẫn: ThS. Hồ Đắc Hưng</p>
      <p style="margin-top:26px;color:#9FC9B3">Video giới thiệu và trình diễn sản phẩm</p>`, 8000, true);
    await card(`<div class="k">Bài toán</div>
      <h1>Mua một ví Safe là mua cả những gì giấu trong ví</h1>
      <p>Ví Safe có thể giữ token, NFT, quyền owner của các hợp đồng khác, nên có nhu cầu bán nguyên cả ví.</p>
      <p>Nhưng quyền kiểm soát không chỉ nằm ở danh sách owner: người bán có thể để lại owner ẩn, module, guard, fallback handler, hoặc rút tài sản ngay trước lúc bàn giao.</p>
      <p>Sự cố Bybit (02/2025): khoảng 1,5 tỷ USD bị đánh cắp chỉ qua một thay đổi trong ví Safe.</p>`, 15000);
    await card(`<div class="k">Giải pháp</div>
      <h1>Hợp đồng ký quỹ tự bàn giao, tiền chỉ đi khi ví đã sạch</h1>
      <div class="g">
        <div><b>1. Chuẩn bị</b>Người bán bật hợp đồng ký quỹ làm module duy nhất của ví</div>
        <div><b>2. Nạp tiền</b>Người mua nạp tiền; hợp đồng ghi lại nonce, ví bị khóa</div>
        <div><b>3. Bàn giao</b>Hợp đồng tự đổi owner, tự gỡ module, kiểm lại mọi điều kiện</div>
        <div><b>4. Giải ngân</b>Chỉ khi ví sạch; sai một điều kiện là cả giao dịch hoàn tác</div>
      </div>
      <p style="margin-top:26px">Không có bên trung gian, hợp đồng không có khóa quản trị.</p>`, 15000);
    await card(`<div class="k">Công nghệ</div>
      <h1>Hợp đồng thông minh và dapp chạy hoàn toàn trên trình duyệt</h1>
      <p>Hợp đồng: Solidity, Hardhat; hỗ trợ ví Safe 1.3.0, 1.4.1 và 1.5.0.</p>
      <p>Dapp: React, TypeScript, wagmi, viem; triển khai tĩnh trên GitHub Pages, không có máy chủ.</p>
      <p>Video này chạy trên mạng Hardhat cục bộ; quy trình tương tự đã chạy thật trên mạng Sepolia.</p>`, 11000);

    console.log("1. Trang giới thiệu");
    await cap("Trang chủ: cảnh 3D minh họa bốn bước của một giao dịch bàn giao", 7500);
    await cap("Người mua có thể kiểm tra một ví bất kỳ, hoặc nhập mã giao dịch người bán gửi để mở giao dịch", 7500);
    await scroll(450); 
    await cap("Hợp đồng ký quỹ không có owner, không nâng cấp được: không ai sửa luật sau khi triển khai", 5000);
    await scroll(-450);

    console.log("2. Người bán tạo ví Safe");
    await asRole("seller", "/safes");
    await cap("Trang Ví Safe: tạo ví, xem các ví mình đang sở hữu, không cần mở ứng dụng khác", 1500);
    await type(page.getByRole("textbox", { name: "Owner 1", exact: true }), state.seller);
    await cap("Ví 1/1, người bán là owner duy nhất. Bấm Tạo ví Safe rồi ký trong ví", 800);
    await tap(page.getByRole("button", { name: "Tạo ví Safe" }));
    await toast("Đã tạo ví Safe");
    await page.waitForURL(/#\/safe\/0x[0-9a-fA-F]{40}/, { timeout: 30_000 });
    const safeX = page.url().split("/safe/")[1];
    await (await sellerSigner.sendTransaction({ to: safeX, value: ethers.parseEther("1") })).wait();
    await page.reload(); await connectIfNeeded();
    await cap("Ví mới chạy mã Safe 1.5.0 chính thức; người bán nạp vào 1 ETH để chào bán kèm ví", 4000);
    await scroll(350);
    await cap("Trang ví hiện owner, ngưỡng ký, module, guard, fallback handler: cấu hình người mua cần biết", 4500);
    await scroll(-350);

    console.log("3. Tạo giao dịch");
    await tap(page.getByRole("link", { name: "Tạo giao dịch với ví này" }));
    await page.getByText("Ví chạy mã Safe chính thức").waitFor();
    await cap("Dapp kiểm tra ngay: ví là Safe chính thức, người bán là owner, ví chưa có giao dịch nào đang mở", 2500);
    await type(page.locator("#buyer"), state.buyer);
    await type(page.locator("#price"), PRICE);
    await cap("Cam kết ví giữ ít nhất 0,5 ETH; hợp đồng kiểm tra số dư ngay khi tạo giao dịch", 500);
    await tap(page.getByRole("button", { name: "Thêm tài sản" }));
    await type(page.getByLabel("Số lượng tối thiểu (ETH)"), "0.5");
    await pause(1000);
    await tap(page.getByRole("button", { name: "Tạo giao dịch", exact: true }));
    await page.waitForURL(/#\/trade\/\d+/, { timeout: 30_000 });
    const tradeA = page.url().split("#")[1];
    await page.getByText("Báo cáo kiểm tra ví trước khi nạp tiền").waitFor();

    console.log("4. Chuẩn bị ví");
    await cap("Trợ lý đọc mặt nạ bit từ hợp đồng: còn 1 điều kiện chưa đạt, hợp đồng ký quỹ chưa là module", 4500);
    await scroll(300);
    await cap("Mỗi điều kiện gắn với một kịch bản tấn công (T1 đến T7) và cách khắc phục cụ thể", 5000);
    await scroll(-300);
    await cap("Bấm nút ngay tại đây, ví Safe gọi enableModule. Ví nhiều owner thì từng người phê duyệt", 800);
    await tap(page.getByRole("button", { name: "Bật hợp đồng ký quỹ làm module" }));
    await toast("Ví đã thực hiện");
    await page.getByText("Ví sẵn sàng").waitFor({ timeout: 30_000 });
    await cap("7/7 điều kiện đạt: ví sẵn sàng, người bán gửi đường dẫn giao dịch cho người mua", 4500);

    console.log("5. Người mua nạp tiền");
    await asRole("buyer", `/check/${safeX}`);
    await page.getByText("Owner hiện tại").waitFor();
    await cap("Trước khi trả tiền, người mua dán địa chỉ ví vào Kiểm tra ví: không module lạ, không guard", 4500);
    await scroll(350);
    await cap("Trang này gọi thẳng hàm kiểm tra của hợp đồng, không cần kết nối ví, ai cũng dùng được", 4500);
    await scroll(-350);
    await go(tradeA); await connectIfNeeded();
    await page.getByRole("button", { name: /Xem lại và nạp/ }).waitFor();
    await cap("Người mua xem điều kiện giao dịch và chọn tài sản kỳ vọng nhận cùng ví", 3000);
    await tap(page.getByRole("button", { name: /Xem lại và nạp/ }));
    const dep = page.getByRole("alertdialog");
    await dep.waitFor();
    await cap("Hộp xem lại: số tiền, owner sau bàn giao, tài sản kỳ vọng, hạn chót", 2500);
    await tap(dep.getByRole("checkbox"));
    await tap(dep.getByRole("button", { name: `Nạp ${PRICE} ETH` }));
    await toast(`Đã nạp ${PRICE} ETH`);
    await page.getByText("Ví đã khóa để bảo vệ tiền của bạn").waitFor({ timeout: 30_000 });
    await cap("Hợp đồng ghi lại nonce của ví: từ giờ người bán động vào ví là bàn giao bị khóa", 4500);
    await cap("Ai cũng gọi được Hoàn tất bàn giao; ở đây người mua tự bấm để nhận ví", 3500);

    console.log("6. Hoàn tất bàn giao");
    await tap(page.getByRole("button", { name: "Hoàn tất bàn giao" }));
    const fin = page.getByRole("alertdialog");
    await fin.waitFor();
    await cap("Trong một giao dịch: thêm owner mới, xóa owner cũ, đặt ngưỡng, tự gỡ module, kiểm lại toàn bộ", 3000);
    await tap(fin.getByRole("button", { name: "Hoàn tất bàn giao" }));
    await toast("Đã bàn giao ví");
    await page.getByText("Ví đã được bàn giao sạch").waitFor({ timeout: 30_000 });
    await cap("Ví sạch: người mua là owner duy nhất, 8/8 điều kiện đạt", 4000);
    await scroll(500);
    await cap("Báo cáo sau bàn giao kiểm lại toàn bộ: owner, ngưỡng, module, guard, fallback handler và tài sản", 5000);
    await scroll(-500);

    console.log("7. Người bán rút tiền");
    await asRole("seller", tradeA);
    await cap("Tiền được ghi có cho người bán; người bán tự rút về ví", 1200);
    await tap(page.getByRole("button", { name: `Rút ${PRICE} ETH` }));
    await toast("Đã rút tiền về ví");
    await pause(2000);

    console.log("8. Giao dịch B");
    await cap("");
    await go("/sell"); await connectIfNeeded();
    await cap("Giao dịch B: người bán bán ví thứ hai, lần này sẽ gian lận sau khi người mua nạp tiền", 1200);
    await type(page.locator("#wallet"), state.safe);
    await page.getByText("Ví chạy mã Safe chính thức").waitFor();
    await type(page.locator("#buyer"), state.buyer);
    await type(page.locator("#price"), PRICE);
    await tap(page.getByRole("button", { name: "Thêm tài sản" }));
    await type(page.getByLabel("Số lượng tối thiểu (ETH)"), "0.5");
    await tap(page.getByRole("button", { name: "Tạo giao dịch", exact: true }));
    await page.waitForURL(/#\/trade\/\d+/, { timeout: 30_000 });
    const tradeB = page.url().split("#")[1];
    await tap(page.getByRole("button", { name: "Bật hợp đồng ký quỹ làm module" }));
    await toast("Ví đã thực hiện");
    await page.getByText("Ví sẵn sàng").waitFor({ timeout: 30_000 });

    await asRole("buyer", tradeB);
    await cap("Người mua nạp tiền vào giao dịch B", 800);
    await tap(page.getByRole("button", { name: /Xem lại và nạp/ }));
    const dep2 = page.getByRole("alertdialog");
    await tap(dep2.getByRole("checkbox"));
    await tap(dep2.getByRole("button", { name: `Nạp ${PRICE} ETH` }));
    await toast(`Đã nạp ${PRICE} ETH`);
    await page.getByText("Ví đã khóa để bảo vệ tiền của bạn").waitFor({ timeout: 30_000 });

    // người bán rút 0,2 ETH khỏi ví bằng một giao dịch Safe gửi thẳng tới node, như khi dùng ứng dụng khác
    await cap("Người bán lén rút 0,2 ETH khỏi ví bằng một giao dịch Safe ở ứng dụng khác…", 1500);
    const safeAbi = ["function execTransaction(address,uint256,bytes,uint8,uint256,uint256,uint256,address,address,bytes) payable returns (bool)"];
    const sig = ethers.concat([ethers.zeroPadValue(state.seller, 32), ethers.ZeroHash, "0x01"]);
    await (await new ethers.Contract(state.safe, safeAbi, sellerSigner)
      .execTransaction(state.seller, ethers.parseEther("0.2"), "0x", 0, 0, 0, 0, ethers.ZeroAddress, ethers.ZeroAddress, sig)).wait();
    await pause(1000);
    await page.reload(); await connectIfNeeded();
    await page.getByText("Bàn giao bị khóa").first().waitFor({ timeout: 30_000 });
    await cap("Nonce của ví đã đổi: bàn giao bị khóa, hợp đồng không bao giờ trả tiền cho người bán", 5000);
    await cap("Đây là kịch bản T8 trong mô hình nguy cơ; người mua được quyền hủy và lấy lại tiền", 4000);
    await tap(page.getByRole("button", { name: `Lấy lại ${PRICE} ETH` }));
    const back = page.getByRole("alertdialog");
    await tap(back.getByRole("button", { name: `Lấy lại ${PRICE} ETH` }));
    await toast("Đã hủy giao dịch, tiền được ghi có lại cho người mua");
    await cap("Người mua hủy giao dịch và rút lại toàn bộ tiền", 800);
    await tap(page.getByRole("button", { name: `Rút ${PRICE} ETH` }));
    await toast("Đã rút tiền về ví");
    await pause(2000);

    console.log("9. Tra cứu");
    await go("/trades");
    await tap(page.getByRole("switch"));
    await page.getByText("#2").first().waitFor();
    await cap("Tra cứu công khai: mọi giao dịch đọc từ sự kiện của hợp đồng, không cần máy chủ", 3500);
    await go(`/check/${safeX}`);
    await page.getByText("Owner hiện tại").waitFor();
    await cap("Kiểm tra lại ví A sau bàn giao: owner duy nhất là người mua, không còn module nào", 4500);
    await go(`/history/${state.seller}`);
    await page.waitForTimeout(1500);
    await cap("Lịch sử theo địa chỉ: mọi giao dịch người bán đã tham gia, đọc từ sự kiện trên chuỗi", 5000);
    await cap("", 300);
    await card(`<div class="k">Kết quả</div>
      <h1>Không vi phạm bất biến nào</h1>
      <div class="g">
        <div><span class="n">38</span>ca kiểm thử theo kịch bản trên Safe 1.4.1 và 1.5.0</div>
        <div><span class="n">7.000</span>kịch bản fuzz ngẫu nhiên, kiểm bốn bất biến</div>
        <div><span class="n">960</span>lần thử gian lận T8, không lần nào thành công</div>
        <div><span class="n">2</span>giao dịch thật trên Sepolia qua dapp</div>
      </div>
      <p style="margin-top:30px">Dapp: nguyenminhtuyentdmu.github.io/websafeexchange</p>
      <p>Mã nguồn: github.com/nguyenminhtuyenTDMU/websafeexchange</p>`, 13000);
    await card(`<div class="k">CleanHandover</div><h1>Em xin cảm ơn quý thầy cô đã theo dõi</h1>
      <p>Nguyễn Minh Tuyền · D21HTTT01</p>`, 5000, false, true);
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

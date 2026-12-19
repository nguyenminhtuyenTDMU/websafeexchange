// Quay video demo tự động trên node Hardhat local (cùng môi trường với run.cjs, xem đầu file đó).
// Một cửa sổ duy nhất, đổi vai người bán / người mua bằng ví giả lập; con trỏ di chuyển, gõ từng ký tự,
// lời dẫn lồng tiếng (voice.cjs) hoặc chú thích ở cuối màn hình (CAPTION=1). Khung hình lấy bằng screencast của Chrome (CDP), ghép bằng ffmpeg trên máy:
// script/e2e/out/demo-short/demo.mp4. Bản ngắn (khoảng 2 phút 47 giây) để chiếu khi bảo vệ; bản đầy đủ là demo.cjs.
//   node script/e2e/demo-short.cjs
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { chromium } = require("playwright-core");
const { ethers } = require("ethers");
const { createVoice } = require("./voice.cjs");

const APP = process.env.E2E_APP || "http://localhost:5175";
const RPC = "http://127.0.0.1:8545";
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const OUT = path.join(__dirname, "out", "demo-short");
const state = JSON.parse(fs.readFileSync(path.join(__dirname, "state.json"), "utf8"));
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
// mặc định lồng tiếng; CAPTION=1 để dùng dải chú thích, không có tiếng
const voice = process.env.CAPTION ? null : createVoice(__filename, OUT);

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
      if (method === "eth_sendTransaction") await new Promise((r) => setTimeout(r, 1600)); // nhịp người dùng xác nhận trong ví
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
      #demo-cap b{color:#C9DDD1;font-weight:700;margin-right:10px}`;
    document.head.appendChild(style);
    const c = document.createElement("div");
    c.id = "demo-cursor";
    c.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24"><path d="M3 2l7 19 2.6-7.4L20 11z" fill="#111" stroke="#fff" stroke-width="1.5"/></svg>';
    const ring = document.createElement("div"); ring.id = "demo-ring";
    const cap = document.createElement("div"); cap.id = "demo-cap";
    document.body.append(ring, c, cap);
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
  const startRec = () => cdp.send("Page.startScreencast", { format: "jpeg", quality: 90, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
  const provider = new ethers.JsonRpcProvider(RPC);
  const sellerSigner = await provider.getSigner(state.seller);
  let role = "";

  const pause = (ms) => page.waitForTimeout(ms);
  const cap = async (text, hold = 0) => {
    if (voice) return voice.say(text, hold);
    await page.evaluate(([r, t]) => window.__cap && window.__cap(r, t), [text && role ? ROLE[role] : "", text]);
    if (hold) await pause(hold);
  };
  const moveTo = async (loc) => {
    await loc.scrollIntoViewIfNeeded();
    const b = await loc.boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + Math.min(b.height / 2, 20), { steps: 28 });
    await pause(250);
  };
  const tap = async (loc) => { await loc.waitFor(); await moveTo(loc); await loc.click(); await pause(500); };
  // địa chỉ ví thì dán một lần như người dùng thật, không gõ từng ký tự
  const paste = async (loc, text) => { await tap(loc); await loc.fill(text); await pause(700); };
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
    console.log("1. Trang giới thiệu");
    await page.goto(`${APP}/?noguide#/`);
    await page.getByText("Foreign module").waitFor();
    await pause(500);
    await startRec(); // bắt đầu ghi khi trang chủ đã hiện, tránh màn hình trắng lúc tải
    await cap("CleanHandover: mua bán quyền kiểm soát ví đa chữ ký Safe, tiền chỉ đến người bán khi ví đã sạch", 7000);
    await cap("Ví đem bán có thể còn cửa hậu như module lạ, guard. Hợp đồng ký quỹ gỡ hết rồi mới trả tiền", 8000);

    console.log("2. Người bán tạo ví Safe");
    await asRole("seller", "/safes");
    await cap("Trang Ví Safe: tạo ví, xem các ví mình đang sở hữu, không cần mở ứng dụng khác", 1500);
    await paste(page.getByRole("textbox", { name: "Owner 1", exact: true }), state.seller);
    await cap("Ví 1/1, người bán là owner duy nhất. Bấm Tạo ví Safe rồi ký trong ví", 800);
    await tap(page.getByRole("button", { name: "Tạo ví Safe" }));
    await toast("Đã tạo ví Safe");
    await page.waitForURL(/#\/safe\/0x[0-9a-fA-F]{40}/, { timeout: 30_000 });
    const safeX = page.url().split("/safe/")[1];
    await (await sellerSigner.sendTransaction({ to: safeX, value: ethers.parseEther("1") })).wait();
    await page.reload(); await connectIfNeeded();
    await cap("Ví mới chạy mã Safe chính thức, phiên bản 1.5.0; người bán nạp vào 1 ETH để chào bán kèm ví", 2500);
    await scroll(350); await pause(1500); await scroll(-350);

    console.log("3. Tạo giao dịch");
    await tap(page.getByRole("link", { name: "Tạo giao dịch với ví này" }));
    await page.getByText("Ví chạy mã Safe chính thức").waitFor();
    await cap("Dapp kiểm tra ngay: ví là Safe chính thức, người bán là owner, ví chưa có giao dịch nào đang mở", 2500);
    await paste(page.locator("#buyer"), state.buyer);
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
    await cap("Trợ lý đọc mặt nạ bit từ hợp đồng: còn 1 điều kiện chưa đạt, hợp đồng ký quỹ chưa là module", 3500);
    await cap("Bấm nút ngay tại đây, ví Safe gọi enableModule. Ví nhiều owner thì từng người phê duyệt", 800);
    await tap(page.getByRole("button", { name: "Bật hợp đồng ký quỹ làm module" }));
    await toast("Ví đã thực hiện");
    await page.getByText("Ví sẵn sàng").waitFor({ timeout: 30_000 });
    await cap("7/7 điều kiện đạt: ví sẵn sàng, người bán gửi đường dẫn giao dịch cho người mua", 3500);

    console.log("5. Người mua nạp tiền");
    await asRole("buyer", `/check/${safeX}`);
    await page.getByText("Owner hiện tại").waitFor();
    await cap("Trước khi trả tiền, người mua dán địa chỉ ví vào Kiểm tra ví: không module lạ, không guard", 4000);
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
    await cap("Hợp đồng ghi lại nonce của ví: từ giờ người bán động vào ví là bàn giao bị khóa", 3500);

    console.log("6. Hoàn tất bàn giao");
    await tap(page.getByRole("button", { name: "Hoàn tất bàn giao" }));
    const fin = page.getByRole("alertdialog");
    await fin.waitFor();
    await cap("Trong một giao dịch: thêm owner mới, xóa owner cũ, đặt ngưỡng, tự gỡ module, kiểm lại toàn bộ", 3000);
    await tap(fin.getByRole("button", { name: "Hoàn tất bàn giao" }));
    await toast("Đã bàn giao ví");
    await page.getByText("Ví đã được bàn giao sạch").waitFor({ timeout: 30_000 });
    await cap("Ví sạch: người mua là owner duy nhất, 8/8 điều kiện đạt", 3000);
    await scroll(500); await pause(1500); await scroll(-500);

    console.log("7. Người bán rút tiền");
    await asRole("seller", tradeA);
    await cap("Tiền được ghi có cho người bán; người bán tự rút về ví", 1200);
    await tap(page.getByRole("button", { name: `Rút ${PRICE} ETH` }));
    await toast("Đã rút tiền về ví");
    await pause(2000);

    console.log("8. Giao dịch B");
    await go("/sell"); await connectIfNeeded();
    await cap("Giao dịch B: người bán bán ví thứ hai, lần này sẽ gian lận sau khi người mua nạp tiền", 1200);
    await paste(page.locator("#wallet"), state.safe);
    await page.getByText("Ví chạy mã Safe chính thức").waitFor();
    await cap("Các bước giống giao dịch trước: nhập người mua, giá, tài sản, tạo giao dịch rồi bật module", 300);
    await paste(page.locator("#buyer"), state.buyer);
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
    await cap("Nonce của ví đã đổi: bàn giao bị khóa, hợp đồng không bao giờ trả tiền cho người bán", 4000);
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
    await cap("Kiểm tra lại ví A sau bàn giao: owner duy nhất là người mua, không còn module nào", 4000);
    await cap("", 800);
    console.log("XONG");
  } catch (e) {
    console.error("LỖI:", e.message);
    await page.screenshot({ path: path.join(OUT, "loi.png") }).catch(() => {});
    process.exitCode = 1;
  } finally {
    if (voice) await voice.idle();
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
    if (voice && frames.length) {
      const silent = path.join(OUT, "khong-tieng.mp4");
      fs.renameSync(mp4, silent);
      voice.mux(silent, mp4, frames[0].t);
    }
    fs.rmSync(FR, { recursive: true, force: true });
    fs.rmSync(listFile, { force: true });
    console.log(`Video: ${mp4} (${frames.length} khung)`);
  }
})();

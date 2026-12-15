// Kiểm thử đầu-cuối qua giao diện: điều khiển Chrome đóng vai người bán và người mua trên node Hardhat local.
// Ví được giả lập bằng một EIP-1193 provider chuyển yêu cầu tới node (tài khoản thử nghiệm của Hardhat đã mở khóa sẵn),
// nên không cần MetaMask và không dùng private key thật nào. Ảnh chụp từng bước lưu ở script/e2e/out/.
//
// Thứ tự chạy (xem script/e2e/README.md):
//   1. npx hardhat node --config hardhat.config.cjs
//   2. SAFE_VERSION=1.5.0 SAFE_VARIANT=L2 npx hardhat run script/e2e/deploy-local.cjs --network localhost --config hardhat.config.cjs
//   3. npx vite --mode e2e --port 5175
//   4. node script/e2e/run.cjs
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright-core");
const { ethers } = require("ethers");

const APP = process.env.E2E_APP || "http://localhost:5175";
const RPC = "http://127.0.0.1:8545";
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const OUT = path.join(__dirname, "out");
const state = JSON.parse(fs.readFileSync(path.join(__dirname, "state.json"), "utf8"));
fs.mkdirSync(OUT, { recursive: true });

const PRICE = "0.5";

/** Ví giả lập: trả về đúng một tài khoản, mọi lời gọi khác chuyển thẳng tới node. */
const walletShim = (account) => `
  (() => {
    const ACC = ${JSON.stringify(account)};
    const RPC = ${JSON.stringify(RPC)};
    window.ethereum = {
      isMetaMask: true,
      on() {}, removeListener() {},
      async request({ method, params }) {
        if (method === "eth_requestAccounts" || method === "eth_accounts") return [ACC];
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
  })();`;

let step = 0;
const errors = [];
async function shot(page, name) {
  const file = path.join(OUT, `${String(++step).padStart(2, "0")}-${name}.png`);
  await page.waitForTimeout(400);
  // thông báo nổi (toast) che cột bên phải: ẩn tạm khi chụp
  const hide = await page.addStyleTag({ content: "[role=region][tabindex=\"-1\"], ol[tabindex=\"-1\"], [data-swipe-direction] { display: none !important; }" });
  await page.screenshot({ path: file, fullPage: true });
  await hide.evaluate((el) => el.remove());
  console.log("  ảnh:", path.basename(file));
}
async function newRole(browser, account, label) {
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 } });
  await ctx.addInitScript(walletShim(account));
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") errors.push(`[${label}] ${m.text()}`); });
  page.on("pageerror", (e) => errors.push(`[${label}] ${e.message}`));
  return page;
}
async function connect(page) {
  await page.getByRole("button", { name: "Kết nối ví", exact: true }).click();
  await page.getByRole("button", { name: /0x[0-9a-fA-F]{4}…/ }).waitFor();
}
async function txSucceeded(page, title) {
  await page.getByText(title).first().waitFor({ timeout: 30_000 });
}


(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  try {
    console.log("Người bán tạo giao dịch");
    const seller = await newRole(browser, state.seller, "người bán");
    await seller.goto(`${APP}/?noguide#/sell`);
    await connect(seller);
    await seller.locator("#wallet").fill(state.safe);
    await seller.getByText("Ví chạy mã Safe chính thức").waitFor();
    await seller.locator("#buyer").fill(state.buyer);
    await seller.locator("#price").fill(PRICE);
    await seller.getByRole("button", { name: "Thêm tài sản" }).click();
    await seller.getByLabel("Số lượng tối thiểu (ETH)").fill("0.5");
    await shot(seller, "ban-dien-form");
    await seller.getByRole("button", { name: "Tạo giao dịch", exact: true }).click();
    await seller.waitForURL(/#\/trade\/\d+/, { timeout: 30_000 });
    await seller.getByText("Báo cáo kiểm tra ví trước khi nạp tiền").waitFor();
    await shot(seller, "ban-vua-tao-gd");
    const tradeUrl = seller.url().replace(/\?noguide/, "");

    console.log("Người bán bật escrow làm module ngay trong dapp (ví 1 chữ ký: một lần bấm)");
    await seller.getByRole("button", { name: "Bật hợp đồng ký quỹ làm module" }).click();
    await txSucceeded(seller, "Ví đã thực hiện");
    await seller.getByText("Ví sẵn sàng").waitFor({ timeout: 30_000 });
    await shot(seller, "ban-vi-san-sang");

    console.log("Người mua xem, khai báo tài sản kỳ vọng và nạp tiền");
    const buyer = await newRole(browser, state.buyer, "người mua");
    await buyer.goto(tradeUrl.replace("#/", "?noguide#/"));
    await connect(buyer);
    await buyer.getByRole("button", { name: /Xem lại và nạp/ }).waitFor();
    await shot(buyer, "mua-truoc-khi-nap");
    await buyer.getByRole("button", { name: /Xem lại và nạp/ }).click();
    const dep = buyer.getByRole("alertdialog");
    await dep.waitFor();
    await shot(buyer, "mua-hop-xac-nhan-nap");
    await dep.getByRole("checkbox").click();
    await dep.getByRole("button", { name: `Nạp ${PRICE} ETH` }).click();
    await txSucceeded(buyer, `Đã nạp ${PRICE} ETH`);
    await buyer.getByText("Ví đã khóa để bảo vệ tiền của bạn").waitFor({ timeout: 30_000 });
    await shot(buyer, "mua-da-nap");

    console.log("Người mua hoàn tất bàn giao");
    await buyer.getByRole("button", { name: "Hoàn tất bàn giao" }).click();
    const fin = buyer.getByRole("alertdialog");
    await fin.waitFor();
    await shot(buyer, "mua-hop-xac-nhan-hoan-tat");
    await fin.getByRole("button", { name: "Hoàn tất bàn giao" }).click();
    await txSucceeded(buyer, "Đã bàn giao ví");
    await buyer.getByText("Ví đã được bàn giao sạch").waitFor({ timeout: 30_000 });
    await shot(buyer, "mua-da-hoan-tat");

    console.log("Người bán rút tiền");
    await seller.reload();
    await seller.getByRole("button", { name: `Rút ${PRICE} ETH` }).click();
    await txSucceeded(seller, "Đã rút tiền về ví");
    await shot(seller, "ban-da-rut");

    console.log("Tra cứu");
    await buyer.goto(`${APP}/?noguide#/trades`);
    await buyer.getByRole("switch").click();
    await buyer.getByText("#1").waitFor();
    await shot(buyer, "tra-cuu-danh-sach");
    await buyer.goto(`${APP}/?noguide#/history/${state.safe}`);
    await buyer.getByText("#1").waitFor();
    await shot(buyer, "tra-cuu-lich-su");

    console.log("Kiểm tra ví sau bàn giao");
    await buyer.goto(`${APP}/?noguide#/check/${state.safe}`);
    await buyer.getByText("Ví sạch").waitFor();
    await buyer.getByText("Owner hiện tại").waitFor();
    await shot(buyer, "kiem-tra-vi");

    console.log("Trang giới thiệu");
    await buyer.goto(`${APP}/?noguide&stage=0#/`);
    await buyer.getByText("Foreign module").waitFor();
    await buyer.waitForTimeout(2500);
    await shot(buyer, "gioi-thieu");

    console.log("Ví Safe: người mua thêm ví vừa nhận vào danh sách, tạo ví 2/2 cùng người bán");
    await buyer.goto(`${APP}/?noguide#/safes`);
    await buyer.getByText("Ví đang sở hữu (0)").waitFor();
    await buyer.locator("#add-safe").fill(state.safe);
    await buyer.getByRole("button", { name: "Thêm", exact: true }).click();
    await buyer.getByText("Ví đang sở hữu (1)").waitFor();
    await buyer.getByRole("button", { name: "Thêm owner" }).click();
    await buyer.getByRole("textbox", { name: "Owner 2", exact: true }).fill(state.seller);
    await buyer.locator("#new-threshold").click();
    await buyer.getByRole("option", { name: "2 / 2" }).click();
    await shot(buyer, "vi-safe-tao");
    await buyer.getByRole("button", { name: "Tạo ví Safe" }).click();
    await txSucceeded(buyer, "Đã tạo ví Safe");
    await buyer.waitForURL(/#\/safe\/0x[0-9a-fA-F]{40}/, { timeout: 30_000 });
    const multisig = buyer.url().split("/safe/")[1];
    await buyer.getByRole("button", { name: "Phê duyệt bước 1" }).click();
    await txSucceeded(buyer, "Đã phê duyệt giao dịch của ví");
    await buyer.getByText("đã có 1/2 owner phê duyệt").waitFor({ timeout: 30_000 });
    await shot(buyer, "vi-safe-phe-duyet");
    await seller.goto(`${APP}/?noguide#/safe/${multisig}`);
    await seller.getByRole("button", { name: "Thực thi" }).click();
    await txSucceeded(seller, "Ví đã thực hiện");
    await seller.getByText("Ví đã bật hợp đồng ký quỹ").waitFor({ timeout: 30_000 });
    await buyer.goto(`${APP}/?noguide#/safes`);
    await buyer.getByText("Ví đang sở hữu (2)").waitFor();
    await shot(buyer, "vi-safe-danh-sach");
    const enabled = await new ethers.Contract(multisig, ["function isModuleEnabled(address) view returns (bool)"], new ethers.JsonRpcProvider(RPC)).isModuleEnabled(state.escrow);
    console.log("Ví 2/2 đã bật hợp đồng ký quỹ:", enabled);
    if (!enabled) throw new Error("ví 2/2 chưa bật được module");

    // Đối chiếu trên chuỗi
    const provider = new ethers.JsonRpcProvider(RPC);
    const owners = await new ethers.Contract(state.safe, ["function getOwners() view returns (address[])"], provider).getOwners();
    console.log("Owner của ví sau bàn giao:", owners.join(", "));
    console.log(owners.length === 1 && owners[0].toLowerCase() === state.buyer.toLowerCase() ? "KẾT QUẢ: ĐẠT" : "KẾT QUẢ: SAI");
  } catch (e) {
    console.error("LỖI:", e.message);
    const pages = browser.contexts().flatMap((c) => c.pages());
    for (const [i, p] of pages.entries()) await p.screenshot({ path: path.join(OUT, `loi-${i}.png`), fullPage: true }).catch(() => {});
    process.exitCode = 1;
  } finally {
    if (errors.length) console.log("Lỗi console:\n" + errors.slice(0, 20).join("\n"));
    await browser.close();
  }
})();

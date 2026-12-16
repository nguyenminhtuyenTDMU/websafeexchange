# Chạy thực tế trên Sepolia

## Lần 2: ngày 16/12/2026, qua dapp, một giao dịch thành công và một giao dịch gian lận bị chặn

Thực hiện hoàn toàn qua dapp (https://nguyenminhtuyentdmu.github.io/websafeexchange/) với escrow hiện hành v2.1
[`0xD0a1…c351`](https://sepolia.etherscan.io/address/0xD0a1fed458bDA47758137EC06aa72c297009c351).
Người bán S dùng MetaMask, người mua B dùng Rabby, mỗi bên tự ký trên ví của mình.

| Vai trò | Địa chỉ |
|---|---|
| Ví bán ở giao dịch 1 (Safe 1.3.0, 1/1) | [`0x3DCE81928E3C7bfC437DAF432683c4564ac49294`](https://sepolia.etherscan.io/address/0x3DCE81928E3C7bfC437DAF432683c4564ac49294) |
| Ví bán ở giao dịch 2 (Safe 1.3.0, 1/1) | [`0x53E31Eea2aeA97de6aD02d41eB4B0c53189912CB`](https://sepolia.etherscan.io/address/0x53E31Eea2aeA97de6aD02d41eB4B0c53189912CB) |
| Người bán S | `0x1eA84610a5Ba8F52BCcD1367cACD3AF30C74408b` |
| Người mua B | `0xba8222Bf4dd9b994eAFAB7B8c634a441BF3bBDD4` |

Điều kiện: giá 0.001 ETH; owner mới chỉ gồm B, ngưỡng 1; tài sản cam kết: ví giữ ≥ 0.01 ETH (giao dịch 1),
≥ 0.015 ETH (giao dịch 2).

| # | Bước | Người gửi | Giao dịch | Gas |
|---|---|---|---|---|
| 1 | GD 1: S tạo giao dịch (`createTrade`), tradeId = 1 | S | [`0x1b9246ce…e392`](https://sepolia.etherscan.io/tx/0x1b9246ce0f050387bed343403ceba3926ffe29f22405d1abb8a686ca74a7e392) | 1.724.245* |
| 2 | S bật escrow làm module (`execTransaction` → `enableModule`) | S | [`0xcd8f9bd3…0d2d`](https://sepolia.etherscan.io/tx/0xcd8f9bd377c8910c8e15da6a499eeff854ff92eb4f712aa48c89694a5e840d2d) | 180.859 |
| 3 | B nạp 0.001 ETH (`deposit`), escrow ghi nonce = 1 | B | [`0xa6db711d…de49`](https://sepolia.etherscan.io/tx/0xa6db711d4268d723fb63f0c8da69af746f8d4467955890a7b8c6541bfb25de49) | 443.590 |
| 4 | B hoàn tất (`finalizeHandover`) | B | [`0xb0c950da…bb70`](https://sepolia.etherscan.io/tx/0xb0c950daae3c54223ca337299fca79a6642980bdd817ad40fc16d21c5d59bb70) | 428.257 |
| 5 | S rút 0.001 ETH (`withdraw`) | S | [`0x9610e13f…400e`](https://sepolia.etherscan.io/tx/0x9610e13fc1eecd8b4ea8411b918b2dfee689ec9a96e3ea5c09523562685f400e) | 43.138 |
| 6 | GD 2: S tạo giao dịch (`createTrade`), tradeId = 2 | S | [`0xc5c15dad…9c34`](https://sepolia.etherscan.io/tx/0xc5c15dad8aabcb50cb60c1a14f66c764874e1e6523f8ed03bade1d769e219c34) | 1.583.307* |
| 7 | S bật escrow làm module | S | [`0x7c5186f9…8cd7`](https://sepolia.etherscan.io/tx/0x7c5186f9264fa19de09f723c11e2287a0801e383c0eeb69511a2046980e48cd7) | 278.779 |
| 8 | B nạp 0.001 ETH (`deposit`), escrow ghi nonce = 1 | B | [`0x1107e715…3fbd`](https://sepolia.etherscan.io/tx/0x1107e715c981e3c02fc1e5a2746e77a0257d95a95cd9af0b724c526b433a3fbd) | 443.590 |
| 9 | S gian lận: chuyển 0.01 ETH ra khỏi Safe qua app.safe.global (`execTransaction`) | S | [`0x45ff7446…80e2`](https://sepolia.etherscan.io/tx/0x45ff7446007a37530010b95e5e13cbb3198510adc4320c5953055c7ab18880e2) | 70.677 |
| 10 | B hủy (`cancelByBuyer`): ví đã bị đổi sau khi nạp tiền | B | [`0x5efb06d0…07ec`](https://sepolia.etherscan.io/tx/0x5efb06d00ee3eecc1f510da8e872db477a0287e4d9ba92e843cb7159d1cd07ec) | 169.867 |
| 11 | B rút lại 0.001 ETH (`withdraw`) | B | [`0x5a80fd71…de49`](https://sepolia.etherscan.io/tx/0x5a80fd711bdb9079d4d752873b39f46a192bd6a688b33949aef458e2a5d2de49) | 40.694 |

\* Tài khoản S trong MetaMask là tài khoản EIP-7702; MetaMask gửi hai giao dịch `createTrade` dưới dạng type 4 qua hợp
đồng trung gian của ví, nên số gas gồm cả phần của MetaMask.

Kết quả đọc trên chuỗi:

- Ví `0x3DCE…9294` sau bước 4: owner duy nhất là B, ngưỡng 1, không module, guard và module guard = 0, fallback handler
  giữ nguyên, số dư 0.03 ETH còn nguyên, nonce = 2 (bằng sau bước 2), `getHandoverStatus(1)` = `(0, 0)`.
- Giao dịch 2 sau bước 9: nonce của ví tăng 1 → 2 (T8) và số dư còn 0.01 ETH < 0.015 ETH (T6), dapp báo
  "Bàn giao bị khóa"; B hủy và rút lại 0.001 ETH. Ví `0x53E3…12CB` vẫn thuộc S.
- Sau bước 11: số dư escrow = 0, `pendingWithdrawals` của S và B đều = 0.

## Lần 1: ngày 07/11/2026, qua Remix

Ngày 07/11/2026. Bán quyền kiểm soát ví **SafeL2 1.5.0** tạo bằng app.safe.global, thông qua CleanHandover v2
(`docs/DEPLOYMENTS.md`). Mọi thao tác thực hiện bằng Remix + MetaMask; không dùng giao diện Safe{Wallet} để ký.

Giao dịch này chạy trên escrow v2 (`0x256d…41A4`), khi người mua còn xác nhận tài sản bằng `termsHash`. Escrow hiện hành
v2.1 (`0xD0a1…c351`) chỉ khác ở chỗ `deposit` nhận thêm tập tài sản kỳ vọng của người mua. Phần bàn giao không đổi.
Phần mới được kiểm tra bằng bộ test và fuzz test, chưa chạy lại giao dịch thật.

### Các bên

| Vai trò | Địa chỉ |
|---|---|
| Ví được bán (SafeL2 1.5.0) | [`0xA766F35622931F335bf6ef0f15fD2F37d35b9716`](https://sepolia.etherscan.io/address/0xA766F35622931F335bf6ef0f15fD2F37d35b9716) |
| Người bán S (owner ban đầu) | `0x1eA84610a5Ba8F52BCcD1367cACD3AF30C74408b` |
| Người mua B | `0xba8222Bf4dd9b994eAFAB7B8c634a441BF3bBDD4` |
| CleanHandoverEscrow | [`0x256d891d310F76Fb8D2F9357CbEc987412f241A4`](https://sepolia.etherscan.io/address/0x256d891d310F76Fb8D2F9357CbEc987412f241A4) |

Điều kiện giao dịch: giá 0.001 ETH; owner mới chỉ gồm B, ngưỡng 1; fallback handler chấp nhận là
CompatibilityFallbackHandler 1.5.0; tài sản cam kết: ví giữ ≥ 0.01 ETH; hạn chót 10/11/2026.

### Diễn biến

| # | Bước | Người gửi | Giao dịch | Gas |
|---|---|---|---|---|
| 1 | S nạp 0.01 ETH vào Safe (tài sản sẽ bán kèm) | S | — | — |
| 2 | S bật escrow làm module của Safe (`execTransaction` → `enableModule`, chữ ký "approved by msg.sender") | S | [`0x542fe302…d3c7`](https://sepolia.etherscan.io/tx/0x542fe302e3e706ac9bc909b4265ed00e67cdf651da3be8b36e628309a97ed3c7) | 278.413 |
| 3 | S niêm yết (`createTrade`), tradeId = 1 | S | [`0xa00e795a…486c`](https://sepolia.etherscan.io/tx/0xa00e795af92c76b2c71d0eecd1f4a966e9044c4442bb0f00385b1d4a9257486c) | 1.501.384 |
| 4 | B nạp 0.001 ETH (`deposit`, kèm `termsHash`); escrow kiểm tra ví sẵn sàng, chụp nonce = 1 | B | [`0x5afc4c78…1eb7`](https://sepolia.etherscan.io/tx/0x5afc4c78f81138bd53ca888fb92da05676b6d9d2116194857fa975aaef1d1eb7) | 218.536 |
| 5 | B hoàn tất (`finalizeHandover`): escrow thêm B, xóa S, đặt ngưỡng, tự gỡ module, kiểm tra sạch + tài sản, ghi có cho S | B | [`0xa86c18d5…fc82`](https://sepolia.etherscan.io/tx/0xa86c18d56ab3d5bc02deec46bf7dbf47c2a7c5bbf4ac92413452c1c7a599fc82) | 429.632 |
| 6 | S rút 0.001 ETH (`withdraw`) | S | [`0x1582926b…6e51`](https://sepolia.etherscan.io/tx/0x1582926b252f43bfed1996e057bd7e2552a059be746100eb5166ec78c87d6e51) | 40.694 |

Trước bước 4, `getReadiness(1)` = `(0, 0)` (ví sẵn sàng, tài sản đủ). Trước mỗi bước gửi thật, lời gọi được giả lập
(`eth_call`) trên Sepolia để kiểm tra trước.

### Trạng thái sau bước 5 (đọc trực tiếp on-chain)

| Thuộc tính | Giá trị |
|---|---|
| `trades(1).status` | 3 = COMPLETED |
| Owner của Safe | chỉ `0xba82…BDD4` (B) |
| Ngưỡng ký | 1 |
| Module | không có (escrow đã tự gỡ) |
| Guard / module guard | `0x0` / `0x0` |
| Fallback handler | `0x3EfC…77f4` (CompatibilityFallbackHandler 1.5.0) |
| Số dư Safe | 0.01 ETH (còn nguyên) |
| Nonce Safe | 1 (bàn giao do escrow thực hiện qua module, không tốn nonce) |
| `getHandoverStatus(1)` | `(0, 0)`: sạch hoàn toàn |
| `pendingWithdrawals(S)` | 0.001 ETH |

### Ghi chú

- Ở lần thử trước (thiết kế cũ), việc bật module/guard qua giao diện Safe{Wallet} không thành công. Lần này người bán gọi thẳng
  `execTransaction` của Safe từ Remix bằng tài khoản owner, với chữ ký kiểu `v = 1` (chính người gửi là owner),
  nên không phụ thuộc giao diện Safe{Wallet}. Xem `docs/DEPLOY_REMIX.md` và `remix/SafeRemixHelper.sol`.
- Ban đầu verifier được deploy với danh sách singleton chưa có Safe 1.5.0, nên không nhận ví này (`0x7955…4532`, không dùng).
  Ví do app.safe.global tạo trên Sepolia hiện là SafeL2 1.5.0.

### Kết thúc

Sau bước 6: `pendingWithdrawals(S) = 0`, số dư escrow = 0. Toàn bộ vòng đời OPEN → FUNDED → COMPLETED → rút tiền
đã chạy trên mạng thật. Người mua nhận ví sạch kèm đủ tài sản, người bán nhận đúng giá, escrow không giữ lại đồng nào.

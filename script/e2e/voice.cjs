// Lồng tiếng cho video demo (demo.cjs, demo-short.cjs): đọc lời dẫn thay cho dải chú thích.
// Giọng đọc là giọng tiếng Việt có sẵn của Windows (voice.ps1), chạy trên máy, không gửi gì ra ngoài.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const RATE = process.env.VOICE_RATE || "1.15";
const FAST = Number(process.env.FAST || 1.8); // tốc độ tua các đoạn không có lời

// cách đọc các từ tiếng Anh, ký hiệu cho giọng tiếng Việt
const SO = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];
const DOC = [
  [/CleanHandover/g, "Cờ lin Hen âu vơ"],
  [/(\d),(\d) ETH/g, (_, a, b) => `${SO[a]} phẩy ${SO[b]} ê te`],
  [/ETH/g, "ê te"],
  [/(\d)\.(\d)\.(\d)/g, (_, a, b, c) => `${SO[a]} chấm ${SO[b]} chấm ${SO[c]}`],
  [/(\d)\/(\d)/g, (_, a, b) => `${SO[a]} trên ${SO[b]}`],
  [/T8/g, "tê tám"],
  [/ví Safe gọi enableModule/g, "ví Safe bật mô đun"],
  [/fallback handler/g, "phôn bách hen lờ"],
  [/module/g, "mô đun"],
  [/verifier/g, "bộ xác minh"],
  [/Safe/g, "Sây phờ"],
  [/owner/g, "âu nơ"],
  [/guard/g, "gát"],
  [/nonce/gi, "non xờ"],
  [/[Dd]app/g, "đáp"],
  [/giao dịch B/g, "giao dịch bê"], [/Giao dịch B/g, "Giao dịch bê"],
  [/ví A /g, "ví a "],
  [/…/g, "."],
];
const spoken = (t) => DOC.reduce((s, [re, to]) => s.replace(re, to), t);

const duration = (wav) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", wav]).toString());

/** Tạo sẵn giọng đọc cho mọi lời dẫn trong script (chuỗi nằm ở dòng có cap( hoặc dòng "Bước …"). */
function createVoice(scriptFile, outDir) {
  const src = fs.readFileSync(scriptFile, "utf8").split("\n").filter((l) => /\bcap\("/.test(l) || /^\s+"Bước \d/.test(l));
  const lines = [...new Set(src.map((l) => l.match(/(?:cap\(|^\s+)"((?:[^"\\]|\\.)+)"/)).filter(Boolean).map((m) => m[1]))];
  const dir = path.join(outDir, "voice");
  fs.mkdirSync(dir, { recursive: true });
  const json = path.join(dir, "lines.json");
  fs.writeFileSync(json, JSON.stringify(lines.map(spoken)));
  execFileSync("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", path.join(__dirname, "voice.ps1"), "-In", json, "-Out", dir, "-Rate", RATE], { stdio: "inherit" });
  const clips = new Map(lines.map((t, i) => {
    const file = path.join(dir, `${String(i).padStart(3, "0")}.wav`);
    return [t, { file, sec: duration(file) }];
  }));
  const played = [];
  let busyUntil = 0;
  const idle = async () => { const ms = busyUntil - Date.now(); if (ms > 0) await new Promise((r) => setTimeout(r, ms)); };
  return {
    idle,
    /** Đọc một câu: chờ câu trước đọc xong; câu có thời gian giữ dài thì chờ đọc hết rồi mới thao tác tiếp. */
    async say(text, hold) {
      await idle();
      if (!text) return;
      const clip = clips.get(text);
      if (!clip) throw new Error(`chưa có giọng đọc: ${text}`);
      played.push({ ...clip, text, at: Date.now() / 1000 });
      busyUntil = Date.now() + clip.sec * 1000 + 250;
      await new Promise((r) => setTimeout(r, hold >= 2000 ? clip.sec * 1000 + 250 : hold));
    },
    /** Ghép tiếng vào video; t0 là thời điểm (giây) của khung hình đầu tiên. Đoạn không có lời được tua nhanh FAST lần. */
    mux(video, out, t0) {
      const total = duration(video);
      const items = played.map((p) => ({ ...p, from: Math.max(0, p.at - t0) }));
      // các đoạn [từ, đến, tốc độ] phủ kín video: đọc lời thì giữ nguyên, khoảng lặng dài thì tua nhanh
      const segs = [];
      let at = 0;
      for (const next of [...items.map((p) => [p.from, p.from + p.sec]), [total, total]]) {
        const a = at + (at ? 0.5 : 0), b = Math.max(0, next[0] - 0.3);
        if (b - a > 1) { if (a > (segs.at(-1)?.[1] ?? 0)) segs.push([segs.at(-1)?.[1] ?? 0, a, 1]); segs.push([a, b, FAST]); }
        at = next[1];
      }
      if ((segs.at(-1)?.[1] ?? 0) < total) segs.push([segs.at(-1)?.[1] ?? 0, total, 1]);
      const map = (t) => segs.reduce((s, [a, b, k]) => s + Math.max(0, Math.min(t, b) - a) / k, 0);
      items.forEach((p) => { p.to = map(p.from); });
      const f = segs.map(([a, b, k], i) => `[v${i}]trim=${a.toFixed(3)}:${b.toFixed(3)},setpts=(PTS-STARTPTS)/${k}[s${i}]`);
      f.unshift(`[0:v]split=${segs.length}${segs.map((_, i) => `[v${i}]`).join("")}`);
      f.push(`${segs.map((_, i) => `[s${i}]`).join("")}concat=n=${segs.length}:v=1:a=0,fps=30,format=yuv420p[v]`);
      items.forEach((p, i) => f.push(`[${i + 1}:a]aresample=48000,adelay=${Math.round(p.to * 1000)}:all=1[a${i}]`));
      f.push(`${items.map((_, i) => `[a${i}]`).join("")}amix=inputs=${items.length}:normalize=0:duration=longest,loudnorm=I=-16:TP=-1.5:LRA=11,apad[a]`);
      execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", video, ...items.flatMap((p) => ["-i", p.file]),
        "-filter_complex", f.join(";"), "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "20",
        "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-t", map(total).toFixed(3), "-movflags", "+faststart", out]);
      const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
      fs.writeFileSync(out.replace(/\.mp4$/, ".txt"), items.map((p) => `${mmss(p.to)}  ${p.text}`).join("\r\n"));
    },
  };
}
module.exports = { createVoice };

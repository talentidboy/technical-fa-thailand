// ข่าวประกาศ: วันที่ · ข้อมูลการ์ดข่าว · แปลงเนื้อข่าว (ข้อความที่คัดลอกจากโพสต์ Facebook) เป็นย่อหน้า / รายการลำดับ / แฮชแท็ก
// ไฟล์นี้ไม่แตะฐานข้อมูล ใช้ได้ทั้งฝั่ง server และ client

// ปี ค.ศ. (-u-ca-gregory) เหมือนหน้าอ่านข่าวเดิม — th-TH ปกติแปลงเป็นพุทธศักราชอัตโนมัติ · ทุกหน้าข่าวใช้รูปแบบเดียวกัน
export function newsDate(d: Date) {
  return d.toLocaleDateString("th-TH-u-ca-gregory", { timeZone: "Asia/Bangkok", year: "numeric", month: "long", day: "numeric" });
}

export type NewsItem = {
  id: number;
  title: string;
  excerpt: string;
  tag: string | null;
  date: string;
  imageUrl: string | null;
};

export function toNewsItem(a: { id: number; title: string; excerpt: string; tag: string | null; imageUrl: string | null; createdAt: Date }): NewsItem {
  return { id: a.id, title: a.title, excerpt: a.excerpt, tag: a.tag, imageUrl: a.imageUrl, date: newsDate(a.createdAt) };
}

export type NewsBlock = { kind: "p"; lines: string[] } | { kind: "ol"; start: number; items: string[] };

const norm = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();

// บรรทัดว่าง หรือมีแต่จุด / ขีด (ตัวเว้นย่อหน้าแบบโพสต์ Facebook) = จบย่อหน้า
// บรรทัด "1. ..." ติดกัน = รายการลำดับ · บรรทัดที่มีแต่แฮชแท็ก = ป้ายท้ายข่าว
// ย่อหน้าแรกที่ซ้ำกับหัวข้อข่าว (ข่าวที่คัดลอกมาทั้งโพสต์) ตัดออก ไม่ให้หัวข้อขึ้นสองครั้ง
export function parseNewsContent(raw: string, title: string): { blocks: NewsBlock[]; hashtags: string[] } {
  const blocks: NewsBlock[] = [];
  const hashtags: string[] = [];
  let para: string[] = [];
  let list: { start: number; items: string[] } | null = null;
  const flushPara = () => {
    if (para.length) blocks.push({ kind: "p", lines: para });
    para = [];
  };
  const flushList = () => {
    if (list) blocks.push({ kind: "ol", ...list });
    list = null;
  };

  for (const rawLine of raw.replace(/\r\n?/g, "\n").split("\n")) {
    const line = rawLine.trim();
    if (!line || /^[.·•_\-–—]+$/.test(line)) {
      flushPara();
      flushList();
      continue;
    }
    if (/^(#[^\s#]+\s*)+$/.test(line)) {
      for (const t of line.split(/\s+/)) if (t && !hashtags.includes(t)) hashtags.push(t);
      continue;
    }
    const m = line.match(/^(\d{1,3})[.)]\s+(.+)$/);
    if (m) {
      flushPara();
      if (!list) list = { start: Number(m[1]), items: [] };
      list.items.push(m[2]);
      continue;
    }
    flushList();
    para.push(line);
  }
  flushPara();
  flushList();

  const first = blocks[0];
  if (first?.kind === "p" && first.lines.length === 1 && norm(first.lines[0]) === norm(title)) blocks.shift();
  return { blocks, hashtags };
}

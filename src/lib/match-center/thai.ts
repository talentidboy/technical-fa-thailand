// แปลชื่อจาก API-Football (อังกฤษ) เป็นภาษาไทย — ชื่อที่ไม่รู้จักคืนชื่ออังกฤษเดิม (เติมในตารางด้านล่างได้)

const COUNTRIES: Record<string, string> = {
  // สมาชิก AFC
  thailand: "ไทย", afghanistan: "อัฟกานิสถาน", australia: "ออสเตรเลีย", bahrain: "บาห์เรน", bangladesh: "บังกลาเทศ", bhutan: "ภูฏาน",
  brunei: "บรูไน", "brunei darussalam": "บรูไน", cambodia: "กัมพูชา", china: "จีน", "china pr": "จีน", "chinese taipei": "จีนไทเป", taiwan: "จีนไทเป",
  guam: "กวม", "hong kong": "ฮ่องกง", india: "อินเดีย", indonesia: "อินโดนีเซีย", iran: "อิหร่าน", iraq: "อิรัก", japan: "ญี่ปุ่น", jordan: "จอร์แดน",
  "south korea": "เกาหลีใต้", "korea republic": "เกาหลีใต้", "north korea": "เกาหลีเหนือ", "korea dpr": "เกาหลีเหนือ", kuwait: "คูเวต",
  kyrgyzstan: "คีร์กีซสถาน", "kyrgyz republic": "คีร์กีซสถาน", laos: "ลาว", lebanon: "เลบานอน", macau: "มาเก๊า", macao: "มาเก๊า", malaysia: "มาเลเซีย",
  maldives: "มัลดีฟส์", mongolia: "มองโกเลีย", myanmar: "เมียนมา", nepal: "เนปาล", "northern mariana islands": "หมู่เกาะนอร์เทิร์นมาเรียนา", oman: "โอมาน",
  pakistan: "ปากีสถาน", palestine: "ปาเลสไตน์", philippines: "ฟิลิปปินส์", qatar: "กาตาร์", "saudi arabia": "ซาอุดีอาระเบีย", singapore: "สิงคโปร์",
  "sri lanka": "ศรีลังกา", syria: "ซีเรีย", tajikistan: "ทาจิกิสถาน", "timor leste": "ติมอร์-เลสเต", "east timor": "ติมอร์-เลสเต",
  turkmenistan: "เติร์กเมนิสถาน", "united arab emirates": "สหรัฐอาหรับเอมิเรตส์", uae: "สหรัฐอาหรับเอมิเรตส์", uzbekistan: "อุซเบกิสถาน",
  vietnam: "เวียดนาม", "viet nam": "เวียดนาม", yemen: "เยเมน",
  // คู่แข่งจากทวีปอื่น
  "new zealand": "นิวซีแลนด์", fiji: "ฟีจี", "papua new guinea": "ปาปัวนิวกินี", albania: "แอลเบเนีย", armenia: "อาร์เมเนีย", austria: "ออสเตรีย",
  azerbaijan: "อาเซอร์ไบจาน", belarus: "เบลารุส", belgium: "เบลเยียม", bulgaria: "บัลแกเรีย", croatia: "โครเอเชีย", cyprus: "ไซปรัส",
  "czech republic": "เช็ก", czechia: "เช็ก", denmark: "เดนมาร์ก", england: "อังกฤษ", estonia: "เอสโตเนีย", finland: "ฟินแลนด์", france: "ฝรั่งเศส",
  georgia: "จอร์เจีย", germany: "เยอรมนี", greece: "กรีซ", hungary: "ฮังการี", iceland: "ไอซ์แลนด์", ireland: "ไอร์แลนด์", italy: "อิตาลี",
  kazakhstan: "คาซัคสถาน", kosovo: "คอซอวอ", latvia: "ลัตเวีย", lithuania: "ลิทัวเนีย", luxembourg: "ลักเซมเบิร์ก", malta: "มอลตา", moldova: "มอลโดวา",
  netherlands: "เนเธอร์แลนด์", "northern ireland": "ไอร์แลนด์เหนือ", norway: "นอร์เวย์", poland: "โปแลนด์", portugal: "โปรตุเกส", romania: "โรมาเนีย",
  russia: "รัสเซีย", scotland: "สกอตแลนด์", serbia: "เซอร์เบีย", slovakia: "สโลวาเกีย", slovenia: "สโลวีเนีย", spain: "สเปน", sweden: "สวีเดน",
  switzerland: "สวิตเซอร์แลนด์", turkey: "ตุรกี", "türkiye": "ตุรกี", ukraine: "ยูเครน", wales: "เวลส์",
  argentina: "อาร์เจนตินา", brazil: "บราซิล", canada: "แคนาดา", chile: "ชิลี", colombia: "โคลอมเบีย", "costa rica": "คอสตาริกา", jamaica: "จาเมกา",
  mexico: "เม็กซิโก", panama: "ปานามา", peru: "เปรู", suriname: "ซูรินาเม", "trinidad and tobago": "ตรินิแดดและโตเบโก", uruguay: "อุรุกวัย",
  usa: "สหรัฐอเมริกา", "united states": "สหรัฐอเมริกา", venezuela: "เวเนซุเอลา",
  cameroon: "แคเมอรูน", egypt: "อียิปต์", ghana: "กานา", kenya: "เคนยา", morocco: "โมร็อกโก", nigeria: "ไนจีเรีย", "south africa": "แอฟริกาใต้",
  tunisia: "ตูนิเซีย", zambia: "แซมเบีย",
};

// "Thailand W" / "Japan U23 W" → ตัดคำบอกทีมหญิงออก (หมวดบอกอยู่แล้ว) และคงรุ่นอายุไว้
export function countryTh(name: string): string {
  const clean = name.trim().replace(/\s+(W|Women)$/i, "");
  const age = clean.match(/\s+U-?(\d{2})$/i);
  const base = age ? clean.slice(0, age.index).trim() : clean;
  const th = COUNTRIES[base.toLowerCase().replace(/[-\s]+/g, " ")] ?? base;
  return age ? `${th} U${age[1]}` : th;
}

// [รูปแบบชื่อรายการ, ชื่อไทย] — เรียงจากเฉพาะไปกว้าง
const LEAGUES: [RegExp, string][] = [
  [/world cup/i, "ฟุตบอลโลก"],
  [/asian cup/i, "เอเชียนคัพ"],
  [/(aff|asean).*u-?23/i, "ชิงแชมป์อาเซียน U23"],
  [/(aff|asean).*(championship|cup)/i, "อาเซียนคัพ"],
  [/southeast asian games|sea games/i, "ซีเกมส์"],
  [/asian games/i, "เอเชียนเกมส์"],
  [/olympic/i, "โอลิมปิก"],
  [/king'?s cup/i, "คิงส์คัพ"],
  [/fifa series/i, "ฟีฟ่า ซีรีส์"],
  [/friendl/i, "อุ่นเครื่อง"],
];

export function leagueTh(name: string): string {
  const th = LEAGUES.find(([re]) => re.test(name))?.[1];
  if (!th) return name;
  const women = /women/i.test(name) && th !== "อุ่นเครื่อง" ? "หญิง" : "";
  return `${th}${women}${/qualif/i.test(name) ? " รอบคัดเลือก" : ""}`;
}

const ORDINAL: Record<string, string> = { "1st": "รอบแรก", "2nd": "รอบสอง", "3rd": "รอบสาม", "4th": "รอบสี่", "5th": "รอบห้า" };
const LEG = /\s*-?\s*(1st|2nd)\s+leg\b/i;

export const legOf = (raw: string): 1 | 2 | null => {
  const m = raw.match(LEG)?.[1];
  return m ? (m[0] === "1" ? 1 : 2) : null;
};
export const baseRound = (raw: string) => raw.replace(LEG, "").trim();

function baseRoundTh(base: string): string {
  if (!base) return "";
  if (/^friendl(y|ies)(\s*-?\s*\d+)?$/i.test(base)) return "นัดกระชับมิตร";
  // "Group Stage - 2" / "3rd Round - 5" → ชื่อรอบ + นัดที่
  const matchday = base.match(/^(.*?)\s*-\s*(\d+)$/);
  const name = (matchday ? matchday[1] : base).trim();
  const n = matchday ? `นัดที่ ${matchday[2]}` : "";
  const last = name.match(/^round of (\d+)$/i);
  const group = name.match(/^group ([a-z])$/i);
  const nth = name.match(/^(1st|2nd|3rd|4th|5th) round$/i);
  const th = /^regular season$/i.test(name)
    ? ""
    : /^group stage$/i.test(name)
      ? "รอบแบ่งกลุ่ม"
      : group
        ? `กลุ่ม ${group[1].toUpperCase()}`
        : last
          ? `รอบ ${last[1]} ทีมสุดท้าย`
          : /^8th finals$/i.test(name)
            ? "รอบ 16 ทีมสุดท้าย"
            : /^quarter[- ]?finals?$/i.test(name)
              ? "รอบก่อนรองชนะเลิศ"
              : /^semi[- ]?finals?$/i.test(name)
                ? "รอบรองชนะเลิศ"
                : /^3rd place( final| play-?off)?$/i.test(name)
                  ? "รอบชิงอันดับ 3"
                  : /^final$/i.test(name)
                    ? "รอบชิงชนะเลิศ"
                    : nth
                      ? ORDINAL[nth[1].toLowerCase()]
                      : /^preliminary round$/i.test(name)
                        ? "รอบคัดเลือกเบื้องต้น"
                        : /^qualif(ying|ication)( round)?$/i.test(name)
                          ? "รอบคัดเลือก"
                          : /^play[- ]?offs?$/i.test(name)
                            ? "รอบเพลย์ออฟ"
                            : name;
  return [th, n].filter(Boolean).join(" · ");
}

// "Final - 2nd Leg" → "รอบชิงชนะเลิศ · รอบที่ 2 จาก 2" · leg ที่จับคู่ได้เองส่งเข้ามาทางพารามิเตอร์
export function roundTh(raw: string, leg: 1 | 2 | null = legOf(raw)): string {
  return [baseRoundTh(baseRound(raw)), leg ? `รอบที่ ${leg} จาก 2` : ""].filter(Boolean).join(" · ");
}

export const FINISHED = ["FT", "AET", "PEN"];
export const LIVE = ["1H", "HT", "2H", "ET", "BT", "P", "LIVE", "INT", "SUSP"];

const STATUS: Record<string, string> = {
  FT: "หมดเวลา", AET: "หมดเวลา (ต่อเวลาพิเศษ)", PEN: "หมดเวลา (ดวลจุดโทษ)", NS: "ยังไม่แข่ง", TBD: "รอกำหนดเวลา",
  PST: "เลื่อนการแข่งขัน", CANC: "ยกเลิก", ABD: "ยุติการแข่งขัน", AWD: "ตัดสินให้ชนะ", WO: "ชนะบาย",
};
export const statusTh = (short: string) => STATUS[short] ?? (LIVE.includes(short) ? "กำลังแข่งขัน" : short);

const zone = "Asia/Bangkok";
const dayFmt = new Intl.DateTimeFormat("th-TH", { day: "2-digit", month: "2-digit", year: "2-digit", timeZone: zone });
const timeFmt = new Intl.DateTimeFormat("th-TH", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: zone });
// DD/MM/YY (ปี พ.ศ.) ตามเวลาไทย
export const thDay = (iso: string) => dayFmt.format(new Date(iso));
export const thTime = (iso: string) => `${timeFmt.format(new Date(iso))} น.`;

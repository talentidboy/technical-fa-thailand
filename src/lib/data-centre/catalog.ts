// Data Knowledge Center (/training-centre): หมวด Area → หัวข้อ → คลิป + แบบทดสอบ + เกียรติบัตร
// โครงตามต้นแบบที่ได้รับ (2026-12-09) · ข้อสอบชุดแรกยกมาจากต้นแบบ
// ไม่มีบัญชีผู้เรียน: คลิปที่ดูแล้ว ผลสอบ และชื่อบนเกียรติบัตร เก็บไว้ในเบราว์เซอร์ของผู้เรียนเอง (localStorage)
// ค่า key ของหมวดตรงกับ area ของบทความในฐานข้อมูล (training_articles.area) — ห้ามเปลี่ยน

export type AreaKey = "THE_GAME" | "PRACTICE" | "ENVIRONMENT";
export type Question = { q: string; options: string[]; answer: number };

/** anchor = id ของแถวหมวดในหน้าแรก (/training-centre#area-<anchor>) */
export type Area = { key: AreaKey; no: string; anchor: string; name: string; th: string; text: string };
export type Topic = {
  slug: string;
  area: AreaKey;
  name: string;
  th: string;
  text: string;
  /** รหัสคลิป YouTube (11 ตัว) — ยังไม่มีคลิปให้เว้นไว้ หน้าเรียนจะแสดงว่ากำลังจะมา */
  video?: string;
  quiz: Question[];
};
export type Course = {
  slug: string;
  topic: string;
  level: string;
  title: string;
  th: string;
  /** เพลย์ลิสต์ YouTube · ยังไม่มี = เร็วๆ นี้ */
  playlist?: string;
  lessons: { name: string; th: string }[];
};

export const AREAS: Area[] = [
  {
    key: "THE_GAME",
    no: "01",
    anchor: "game-library",
    name: "Game Library",
    th: "คลังความรู้เกมฟุตบอล",
    text: "หลักการเล่น แทคติก และภาษาฟุตบอลที่ผู้ฝึกสอนใช้สื่อสารกับผู้เล่นในแต่ละช่วงของเกม",
  },
  {
    key: "PRACTICE",
    no: "02",
    anchor: "practice",
    name: "Practice",
    th: "การฝึกซ้อม",
    text: "การออกแบบแบบฝึก การจัดการฝึกซ้อม และหลักสูตรผู้ฝึกสอนที่เหมาะกับแต่ละช่วงวัย",
  },
  {
    key: "ENVIRONMENT",
    no: "03",
    anchor: "high-performance",
    name: "High Performance Environment",
    th: "สภาพแวดล้อมเพื่อความเป็นเลิศ",
    text: "ศาสตร์รอบตัวนักกีฬา ทั้งจิตใจ ร่างกาย โภชนาการ และข้อมูล ที่ช่วยให้ผู้เล่นพัฒนาได้เต็มที่",
  },
];

const COACH_EDUCATION_QUIZ: Question[] = [
  { q: "หลักสำคัญของการวางแผนฝึกซ้อมคืออะไร?", options: ["มีเป้าหมายชัดเจนในแต่ละเซสชัน", "ฝึกให้หนักที่สุด", "ทำซ้ำแบบเดิมทุกวัน"], answer: 0 },
  { q: "Feedback ที่ดีควรเป็นแบบใด?", options: ["เฉพาะเจาะจงและทันเวลา", "กว้างและช้า", "ตำหนิต่อหน้าทีม"], answer: 0 },
  { q: "ผู้เล่นเยาวชนควรเน้นอะไรเป็นหลัก?", options: ["ความสนุกและทักษะพื้นฐาน", "ผลแพ้ชนะอย่างเดียว", "ความแข็งแรงสูงสุด"], answer: 0 },
];

export const TOPICS: Topic[] = [
  {
    slug: "tactical",
    area: "THE_GAME",
    name: "Tactical",
    th: "แทคติก",
    text: "ระบบการเล่น การเพรสซิ่ง และช่วงเปลี่ยนเกมรุก-รับ",
    quiz: [
      { q: "Pressing สูง (High press) คืออะไร?", options: ["กดดันแย่งบอลในแดนคู่แข่ง", "ถอยลงตั้งรับลึก", "ส่งบอลยาวตลอดเกม"], answer: 0 },
      { q: "ระบบ 4-3-3 มีกองหน้ากี่คน?", options: ["1", "2", "3"], answer: 2 },
      { q: "Transition หมายถึงอะไร?", options: ["การเปลี่ยนช่วงระหว่างรุกและรับ", "การเปลี่ยนตัวผู้เล่น", "การพักครึ่งเวลา"], answer: 0 },
    ],
  },
  {
    slug: "football-language",
    area: "THE_GAME",
    name: "Football Language",
    th: "ภาษาฟุตบอล",
    text: "คำศัพท์ที่ผู้ฝึกสอนและผู้เล่นใช้ร่วมกันในสนาม",
    quiz: [
      { q: "Man-marking คืออะไร?", options: ["การประกบตัวต่อตัว", "การยืนตามโซน", "การเล่นสองต่อหนึ่ง"], answer: 0 },
      { q: "Through ball คืออะไร?", options: ["การส่งบอลทะลุแนวรับ", "การโหม่งบอล", "การเตะประตู"], answer: 0 },
      { q: "Set piece คืออะไร?", options: ["สถานการณ์ลูกนิ่ง เช่น เตะมุม", "การเลี้ยงบอลผ่านคน", "การเปลี่ยนแผน"], answer: 0 },
    ],
  },
  {
    slug: "coach-education",
    area: "PRACTICE",
    name: "Coach Education",
    th: "หลักสูตรผู้ฝึกสอน",
    text: "แบบฝึกซ้อมมาตรฐานฟุตบอลเยาวชน แบ่งตามรุ่นอายุ",
    quiz: COACH_EDUCATION_QUIZ,
  },
  {
    slug: "fitness-coach-education",
    area: "PRACTICE",
    name: "Fitness Coach Education",
    th: "ผู้ฝึกสอนด้านฟิตเนส",
    text: "การเตรียมร่างกาย การเพิ่มภาระการฝึก และการพักฟื้น",
    quiz: [
      { q: "การวอร์มอัพช่วยอะไร?", options: ["เตรียมร่างกายและลดความเสี่ยงบาดเจ็บ", "ทำให้เหนื่อยก่อนเล่น", "ใช้แทนการฝึกหลัก"], answer: 0 },
      { q: "Progressive overload คืออะไร?", options: ["เพิ่มภาระการฝึกทีละน้อย", "ลดภาระการฝึกทุกสัปดาห์", "ฝึกด้วยน้ำหนักเท่าเดิมตลอด"], answer: 0 },
      { q: "ทำไมช่วงพักฟื้นจึงสำคัญ?", options: ["ร่างกายปรับตัวและแข็งแรงขึ้น", "เพื่อประหยัดเวลา", "ไม่สำคัญ"], answer: 0 },
    ],
  },
  {
    slug: "psychology",
    area: "ENVIRONMENT",
    name: "Psychology",
    th: "จิตวิทยาการกีฬา",
    text: "ความมั่นใจ สมาธิ และการรับมือกับความกดดัน",
    quiz: [
      { q: "Self-talk เชิงบวกช่วยอะไร?", options: ["สร้างความมั่นใจและสมาธิ", "เพิ่มความกังวล", "ลดความเร็ว"], answer: 0 },
      { q: "Visualization คืออะไร?", options: ["การจินตนาการภาพการเล่นที่สำเร็จ", "การดูวิดีโอคู่แข่ง", "การนอนหลับ"], answer: 0 },
      { q: "จัดการความกดดันก่อนแข่งได้อย่างไร?", options: ["หายใจลึกและโฟกัสสิ่งที่ควบคุมได้", "คิดถึงผลแพ้ซ้ำๆ", "หลีกเลี่ยงการเตรียมตัว"], answer: 0 },
    ],
  },
  {
    slug: "sport-massage",
    area: "ENVIRONMENT",
    name: "Sport Massage",
    th: "การนวดทางการกีฬา",
    text: "การนวดเพื่อฟื้นฟูกล้ามเนื้อ และข้อควรระวัง",
    quiz: [
      { q: "เป้าหมายหลักของการนวดสปอร์ตคือ?", options: ["ผ่อนคลายกล้ามเนื้อและช่วยฟื้นตัว", "ทำให้กล้ามเนื้อฉีก", "ลดน้ำหนักทันที"], answer: 0 },
      { q: "กรณีใดไม่ควรนวด?", options: ["มีไข้หรือบาดเจ็บเฉียบพลันที่บวมอักเสบ", "หลังฝึกซ้อมปกติ", "กล้ามเนื้อตึงเล็กน้อย"], answer: 0 },
      { q: "การนวดก่อนแข่งควรเป็นแบบใด?", options: ["จังหวะเร็ว กระตุ้น ไม่หนักเกิน", "ช้าและลึกมาก", "ไม่นวดเลยทุกกรณี"], answer: 0 },
    ],
  },
  {
    slug: "nutrition",
    area: "ENVIRONMENT",
    name: "Nutrition",
    th: "โภชนาการ",
    text: "พลังงาน โปรตีน และการดื่มน้ำของนักฟุตบอล",
    quiz: [
      { q: "พลังงานหลักช่วงออกกำลังกายหนักคืออะไร?", options: ["คาร์โบไฮเดรต", "วิตามินซี", "ไฟเบอร์"], answer: 0 },
      { q: "โปรตีนช่วยอะไรเป็นหลัก?", options: ["ซ่อมแซมและสร้างกล้ามเนื้อ", "ให้พลังงานทันทีทันใด", "ลดการขาดน้ำ"], answer: 0 },
      { q: "ควรดื่มน้ำเมื่อใด?", options: ["ก่อน ระหว่าง และหลังออกกำลังกาย", "เฉพาะตอนกระหายมาก", "หลังแข่งเท่านั้น"], answer: 0 },
    ],
  },
  {
    slug: "sport-science",
    area: "ENVIRONMENT",
    name: "Sport Science",
    th: "วิทยาศาสตร์การกีฬา",
    text: "การวัดสมรรถภาพ และการติดตามภาระการฝึก",
    quiz: [
      { q: "VO2max วัดอะไร?", options: ["ความสามารถใช้ออกซิเจนสูงสุด", "ความแข็งแรงของกระดูก", "ความยืดหยุ่น"], answer: 0 },
      { q: "ติดตาม Training load เพื่ออะไร?", options: ["ปรับภาระฝึกและลดบาดเจ็บ", "ตัดสินใจเรื่องค่าตัว", "วัดจำนวนแฟนบอล"], answer: 0 },
      { q: "GPS tracker ในกีฬาวัดอะไร?", options: ["ระยะทางและความเร็วของผู้เล่น", "จำนวนประตู", "อุณหภูมิสนาม"], answer: 0 },
    ],
  },
  {
    slug: "performance-analyst",
    area: "ENVIRONMENT",
    name: "Performance Analyst",
    th: "นักวิเคราะห์เกม",
    text: "การใช้ข้อมูลและวิดีโอช่วยทีมตัดสินใจ",
    quiz: [
      { q: "Performance Analyst ทำหน้าที่อะไร?", options: ["วิเคราะห์ข้อมูลและวิดีโอเพื่อช่วยทีม", "ตัดสินในสนาม", "ดูแลสนามหญ้า"], answer: 0 },
      { q: "KPI คืออะไร?", options: ["ตัวชี้วัดผลงานหลัก", "ชื่อกลยุทธ์", "ระบบนวด"], answer: 0 },
      { q: "xG (Expected Goals) คืออะไร?", options: ["ค่าคาดหวังประตูจากคุณภาพโอกาส", "จำนวนลูกเตะมุม", "ระยะวิ่งรวม"], answer: 0 },
    ],
  },
];

// Coach Education แยกเป็นรุ่นอายุ · U12 = แบบฝึกซ้อมมาตรฐาน 12 Training Games (บทนำ + 12 เกม = 13 คลิปในเพลย์ลิสต์)
export const COURSES: Course[] = [
  {
    slug: "coach-education-u12",
    topic: "coach-education",
    level: "U12",
    title: "12 Training Games",
    th: "แบบฝึกซ้อมมาตรฐานฟุตบอลเยาวชน",
    playlist: "PL6L_wduy2TyUsZ-kTv-c1KHMxjQKA8Bu7",
    lessons: [
      { name: "Introduction", th: "ความเป็นมาของแบบฝึกซ้อมฟุตบอลเยาวชน Training Games of Youth Football" },
      { name: "Rondo", th: "เกมลิงชิงบอล" },
      { name: "Positional Game", th: "เกมหาตำแหน่ง" },
      { name: "Direction Ball Possession", th: "เกมการครอบครองบอลแบบมีทิศทาง" },
      { name: "Match 3-Lanes", th: "การแข่งแมตช์แบบ 3 เลน" },
      { name: "Ball Possession with Inside Goals", th: "เกมครอบครองบอลผ่านประตูเล็ก" },
      { name: "Ball Possession in 4 Squares", th: "เกมครอบครองบอลในพื้นที่ 4 กรอบ" },
      { name: "Unmarking Game", th: "เกมสลัดตัวประกบ" },
      { name: "Funino / Match with 4 Goals", th: "แมตช์แข่งขัน 4 ประตู" },
      { name: "Wave 3vs2", th: "เกมแบบทิศทางเดียว 3 ต่อ 2" },
      { name: "All Players in Half-Pitch", th: "เกมทั้งทีมครึ่งสนาม" },
      { name: "Match with Joker Outside", th: "แมตช์แบบมีตัวฟรีอยู่ด้านนอก" },
      { name: "Long Shot Match", th: "แมตช์ฝึกยิงไกล" },
    ],
  },
  { slug: "coach-education-u15", topic: "coach-education", level: "U15", title: "U15", th: "เร็วๆ นี้", lessons: [] },
  { slug: "coach-education-u17", topic: "coach-education", level: "U17", title: "U17", th: "เร็วๆ นี้", lessons: [] },
];

export const FEATURED_COURSE = COURSES[0];
/** แบบทดสอบท้ายหลักสูตร Coach Education ทุกรุ่นใช้ชุดเดียวกับหัวข้อ Coach Education */
export const COURSE_QUIZ = COACH_EDUCATION_QUIZ;

export const areaOf = (key: string) => AREAS.find((a) => a.key === key);
export const topicsIn = (key: AreaKey) => TOPICS.filter((t) => t.area === key);
export const topicBySlug = (slug: string) => TOPICS.find((t) => t.slug === slug);
export const courseBySlug = (slug: string) => COURSES.find((c) => c.slug === slug);
export const coursesOf = (topic: string) => COURSES.filter((c) => c.topic === topic);
export const topicHref = (slug: string) => `/training-centre/topic/${slug}`;
export const areaHref = (area: Area) => `/training-centre#area-${area.anchor}`;
/** ต้องตอบถูกอย่างน้อย 2 ใน 3 ของจำนวนข้อ */
export const passMark = (questions: number) => Math.ceil((questions * 2) / 3);

/** key ใน localStorage ของผู้เรียน */
export const store = {
  passed: (slug: string) => `dkc:passed:${slug}`,
  watched: (slug: string) => `dkc:watched:${slug}`,
  playlist: (slug: string) => `dkc:playlist:${slug}`,
  name: "dkc:name",
};

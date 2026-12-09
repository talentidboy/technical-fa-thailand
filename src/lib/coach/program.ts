// ข้อมูลหลักสูตร AFC Core Program (G → C → B → A → PRO) อ้างอิงจาก fathailand.org
// ไฟล์นี้ไม่แตะฐานข้อมูล ใช้ได้ทั้งฝั่ง server และ client

export type CoreStep = {
  level: string;
  title: string;
  ageGroup: string;
  description: string;
  totalHours: number;
  theoryHours: number;
  practicalHours: number;
  experienceHours: number;
  days: number;
  subjects: string[];
};

export const coreProgramSteps: CoreStep[] = [
  {
    level: "G",
    title: "FA Thailand \"G\" Diploma",
    ageGroup: "นักฟุตบอลพื้นฐาน อายุ 6–12 ปี",
    description:
      "คือเอกสารยืนยันว่าผู้ฝึกสอนมีความรู้และความสามารถในการฝึกสอนนักฟุตบอลพื้นฐาน ตั้งแต่อายุ 6-12 ปี โดยการฝึกซ้อม และการแข่งขัน จะเป็นเกมฟุตบอลขนาดเล็ก ที่เน้นความสนุกเป็นหลัก",
    totalHours: 76,
    theoryHours: 28,
    practicalHours: 28,
    experienceHours: 20,
    days: 7,
    subjects: [
      "ปรัชญาฟุตบอล",
      "กฎข้อบังคับ",
      "การพัฒนาเยาวชน",
      "การสอนกีฬาฟุตบอล",
      "เทคนิค-แทคติก",
      "กิจกรรมฝึกซ้อม",
      "สภาพจิตใจ",
      "การจัดการทีม",
      "ฟิตเนส",
      "การปฐมพยาบาล",
    ],
  },
  {
    level: "C",
    title: "AFC \"C\" Diploma",
    ageGroup: "เยาวชนขั้นแรก อายุ 13–18 ปี",
    description:
      "คือเอกสารยืนยันว่าผู้ฝึกสอนมีความรู้และความสามารถในการฝึกสอนนักฟุตบอลเยาวชนขั้นแรกในช่วงอายุ 13-18 ปี โดยผู้ฝึกสอนในระดับนี้ควรให้ความสำคัญกับการฝึกซ้อม เพื่อให้นักฟุตบอลพัฒนาความเข้าใจที่มีต่อการเล่นฟุตบอล",
    totalHours: 100,
    theoryHours: 40,
    practicalHours: 40,
    experienceHours: 20,
    days: 10,
    subjects: [
      "ปรัชญา",
      "การควบคุมและค่านิยม",
      "กฎข้อบังคับ",
      "การจัดการการแข่งขัน",
      "การพัฒนาเยาวชน",
      "การสอนกีฬาฟุตบอล",
      "เทคนิค-แทคติก",
      "กิจกรรมฝึกซ้อม",
      "สภาพจิตใจ",
      "การจัดการทีม",
      "การจัดการสโมสร",
      "ฟิตเนสและการปฐมพยาบาล",
    ],
  },
  {
    level: "B",
    title: "AFC \"B\" Diploma",
    ageGroup: "เยาวชน 13–18 ปี และนักฟุตบอลสมัครเล่น",
    description:
      "คือเอกสารยืนยันว่าผู้ฝึกสอนมีความรู้และความสามารถในการฝึกสอนนักฟุตบอลเยาวชนขั้นแรกในช่วงอายุ 13-18 ปี และนักฟุตบอลสมัครเล่น การฝึกซ้อมในระดับนี้ต้องมีคุณภาพสูงเพื่อพัฒนาความสามารถของนักเตะอย่างต่อเนื่อง",
    totalHours: 130,
    theoryHours: 65,
    practicalHours: 45,
    experienceHours: 20,
    days: 17,
    subjects: [
      "ปรัชญา",
      "การควบคุมและค่านิยม",
      "กฎข้อบังคับ",
      "การจัดการการแข่งขัน",
      "การพัฒนาเยาวชน",
      "การสอนกีฬาฟุตบอล",
      "เทคนิค-แทคติก",
      "กิจกรรมฝึกซ้อม",
      "สภาพจิตใจ",
      "การจัดการทีม",
      "การจัดการสโมสร",
      "การคัดตัวผู้เล่น ฟิตเนสและสมรรถภาพ",
    ],
  },
  {
    level: "A",
    title: "AFC \"A\" Diploma",
    ageGroup: "อายุ 19 ปีขึ้นไป และนักฟุตบอลสมัครเล่นขั้นสูง",
    description:
      "คือเอกสารยืนยันว่าผู้ฝึกสอนมีความรู้และความสามารถในการฝึกสอนนักฟุตบอลตั้งแต่อายุ 19 ปีขึ้นไป และนักฟุตบอลสมัครเล่นขั้นสูง การฝึกซ้อมในระดับนี้จะเน้นไปยังเรื่องการพัฒนานักเตะ และผลงานของทีมเป็นหลัก",
    totalHours: 204,
    theoryHours: 104,
    practicalHours: 60,
    experienceHours: 40,
    days: 27,
    subjects: [
      "ปรัชญา",
      "การควบคุมและค่านิยม",
      "กฎข้อบังคับ",
      "การจัดการการแข่งขัน",
      "การสอนกีฬาฟุตบอล",
      "เทคนิค-แทคติก",
      "กิจกรรมฝึกซ้อม",
      "สภาพจิตใจ",
      "การจัดการทีม",
      "การจัดการสโมสร",
      "การสื่อสาร",
      "การคัดตัวผู้เล่น ฟิตเนส และการซ้อมแบบแบ่งช่วง",
    ],
  },
  {
    level: "PRO",
    title: "AFC \"PRO\" Diploma",
    ageGroup: "ระดับอาชีพ",
    description:
      "คือเอกสารยืนยันว่าผู้ฝึกสอนมีความรู้และความสามารถในการฝึกสอนนักฟุตบอลอาชีพ ผู้ฝึกสอนในระดับนี้มีหน้าที่ถ่ายทอดปรัชญาฟุตบอลของตัวเองสู่สโมสร และผลักดันศักยภาพ รวมถึงพัฒนาผลงานของทีมให้ดีที่สุด",
    totalHours: 383,
    theoryHours: 158,
    practicalHours: 100,
    experienceHours: 125,
    days: 50,
    subjects: [
      "ปรัชญา",
      "การควบคุมและค่านิยม",
      "กฎข้อบังคับ",
      "การจัดการการแข่งขัน",
      "การสอนกีฬาฟุตบอล",
      "เทคนิค-แทคติก",
      "กิจกรรมฝึกซ้อม",
      "สภาพจิตใจ",
      "การจัดการทีม",
      "การจัดการสโมสร",
      "การสื่อสาร",
      "การคัดตัวผู้เล่น ฟิตเนส และการซ้อมแบบแบ่งช่วง",
    ],
  },
];

// หลักสูตรเฉพาะทาง (สายที่ 2–3) — 3 ระดับ C · B · A อ้างอิงจาก fathailand.org
export type SpecialistProgram = { code: string; title: string; titleTh: string; hex: string; levels: { level: string; title: string }[] };

export const specialistPrograms: SpecialistProgram[] = [
  {
    code: "GK",
    title: "AFC Goalkeeper Coaching",
    titleTh: "ผู้ฝึกสอนผู้รักษาประตู",
    hex: "#047857",
    levels: [
      { level: "C", title: 'FA Thailand Goalkeeper "C" Diploma' },
      { level: "B", title: 'AFC Goalkeeper "B" Diploma' },
      { level: "A", title: 'AFC Goalkeeper "A" Diploma' },
    ],
  },
  {
    code: "FIT",
    title: "AFC Fitness Coaching",
    titleTh: "ผู้ฝึกสอนฟิตเนส",
    hex: "#be123c",
    levels: [
      { level: "C", title: 'FA Thailand Fitness "C" Diploma' },
      { level: "B", title: 'AFC Fitness "B" Diploma' },
      { level: "A", title: 'AFC Fitness "A" Diploma' },
    ],
  },
];

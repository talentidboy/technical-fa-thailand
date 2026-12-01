// ข้อมูลที่หน้าแรกส่งให้การ์ด "อัปเดตล่าสุด" บนฮีโร่
export type OpenSession = { id: number; course: string; name: string; venue: string | null; start: Date | null; daysLeft: number | null };

type G15Side = { name: string; logoUrl: string | null; groupName: string | null };
export type G15Board = {
  mode: "live" | "champion" | "result" | "next" | "none";
  id?: number;
  round?: string;
  date?: Date | null;
  home?: G15Side;
  away?: G15Side;
  homeScore?: number | null;
  awayScore?: number | null;
  homePenalty?: number | null;
  awayPenalty?: number | null;
  champion?: G15Side | null;
};

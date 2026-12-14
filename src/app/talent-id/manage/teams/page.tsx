import { toEventTool } from "@/components/talent-id/Workspace";

// ลิงก์เดิม → แท็บ "teams" ในกล่องอีเวนต์ (?event= หรืออีเวนต์ที่ใกล้ที่สุด)
export default async function Legacy({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return toEventTool("teams", await searchParams);
}

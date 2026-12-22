import { requireArea } from "@/lib/auth";
import { toEventTool } from "@/components/talent-id/Workspace";

// ลิงก์เดิม → แท็บ "applicants" ในกล่องอีเวนต์ (?event= หรืออีเวนต์ที่ใกล้ที่สุด)
export default async function Legacy({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireArea("talent");
  return toEventTool("applicants", await searchParams);
}

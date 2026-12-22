import { requireArea } from "@/lib/auth";
import { adminGender } from "@/lib/talent-id/data";
import { EventForm } from "@/components/talent-id/EventForm";
import { PageHead } from "@/components/talent-id/TidUi";

export default async function NewEventPage() {
  await requireArea("talent");
  return (
    <>
      <PageHead title="สร้างอีเวนต์" desc="Talent ID รอบคัดเลือก · เรียกเข้าแคมป์ · คัดเลือกพิเศษ · อีเวนต์ภายนอก" />
      <div className="max-w-3xl">
        <EventForm gender={await adminGender()} />
      </div>
    </>
  );
}

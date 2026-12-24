import { requireArea } from "@/lib/auth";
import { ResultForm } from "@/components/ui/ResultForm";
import { savePlayer } from "@/app/talent-id/manage/actions";
import { adminGender } from "@/lib/talent-id/data";
import { PlayerFields } from "@/components/talent-id/PlayerForm";
import { PageHead, T } from "@/components/talent-id/TidUi";

// เจ้าหน้าที่เพิ่มนักกีฬาเอง (เช่น เด็กที่ถูกเรียกตัวแต่ยังไม่มีบัญชี) → ได้ Player ID ทันที
export default async function NewPlayerPage() {
  await requireArea("talent");
  return (
    <>
      <PageHead title="เพิ่มนักกีฬา" desc="ระบบออก Player ID ให้อัตโนมัติ (TID-xxxxx)" />
      <ResultForm action={savePlayer} className={`${T.card} max-w-3xl space-y-5 p-5 sm:p-6`}>
        <label className="block">
          <span className={T.label}>รูปนักกีฬา (ใส่ทีหลังได้)</span>
          <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" className={T.input} />
        </label>
        <PlayerFields p={{ gender: await adminGender() }} staff />
        <button className={T.btn}>เพิ่มนักกีฬา</button>
      </ResultForm>
    </>
  );
}

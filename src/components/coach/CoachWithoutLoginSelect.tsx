"use client";

import { useEffect, useState } from "react";
import { SelectField } from "@/components/ui/FormField";
import { coachesWithoutLoginOptions } from "@/app/(admin)/coaches/accounts/actions";

// ช่อง "เลือกผู้ฝึกสอน" หน้าตาเดิม (SelectField) แต่ตัวเลือกหลายพันรายการโหลดหลังหน้าขึ้นแล้ว — HTML ของหน้าไม่ต้องแบกรายชื่อทั้งหมด
export function CoachWithoutLoginSelect({ label, name, required = false }: { label: string; name: string; required?: boolean }) {
  const [options, setOptions] = useState<{ value: string; label: string }[]>([]);
  useEffect(() => {
    let alive = true;
    coachesWithoutLoginOptions()
      .then((o) => alive && setOptions(o))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return <SelectField label={label} name={name} required={required} options={options} />;
}

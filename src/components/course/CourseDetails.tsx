import { ASSIGNMENT_ROLE } from "@/lib/course/instructors";

export type CourseDetailsData = {
  description: string | null;
  schedule: string | null;
  qualifications: string | null;
  documents: string | null;
  totalHours: number | null;
  fee: string | null;
  mapUrl: string | null;
  contactName: string | null;
  contactTel: string | null;
  contactLine: string | null;
  course: { requirement: string | null };
  instructors: { role: string; instructor: { id: number; name: string } }[];
};

// ส่วนที่ต้องดึงมาด้วยเมื่อแสดงรายละเอียดรุ่น
export const detailsInclude = {
  course: true,
  instructors: { where: { status: "ASSIGNED" }, orderBy: [{ role: "desc" as const }, { id: "asc" as const }], include: { instructor: { select: { id: true, name: true } } } },
};

export function hasCourseDetails(s: CourseDetailsData) {
  return Boolean(s.description || s.schedule || s.qualifications || s.course.requirement || s.documents || s.totalHours || s.fee || s.mapUrl || s.contactName || s.contactTel || s.contactLine || s.instructors.length);
}

// รายละเอียดของรุ่นอบรมที่ผู้สมัครเห็น — ช่องที่แอดมินไม่ได้กรอกไม่แสดง
export function CourseDetails({ s }: { s: CourseDetailsData }) {
  const contact = [s.contactName, s.contactTel, s.contactLine ? `LINE ${s.contactLine}` : null].filter(Boolean).join(" · ");
  const rows: [string, React.ReactNode][] = [
    ["เกี่ยวกับหลักสูตร", s.description],
    ["วิทยากร", s.instructors.length ? s.instructors.map((l) => `${l.instructor.name} (${ASSIGNMENT_ROLE[l.role]})`).join("\n") : null],
    ["กำหนดการ", s.schedule],
    ["จำนวนชั่วโมง", s.totalHours ? `${s.totalHours} ชั่วโมง` : null],
    ["คุณสมบัติผู้สมัคร", s.qualifications ?? s.course.requirement],
    ["สิ่งที่ต้องเตรียม", s.documents],
    ["ค่าใช้จ่าย", s.fee],
    [
      "แผนที่",
      s.mapUrl ? (
        <a key="map" href={s.mapUrl} target="_blank" rel="noreferrer" className="font-medium text-adm-blue underline">
          เปิดแผนที่
        </a>
      ) : null,
    ],
    ["ติดต่อสอบถาม", contact || null],
  ];
  const shown = rows.filter(([, v]) => v);
  if (shown.length === 0) return null;
  return (
    <dl className="divide-y divide-adm-line text-[15px]">
      {shown.map(([label, value]) => (
        <div key={label} className="grid gap-1 py-3 sm:grid-cols-[9rem_1fr] sm:gap-4">
          <dt className="text-adm-soft">{label}</dt>
          <dd className="whitespace-pre-line leading-relaxed text-adm-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

import { AREAS, HAS_LEVELS, STAFF_ROLES, accessOf } from "@/lib/auth/permissions";
import { inputCls } from "@/components/admin/ui";

const labelCls = "mb-1.5 block text-sm font-medium text-slate-700";
const option =
  "flex h-9 cursor-pointer items-center rounded-lg px-3 text-sm text-slate-600 has-checked:bg-[#04223a] has-checked:font-medium has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-[#0a4a75]/40";

type User = { email: string; name: string | null; role: string; permissions: string | null };

// ช่องกรอกบัญชีเจ้าหน้าที่ + ส่วนที่เข้าได้ (ส่วนเลือกสิทธิ์แสดงเฉพาะเมื่อเลือก "เจ้าหน้าที่ฝ่ายเทคนิค")
export function UserFields({ user }: { user?: User }) {
  return (
    <div className="group/form space-y-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <label>
          <span className={labelCls}>ชื่อ-นามสกุล</span>
          <input name="name" defaultValue={user?.name ?? ""} maxLength={120} autoComplete="off" className={inputCls} />
        </label>
        <label>
          <span className={labelCls}>อีเมล (ใช้เข้าสู่ระบบ)</span>
          <input name="email" type="email" required defaultValue={user?.email ?? ""} autoComplete="off" className={inputCls} />
        </label>
        {!user && (
          <label>
            <span className={labelCls}>รหัสผ่านเริ่มต้น (อย่างน้อย 8 ตัว)</span>
            <input name="password" type="text" required minLength={8} autoComplete="new-password" className={inputCls} />
          </label>
        )}
      </div>

      <fieldset>
        <legend className={labelCls}>ประเภทบัญชี</legend>
        <div className="grid gap-3 md:grid-cols-3">
          {Object.entries(STAFF_ROLES).map(([key, r]) => (
            <label key={key} className="flex cursor-pointer gap-3 rounded-xl border border-slate-200 p-4 hover:border-slate-400 has-checked:border-[#04223a] has-checked:bg-slate-50">
              <input type="radio" name="role" value={key} required defaultChecked={(user?.role ?? "STAFF") === key} className="mt-1 h-4 w-4 flex-none accent-[#04223a]" />
              <span>
                <span className="block text-sm font-semibold text-slate-900">{r.label}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-slate-600">{r.desc}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="hidden group-has-[[value=STAFF]:checked]/form:block">
        <legend className={labelCls}>ส่วนที่เข้าได้</legend>
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
          {AREAS.map((a) => {
            const now = user?.role === "STAFF" ? accessOf(user, a.key) : "none";
            const levels = HAS_LEVELS.includes(a.key)
              ? [["none", "ไม่ให้เข้า"], ["view", "ดูข้อมูล"], ["manage", "จัดการได้"]]
              : [["none", "ไม่ให้เข้า"], ["manage", "เข้าได้"]];
            return (
              <li key={a.key} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                <span className="min-w-48 flex-1">
                  <span className="block text-sm font-medium text-slate-900">{a.label}</span>
                  <span className="block text-xs text-slate-600">{a.desc}</span>
                </span>
                <span role="radiogroup" aria-label={a.label} className="flex rounded-xl bg-slate-100 p-1">
                  {levels.map(([v, label]) => (
                    <label key={v} className={option}>
                      <input type="radio" name={`area_${a.key}`} value={v} defaultChecked={now === v} className="sr-only" />
                      {label}
                    </label>
                  ))}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">
          ศูนย์อบรมผู้ฝึกสอน: “ดูข้อมูล” เห็นรายชื่อและรายงาน และประเมินวิทยากรได้ · “จัดการได้” อนุมัติ แก้ไข ลบ และออกใบประกาศได้ด้วย · ส่วนอื่น “เข้าได้” คือเพิ่มและแก้ไขข้อมูลในส่วนนั้นได้
        </p>
      </fieldset>
    </div>
  );
}

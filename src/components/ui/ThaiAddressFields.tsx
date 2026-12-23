"use client";

import { useState, useTransition } from "react";
import { fetchDistrictOptions, fetchSubdistrictOptions } from "@/lib/geo/thai-address-actions";
import type { AddressOption, SubdistrictOption } from "@/lib/geo/thai-address";

const selectClass =
  "h-11 w-full rounded-xl border border-[#d3dae4] bg-white px-3.5 text-[15px] text-adm-ink placeholder:text-[#8f9aab] transition-colors hover:border-[#b4bfce] focus:border-adm-blue focus:outline-none focus:ring-3 focus:ring-adm-blue/15 disabled:bg-adm-bg disabled:text-adm-faint";

export function ThaiAddressFields({
  provinces,
  initialProvinceCode = "",
  initialDistrictCode = "",
  initialSubdistrictCode = "",
  initialDistricts = [],
  initialSubdistricts = [],
  legacyResidence,
  mark = false,
}: {
  provinces: AddressOption[];
  initialProvinceCode?: string;
  initialDistrictCode?: string;
  initialSubdistrictCode?: string;
  initialDistricts?: AddressOption[];
  initialSubdistricts?: SubdistrictOption[];
  legacyResidence?: string | null;
  mark?: boolean; // แสดง * ว่าต้องกรอกก่อนสมัครอบรม
}) {
  const [provinceCode, setProvinceCode] = useState(initialProvinceCode);
  const [districtCode, setDistrictCode] = useState(initialDistrictCode);
  const [subdistrictCode, setSubdistrictCode] = useState(initialSubdistrictCode);
  const [districts, setDistricts] = useState(initialDistricts);
  const [subdistricts, setSubdistricts] = useState(initialSubdistricts);
  const [, startTransition] = useTransition();

  function onProvinceChange(code: string) {
    setProvinceCode(code);
    setDistrictCode("");
    setSubdistrictCode("");
    setSubdistricts([]);
    setDistricts([]);
    if (code) {
      startTransition(async () => {
        setDistricts(await fetchDistrictOptions(code));
      });
    }
  }

  function onDistrictChange(code: string) {
    setDistrictCode(code);
    setSubdistrictCode("");
    setSubdistricts([]);
    if (code) {
      startTransition(async () => {
        setSubdistricts(await fetchSubdistrictOptions(code));
      });
    }
  }

  const selectedSubdistrict = subdistricts.find((s) => s.code === subdistrictCode);

  return (
    <>
      <input type="hidden" name="provinceCode" value={provinceCode} />
      <input type="hidden" name="districtCode" value={districtCode} />
      <input type="hidden" name="subdistrictCode" value={subdistrictCode} />

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-adm-ink">จังหวัด{mark && " *"}</span>
        <select
          value={provinceCode}
          onChange={(e) => onProvinceChange(e.target.value)}
          className={selectClass}
        >
          <option value="">เลือกจังหวัด...</option>
          {provinces.map((p) => (
            <option key={p.code} value={p.code}>
              {p.nameTh}
            </option>
          ))}
        </select>
        {!provinceCode && legacyResidence && (
          <span className="text-xs text-slate-400">ข้อมูลเดิม: {legacyResidence} (ยังไม่ได้ระบุในรูปแบบใหม่)</span>
        )}
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-adm-ink">อำเภอ / เขต{mark && " *"}</span>
        <select
          value={districtCode}
          onChange={(e) => onDistrictChange(e.target.value)}
          disabled={!provinceCode}
          className={selectClass}
        >
          <option value="">เลือกอำเภอ...</option>
          {districts.map((d) => (
            <option key={d.code} value={d.code}>
              {d.nameTh}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-adm-ink">ตำบล / แขวง{mark && " *"}</span>
        <select
          value={subdistrictCode}
          onChange={(e) => setSubdistrictCode(e.target.value)}
          disabled={!districtCode}
          className={selectClass}
        >
          <option value="">เลือกตำบล...</option>
          {subdistricts.map((s) => (
            <option key={s.code} value={s.code}>
              {s.nameTh}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-adm-ink">รหัสไปรษณีย์</span>
        <input
          readOnly
          value={selectedSubdistrict?.postalCode ?? ""}
          placeholder="เลือกตำบลก่อน"
          className="h-11 w-full rounded-xl border border-adm-line bg-adm-bg px-3.5 text-[15px] text-adm-soft placeholder:text-adm-faint"
        />
      </label>
    </>
  );
}

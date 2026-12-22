// fetch ที่มีเวลาหมด — ใช้กับบริการภายนอก (เช่น Supabase Storage) ไม่ให้คำขอค้างจนหน้า/ฟังก์ชันรอไปเรื่อย ๆ
// ถ้าผู้เรียกส่ง signal มาเอง ใช้ทั้งสองอย่าง (อันไหนยกเลิกก่อนก็หยุด)
export function timedFetch(ms: number): typeof fetch {
  return (input, init) => {
    const timeout = AbortSignal.timeout(ms);
    return fetch(input, { ...init, signal: init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout });
  };
}

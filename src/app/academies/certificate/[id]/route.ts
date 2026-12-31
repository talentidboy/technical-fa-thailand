import { can } from "@/lib/auth/permissions";
import { prisma } from "@/lib/prisma";
import { getAcademyUser, getCurrentUser } from "@/lib/auth";
import { parseId } from "@/lib/route-id";
import { certificateReady } from "@/lib/academy/certificate";
import { academyCertificatePdf } from "@/lib/academy/certificate-pdf";

// ใบประกาศ Academy Licensing (PDF) — เฉพาะแอดมิน/เจ้าหน้าที่ และผู้ดูแลอคาเดมีเจ้าของใบอนุญาต (คนอื่นได้ 404)
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const notFound = () => new Response("Not found", { status: 404 });
  const id = parseId((await params).id);
  if (!id) return notFound();

  const staff = await getCurrentUser();
  const isStaff = can(staff, "academy");
  const au = isStaff ? null : await getAcademyUser();
  if (!isStaff && au?.member.status !== "APPROVED") return notFound();

  const licence = await prisma.academyLicence.findUnique({ where: { id }, include: { academy: { select: { nameEn: true } } } });
  if (!licence || (au && au.member.academyId !== licence.academyId) || !certificateReady(licence)) return notFound();

  const pdf = await academyCertificatePdf({ name: licence.academy.nameEn, level: licence.level, licenceNo: licence.licenceNo, approvedAt: licence.approvedAt, expiresAt: licence.expiresAt });
  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="academy-certificate-${licence.level.toLowerCase()}-${licence.id}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}

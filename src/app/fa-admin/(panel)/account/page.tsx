import { requireFaUser } from "@/lib/auth";
import { PageHeader, Panel } from "@/components/admin/ui";
import { ChangePasswordForm } from "@/components/ui/ChangePasswordForm";
import { changeFaPassword } from "../../actions";

export const metadata = { title: "เปลี่ยนรหัสผ่าน" };

export default async function FaAccountPage() {
  const user = await requireFaUser();
  return (
    <>
      <PageHeader title="เปลี่ยนรหัสผ่าน" description={user.email} />
      <Panel className="max-w-2xl">
        <ChangePasswordForm action={changeFaPassword} />
      </Panel>
    </>
  );
}

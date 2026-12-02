-- บัญชีโค้ช / อคาเดมี / เจ้าหน้าที่ แยกกันคนละส่วน → อีเมลเดียวกันใช้ได้กับบัญชีต่างประเภท (unique = อีเมล + role)
DROP INDEX "public"."system_users_email_key";

CREATE UNIQUE INDEX "system_users_email_role_key" ON "public"."system_users"("email", "role");

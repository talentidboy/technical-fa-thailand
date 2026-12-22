-- ดัชนี (index) ให้คอลัมน์ที่ใช้ค้น/กรอง/เชื่อมตารางบ่อย — เพิ่มอย่างเดียว ไม่แก้/ลบข้อมูล
-- ตารางใหญ่สุด ~10,000 แถว สร้างเสร็จในไม่กี่วินาที (ล็อกการเขียนตารางนั้นสั้น ๆ ระหว่างสร้าง)

CREATE INDEX "license_records_coach_id_idx" ON "license_records"("coach_id");
CREATE INDEX "license_records_instructor_id_idx" ON "license_records"("instructor_id");
CREATE INDEX "license_records_expire_date_idx" ON "license_records"("expire_date");
CREATE INDEX "instructor_evaluations_application_id_idx" ON "instructor_evaluations"("application_id");
CREATE INDEX "employments_coach_id_idx" ON "employments"("coach_id");
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");
CREATE INDEX "profile_edit_requests_coach_id_idx" ON "profile_edit_requests"("coach_id");
CREATE INDEX "profile_edit_requests_status_idx" ON "profile_edit_requests"("status");
CREATE INDEX "course_sessions_course_id_idx" ON "course_sessions"("course_id");
CREATE INDEX "applications_course_session_id_idx" ON "applications"("course_session_id");
CREATE INDEX "applications_status_idx" ON "applications"("status");
CREATE INDEX "g15_players_team_id_idx" ON "g15_players"("team_id");
CREATE INDEX "g15_officials_team_id_idx" ON "g15_officials"("team_id");
CREATE INDEX "g15_matches_home_team_id_idx" ON "g15_matches"("home_team_id");
CREATE INDEX "g15_matches_away_team_id_idx" ON "g15_matches"("away_team_id");
CREATE INDEX "g15_lineups_team_id_idx" ON "g15_lineups"("team_id");
CREATE INDEX "g15_lineups_player_id_idx" ON "g15_lineups"("player_id");
CREATE INDEX "g15_goals_match_id_idx" ON "g15_goals"("match_id");
CREATE INDEX "g15_goals_team_id_idx" ON "g15_goals"("team_id");
CREATE INDEX "g15_goals_player_id_idx" ON "g15_goals"("player_id");
CREATE INDEX "g15_substitutions_match_id_idx" ON "g15_substitutions"("match_id");
CREATE INDEX "g15_substitutions_team_id_idx" ON "g15_substitutions"("team_id");
CREATE INDEX "g15_cards_match_id_idx" ON "g15_cards"("match_id");
CREATE INDEX "g15_cards_team_id_idx" ON "g15_cards"("team_id");
CREATE INDEX "academy_staff_coach_id_idx" ON "academy_staff"("coach_id");
CREATE INDEX "talent_evaluations_scout_id_idx" ON "talent_evaluations"("scout_id");
CREATE INDEX "talent_event_scouts_scout_id_idx" ON "talent_event_scouts"("scout_id");

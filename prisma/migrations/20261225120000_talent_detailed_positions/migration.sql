-- ตำแหน่งนักกีฬา Talent ID: จากแบบกว้าง (DF/MF/FW) เป็น 11 ตำแหน่งตามไฟล์ Airtable
-- ใช้ค่าจากระเบียนต้นฉบับปีล่าสุดของแต่ละคน · ตำแหน่งรองมีได้หลายตำแหน่ง (คั่นด้วย ,) · คนที่ไม่มีต้นฉบับไม่ถูกแตะ
with names (label, code, ord) as (
  values
    ('ผู้รักษาประตู / Goalkeeper', 'GK', 1),
    ('แบ็คขวา / Right Back', 'RB', 2),
    ('แบ็คซ้าย / Left Back', 'LB', 3),
    ('เซ็นเตอร์ขวา / Right Centerback', 'RCB', 4),
    ('เซ็นเตอร์ซ้าย / Left Centerback', 'LCB', 5),
    ('กองกลางตัวรับ / Defensive Midfielder', 'CDM', 6),
    ('กองกลาง / Central Midfielder', 'CM', 7),
    ('กองกลางตัวรุก / Attacking Midfielder', 'CAM', 8),
    ('ปีกซ้าย / Left Winger', 'LW', 9),
    ('ปีกขวา / Right Winger', 'RW', 10),
    ('หน้าเป้า / Striker', 'ST', 11)
),
recs as (
  select p.id, r.value -> 'fields' as f, coalesce(substring(r.value ->> 'table' from '\d{4}'), '0') as yr, r.ordinality as n
  from "talent_players" p
  cross join lateral jsonb_array_elements(case when jsonb_typeof(p.extra -> 'records') = 'array' then p.extra -> 'records' else '[]'::jsonb end) with ordinality r
),
first_pos as (
  select distinct on (recs.id) recs.id, names.code
  from recs join names on names.label = btrim(recs.f ->> '1st Position / ตำแหน่งถนัด')
  order by recs.id, recs.yr desc, recs.n
),
second_src as (
  select distinct on (id) id, f -> '2nd Position / ตำแหน่งรอง' as list
  from recs
  where jsonb_typeof(f -> '2nd Position / ตำแหน่งรอง') = 'array'
  order by id, yr desc, n
),
second_pos as (
  select s.id, string_agg(distinct names.code, ',') as codes
  from second_src s
  join first_pos fp on fp.id = s.id
  cross join lateral jsonb_array_elements_text(s.list) v
  join names on names.label = btrim(v)
  where names.code <> fp.code
  group by s.id
)
update "talent_players" p
set "position" = fp.code, "position_2" = sp.codes
from first_pos fp
left join second_pos sp on sp.id = fp.id
where p.id = fp.id;

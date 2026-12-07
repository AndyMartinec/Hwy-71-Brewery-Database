-- One-time data cleanup, December 2026.
--
-- Run in the Supabase SQL editor in two passes:
--   PART A only reads. Run it, and check the rows it lists.
--   PART B changes data. Fill in the two dates and the temperature, then
--   run it. It runs as one transaction, so an error changes nothing.
--
-- Nothing is deleted. Every row that changes gets a note saying so.

-- ═════════════════════════════ PART A: preview ═════════════════════════════

-- A1. Keg counts entered with the "Adjust" button. The movement form had no
--     "opening" option, so the first keg count went in as adjustments. The
--     tax report then counts those kegs as produced inside the period, so
--     "beer sold" comes out negative. Rows with no batch and a positive
--     quantity are the candidates; check the dates. Any real adjustment
--     made after the count should be left alone, and the cutoff in B1 does that.
select id, created_at, beer_name, package_type, qty_change, note
from finished_goods_transactions
where reason = 'adjustment' and batch_id is null and qty_change > 0
order by created_at, beer_name;

-- A2. Fermentation readings outside the sanity range the app now enforces
--     (25–100 °F, −2–32 °P). The scanner read Tank 6 at 350 °F.
select r.id, r.taken_at, b.batch_number, b.recipe_name, r.temp_f, r.plato, r.gravity, r.note
from fermentation_readings r
join batches b on b.id = r.batch_id
where r.temp_f > 100 or r.temp_f < 25 or r.plato > 32 or r.plato < -2
order by r.taken_at;

-- A3. Ingredients with no price. Recipes that use these cost $0 for that
--     line, which is why the Porter shows about $0.15/gal. Enter prices on
--     each ingredient's Edit screen, or by receiving an invoice.
select name, category, unit, supplier
from ingredients
where coalesce(cost_per_unit, 0) = 0
order by category, name;

-- ═════════════════════════════ PART B: fix ═════════════════════════════════
-- Fill in the three values below, then delete the "/*" line and the "*/"
-- line around this part, and run it.

/*
begin;

-- B1. Turn the opening keg count into "opening" rows dated to the count.
--     count_date: the day the kegs were counted.
--     entered_by: the end of the day the count was typed in. Adjustments
--                 after this are treated as real and left alone.
with params as (
  select timestamptz '2026-09-01 08:00 America/Chicago' as count_date,   -- ← FILL IN
         timestamptz '2026-09-30 23:59 America/Chicago' as entered_by    -- ← FILL IN
)
update finished_goods_transactions t
set reason     = 'opening',
    created_at = p.count_date,
    note       = trim(coalesce(t.note, '') || ' [opening count; was an adjustment entered '
                      || to_char(t.created_at at time zone 'America/Chicago', 'YYYY-MM-DD') || ']')
from params p
where t.reason = 'adjustment'
  and t.batch_id is null
  and t.qty_change > 0
  and t.created_at <= p.entered_by;

-- B2. Fix the Tank 6 reading. Sets every reading at exactly 350 °F to the
--     value below (35.0 if the decimal point was dropped).
update fermentation_readings
set temp_f = 35.0,                                                       -- ← CONFIRM
    note   = trim(coalesce(note, '') || ' [temp corrected from 350 °F]')
where temp_f = 350;

-- Check: A1 and A2 above should now come back empty, or show only rows
-- you meant to keep.
commit;
*/


-- V12: Rotating fictional pharmacy duty schedules.
--
-- All pharmacies and duty schedules are DEMO data.
-- Keep earlier migrations and existing records unchanged.
--
-- Generates 365 days from the migration date.
-- Each district receives up to two on-duty pharmacies
-- per day, depending on how many demo pharmacies exist.
-- Duty changes at midnight in Europe/Istanbul.

WITH demo_pharmacies AS (
    SELECT
        p.id AS pharmacy_id,
        p.district,
        (ROW_NUMBER() OVER (
            PARTITION BY p.district
            ORDER BY p.name, p.id
        ) - 1)::integer AS position_index,
        (COUNT(*) OVER (
            PARTITION BY p.district
        ))::integer AS district_size
    FROM pharmacies p
    WHERE p.active = TRUE
      AND p.city = 'İstanbul'
      AND p.name LIKE 'MediFind Demo Eczane %'
),
days AS (
    SELECT
        g.day_index,
        (CURRENT_DATE + g.day_index)::date AS duty_date
    FROM generate_series(0, 364) AS g(day_index)
),
slots AS (
    SELECT 0 AS slot_index
    UNION ALL
    SELECT 1 AS slot_index
),
selected_duties AS (
    SELECT
        p.pharmacy_id,
        (
            d.duty_date::timestamp
            AT TIME ZONE 'Europe/Istanbul'
        ) AS duty_start,
        (
            (d.duty_date + 1)::timestamp
            AT TIME ZONE 'Europe/Istanbul'
        ) AS duty_end
    FROM demo_pharmacies p
    CROSS JOIN days d
    CROSS JOIN slots s
    WHERE s.slot_index < p.district_size
      AND p.position_index =
          (
              (d.day_index * 2 + s.slot_index)
              % p.district_size
          )
)
INSERT INTO pharmacy_duties (
    pharmacy_id,
    duty_start,
    duty_end
)
SELECT
    selected.pharmacy_id,
    selected.duty_start,
    selected.duty_end
FROM selected_duties selected
WHERE NOT EXISTS (
    SELECT 1
    FROM pharmacy_duties existing
    WHERE existing.pharmacy_id =
          selected.pharmacy_id
      AND existing.duty_start <
          selected.duty_end
      AND existing.duty_end >
          selected.duty_start
);

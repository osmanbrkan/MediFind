
-- V4: Seed demo pharmacies and duty schedules
-- All pharmacy names and addresses are fictional.
-- Demo accounts cannot log in until securely activated.

-- 1. Create 20 pharmacy owner accounts
INSERT INTO users (
    full_name,
    email,
    password_hash,
    role
)
SELECT
    'Demo Pharmacy Owner ' || LPAD(i::text, 2, '0'),
    'demo.pharmacy' || LPAD(i::text, 2, '0')
        || '@medifind.example',
    '!disabled-' || md5(random()::text),
    'PHARMACY'
FROM generate_series(1, 20) AS g(i)
WHERE NOT EXISTS (
    SELECT 1
    FROM users u
    WHERE u.email =
        'demo.pharmacy' || LPAD(i::text, 2, '0')
        || '@medifind.example'
);

-- 2. Create fictional pharmacy locations
WITH demo AS (
    SELECT
        i,
        CASE (i % 5)
            WHEN 1 THEN 'Kadıköy'
            WHEN 2 THEN 'Beşiktaş'
            WHEN 3 THEN 'Şişli'
            WHEN 4 THEN 'Üsküdar'
            ELSE 'Bakırköy'
        END AS district,
        CASE (i % 5)
            WHEN 1 THEN 40.990
            WHEN 2 THEN 41.044
            WHEN 3 THEN 41.061
            WHEN 4 THEN 41.026
            ELSE 40.976
        END + (i / 5) * 0.0005 AS latitude,
        CASE (i % 5)
            WHEN 1 THEN 29.027
            WHEN 2 THEN 29.005
            WHEN 3 THEN 28.988
            WHEN 4 THEN 29.016
            ELSE 28.871
        END + (i / 5) * 0.0005 AS longitude
    FROM generate_series(1, 20) AS g(i)
)
INSERT INTO pharmacies (
    owner_id,
    name,
    address,
    city,
    district,
    latitude,
    longitude,
    active
)
SELECT
    u.id,
    'MediFind Demo Eczane ' || LPAD(d.i::text, 2, '0'),
    'Kurgusal Test Sokak No: ' || d.i,
    'İstanbul',
    d.district,
    d.latitude,
    d.longitude,
    TRUE
FROM demo d
JOIN users u
    ON u.email =
        'demo.pharmacy' || LPAD(d.i::text, 2, '0')
        || '@medifind.example'
WHERE NOT EXISTS (
    SELECT 1
    FROM pharmacies p
    WHERE p.owner_id = u.id
);

-- 3. Create demo duty records
-- The first five pharmacies are initially on duty.
INSERT INTO pharmacy_duties (
    pharmacy_id,
    duty_start,
    duty_end
)
SELECT
    p.id,
    CASE
        WHEN g.i <= 5
            THEN CURRENT_TIMESTAMP - INTERVAL '1 hour'
        ELSE CURRENT_TIMESTAMP + INTERVAL '1 day'
    END,
    CASE
        WHEN g.i <= 5
            THEN CURRENT_TIMESTAMP + INTERVAL '8 hours'
        ELSE CURRENT_TIMESTAMP + INTERVAL '1 day 8 hours'
    END
FROM generate_series(1, 20) AS g(i)
JOIN users u
    ON u.email =
        'demo.pharmacy' || LPAD(g.i::text, 2, '0')
        || '@medifind.example'
JOIN pharmacies p
    ON p.owner_id = u.id
WHERE NOT EXISTS (
    SELECT 1
    FROM pharmacy_duties pd
    WHERE pd.pharmacy_id = p.id
);

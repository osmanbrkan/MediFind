
-- ============================================
-- MediFind Database - Initial Schema
-- Migration: V1
-- PostgreSQL 17
-- ============================================

-- 1. USERS
-- Stores user and pharmacy accounts

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_user_role
        CHECK (role IN ('USER', 'PHARMACY'))
);

CREATE UNIQUE INDEX idx_users_email
    ON users (LOWER(email));


-- 2. PHARMACIES
-- Stores pharmacy information and location

CREATE TABLE pharmacies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL UNIQUE,
    name VARCHAR(200) NOT NULL,
    address TEXT NOT NULL,
    city VARCHAR(100) NOT NULL,
    district VARCHAR(100) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    phone VARCHAR(30),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_pharmacy_owner
        FOREIGN KEY (owner_id)
        REFERENCES users(id),

    CONSTRAINT chk_pharmacy_latitude
        CHECK (latitude BETWEEN -90 AND 90),

    CONSTRAINT chk_pharmacy_longitude
        CHECK (longitude BETWEEN -180 AND 180)
);

CREATE INDEX idx_pharmacies_city_district
    ON pharmacies(city, district);


-- 3. MEDICINES
-- Stores medicine catalog information

CREATE TABLE medicines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(200) NOT NULL,
    active_ingredient VARCHAR(200),
    manufacturer VARCHAR(200),
    dosage_form VARCHAR(100),
    strength VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_medicines_name
    ON medicines (LOWER(name));


-- 4. PHARMACY DUTIES
-- Stores pharmacy duty schedules

CREATE TABLE pharmacy_duties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pharmacy_id UUID NOT NULL,
    duty_start TIMESTAMPTZ NOT NULL,
    duty_end TIMESTAMPTZ NOT NULL,

    CONSTRAINT fk_duty_pharmacy
        FOREIGN KEY (pharmacy_id)
        REFERENCES pharmacies(id)
        ON DELETE CASCADE,

    CONSTRAINT chk_duty_period
        CHECK (duty_end > duty_start)
);

CREATE INDEX idx_pharmacy_duties_period
    ON pharmacy_duties(duty_start, duty_end);

CREATE INDEX idx_pharmacy_duties_pharmacy
    ON pharmacy_duties(pharmacy_id);


CREATE TABLE medication_plans (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    medicine_id UUID NOT NULL,
    dose_label VARCHAR(100) NOT NULL,
    units_per_dose INTEGER NOT NULL,
    schedule_times VARCHAR(255) NOT NULL,
    stock_quantity INTEGER NOT NULL,
    low_stock_threshold INTEGER NOT NULL DEFAULT 3,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_medication_plan_user
        FOREIGN KEY (user_id)
        REFERENCES users(id),

    CONSTRAINT fk_medication_plan_medicine
        FOREIGN KEY (medicine_id)
        REFERENCES medicines(id),

    CONSTRAINT chk_medication_plan_units
        CHECK (units_per_dose > 0),

    CONSTRAINT chk_medication_plan_stock
        CHECK (stock_quantity >= 0),

    CONSTRAINT chk_medication_plan_threshold
        CHECK (low_stock_threshold >= 0)
);

CREATE INDEX idx_medication_plans_user
    ON medication_plans(user_id);

CREATE TABLE medication_intakes (
    id UUID PRIMARY KEY,
    plan_id UUID NOT NULL,
    scheduled_date DATE NOT NULL,
    scheduled_time TIME NOT NULL,
    units_consumed INTEGER NOT NULL,
    taken_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_medication_intake_plan
        FOREIGN KEY (plan_id)
        REFERENCES medication_plans(id),

    CONSTRAINT chk_medication_intake_units
        CHECK (units_consumed > 0),

    CONSTRAINT uq_medication_intake_slot
        UNIQUE (
            plan_id,
            scheduled_date,
            scheduled_time
        )
);

CREATE INDEX idx_medication_intakes_plan
    ON medication_intakes(plan_id, taken_at DESC);

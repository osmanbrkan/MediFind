
-- V6: Medicine requests and pharmacy responses

-- 1. User medicine requests
CREATE TABLE medicine_requests (

    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL,
    medicine_id UUID NOT NULL,

    quantity INTEGER NOT NULL,
    city VARCHAR(100) NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'OPEN',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_request_user
        FOREIGN KEY (user_id)
        REFERENCES users(id),

    CONSTRAINT fk_request_medicine
        FOREIGN KEY (medicine_id)
        REFERENCES medicines(id),

    CONSTRAINT chk_request_quantity
        CHECK (quantity > 0),

    CONSTRAINT chk_request_city
        CHECK (LENGTH(TRIM(city)) > 0),

    CONSTRAINT chk_request_status
        CHECK (status IN (
            'OPEN',
            'CLOSED',
            'CANCELLED'
        ))
);

-- 2. Pharmacy responses to medicine requests
CREATE TABLE pharmacy_request_responses (

    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    request_id UUID NOT NULL,
    pharmacy_id UUID NOT NULL,

    response_status VARCHAR(20) NOT NULL,

    responded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_response_request
        FOREIGN KEY (request_id)
        REFERENCES medicine_requests(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_response_pharmacy
        FOREIGN KEY (pharmacy_id)
        REFERENCES pharmacies(id),

    CONSTRAINT uq_pharmacy_request
        UNIQUE (request_id, pharmacy_id),

    CONSTRAINT chk_response_status
        CHECK (response_status IN (
            'AVAILABLE',
            'UNAVAILABLE'
        ))
);

-- 3. Indexes
CREATE INDEX idx_medicine_requests_user
    ON medicine_requests(user_id);

CREATE INDEX idx_medicine_requests_status_city
    ON medicine_requests(status, city);

CREATE INDEX idx_medicine_requests_medicine
    ON medicine_requests(medicine_id);

CREATE INDEX idx_pharmacy_responses_request
    ON pharmacy_request_responses(request_id);

CREATE INDEX idx_pharmacy_responses_pharmacy
    ON pharmacy_request_responses(pharmacy_id);

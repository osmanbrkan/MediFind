
-- V8: Medicine reservation system

CREATE TABLE reservations (

    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    request_id UUID NOT NULL,
    pharmacy_response_id UUID NOT NULL,
    user_id UUID NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',

    reserved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,

    CONSTRAINT fk_reservation_request
        FOREIGN KEY (request_id)
        REFERENCES medicine_requests(id),

    CONSTRAINT fk_reservation_response
        FOREIGN KEY (pharmacy_response_id)
        REFERENCES pharmacy_request_responses(id),

    CONSTRAINT fk_reservation_user
        FOREIGN KEY (user_id)
        REFERENCES users(id),

    CONSTRAINT uq_reservation_request
        UNIQUE (request_id),

    CONSTRAINT chk_reservation_status
        CHECK (status IN (
            'ACTIVE',
            'CANCELLED',
            'EXPIRED',
            'COLLECTED'
        )),

    CONSTRAINT chk_reservation_expiry
        CHECK (expires_at > reserved_at)
);

CREATE INDEX idx_reservations_user
    ON reservations(user_id);

CREATE INDEX idx_reservations_status_expiry
    ON reservations(status, expires_at);

CREATE INDEX idx_reservations_pharmacy_response
    ON reservations(pharmacy_response_id);

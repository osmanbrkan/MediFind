
-- V10: Pharmacy fulfillment confirmation
-- Keep existing reservation records and statuses.

ALTER TABLE reservations
    ADD COLUMN fulfilled_at TIMESTAMPTZ;

ALTER TABLE reservations
    DROP CONSTRAINT chk_reservation_status;

ALTER TABLE reservations
    ADD CONSTRAINT chk_reservation_status
    CHECK (
        status IN (
            'ACTIVE',
            'CANCELLED',
            'EXPIRED',
            'COLLECTED',
            'FULFILLED'
        )
    );

CREATE INDEX idx_reservations_fulfilled_at
    ON reservations(fulfilled_at)
    WHERE fulfilled_at IS NOT NULL;

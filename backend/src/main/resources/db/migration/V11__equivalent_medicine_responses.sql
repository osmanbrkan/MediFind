
-- V11: Support pharmacy-suggested alternative medicines.
-- Existing pharmacy responses are preserved.

ALTER TABLE pharmacy_request_responses
    ADD COLUMN alternative_medicine_id UUID;

ALTER TABLE pharmacy_request_responses
    ADD CONSTRAINT fk_response_alternative_medicine
    FOREIGN KEY (alternative_medicine_id)
    REFERENCES medicines(id);

ALTER TABLE pharmacy_request_responses
    DROP CONSTRAINT chk_response_status;

ALTER TABLE pharmacy_request_responses
    ADD CONSTRAINT chk_response_status
    CHECK (
        response_status IN (
            'AVAILABLE',
            'UNAVAILABLE',
            'EQUIVALENT'
        )
    );

-- An alternative medicine must be provided only for
-- an EQUIVALENT response.
ALTER TABLE pharmacy_request_responses
    ADD CONSTRAINT chk_equivalent_medicine_required
    CHECK (
        (
            response_status = 'EQUIVALENT'
            AND alternative_medicine_id IS NOT NULL
        )
        OR
        (
            response_status <> 'EQUIVALENT'
            AND alternative_medicine_id IS NULL
        )
    );

CREATE INDEX idx_response_alternative_medicine
    ON pharmacy_request_responses(alternative_medicine_id)
    WHERE alternative_medicine_id IS NOT NULL;

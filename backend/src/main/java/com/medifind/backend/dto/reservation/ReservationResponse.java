
package com.medifind.backend.dto.reservation;

import com.medifind.backend.entity.ReservationStatus;

import java.time.OffsetDateTime;
import java.util.UUID;

public record ReservationResponse(
    UUID id,
    UUID requestId,
    UUID pharmacyId,
    String pharmacyName,
    UUID medicineId,
    String medicineName,
    ReservationStatus status,
    OffsetDateTime reservedAt,
    OffsetDateTime expiresAt,
    OffsetDateTime fulfilledAt
) {}


package com.medifind.backend.dto.request;

import com.medifind.backend.entity.MedicineRequestStatus;

import java.time.OffsetDateTime;
import java.util.UUID;

public record PharmacyMedicineRequestResponse(
    UUID requestId,
    UUID medicineId,
    Integer quantity,
    String city,
    MedicineRequestStatus status,
    OffsetDateTime createdAt
) {}

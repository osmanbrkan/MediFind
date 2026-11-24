
package com.medifind.backend.dto.request;

import com.medifind.backend.entity.MedicineRequestStatus;

import java.time.OffsetDateTime;
import java.util.UUID;

public record MedicineRequestResponse(

    UUID id,
    UUID medicineId,
    Integer quantity,
    String city,
    MedicineRequestStatus status,
    OffsetDateTime createdAt

) {}


package com.medifind.backend.dto.request;

import com.medifind.backend.entity.PharmacyResponseStatus;

import java.time.OffsetDateTime;
import java.util.UUID;

public record PharmacyAnswerResponse(
    UUID pharmacyResponseId,
    UUID pharmacyId,
    String pharmacyName,
    String address,
    String city,
    String district,
    String phone,
    Double latitude,
    Double longitude,
    PharmacyResponseStatus responseStatus,
    OffsetDateTime respondedAt,
    UUID alternativeMedicineId,
    String alternativeMedicineName
) {}

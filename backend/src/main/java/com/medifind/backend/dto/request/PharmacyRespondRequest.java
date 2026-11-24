
package com.medifind.backend.dto.request;

import com.medifind.backend.entity.PharmacyResponseStatus;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record PharmacyRespondRequest(

    @NotNull(message = "Response status is required")
    PharmacyResponseStatus responseStatus,

    UUID alternativeMedicineId

) {}

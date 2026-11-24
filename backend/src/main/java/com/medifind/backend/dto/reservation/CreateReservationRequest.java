
package com.medifind.backend.dto.reservation;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record CreateReservationRequest(

    @NotNull(message = "Request ID is required")
    UUID requestId,

    @NotNull(message = "Pharmacy response ID is required")
    UUID pharmacyResponseId

) {}


package com.medifind.backend.dto.medication;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.UUID;

public record MedicationIntakeResponse(

    UUID id,
    UUID planId,
    LocalDate scheduledDate,
    LocalTime scheduledTime,
    int unitsConsumed,
    OffsetDateTime takenAt

) {}

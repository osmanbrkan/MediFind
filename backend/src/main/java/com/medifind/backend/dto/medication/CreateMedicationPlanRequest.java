
package com.medifind.backend.dto.medication;

import jakarta.validation.constraints.*;

import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

public record CreateMedicationPlanRequest(

    @NotNull
    UUID medicineId,

    @NotBlank
    @Size(max = 100)
    String doseLabel,

    @NotNull
    @Min(1)
    Integer unitsPerDose,

    @NotEmpty
    @Size(max = 6)
    List<@NotNull LocalTime> times,

    @NotNull
    @Min(0)
    Integer stockQuantity,

    @NotNull
    @Min(0)
    Integer lowStockThreshold

) {}

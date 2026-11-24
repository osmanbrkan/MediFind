
package com.medifind.backend.dto.medication;

import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

public record MedicationPlanResponse(

    UUID id,
    UUID medicineId,
    String medicineName,
    String doseLabel,
    int unitsPerDose,
    List<LocalTime> times,
    int stockQuantity,
    int lowStockThreshold,
    boolean lowStock,
    List<LocalTime> takenTodayTimes

) {}

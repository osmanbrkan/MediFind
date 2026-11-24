
package com.medifind.backend.repository;

import com.medifind.backend.entity.MedicationIntake;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

public interface MedicationIntakeRepository
        extends JpaRepository<MedicationIntake, UUID> {

    List<MedicationIntake>
        findByPlan_IdAndScheduledDateOrderByScheduledTimeAsc(
            UUID planId,
            LocalDate scheduledDate
        );

    List<MedicationIntake>
        findByPlan_IdOrderByTakenAtDesc(
            UUID planId
        );

    boolean existsByPlan_IdAndScheduledDateAndScheduledTime(
        UUID planId,
        LocalDate scheduledDate,
        LocalTime scheduledTime
    );
}

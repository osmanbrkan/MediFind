
package com.medifind.backend.repository;

import com.medifind.backend.entity.MedicationPlan;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MedicationPlanRepository
        extends JpaRepository<MedicationPlan, UUID> {

    List<MedicationPlan>
        findByUser_IdAndActiveTrueOrderByCreatedAtDesc(
            UUID userId
        );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT p
        FROM MedicationPlan p
        WHERE p.id = :id
        """)
    Optional<MedicationPlan> findByIdForUpdate(
        @Param("id") UUID id
    );
}

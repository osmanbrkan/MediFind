
package com.medifind.backend.repository;

import com.medifind.backend.entity.MedicineRequest;
import com.medifind.backend.entity.MedicineRequestStatus;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MedicineRequestRepository
        extends JpaRepository<MedicineRequest, UUID> {

    List<MedicineRequest> findByUser_IdOrderByCreatedAtDesc(
            UUID userId
    );

    List<MedicineRequest>
    findByStatusAndCityIgnoreCaseOrderByCreatedAtDesc(
            MedicineRequestStatus status,
            String city
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT r
        FROM MedicineRequest r
        WHERE r.id = :id
        """)
    Optional<MedicineRequest> findByIdForUpdate(
            @Param("id") UUID id
    );
}

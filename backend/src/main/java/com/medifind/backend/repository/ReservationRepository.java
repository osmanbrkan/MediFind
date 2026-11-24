
package com.medifind.backend.repository;

import com.medifind.backend.entity.Reservation;
import com.medifind.backend.entity.ReservationStatus;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ReservationRepository
        extends JpaRepository<Reservation, UUID> {

    Optional<Reservation> findByRequest_Id(UUID requestId);

    List<Reservation> findByUser_IdOrderByReservedAtDesc(
            UUID userId
    );

    List<Reservation>
    findByPharmacyResponse_Pharmacy_IdOrderByReservedAtDesc(
            UUID pharmacyId
    );

    @Modifying
    @Query("""
        UPDATE Reservation r
        SET r.status = :expiredStatus
        WHERE r.status = :activeStatus
          AND r.expiresAt <= :now
        """)
    int expireReservations(
            @Param("activeStatus") ReservationStatus activeStatus,
            @Param("expiredStatus") ReservationStatus expiredStatus,
            @Param("now") OffsetDateTime now
    );
}

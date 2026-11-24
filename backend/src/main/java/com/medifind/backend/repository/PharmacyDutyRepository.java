
package com.medifind.backend.repository;

import com.medifind.backend.entity.PharmacyDuty;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public interface PharmacyDutyRepository
        extends JpaRepository<PharmacyDuty, UUID> {

    @Query("""
        SELECT d FROM PharmacyDuty d
        WHERE d.dutyStart <= :time
          AND d.dutyEnd > :time
          AND d.pharmacy.active = true
        """)
    List<PharmacyDuty> findActiveDuties(
            @Param("time") OffsetDateTime time);
}

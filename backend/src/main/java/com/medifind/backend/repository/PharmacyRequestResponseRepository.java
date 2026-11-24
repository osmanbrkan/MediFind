
package com.medifind.backend.repository;

import com.medifind.backend.entity.PharmacyRequestResponse;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PharmacyRequestResponseRepository
        extends JpaRepository<PharmacyRequestResponse, UUID> {

    List<PharmacyRequestResponse>
    findByRequest_IdOrderByRespondedAtDesc(
            UUID requestId
    );

    Optional<PharmacyRequestResponse>
    findByRequest_IdAndPharmacy_Id(
            UUID requestId,
            UUID pharmacyId
    );
}


package com.medifind.backend.service;

import com.medifind.backend.dto.pharmacy.PharmacyResponse;
import com.medifind.backend.dto.pharmacy.UpdatePharmacyRequest;
import com.medifind.backend.entity.Pharmacy;
import com.medifind.backend.repository.PharmacyRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

@Service
public class PharmacyManagementService {

    private final PharmacyRepository pharmacyRepository;

    public PharmacyManagementService(
            PharmacyRepository pharmacyRepository) {

        this.pharmacyRepository = pharmacyRepository;
    }

    @Transactional(readOnly = true)
    public PharmacyResponse getMyPharmacy(UUID userId) {

        Pharmacy pharmacy = findOwnedPharmacy(userId);

        return toResponse(pharmacy);
    }

    @Transactional
    public PharmacyResponse updateMyPharmacy(
            UUID userId,
            UpdatePharmacyRequest request) {

        Pharmacy pharmacy = findOwnedPharmacy(userId);

        pharmacy.setName(request.name().trim());
        pharmacy.setAddress(request.address().trim());
        pharmacy.setPhone(
            request.phone() == null
                ? null
                : request.phone().trim()
        );

        Pharmacy saved = pharmacyRepository.save(pharmacy);

        return toResponse(saved);
    }

    private Pharmacy findOwnedPharmacy(UUID userId) {

        return pharmacyRepository.findByOwner_Id(userId)
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "No pharmacy belongs to this account"
                )
            );
    }

    private PharmacyResponse toResponse(Pharmacy p) {

        return new PharmacyResponse(
            p.getId(),
            p.getName(),
            p.getAddress(),
            p.getCity(),
            p.getDistrict(),
            p.getLatitude(),
            p.getLongitude(),
            p.getPhone(),
            p.getActive()
        );
    }
}

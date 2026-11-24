
package com.medifind.backend.service;

import com.medifind.backend.dto.pharmacy.PharmacyResponse;
import com.medifind.backend.entity.Pharmacy;
import com.medifind.backend.entity.PharmacyDuty;
import com.medifind.backend.repository.PharmacyRepository;
import com.medifind.backend.repository.PharmacyDutyRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.Comparator;
import java.util.List;

@Service
public class PharmacyService {

    private final PharmacyRepository pharmacyRepository;
    private final PharmacyDutyRepository pharmacyDutyRepository;

    public PharmacyService(
            PharmacyRepository pharmacyRepository,
            PharmacyDutyRepository pharmacyDutyRepository) {

        this.pharmacyRepository = pharmacyRepository;
        this.pharmacyDutyRepository = pharmacyDutyRepository;
    }

    // Get all active pharmacies, optionally filtered by city
    @Transactional(readOnly = true)
    public List<PharmacyResponse> getPharmacies(String city) {

        List<Pharmacy> pharmacies;

        if (city == null || city.isBlank()) {
            pharmacies = pharmacyRepository.findAll()
                .stream()
                .filter(p -> Boolean.TRUE.equals(p.getActive()))
                .toList();
        } else {
            pharmacies =
                pharmacyRepository.findByCityIgnoreCaseAndActiveTrue(
                    city.trim()
                );
        }

        return pharmacies.stream()
            .sorted(Comparator.comparing(Pharmacy::getName))
            .map(this::toResponse)
            .toList();
    }

    // Get pharmacies on duty at a specific date and time
    @Transactional(readOnly = true)
    public List<PharmacyResponse> getOnDutyPharmacies(
            OffsetDateTime time) {

        List<PharmacyDuty> duties =
                pharmacyDutyRepository.findActiveDuties(time);

        return duties.stream()
            .map(PharmacyDuty::getPharmacy)
            .filter(p -> Boolean.TRUE.equals(p.getActive()))
            .distinct()
            .sorted(Comparator.comparing(Pharmacy::getName))
            .map(this::toResponse)
            .toList();
    }

    // Convert Pharmacy entity to safe API response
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

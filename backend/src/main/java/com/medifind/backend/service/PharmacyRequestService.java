
package com.medifind.backend.service;

import com.medifind.backend.dto.request.PharmacyMedicineRequestResponse;
import com.medifind.backend.dto.request.PharmacyRespondRequest;

import com.medifind.backend.entity.*;
import com.medifind.backend.repository.*;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@Service
public class PharmacyRequestService {

    private final PharmacyRepository pharmacyRepository;
    private final MedicineRequestRepository requestRepository;
    private final PharmacyRequestResponseRepository responseRepository;
    private final MedicineRepository medicineRepository;

    public PharmacyRequestService(
            PharmacyRepository pharmacyRepository,
            MedicineRequestRepository requestRepository,
            PharmacyRequestResponseRepository responseRepository,
            MedicineRepository medicineRepository) {

        this.pharmacyRepository = pharmacyRepository;
        this.requestRepository = requestRepository;
        this.responseRepository = responseRepository;
        this.medicineRepository = medicineRepository;
    }

    // Only requests not yet answered by this pharmacy.
    @Transactional(readOnly = true)
    public List<PharmacyMedicineRequestResponse> getOpenRequests(
            UUID ownerId) {

        Pharmacy pharmacy = getOwnedPharmacy(ownerId);

        return requestRepository
            .findByStatusAndCityIgnoreCaseOrderByCreatedAtDesc(
                MedicineRequestStatus.OPEN,
                pharmacy.getCity()
            )
            .stream()
            .filter(request ->
                responseRepository
                    .findByRequest_IdAndPharmacy_Id(
                        request.getId(),
                        pharmacy.getId()
                    )
                    .isEmpty()
            )
            .map(request -> new PharmacyMedicineRequestResponse(
                request.getId(),
                request.getMedicine().getId(),
                request.getQuantity(),
                request.getCity(),
                request.getStatus(),
                request.getCreatedAt()
            ))
            .toList();
    }

    @Transactional
    public PharmacyResponseStatus respond(
            UUID ownerId,
            UUID requestId,
            PharmacyRespondRequest body) {

        Pharmacy pharmacy = getOwnedPharmacy(ownerId);

        MedicineRequest request = requestRepository
            .findByIdForUpdate(requestId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Medicine request not found"
            ));

        if (request.getStatus() != MedicineRequestStatus.OPEN) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "This request is no longer open"
            );
        }

        if (!request.getCity().equalsIgnoreCase(
                pharmacy.getCity())) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Request is outside your pharmacy city"
            );
        }

        boolean alreadyResponded = responseRepository
            .findByRequest_IdAndPharmacy_Id(
                request.getId(),
                pharmacy.getId()
            )
            .isPresent();

        if (alreadyResponded) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Your pharmacy has already responded to this request"
            );
        }

        PharmacyResponseStatus status = body.responseStatus();

        if (status == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Response status is required"
            );
        }

        Medicine alternativeMedicine = null;

        if (status == PharmacyResponseStatus.EQUIVALENT) {

            if (body.alternativeMedicineId() == null) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Select an alternative medicine"
                );
            }

            alternativeMedicine = medicineRepository
                .findById(body.alternativeMedicineId())
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Alternative medicine not found"
                ));

            if (alternativeMedicine.getId().equals(
                    request.getMedicine().getId())) {

                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Alternative medicine must differ from requested medicine"
                );
            }

        } else if (body.alternativeMedicineId() != null) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Alternative medicine is only allowed for EQUIVALENT responses"
            );
        }

        PharmacyRequestResponse response =
            new PharmacyRequestResponse();

        response.setRequest(request);
        response.setPharmacy(pharmacy);
        response.setResponseStatus(status);
        response.setAlternativeMedicine(alternativeMedicine);

        responseRepository.saveAndFlush(response);

        // The customer's request remains OPEN.
        // Other pharmacies can still respond.
        return response.getResponseStatus();
    }

    private Pharmacy getOwnedPharmacy(UUID ownerId) {

        Pharmacy pharmacy = pharmacyRepository
            .findByOwner_Id(ownerId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "No pharmacy belongs to this account"
            ));

        if (!Boolean.TRUE.equals(pharmacy.getActive())) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Pharmacy is inactive"
            );
        }

        return pharmacy;
    }
}

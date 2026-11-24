
package com.medifind.backend.service;

import com.medifind.backend.dto.request.CreateMedicineRequest;
import com.medifind.backend.dto.request.MedicineRequestResponse;
import com.medifind.backend.dto.request.PharmacyAnswerResponse;

import com.medifind.backend.entity.Medicine;
import com.medifind.backend.entity.MedicineRequest;
import com.medifind.backend.entity.MedicineRequestStatus;
import com.medifind.backend.entity.Pharmacy;
import com.medifind.backend.entity.PharmacyRequestResponse;
import com.medifind.backend.entity.User;

import com.medifind.backend.repository.MedicineRepository;
import com.medifind.backend.repository.MedicineRequestRepository;
import com.medifind.backend.repository.PharmacyRequestResponseRepository;
import com.medifind.backend.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@Service
public class MedicineRequestService {

    private final MedicineRequestRepository requestRepository;
    private final MedicineRepository medicineRepository;
    private final UserRepository userRepository;
    private final PharmacyRequestResponseRepository responseRepository;

    public MedicineRequestService(
            MedicineRequestRepository requestRepository,
            MedicineRepository medicineRepository,
            UserRepository userRepository,
            PharmacyRequestResponseRepository responseRepository) {

        this.requestRepository = requestRepository;
        this.medicineRepository = medicineRepository;
        this.userRepository = userRepository;
        this.responseRepository = responseRepository;
    }

    @Transactional
    public MedicineRequestResponse createRequest(
            UUID userId,
            CreateMedicineRequest request) {

        User user = userRepository.findById(userId)
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "User not found"
                )
            );

        Medicine medicine = medicineRepository
            .findById(request.medicineId())
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Medicine not found"
                )
            );

        MedicineRequest medicineRequest = new MedicineRequest();

        medicineRequest.setUser(user);
        medicineRequest.setMedicine(medicine);
        medicineRequest.setQuantity(request.quantity());
        medicineRequest.setCity(request.city().trim());

        MedicineRequest saved =
            requestRepository.saveAndFlush(medicineRequest);

        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<MedicineRequestResponse> getMyRequests(
            UUID userId) {

        return requestRepository
            .findByUser_IdOrderByCreatedAtDesc(userId)
            .stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<PharmacyAnswerResponse> getResponses(
            UUID userId,
            UUID requestId) {

        getOwnedRequest(userId, requestId);

        return responseRepository
            .findByRequest_IdOrderByRespondedAtDesc(requestId)
            .stream()
            .map(this::toPharmacyAnswer)
            .toList();
    }

    @Transactional
    public MedicineRequestResponse cancelRequest(
            UUID userId,
            UUID requestId) {

        MedicineRequest request =
            getOwnedRequest(userId, requestId);

        if (request.getStatus() != MedicineRequestStatus.OPEN) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Only open requests can be cancelled"
            );
        }

        request.setStatus(MedicineRequestStatus.CANCELLED);

        MedicineRequest saved =
            requestRepository.saveAndFlush(request);

        return toResponse(saved);
    }

    private MedicineRequest getOwnedRequest(
            UUID userId,
            UUID requestId) {

        MedicineRequest request = requestRepository
            .findById(requestId)
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Medicine request not found"
                )
            );

        if (!request.getUser().getId().equals(userId)) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Medicine request not found"
            );
        }

        return request;
    }

    private MedicineRequestResponse toResponse(
            MedicineRequest request) {

        return new MedicineRequestResponse(
            request.getId(),
            request.getMedicine().getId(),
            request.getQuantity(),
            request.getCity(),
            request.getStatus(),
            request.getCreatedAt()
        );
    }

    private PharmacyAnswerResponse toPharmacyAnswer(
            PharmacyRequestResponse response) {

        Pharmacy pharmacy = response.getPharmacy();
        Medicine alternative = response.getAlternativeMedicine();

        return new PharmacyAnswerResponse(
            response.getId(),
            pharmacy.getId(),
            pharmacy.getName(),
            pharmacy.getAddress(),
            pharmacy.getCity(),
            pharmacy.getDistrict(),
            pharmacy.getPhone(),
            pharmacy.getLatitude(),
            pharmacy.getLongitude(),
            response.getResponseStatus(),
            response.getRespondedAt(),
            alternative == null ? null : alternative.getId(),
            alternative == null ? null : alternative.getName()
        );
    }
}

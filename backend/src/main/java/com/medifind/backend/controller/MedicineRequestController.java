
package com.medifind.backend.controller;

import com.medifind.backend.dto.request.CreateMedicineRequest;
import com.medifind.backend.dto.request.MedicineRequestResponse;
import com.medifind.backend.dto.request.PharmacyAnswerResponse;

import com.medifind.backend.service.MedicineRequestService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/medicine-requests")
public class MedicineRequestController {

    private final MedicineRequestService requestService;

    public MedicineRequestController(
            MedicineRequestService requestService) {

        this.requestService = requestService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MedicineRequestResponse createRequest(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CreateMedicineRequest request) {

        return requestService.createRequest(
            getUserId(jwt),
            request
        );
    }

    @GetMapping("/mine")
    public List<MedicineRequestResponse> getMyRequests(
            @AuthenticationPrincipal Jwt jwt) {

        return requestService.getMyRequests(
            getUserId(jwt)
        );
    }

    @GetMapping("/{requestId}/responses")
    public List<PharmacyAnswerResponse> getResponses(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID requestId) {

        return requestService.getResponses(
            getUserId(jwt),
            requestId
        );
    }

    @PatchMapping("/{requestId}/cancel")
    public MedicineRequestResponse cancelRequest(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID requestId) {

        return requestService.cancelRequest(
            getUserId(jwt),
            requestId
        );
    }

    private UUID getUserId(Jwt jwt) {

        if (jwt == null) {
            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Authentication required"
            );
        }

        try {
            return UUID.fromString(jwt.getSubject());
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Invalid token subject"
            );
        }
    }
}


package com.medifind.backend.controller;

import com.medifind.backend.dto.request.PharmacyMedicineRequestResponse;
import com.medifind.backend.dto.request.PharmacyRespondRequest;
import com.medifind.backend.entity.PharmacyResponseStatus;
import com.medifind.backend.service.PharmacyRequestService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/pharmacy-requests")
public class PharmacyRequestController {

    private final PharmacyRequestService service;

    public PharmacyRequestController(
            PharmacyRequestService service) {
        this.service = service;
    }

    @GetMapping("/open")
    public List<PharmacyMedicineRequestResponse> getOpenRequests(
            @AuthenticationPrincipal Jwt jwt) {

        return service.getOpenRequests(getUserId(jwt));
    }

    @PutMapping("/{requestId}/respond")
    public Map<String, String> respond(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID requestId,
            @Valid @RequestBody PharmacyRespondRequest body) {

        PharmacyResponseStatus status = service.respond(
            getUserId(jwt),
            requestId,
            body
        );

        return Map.of(
            "requestId", requestId.toString(),
            "responseStatus", status.name()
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

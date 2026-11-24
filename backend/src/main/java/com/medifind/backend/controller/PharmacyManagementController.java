
package com.medifind.backend.controller;

import com.medifind.backend.dto.pharmacy.PharmacyResponse;
import com.medifind.backend.dto.pharmacy.UpdatePharmacyRequest;
import com.medifind.backend.service.PharmacyManagementService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

@RestController
@RequestMapping("/api/pharmacy-management")
public class PharmacyManagementController {

    private final PharmacyManagementService service;

    public PharmacyManagementController(
            PharmacyManagementService service) {

        this.service = service;
    }

    @GetMapping("/me")
    public PharmacyResponse getMyPharmacy(
            @AuthenticationPrincipal Jwt jwt) {

        return service.getMyPharmacy(getUserId(jwt));
    }

    @PutMapping("/me")
    public PharmacyResponse updateMyPharmacy(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody UpdatePharmacyRequest request) {

        return service.updateMyPharmacy(
            getUserId(jwt),
            request
        );
    }

    private UUID getUserId(Jwt jwt) {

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

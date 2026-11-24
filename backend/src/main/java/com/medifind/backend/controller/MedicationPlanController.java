
package com.medifind.backend.controller;

import com.medifind.backend.dto.medication.*;
import com.medifind.backend.service.MedicationPlanService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/medication-plans")
public class MedicationPlanController {

    private final MedicationPlanService service;

    public MedicationPlanController(
            MedicationPlanService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MedicationPlanResponse createPlan(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody
            CreateMedicationPlanRequest body) {

        return service.createPlan(
            getUserId(jwt),
            body
        );
    }

    @GetMapping("/mine")
    public List<MedicationPlanResponse> getMyPlans(
            @AuthenticationPrincipal Jwt jwt) {

        return service.getMyPlans(
            getUserId(jwt)
        );
    }

    @PostMapping("/{planId}/take")
    public MedicationPlanResponse markTaken(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID planId,
            @Valid @RequestBody
            MarkTakenRequest body) {

        return service.markTaken(
            getUserId(jwt),
            planId,
            body.scheduledTime()
        );
    }

    @GetMapping("/{planId}/history")
    public List<MedicationIntakeResponse> getHistory(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID planId) {

        return service.getHistory(
            getUserId(jwt),
            planId
        );
    }

    @PatchMapping("/{planId}/archive")
    public MedicationPlanResponse archivePlan(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID planId) {

        return service.archivePlan(
            getUserId(jwt),
            planId
        );
    }

    public record MarkTakenRequest(
        @NotNull LocalTime scheduledTime
    ) {}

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

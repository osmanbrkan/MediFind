
package com.medifind.backend.controller;

import com.medifind.backend.dto.reservation.CreateReservationRequest;
import com.medifind.backend.dto.reservation.ReservationResponse;
import com.medifind.backend.service.ReservationService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/reservations")
public class ReservationController {

    private final ReservationService reservationService;

    public ReservationController(
            ReservationService reservationService) {
        this.reservationService = reservationService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReservationResponse createReservation(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody CreateReservationRequest body) {

        return reservationService.createReservation(
            getUserId(jwt),
            body
        );
    }

    @GetMapping("/mine")
    public List<ReservationResponse> getMyReservations(
            @AuthenticationPrincipal Jwt jwt) {

        return reservationService.getMyReservations(
            getUserId(jwt)
        );
    }

    @PatchMapping("/{reservationId}/cancel")
    public ReservationResponse cancelReservation(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID reservationId) {

        return reservationService.cancelReservation(
            getUserId(jwt),
            reservationId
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

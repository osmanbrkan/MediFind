
package com.medifind.backend.controller;

import com.medifind.backend.dto.reservation.ReservationResponse;
import com.medifind.backend.service.ReservationService;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/pharmacy-reservations")
public class PharmacyReservationController {

    private final ReservationService reservationService;

    public PharmacyReservationController(
            ReservationService reservationService) {
        this.reservationService = reservationService;
    }

    @GetMapping("/mine")
    public List<ReservationResponse> getMyPharmacyReservations(
            @AuthenticationPrincipal Jwt jwt) {

        return reservationService.getPharmacyReservations(
            getUserId(jwt)
        );
    }

    @PatchMapping("/{reservationId}/fulfill")
    public ReservationResponse fulfillReservation(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID reservationId) {

        return reservationService.fulfillReservation(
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

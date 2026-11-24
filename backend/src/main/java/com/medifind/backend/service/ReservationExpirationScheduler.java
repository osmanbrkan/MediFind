
package com.medifind.backend.service;

import com.medifind.backend.entity.ReservationStatus;
import com.medifind.backend.repository.ReservationRepository;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;

@Service
public class ReservationExpirationScheduler {

    private final ReservationRepository reservationRepository;

    public ReservationExpirationScheduler(
            ReservationRepository reservationRepository) {
        this.reservationRepository = reservationRepository;
    }

    @Scheduled(fixedDelayString =
        "${medifind.reservation.expiration-check-ms:60000}")
    @Transactional
    public void expireReservations() {

        reservationRepository.expireReservations(
            ReservationStatus.ACTIVE,
            ReservationStatus.EXPIRED,
            OffsetDateTime.now(ZoneOffset.UTC)
        );
    }
}

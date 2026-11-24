
package com.medifind.backend.service;

import com.medifind.backend.dto.reservation.CreateReservationRequest;
import com.medifind.backend.dto.reservation.ReservationResponse;
import com.medifind.backend.entity.*;
import com.medifind.backend.repository.*;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

@Service
public class ReservationService {

    private final ReservationRepository reservationRepository;
    private final MedicineRequestRepository requestRepository;
    private final PharmacyRequestResponseRepository responseRepository;
    private final PharmacyRepository pharmacyRepository;
    private final EntityManager entityManager;
    private final long reservationDurationMinutes;

    public ReservationService(
            ReservationRepository reservationRepository,
            MedicineRequestRepository requestRepository,
            PharmacyRequestResponseRepository responseRepository,
            PharmacyRepository pharmacyRepository,
            EntityManager entityManager,
            @Value("${medifind.reservation.duration-minutes:60}")
            long reservationDurationMinutes) {

        this.reservationRepository = reservationRepository;
        this.requestRepository = requestRepository;
        this.responseRepository = responseRepository;
        this.pharmacyRepository = pharmacyRepository;
        this.entityManager = entityManager;
        this.reservationDurationMinutes = reservationDurationMinutes;

        if (reservationDurationMinutes <= 0) {
            throw new IllegalArgumentException(
                "Reservation duration must be positive"
            );
        }
    }

    // 1. Create reservation from AVAILABLE or EQUIVALENT.
    @Transactional
    public ReservationResponse createReservation(
            UUID userId,
            CreateReservationRequest body) {

        MedicineRequest request = requestRepository
            .findByIdForUpdate(body.requestId())
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Medicine request not found"
            ));

        if (!request.getUser().getId().equals(userId)) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Medicine request not found"
            );
        }

        if (request.getStatus() != MedicineRequestStatus.OPEN) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Medicine request is not open"
            );
        }

        if (reservationRepository
                .findByRequest_Id(request.getId())
                .isPresent()) {

            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Reservation already exists"
            );
        }

        PharmacyRequestResponse pharmacyResponse =
            responseRepository
                .findById(body.pharmacyResponseId())
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Pharmacy response not found"
                ));

        if (!pharmacyResponse.getRequest().getId()
                .equals(request.getId())) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Response belongs to another request"
            );
        }

        PharmacyResponseStatus responseStatus =
            pharmacyResponse.getResponseStatus();

        boolean available =
            responseStatus == PharmacyResponseStatus.AVAILABLE;

        boolean equivalent =
            responseStatus == PharmacyResponseStatus.EQUIVALENT;

        if (!available && !equivalent) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Medicine is not available for reservation"
            );
        }

        if (equivalent &&
                pharmacyResponse.getAlternativeMedicine() == null) {

            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Alternative medicine is missing"
            );
        }

        Pharmacy pharmacy = pharmacyResponse.getPharmacy();

        if (!Boolean.TRUE.equals(pharmacy.getActive())) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Pharmacy is inactive"
            );
        }

        if (!pharmacy.getCity().equalsIgnoreCase(
                request.getCity())) {

            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Pharmacy city does not match"
            );
        }

        OffsetDateTime now =
            OffsetDateTime.now(ZoneOffset.UTC);

        Reservation reservation = new Reservation();

        reservation.setRequest(request);
        reservation.setPharmacyResponse(pharmacyResponse);
        reservation.setUser(request.getUser());
        reservation.setStatus(ReservationStatus.ACTIVE);
        reservation.setExpiresAt(
            now.plusMinutes(reservationDurationMinutes)
        );

        Reservation saved =
            reservationRepository.saveAndFlush(reservation);

        request.setStatus(MedicineRequestStatus.CLOSED);
        requestRepository.save(request);

        entityManager.flush();
        entityManager.refresh(saved);

        return toResponse(saved);
    }

    // 2. USER reservation history.
    @Transactional(readOnly = true)
    public List<ReservationResponse> getMyReservations(
            UUID userId) {

        return reservationRepository
            .findByUser_IdOrderByReservedAtDesc(userId)
            .stream()
            .map(this::toResponse)
            .toList();
    }

    // 3. USER cancellation.
    @Transactional
    public ReservationResponse cancelReservation(
            UUID userId,
            UUID reservationId) {

        Reservation reservation = entityManager.find(
            Reservation.class,
            reservationId,
            LockModeType.PESSIMISTIC_WRITE
        );

        if (reservation == null ||
                !reservation.getUser().getId().equals(userId)) {

            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Reservation not found"
            );
        }

        if (reservation.getStatus() != ReservationStatus.ACTIVE) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Only active reservations can be cancelled"
            );
        }

        OffsetDateTime now =
            OffsetDateTime.now(ZoneOffset.UTC);

        if (!now.isBefore(reservation.getExpiresAt())) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Reservation has expired"
            );
        }

        reservation.setStatus(ReservationStatus.CANCELLED);

        Reservation saved =
            reservationRepository.saveAndFlush(reservation);

        // Request stays CLOSED: one reservation per request.
        return toResponse(saved);
    }

    // 4. PHARMACY reservation history.
    @Transactional(readOnly = true)
    public List<ReservationResponse> getPharmacyReservations(
            UUID ownerId) {

        Pharmacy pharmacy = pharmacyRepository
            .findByOwner_Id(ownerId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "No pharmacy belongs to this account"
            ));

        return reservationRepository
            .findByPharmacyResponse_Pharmacy_IdOrderByReservedAtDesc(
                pharmacy.getId()
            )
            .stream()
            .map(this::toResponse)
            .toList();
    }

    // 5. PHARMACY confirms actual medicine collection.
    @Transactional
    public ReservationResponse fulfillReservation(
            UUID ownerId,
            UUID reservationId) {

        Pharmacy pharmacy = pharmacyRepository
            .findByOwner_Id(ownerId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "No pharmacy belongs to this account"
            ));

        Reservation reservation = entityManager.find(
            Reservation.class,
            reservationId,
            LockModeType.PESSIMISTIC_WRITE
        );

        if (reservation == null) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Reservation not found"
            );
        }

        UUID reservationPharmacyId = reservation
            .getPharmacyResponse()
            .getPharmacy()
            .getId();

        if (!reservationPharmacyId.equals(pharmacy.getId())) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Reservation not found"
            );
        }

        if (reservation.getStatus() != ReservationStatus.ACTIVE) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Only active reservations can be fulfilled"
            );
        }

        OffsetDateTime now =
            OffsetDateTime.now(ZoneOffset.UTC);

        if (!now.isBefore(reservation.getExpiresAt())) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Reservation has expired"
            );
        }

        reservation.setStatus(ReservationStatus.FULFILLED);
        reservation.setFulfilledAt(now);

        Reservation saved =
            reservationRepository.saveAndFlush(reservation);

        return toResponse(saved);
    }

    // 6. Return the medicine being reserved.
    // For EQUIVALENT this is the suggested alternative;
    // otherwise this is the originally requested medicine.
    private ReservationResponse toResponse(
            Reservation reservation) {

        PharmacyRequestResponse pharmacyResponse =
            reservation.getPharmacyResponse();

        Pharmacy pharmacy = pharmacyResponse.getPharmacy();

        Medicine medicine = pharmacyResponse
            .getResponseStatus() == PharmacyResponseStatus.EQUIVALENT
            && pharmacyResponse.getAlternativeMedicine() != null
                ? pharmacyResponse.getAlternativeMedicine()
                : reservation.getRequest().getMedicine();

        return new ReservationResponse(
            reservation.getId(),
            reservation.getRequest().getId(),
            pharmacy.getId(),
            pharmacy.getName(),
            medicine.getId(),
            medicine.getName(),
            reservation.getStatus(),
            reservation.getReservedAt(),
            reservation.getExpiresAt(),
            reservation.getFulfilledAt()
        );
    }
}

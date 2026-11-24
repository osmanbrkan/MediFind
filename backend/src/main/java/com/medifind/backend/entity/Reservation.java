
package com.medifind.backend.entity;

import jakarta.persistence.*;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "reservations")
public class Reservation {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
        name = "request_id",
        nullable = false,
        unique = true
    )
    private MedicineRequest request;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
        name = "pharmacy_response_id",
        nullable = false
    )
    private PharmacyRequestResponse pharmacyResponse;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private ReservationStatus status =
        ReservationStatus.ACTIVE;

    @Column(
        name = "reserved_at",
        nullable = false,
        insertable = false,
        updatable = false
    )
    private OffsetDateTime reservedAt;

    @Column(name = "expires_at", nullable = false)
    private OffsetDateTime expiresAt;

    @Column(name = "fulfilled_at")
    private OffsetDateTime fulfilledAt;

    public Reservation() {
    }

    public UUID getId() {
        return id;
    }

    public MedicineRequest getRequest() {
        return request;
    }

    public void setRequest(MedicineRequest request) {
        this.request = request;
    }

    public PharmacyRequestResponse getPharmacyResponse() {
        return pharmacyResponse;
    }

    public void setPharmacyResponse(
            PharmacyRequestResponse pharmacyResponse) {
        this.pharmacyResponse = pharmacyResponse;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public ReservationStatus getStatus() {
        return status;
    }

    public void setStatus(ReservationStatus status) {
        this.status = status;
    }

    public OffsetDateTime getReservedAt() {
        return reservedAt;
    }

    public OffsetDateTime getExpiresAt() {
        return expiresAt;
    }

    public void setExpiresAt(OffsetDateTime expiresAt) {
        this.expiresAt = expiresAt;
    }

    public OffsetDateTime getFulfilledAt() {
        return fulfilledAt;
    }

    public void setFulfilledAt(OffsetDateTime fulfilledAt) {
        this.fulfilledAt = fulfilledAt;
    }
}


package com.medifind.backend.entity;

import jakarta.persistence.*;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(
    name = "pharmacy_request_responses",
    uniqueConstraints = @UniqueConstraint(
        name = "uq_pharmacy_request",
        columnNames = {"request_id", "pharmacy_id"}
    )
)
public class PharmacyRequestResponse {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "request_id", nullable = false)
    private MedicineRequest request;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pharmacy_id", nullable = false)
    private Pharmacy pharmacy;

    @Enumerated(EnumType.STRING)
    @Column(
        name = "response_status",
        nullable = false,
        length = 20
    )
    private PharmacyResponseStatus responseStatus;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "alternative_medicine_id")
    private Medicine alternativeMedicine;

    @Column(
        name = "responded_at",
        nullable = false,
        insertable = false,
        updatable = false
    )
    private OffsetDateTime respondedAt;

    public PharmacyRequestResponse() {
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

    public Pharmacy getPharmacy() {
        return pharmacy;
    }

    public void setPharmacy(Pharmacy pharmacy) {
        this.pharmacy = pharmacy;
    }

    public PharmacyResponseStatus getResponseStatus() {
        return responseStatus;
    }

    public void setResponseStatus(
            PharmacyResponseStatus responseStatus) {
        this.responseStatus = responseStatus;
    }

    public Medicine getAlternativeMedicine() {
        return alternativeMedicine;
    }

    public void setAlternativeMedicine(
            Medicine alternativeMedicine) {
        this.alternativeMedicine = alternativeMedicine;
    }

    public OffsetDateTime getRespondedAt() {
        return respondedAt;
    }
}

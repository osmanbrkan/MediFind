
package com.medifind.backend.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "pharmacy_duties")
public class PharmacyDuty {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pharmacy_id", nullable = false)
    private Pharmacy pharmacy;

    @Column(name = "duty_start", nullable = false)
    private OffsetDateTime dutyStart;

    @Column(name = "duty_end", nullable = false)
    private OffsetDateTime dutyEnd;

    public PharmacyDuty() {
    }

    public UUID getId() { return id; }

    public Pharmacy getPharmacy() { return pharmacy; }
    public void setPharmacy(Pharmacy pharmacy) {
        this.pharmacy = pharmacy;
    }

    public OffsetDateTime getDutyStart() { return dutyStart; }
    public void setDutyStart(OffsetDateTime dutyStart) {
        this.dutyStart = dutyStart;
    }

    public OffsetDateTime getDutyEnd() { return dutyEnd; }
    public void setDutyEnd(OffsetDateTime dutyEnd) {
        this.dutyEnd = dutyEnd;
    }
}


package com.medifind.backend.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(
    name = "medication_intakes",
    uniqueConstraints = @UniqueConstraint(
        name = "uq_medication_intake_slot",
        columnNames = {
            "plan_id",
            "scheduled_date",
            "scheduled_time"
        }
    )
)
public class MedicationIntake {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "plan_id", nullable = false)
    private MedicationPlan plan;

    @Column(name = "scheduled_date", nullable = false)
    private LocalDate scheduledDate;

    @Column(name = "scheduled_time", nullable = false)
    private LocalTime scheduledTime;

    @Column(name = "units_consumed", nullable = false)
    private int unitsConsumed;

    @Column(
        name = "taken_at",
        nullable = false,
        insertable = false,
        updatable = false
    )
    private OffsetDateTime takenAt;

    public UUID getId() {
        return id;
    }

    public MedicationPlan getPlan() {
        return plan;
    }

    public void setPlan(MedicationPlan plan) {
        this.plan = plan;
    }

    public LocalDate getScheduledDate() {
        return scheduledDate;
    }

    public void setScheduledDate(LocalDate scheduledDate) {
        this.scheduledDate = scheduledDate;
    }

    public LocalTime getScheduledTime() {
        return scheduledTime;
    }

    public void setScheduledTime(LocalTime scheduledTime) {
        this.scheduledTime = scheduledTime;
    }

    public int getUnitsConsumed() {
        return unitsConsumed;
    }

    public void setUnitsConsumed(int unitsConsumed) {
        this.unitsConsumed = unitsConsumed;
    }

    public OffsetDateTime getTakenAt() {
        return takenAt;
    }
}

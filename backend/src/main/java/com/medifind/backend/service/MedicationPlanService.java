
package com.medifind.backend.service;

import com.medifind.backend.dto.medication.*;
import com.medifind.backend.entity.*;
import com.medifind.backend.repository.*;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.*;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class MedicationPlanService {

    private static final ZoneId APP_ZONE =
        ZoneId.of("Europe/Istanbul");

    private final MedicationPlanRepository planRepository;
    private final MedicationIntakeRepository intakeRepository;
    private final MedicineRepository medicineRepository;
    private final UserRepository userRepository;

    public MedicationPlanService(
            MedicationPlanRepository planRepository,
            MedicationIntakeRepository intakeRepository,
            MedicineRepository medicineRepository,
            UserRepository userRepository) {

        this.planRepository = planRepository;
        this.intakeRepository = intakeRepository;
        this.medicineRepository = medicineRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public MedicationPlanResponse createPlan(
            UUID userId,
            CreateMedicationPlanRequest body) {

        User user = getUser(userId);

        Medicine medicine = medicineRepository
            .findById(body.medicineId())
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Medicine not found"
                )
            );

        List<LocalTime> times = normalizeTimes(
            body.times()
        );

        if (body.unitsPerDose() == null ||
            body.unitsPerDose() < 1 ||
            body.stockQuantity() == null ||
            body.stockQuantity() < 0 ||
            body.lowStockThreshold() == null ||
            body.lowStockThreshold() < 0 ||
            body.doseLabel() == null ||
            body.doseLabel().isBlank() ||
            body.doseLabel().length() > 100) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid medication plan"
            );
        }

        MedicationPlan plan = new MedicationPlan();

        plan.setUser(user);
        plan.setMedicine(medicine);
        plan.setDoseLabel(body.doseLabel().trim());
        plan.setUnitsPerDose(body.unitsPerDose());

        plan.setScheduleTimes(
            times.stream()
                .map(LocalTime::toString)
                .collect(Collectors.joining(","))
        );

        plan.setStockQuantity(body.stockQuantity());
        plan.setLowStockThreshold(
            body.lowStockThreshold()
        );

        plan.setActive(true);

        MedicationPlan saved =
            planRepository.saveAndFlush(plan);

        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<MedicationPlanResponse> getMyPlans(
            UUID userId) {

        getUser(userId);

        return planRepository
            .findByUser_IdAndActiveTrueOrderByCreatedAtDesc(
                userId
            )
            .stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional
    public MedicationPlanResponse markTaken(
            UUID userId,
            UUID planId,
            LocalTime scheduledTime) {

        getUser(userId);

        MedicationPlan plan = planRepository
            .findByIdForUpdate(planId)
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Medication plan not found"
                )
            );

        checkOwnership(plan, userId);

        if (!plan.isActive()) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Medication plan is archived"
            );
        }

        if (scheduledTime == null ||
            !parseTimes(plan.getScheduleTimes())
                .contains(scheduledTime)) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Time is not part of the medication schedule"
            );
        }

        LocalDate today = LocalDate.now(APP_ZONE);

        boolean alreadyTaken = intakeRepository
            .existsByPlan_IdAndScheduledDateAndScheduledTime(
                planId,
                today,
                scheduledTime
            );

        if (alreadyTaken) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "This dose is already marked as taken today"
            );
        }

        if (plan.getStockQuantity() <
            plan.getUnitsPerDose()) {

            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Not enough medicine in stock"
            );
        }

        MedicationIntake intake =
            new MedicationIntake();

        intake.setPlan(plan);
        intake.setScheduledDate(today);
        intake.setScheduledTime(scheduledTime);
        intake.setUnitsConsumed(
            plan.getUnitsPerDose()
        );

        intakeRepository.saveAndFlush(intake);

        plan.setStockQuantity(
            plan.getStockQuantity() -
            plan.getUnitsPerDose()
        );

        planRepository.saveAndFlush(plan);

        return toResponse(plan);
    }

    @Transactional(readOnly = true)
    public List<MedicationIntakeResponse> getHistory(
            UUID userId,
            UUID planId) {

        getUser(userId);

        MedicationPlan plan = getOwnedPlan(
            userId,
            planId
        );

        return intakeRepository
            .findByPlan_IdOrderByTakenAtDesc(
                plan.getId()
            )
            .stream()
            .map(intake -> new MedicationIntakeResponse(
                intake.getId(),
                intake.getPlan().getId(),
                intake.getScheduledDate(),
                intake.getScheduledTime(),
                intake.getUnitsConsumed(),
                intake.getTakenAt()
            ))
            .toList();
    }

    @Transactional
    public MedicationPlanResponse archivePlan(
            UUID userId,
            UUID planId) {

        getUser(userId);

        MedicationPlan plan = getOwnedPlan(
            userId,
            planId
        );

        plan.setActive(false);

        planRepository.saveAndFlush(plan);

        return toResponse(plan);
    }

    private User getUser(UUID userId) {

        User user = userRepository.findById(userId)
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "User not found"
                )
            );

        if (user.getRole() != UserRole.USER) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Only user accounts can manage medications"
            );
        }

        return user;
    }

    private MedicationPlan getOwnedPlan(
            UUID userId,
            UUID planId) {

        MedicationPlan plan = planRepository
            .findById(planId)
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Medication plan not found"
                )
            );

        checkOwnership(plan, userId);

        return plan;
    }

    private void checkOwnership(
            MedicationPlan plan,
            UUID userId) {

        if (!plan.getUser().getId().equals(userId)) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Medication plan not found"
            );
        }
    }

    private List<LocalTime> normalizeTimes(
            List<LocalTime> values) {

        if (values == null ||
            values.isEmpty() ||
            values.size() > 6 ||
            values.stream().anyMatch(
                value -> value == null
            )) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Provide between 1 and 6 valid times"
            );
        }

        List<LocalTime> times = values
            .stream()
            .distinct()
            .sorted()
            .toList();

        if (times.size() != values.size()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Schedule times must be unique"
            );
        }

        for (LocalTime time : times) {
            if (time.getSecond() != 0 ||
                time.getNano() != 0) {

                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Use hour and minute precision"
                );
            }
        }

        return times;
    }

    private List<LocalTime> parseTimes(
            String value) {

        return java.util.Arrays.stream(
                value.split(",")
            )
            .map(LocalTime::parse)
            .toList();
    }

    private MedicationPlanResponse toResponse(
            MedicationPlan plan) {

        LocalDate today =
            LocalDate.now(APP_ZONE);

        List<LocalTime> takenTimes =
            intakeRepository
                .findByPlan_IdAndScheduledDateOrderByScheduledTimeAsc(
                    plan.getId(),
                    today
                )
                .stream()
                .map(
                    MedicationIntake::getScheduledTime
                )
                .toList();

        return new MedicationPlanResponse(
            plan.getId(),
            plan.getMedicine().getId(),
            plan.getMedicine().getName(),
            plan.getDoseLabel(),
            plan.getUnitsPerDose(),
            parseTimes(plan.getScheduleTimes()),
            plan.getStockQuantity(),
            plan.getLowStockThreshold(),
            plan.getStockQuantity() <=
                plan.getLowStockThreshold(),
            takenTimes
        );
    }
}

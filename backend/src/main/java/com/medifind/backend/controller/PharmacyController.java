
package com.medifind.backend.controller;

import com.medifind.backend.dto.pharmacy.PharmacyResponse;
import com.medifind.backend.service.PharmacyService;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/pharmacies")
public class PharmacyController {

    private final PharmacyService pharmacyService;

    public PharmacyController(
            PharmacyService pharmacyService) {

        this.pharmacyService = pharmacyService;
    }

    // List active pharmacies, optionally filtering by city
    @GetMapping
    public List<PharmacyResponse> getPharmacies(
            @RequestParam(required = false) String city) {

        return pharmacyService.getPharmacies(city);
    }

    // List pharmacies on duty at the requested time
    @GetMapping("/on-duty")
    public List<PharmacyResponse> getOnDutyPharmacies(
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            OffsetDateTime at) {

        OffsetDateTime queryTime =
                at != null ? at : OffsetDateTime.now();

        return pharmacyService.getOnDutyPharmacies(queryTime);
    }
}

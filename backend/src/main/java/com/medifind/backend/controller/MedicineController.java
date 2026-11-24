
package com.medifind.backend.controller;

import com.medifind.backend.entity.Medicine;
import com.medifind.backend.service.MedicineService;

import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/medicines")
public class MedicineController {

    private final MedicineService medicineService;

    public MedicineController(MedicineService medicineService) {
        this.medicineService = medicineService;
    }

    @GetMapping
    public List<Medicine> getMedicines(
            @RequestParam(required = false) String name) {

        if (name != null) {
            return medicineService.searchMedicines(name);
        }

        return medicineService.getAllMedicines();
    }

    @GetMapping("/{id}")
    public Medicine getMedicineById(@PathVariable UUID id) {
        return medicineService.getMedicineById(id);
    }
}

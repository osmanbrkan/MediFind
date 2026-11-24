
package com.medifind.backend.service;

import com.medifind.backend.entity.Medicine;
import com.medifind.backend.repository.MedicineRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
public class MedicineService {

    private final MedicineRepository medicineRepository;

    public MedicineService(MedicineRepository medicineRepository) {
        this.medicineRepository = medicineRepository;
    }

    public List<Medicine> searchMedicines(String name) {
        if (name == null || name.isBlank()) {
            return List.of();
        }

        return medicineRepository.searchByName(name.trim());
    }

    public List<Medicine> getAllMedicines() {
        return medicineRepository.findAll();
    }

    public Medicine getMedicineById(UUID id) {
        return medicineRepository.findById(id)
            .orElseThrow(() ->
                new IllegalArgumentException("Medicine not found: " + id)
            );
    }
}


package com.medifind.backend.repository;

import com.medifind.backend.entity.Medicine;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface MedicineRepository
        extends JpaRepository<Medicine, UUID> {

    @Query("""
        SELECT m
        FROM Medicine m
        WHERE LOWER(m.name) LIKE LOWER(CONCAT('%', :name, '%'))
        ORDER BY m.name ASC
        """)
    List<Medicine> searchByName(@Param("name") String name);
}

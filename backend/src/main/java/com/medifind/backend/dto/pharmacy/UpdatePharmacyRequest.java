
package com.medifind.backend.dto.pharmacy;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdatePharmacyRequest(

    @NotBlank(message = "Pharmacy name is required")
    @Size(max = 200)
    String name,

    @NotBlank(message = "Address is required")
    String address,

    @Size(max = 30)
    String phone

) {}

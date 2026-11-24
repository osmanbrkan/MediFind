
package com.medifind.backend.dto.pharmacy;

import java.util.UUID;

public record PharmacyResponse(
    UUID id,
    String name,
    String address,
    String city,
    String district,
    Double latitude,
    Double longitude,
    String phone,
    Boolean active
) {}

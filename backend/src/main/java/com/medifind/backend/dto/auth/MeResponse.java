
package com.medifind.backend.dto.auth;

import java.util.UUID;

public record MeResponse(
    UUID userId,
    String fullName,
    String email,
    String role
) {}

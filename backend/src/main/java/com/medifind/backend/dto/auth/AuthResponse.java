
package com.medifind.backend.dto.auth;

import java.util.UUID;

public record AuthResponse(
    String accessToken,
    String tokenType,
    long expiresIn,
    UUID userId,
    String fullName,
    String email,
    String role
) {}

package com.preverisk.ada.auth;

public record AuthResponse(
        String token,
        String username,
        String displayName,
        String role,
        long expiresInMs
) {
}

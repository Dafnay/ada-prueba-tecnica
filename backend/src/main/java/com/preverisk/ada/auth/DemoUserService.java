package com.preverisk.ada.auth;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class DemoUserService {

    private final PasswordEncoder passwordEncoder;
    private final List<DemoUser> users;

    public DemoUserService(PasswordEncoder passwordEncoder) {
        this.passwordEncoder = passwordEncoder;
        String encoded = passwordEncoder.encode("password");
        this.users = List.of(
                new DemoUser("idoia.cebrian", "Idoia Cebrián", encoded, "AUDITOR"),
                new DemoUser("eneko.irigoyen", "Eneko Irigoyen", encoded, "GESTOR"),
                new DemoUser("aranzazu.pellicer", "Aránzazu Pellicer", encoded, "ADMIN")
        );
    }

    public Optional<DemoUser> authenticate(String username, String rawPassword) {
        return users.stream()
                .filter(user -> user.username().equalsIgnoreCase(username))
                .filter(user -> passwordEncoder.matches(rawPassword, user.password()))
                .findFirst();
    }

    public Optional<DemoUser> findByUsername(String username) {
        return users.stream()
                .filter(user -> user.username().equalsIgnoreCase(username))
                .findFirst();
    }
}

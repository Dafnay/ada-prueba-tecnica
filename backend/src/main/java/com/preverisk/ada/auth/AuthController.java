package com.preverisk.ada.auth;

import com.preverisk.ada.common.ApiException;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Auth")
public class AuthController {

    private final DemoUserService demoUserService;
    private final JwtService jwtService;

    public AuthController(DemoUserService demoUserService, JwtService jwtService) {
        this.demoUserService = demoUserService;
        this.jwtService = jwtService;
    }

    @PostMapping("/login")
    @Operation(summary = "Login demo. Devuelve un JWT para el resto de la API.")
    public AuthResponse login(@Valid @RequestBody AuthRequest request) {
        DemoUser user = demoUserService.authenticate(request.username(), request.password())
                .orElseThrow(() -> new ApiException(
                        HttpStatus.UNAUTHORIZED,
                        "AUTH_INVALID_CREDENTIALS",
                        "Usuario o contraseña incorrectos"
                ));
        return new AuthResponse(
                jwtService.generateToken(user),
                user.username(),
                user.displayName(),
                user.role(),
                jwtService.expirationMs()
        );
    }
}

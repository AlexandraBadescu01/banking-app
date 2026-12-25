package com.banking.backend.controller;

import com.banking.backend.model.User;
import com.banking.backend.repository.UserRepository;
import com.banking.backend.security.JwtService;
import com.banking.backend.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserRepository userRepository;
    private final UserService userService;
    private final JwtService jwtService;

    public UserController(UserRepository userRepository,
                          UserService userService,
                          JwtService jwtService) {
        this.userRepository = userRepository;
        this.userService = userService;
        this.jwtService = jwtService;
    }

    // Inregistrare
    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody Map<String, String> body) {
        try {
            User user = userService.registerUser(
                body.get("email"),
                body.get("password"),
                body.get("firstName"),
                body.get("lastName")
            );
            return ResponseEntity.ok(user);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Pasul 1 - Login cu email si parola
    // Daca credentialele sunt corecte, trimite cod 2FA pe email
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        try {
            User user = userService.login(
                body.get("email"),
                body.get("password")
            );
            return ResponseEntity.ok(Map.of(
                "message", "Cod de verificare trimis pe email!",
                "email", user.getEmail()
            ));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Retrimite codul 2FA, doar daca parola a fost deja verificata si codul e inca activ
    @PostMapping("/resend-2fa")
    public ResponseEntity<?> resend2FA(@RequestBody Map<String, String> body) {
        try {
            userService.resendTwoFactorCode(body.get("email"));
            return ResponseEntity.ok(Map.of("message", "Cod de verificare retrimis pe email!"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Pasul 2 - Verifica codul 2FA si returneaza token JWT
    @PostMapping("/verify-2fa")
    public ResponseEntity<?> verify2FA(@RequestBody Map<String, String> body) {
        try {
            String email = body.get("email");
            String code = body.get("code");

            boolean valid = userService.verifyTwoFactorCode(email, code);

            if (!valid) {
                return ResponseEntity.badRequest().body(
                    "Cod invalid sau expirat! Dupa " + UserService.MAX_TWO_FACTOR_ATTEMPTS
                    + " incercari gresite trebuie sa va autentificati din nou.");
            }

            User user = userRepository.findByEmail(email)
                    .orElseThrow(() -> new RuntimeException("Userul nu a fost gasit!"));

            String token = jwtService.generateToken(email);
            return ResponseEntity.ok(Map.of(
                "token", token,
                "user", user
            ));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Returneaza profilul userului logat
    @GetMapping("/profile")
    public ResponseEntity<?> getProfile() {
        try {
            String email = SecurityContextHolder.getContext().getAuthentication().getName();
            User user = userService.getUserByEmail(email);
            return ResponseEntity.ok(user);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Actualizeaza firstName, lastName, phone
    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(@RequestBody Map<String, String> body) {
        try {
            String email = SecurityContextHolder.getContext().getAuthentication().getName();
            User user = userService.updateProfile(
                email,
                body.get("firstName"),
                body.get("lastName"),
                body.get("phone")
            );
            return ResponseEntity.ok(user);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Schimba parola userului logat
    @PutMapping("/change-password")
    public ResponseEntity<?> changePassword(@RequestBody Map<String, String> body) {
        try {
            String email = SecurityContextHolder.getContext().getAuthentication().getName();
            userService.changePassword(
                email,
                body.get("currentPassword"),
                body.get("newPassword")
            );
            return ResponseEntity.ok(Map.of("message", "Parola a fost schimbata cu succes!"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
package com.banking.backend.controller;

import com.banking.backend.service.SmartSavingsService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/savings/round-up")
public class SmartSavingsController {

    /** multiple este null cand rotunjirea este dezactivata. */
    public record RoundUpSettings(Boolean enabled, Integer multiple) {}

    private final SmartSavingsService smartSavingsService;

    public SmartSavingsController(SmartSavingsService smartSavingsService) {
        this.smartSavingsService = smartSavingsService;
    }

    // Returneaza setarea de rotunjire a userului logat
    @GetMapping
    public ResponseEntity<?> getSettings() {
        try {
            return ResponseEntity.ok(toSettings(smartSavingsService.getRoundUpMultiple(currentEmail())));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Activeaza (cu multiplu 1, 5 sau 10) sau dezactiveaza rotunjirea
    @PutMapping
    public ResponseEntity<?> updateSettings(@RequestBody RoundUpSettings body) {
        try {
            if (body.enabled() == null) {
                return ResponseEntity.badRequest().body("Campul enabled este obligatoriu!");
            }
            if (!body.enabled()) {
                smartSavingsService.disableRoundUp(currentEmail());
                return ResponseEntity.ok(toSettings(null));
            }
            return ResponseEntity.ok(toSettings(
                smartSavingsService.enableRoundUp(currentEmail(), body.multiple())));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    private static RoundUpSettings toSettings(Integer multiple) {
        return new RoundUpSettings(multiple != null, multiple);
    }

    private static String currentEmail() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }
}

package com.banking.backend.controller;

import com.banking.backend.model.Deposit;
import com.banking.backend.service.DepositService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/deposits")
public class DepositController {

    private final DepositService depositService;

    public DepositController(DepositService depositService) {
        this.depositService = depositService;
    }

    // Creeaza un depozit nou pentru userul logat
    @PostMapping("/create")
    public ResponseEntity<?> createDeposit(@RequestBody Map<String, Object> body) {
        try {
            String email = SecurityContextHolder.getContext().getAuthentication().getName();

            String type = body.get("type") != null ? body.get("type").toString() : null;
            if (type == null || type.isBlank()) {
                return ResponseEntity.badRequest().body("Tipul depozitului este obligatoriu!");
            }

            Object amountRaw = body.get("amount");
            if (amountRaw == null) {
                return ResponseEntity.badRequest().body("Suma este obligatorie!");
            }
            BigDecimal amount = new BigDecimal(amountRaw.toString());

            Deposit deposit = depositService.createDeposit(email, type, amount);
            return ResponseEntity.ok(deposit);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Returneaza toate depozitele userului logat
    @GetMapping("/my")
    public ResponseEntity<?> getMyDeposits() {
        try {
            String email = SecurityContextHolder.getContext().getAuthentication().getName();
            List<Deposit> deposits = depositService.getDeposits(email);
            return ResponseEntity.ok(deposits);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Inchide un depozit
    @PostMapping("/{id}/close")
    public ResponseEntity<?> closeDeposit(@PathVariable Long id) {
        try {
            String email = SecurityContextHolder.getContext().getAuthentication().getName();
            Deposit deposit = depositService.closeDeposit(id, email);
            return ResponseEntity.ok(deposit);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}

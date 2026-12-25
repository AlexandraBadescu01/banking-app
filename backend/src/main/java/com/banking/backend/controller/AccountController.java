package com.banking.backend.controller;

import com.banking.backend.model.Account;
import com.banking.backend.service.AccountService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/accounts")
public class AccountController {

    private final AccountService accountService;

    public AccountController(AccountService accountService) {
        this.accountService = accountService;
    }

    // Creeaza un cont nou pentru userul logat
    @PostMapping("/create")
    public ResponseEntity<?> createAccount(@RequestBody Map<String, String> body) {
        try {
            String email = SecurityContextHolder.getContext().getAuthentication().getName();
            String type = body.get("type");

            if (type == null || type.isBlank()) {
                return ResponseEntity.badRequest().body("Tipul contului este obligatoriu (CURRENT sau SAVINGS)!");
            }

            Account account = accountService.createAccount(email, type);
            return ResponseEntity.ok(account);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Returneaza toate conturile userului logat
    @GetMapping("/my")
    public ResponseEntity<?> getMyAccounts() {
        try {
            String email = SecurityContextHolder.getContext().getAuthentication().getName();
            List<Account> accounts = accountService.getAccountsByEmail(email);
            return ResponseEntity.ok(accounts);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Returneaza soldul unui cont
    @GetMapping("/{id}/balance")
    public ResponseEntity<?> getBalance(@PathVariable Long id) {
        try {
            String email = SecurityContextHolder.getContext().getAuthentication().getName();
            Account account = accountService.getAccountById(id);

            if (!account.getUser().getEmail().equals(email)) {
                return ResponseEntity.status(403).body("Nu aveti acces la acest cont!");
            }

            return ResponseEntity.ok(Map.of(
                "id", account.getId(),
                "iban", account.getIban(),
                "balance", account.getBalance(),
                "currency", account.getCurrency()
            ));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}

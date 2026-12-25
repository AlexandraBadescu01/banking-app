package com.banking.backend.controller;

import com.banking.backend.model.Transaction;
import com.banking.backend.service.TransactionService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/transactions")
public class TransactionController {

    private final TransactionService transactionService;

    public TransactionController(TransactionService transactionService) {
        this.transactionService = transactionService;
    }

    // Transfer intre conturi
    @PostMapping("/transfer")
    public ResponseEntity<?> transfer(@RequestBody Map<String, Object> body) {
        try {
            String email = SecurityContextHolder.getContext().getAuthentication().getName();

            Long fromAccountId = Long.valueOf(body.get("fromAccountId").toString());
            Long toAccountId = Long.valueOf(body.get("toAccountId").toString());
            BigDecimal amount = new BigDecimal(body.get("amount").toString());
            String description = body.getOrDefault("description", "").toString();

            Transaction transaction = transactionService.transfer(
                email, fromAccountId, toAccountId, amount, description
            );
            return ResponseEntity.ok(transaction);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Istoric tranzactii pentru userul logat
    @GetMapping("/history")
    public ResponseEntity<?> getHistory() {
        try {
            String email = SecurityContextHolder.getContext().getAuthentication().getName();
            List<Transaction> history = transactionService.getHistory(email);
            return ResponseEntity.ok(history);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}

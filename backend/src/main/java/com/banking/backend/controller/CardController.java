package com.banking.backend.controller;

import com.banking.backend.model.Card;
import com.banking.backend.service.CardService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/cards")
public class CardController {

    private final CardService cardService;

    public CardController(CardService cardService) {
        this.cardService = cardService;
    }

    // Creeaza un card virtual nou pentru userul logat
    @PostMapping("/create")
    public ResponseEntity<?> createCard() {
        try {
            String email = SecurityContextHolder.getContext().getAuthentication().getName();
            Card card = cardService.createCard(email);
            return ResponseEntity.ok(card);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Returneaza toate cardurile userului logat
    @GetMapping("/my")
    public ResponseEntity<?> getMyCards() {
        try {
            String email = SecurityContextHolder.getContext().getAuthentication().getName();
            List<Card> cards = cardService.getCards(email);
            return ResponseEntity.ok(cards);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Ingheata un card
    @PostMapping("/{id}/freeze")
    public ResponseEntity<?> freezeCard(@PathVariable Long id) {
        try {
            String email = SecurityContextHolder.getContext().getAuthentication().getName();
            Card card = cardService.freezeCard(id, email);
            return ResponseEntity.ok(card);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Dezgheata un card
    @PostMapping("/{id}/unfreeze")
    public ResponseEntity<?> unfreezeCard(@PathVariable Long id) {
        try {
            String email = SecurityContextHolder.getContext().getAuthentication().getName();
            Card card = cardService.unfreezeCard(id, email);
            return ResponseEntity.ok(card);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Anuleaza un card
    @PostMapping("/{id}/cancel")
    public ResponseEntity<?> cancelCard(@PathVariable Long id) {
        try {
            String email = SecurityContextHolder.getContext().getAuthentication().getName();
            Card card = cardService.cancelCard(id, email);
            return ResponseEntity.ok(card);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Actualizeaza limitele unui card
    @PutMapping("/{id}/limits")
    public ResponseEntity<?> updateLimits(@PathVariable Long id,
                                          @RequestBody Map<String, Object> body) {
        try {
            String email = SecurityContextHolder.getContext().getAuthentication().getName();

            BigDecimal dailyLimit = body.get("dailyLimit") != null
                    ? new BigDecimal(body.get("dailyLimit").toString()) : null;
            BigDecimal monthlyLimit = body.get("monthlyLimit") != null
                    ? new BigDecimal(body.get("monthlyLimit").toString()) : null;

            Card card = cardService.updateLimits(id, email, dailyLimit, monthlyLimit);
            return ResponseEntity.ok(card);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}

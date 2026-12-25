package com.banking.backend.service;

import com.banking.backend.model.Account;
import com.banking.backend.model.Card;
import com.banking.backend.model.User;
import com.banking.backend.repository.AccountRepository;
import com.banking.backend.repository.CardRepository;
import com.banking.backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Random;

@Service
public class CardService {

    private final CardRepository cardRepository;
    private final AccountRepository accountRepository;
    private final UserRepository userRepository;
    private final Random random = new Random();

    public CardService(CardRepository cardRepository,
                       AccountRepository accountRepository,
                       UserRepository userRepository) {
        this.cardRepository = cardRepository;
        this.accountRepository = accountRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public Card createCard(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Userul nu a fost gasit!"));

        // Cardul se asociaza cu contul curent
        Account currentAccount = accountRepository.findByUser(user).stream()
                .filter(a -> a.getType() == Account.AccountType.CURRENT)
                .findFirst()
                .orElseThrow(() -> new RuntimeException("Nu exista un cont curent! Creati mai intai un cont CURRENT."));

        Card card = new Card();
        card.setUser(user);
        card.setAccount(currentAccount);
        card.setCardNumber(generateUniqueCardNumber());
        card.setMaskedNumber(maskCardNumber(card.getCardNumber()));
        card.setCvv(generateCvv());
        card.setExpiryDate(LocalDate.now().plusYears(3));
        card.setCardholderName(user.getFirstName().toUpperCase() + " " + user.getLastName().toUpperCase());
        card.setType(Card.CardType.VIRTUAL);
        card.setStatus(Card.CardStatus.ACTIVE);
        card.setDailyLimit(new BigDecimal("1000.00"));
        card.setMonthlyLimit(new BigDecimal("5000.00"));

        return cardRepository.save(card);
    }

    public List<Card> getCards(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Userul nu a fost gasit!"));
        return cardRepository.findByUser(user);
    }

    @Transactional
    public Card freezeCard(Long id, String email) {
        Card card = findCardForUser(id, email);

        if (card.getStatus() == Card.CardStatus.CANCELLED) {
            throw new RuntimeException("Cardul este anulat si nu poate fi modificat!");
        }
        if (card.getStatus() == Card.CardStatus.FROZEN) {
            throw new RuntimeException("Cardul este deja inghetat!");
        }

        card.setStatus(Card.CardStatus.FROZEN);
        return cardRepository.save(card);
    }

    @Transactional
    public Card unfreezeCard(Long id, String email) {
        Card card = findCardForUser(id, email);

        if (card.getStatus() == Card.CardStatus.CANCELLED) {
            throw new RuntimeException("Cardul este anulat si nu poate fi modificat!");
        }
        if (card.getStatus() == Card.CardStatus.ACTIVE) {
            throw new RuntimeException("Cardul este deja activ!");
        }

        card.setStatus(Card.CardStatus.ACTIVE);
        return cardRepository.save(card);
    }

    @Transactional
    public Card cancelCard(Long id, String email) {
        Card card = findCardForUser(id, email);

        if (card.getStatus() == Card.CardStatus.CANCELLED) {
            throw new RuntimeException("Cardul este deja anulat!");
        }

        card.setStatus(Card.CardStatus.CANCELLED);
        return cardRepository.save(card);
    }

    @Transactional
    public Card updateLimits(Long id, String email, BigDecimal dailyLimit, BigDecimal monthlyLimit) {
        Card card = findCardForUser(id, email);

        if (card.getStatus() == Card.CardStatus.CANCELLED) {
            throw new RuntimeException("Cardul este anulat si nu poate fi modificat!");
        }
        if (dailyLimit != null && dailyLimit.compareTo(BigDecimal.ZERO) <= 0) {
            throw new RuntimeException("Limita zilnica trebuie sa fie mai mare decat 0!");
        }
        if (monthlyLimit != null && monthlyLimit.compareTo(BigDecimal.ZERO) <= 0) {
            throw new RuntimeException("Limita lunara trebuie sa fie mai mare decat 0!");
        }
        if (dailyLimit != null && monthlyLimit != null
                && dailyLimit.compareTo(monthlyLimit) > 0) {
            throw new RuntimeException("Limita zilnica nu poate depasi limita lunara!");
        }

        if (dailyLimit != null)   card.setDailyLimit(dailyLimit);
        if (monthlyLimit != null) card.setMonthlyLimit(monthlyLimit);

        return cardRepository.save(card);
    }

    // ── Helpers ─────────────────────────────────────────────────

    private Card findCardForUser(Long id, String email) {
        Card card = cardRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Cardul nu a fost gasit!"));
        if (!card.getUser().getEmail().equals(email)) {
            throw new RuntimeException("Nu aveti permisiunea de a modifica acest card!");
        }
        return card;
    }

    private String generateUniqueCardNumber() {
        String number;
        do {
            number = generateCardNumber();
        } while (cardRepository.existsByCardNumber(number));
        return number;
    }

    private String generateCardNumber() {
        // Prefix BIN fictiv 4532 (Visa-style), urmat de 12 cifre aleatoare
        StringBuilder sb = new StringBuilder("4532");
        for (int i = 0; i < 12; i++) {
            sb.append(random.nextInt(10));
        }
        return sb.toString();
    }

    private String maskCardNumber(String number) {
        // **** **** **** XXXX
        String last4 = number.substring(12);
        return "**** **** **** " + last4;
    }

    private String generateCvv() {
        int cvv = 100 + random.nextInt(900);
        return String.valueOf(cvv);
    }
}

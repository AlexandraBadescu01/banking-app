package com.banking.backend.service;

import com.banking.backend.model.Account;
import com.banking.backend.model.User;
import com.banking.backend.repository.AccountRepository;
import com.banking.backend.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Random;

@Service
public class AccountService {

    private final AccountRepository accountRepository;
    private final UserRepository userRepository;

    public AccountService(AccountRepository accountRepository,
                          UserRepository userRepository) {
        this.accountRepository = accountRepository;
        this.userRepository = userRepository;
    }

    public Account createAccount(String email, String accountType) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Userul nu a fost gasit!"));

        Account.AccountType type;
        try {
            type = Account.AccountType.valueOf(accountType.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new RuntimeException("Tipul de cont invalid! Folositi CURRENT sau SAVINGS.");
        }

        Account account = new Account();
        account.setUser(user);
        account.setType(type);
        account.setIban(generateUniqueIban());
        account.setBalance(BigDecimal.ZERO);
        account.setCurrency("RON");

        return accountRepository.save(account);
    }

    public List<Account> getAccountsByEmail(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Userul nu a fost gasit!"));
        return accountRepository.findByUser(user);
    }

    public Account getAccountById(Long id) {
        return accountRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Contul nu a fost gasit!"));
    }

    private String generateUniqueIban() {
        String iban;
        do {
            iban = generateIban();
        } while (accountRepository.existsByIban(iban));
        return iban;
    }

    // Format: RO + 2 cifre control + BANK + 16 cifre
    private String generateIban() {
        Random random = new Random();
        int checkDigits = 10 + random.nextInt(90);
        StringBuilder accountNumber = new StringBuilder();
        for (int i = 0; i < 16; i++) {
            accountNumber.append(random.nextInt(10));
        }
        return "RO" + checkDigits + "BANK" + accountNumber;
    }
}

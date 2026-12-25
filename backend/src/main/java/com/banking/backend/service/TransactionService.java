package com.banking.backend.service;

import com.banking.backend.model.Account;
import com.banking.backend.model.Transaction;
import com.banking.backend.model.User;
import com.banking.backend.repository.AccountRepository;
import com.banking.backend.repository.TransactionRepository;
import com.banking.backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final AccountRepository accountRepository;
    private final UserRepository userRepository;
    private final SmartSavingsService smartSavingsService;

    public TransactionService(TransactionRepository transactionRepository,
                              AccountRepository accountRepository,
                              UserRepository userRepository,
                              SmartSavingsService smartSavingsService) {
        this.transactionRepository = transactionRepository;
        this.accountRepository = accountRepository;
        this.userRepository = userRepository;
        this.smartSavingsService = smartSavingsService;
    }

    @Transactional
    public Transaction transfer(String email, Long fromAccountId, Long toAccountId,
                                BigDecimal amount, String description) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new RuntimeException("Suma trebuie sa fie mai mare decat 0!");
        }

        Account fromAccount = accountRepository.findById(fromAccountId)
                .orElseThrow(() -> new RuntimeException("Contul sursa nu a fost gasit!"));

        Account toAccount = accountRepository.findById(toAccountId)
                .orElseThrow(() -> new RuntimeException("Contul destinatie nu a fost gasit!"));

        // Verifica ca userul logat detine contul sursa
        if (!fromAccount.getUser().getEmail().equals(email)) {
            throw new RuntimeException("Nu aveti permisiunea de a folosi acest cont!");
        }

        if (fromAccountId.equals(toAccountId)) {
            throw new RuntimeException("Contul sursa si destinatie nu pot fi identice!");
        }

        if (fromAccount.getBalance().compareTo(amount) < 0) {
            throw new RuntimeException("Fonduri insuficiente!");
        }

        fromAccount.setBalance(fromAccount.getBalance().subtract(amount));
        toAccount.setBalance(toAccount.getBalance().add(amount));

        accountRepository.save(fromAccount);
        accountRepository.save(toAccount);

        Transaction transaction = new Transaction();
        transaction.setFromAccount(fromAccount);
        transaction.setToAccount(toAccount);
        transaction.setAmount(amount);
        transaction.setType(Transaction.TransactionType.TRANSFER);
        transaction.setDescription(description);
        transaction.setStatus("COMPLETED");

        Transaction saved = transactionRepository.save(transaction);

        // Rotunjirea ruleaza in aceeasi tranzactie DB cu transferul
        smartSavingsService.applyRoundUp(fromAccount, toAccount, amount);

        return saved;
    }

    public List<Transaction> getHistory(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Userul nu a fost gasit!"));

        List<Account> accounts = accountRepository.findByUser(user);
        if (accounts.isEmpty()) {
            return List.of();
        }

        return transactionRepository.findByAccounts(accounts);
    }
}

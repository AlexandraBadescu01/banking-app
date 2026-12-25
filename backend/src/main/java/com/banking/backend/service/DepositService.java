package com.banking.backend.service;

import com.banking.backend.model.Account;
import com.banking.backend.model.Deposit;
import com.banking.backend.model.User;
import com.banking.backend.repository.AccountRepository;
import com.banking.backend.repository.DepositRepository;
import com.banking.backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

@Service
public class DepositService {

    private final DepositRepository depositRepository;
    private final AccountRepository accountRepository;
    private final UserRepository userRepository;

    public DepositService(DepositRepository depositRepository,
                          AccountRepository accountRepository,
                          UserRepository userRepository) {
        this.depositRepository = depositRepository;
        this.accountRepository = accountRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public Deposit createDeposit(String email, String typeName, BigDecimal amount) {
        AmountValidator.requireValid(amount);

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Userul nu a fost gasit!"));

        Deposit.DepositType type;
        try {
            type = Deposit.DepositType.valueOf(typeName.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new RuntimeException("Tipul depozitului invalid! Valori acceptate: FLEXIBIL, STANDARD, PLUS, PREMIUM.");
        }

        // Gasim contul de economii al userului
        Account savingsAccount = accountRepository.findSavingsAccountId(email)
                .flatMap(this::lockAccount)
                .orElseThrow(() -> new RuntimeException("Nu exista un cont de economii! Creati mai intai un cont SAVINGS."));

        if (savingsAccount.getBalance().compareTo(amount) < 0) {
            throw new RuntimeException("Fonduri insuficiente in contul de economii!");
        }

        // Scadem suma din contul de economii
        savingsAccount.setBalance(savingsAccount.getBalance().subtract(amount));
        accountRepository.save(savingsAccount);

        // Cream depozitul
        Deposit deposit = new Deposit();
        deposit.setUser(user);
        deposit.setAccount(savingsAccount);
        deposit.setType(type);
        deposit.setAmount(amount);
        deposit.setInterestRate(interestRateFor(type));
        deposit.setDurationMonths(durationFor(type));
        deposit.setStartDate(LocalDate.now());
        deposit.setEndDate(endDateFor(type));
        deposit.setStatus(Deposit.DepositStatus.ACTIVE);
        deposit.setAccumulatedInterest(BigDecimal.ZERO);

        return depositRepository.save(deposit);
    }

    public List<Deposit> getDeposits(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Userul nu a fost gasit!"));
        return depositRepository.findByUser(user);
    }

    @Transactional
    public Deposit closeDeposit(Long id, String email) {
        Deposit deposit = depositRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new RuntimeException("Depozitul nu a fost gasit!"));

        if (!deposit.getUser().getEmail().equals(email)) {
            throw new RuntimeException("Nu aveti permisiunea de a inchide acest depozit!");
        }

        if (deposit.getStatus() == Deposit.DepositStatus.CLOSED) {
            throw new RuntimeException("Depozitul este deja inchis!");
        }

        boolean isFlexibil = deposit.getType() == Deposit.DepositType.FLEXIBIL;
        boolean isAtMaturity = deposit.getEndDate() != null
                && !LocalDate.now().isBefore(deposit.getEndDate());

        if (!isFlexibil && !isAtMaturity) {
            throw new RuntimeException(
                "Depozitul poate fi inchis doar la scadenta (" + deposit.getEndDate() + ")!"
            );
        }

        BigDecimal interest = calculateInterest(deposit);
        BigDecimal totalReturn = deposit.getAmount().add(interest);

        // Adaugam suma + dobanda inapoi in contul de economii
        Account account = lockAccount(deposit.getAccount().getId())
                .orElseThrow(() -> new RuntimeException("Contul nu a fost gasit!"));
        account.setBalance(account.getBalance().add(totalReturn));
        accountRepository.save(account);

        deposit.setAccumulatedInterest(interest);
        deposit.setStatus(Deposit.DepositStatus.CLOSED);
        return depositRepository.save(deposit);
    }

    // ── Helpers ─────────────────────────────────────────────────

    private Optional<Account> lockAccount(Long id) {
        return accountRepository.findAllForUpdate(List.of(id)).stream().findFirst();
    }

    private double interestRateFor(Deposit.DepositType type) {
        return switch (type) {
            case FLEXIBIL -> 2.0;
            case STANDARD -> 4.0;
            case PLUS     -> 6.0;
            case PREMIUM  -> 8.0;
        };
    }

    private int durationFor(Deposit.DepositType type) {
        return switch (type) {
            case FLEXIBIL -> 0;
            case STANDARD -> 3;
            case PLUS     -> 6;
            case PREMIUM  -> 12;
        };
    }

    private LocalDate endDateFor(Deposit.DepositType type) {
        if (type == Deposit.DepositType.FLEXIBIL) return null;
        return LocalDate.now().plusMonths(durationFor(type));
    }

    private BigDecimal calculateInterest(Deposit deposit) {
        BigDecimal rate = BigDecimal.valueOf(deposit.getInterestRate() / 100.0);

        if (deposit.getType() == Deposit.DepositType.FLEXIBIL) {
            // Dobanda calculata zilnic: suma * rata * zile_elapsed / 365
            long days = ChronoUnit.DAYS.between(deposit.getStartDate(), LocalDate.now());
            if (days <= 0) return BigDecimal.ZERO;
            return deposit.getAmount()
                    .multiply(rate)
                    .multiply(BigDecimal.valueOf(days))
                    .divide(BigDecimal.valueOf(365), 2, RoundingMode.HALF_UP);
        }

        // Dobanda pe durata fixa: suma * rata * luni / 12
        return deposit.getAmount()
                .multiply(rate)
                .multiply(BigDecimal.valueOf(deposit.getDurationMonths()))
                .divide(BigDecimal.valueOf(12), 2, RoundingMode.HALF_UP);
    }
}

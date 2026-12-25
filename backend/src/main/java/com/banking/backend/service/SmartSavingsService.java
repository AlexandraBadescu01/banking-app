package com.banking.backend.service;

import com.banking.backend.model.Account;
import com.banking.backend.model.Transaction;
import com.banking.backend.model.User;
import com.banking.backend.repository.AccountRepository;
import com.banking.backend.repository.TransactionRepository;
import com.banking.backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.Optional;
import java.util.Set;

@Service
public class SmartSavingsService {

    public static final Set<Integer> ALLOWED_MULTIPLES = Set.of(1, 5, 10);

    private final UserRepository userRepository;
    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;

    public SmartSavingsService(UserRepository userRepository,
                               AccountRepository accountRepository,
                               TransactionRepository transactionRepository) {
        this.userRepository = userRepository;
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
    }

    /** Multiplul ales de user sau null daca rotunjirea este dezactivata. */
    public Integer getRoundUpMultiple(String email) {
        return findUser(email).getRoundUpMultiple();
    }

    @Transactional
    public Integer enableRoundUp(String email, Integer multiple) {
        if (multiple == null || !ALLOWED_MULTIPLES.contains(multiple)) {
            throw new RuntimeException("Multiplul de rotunjire trebuie sa fie 1, 5 sau 10 lei!");
        }

        User user = findUser(email);
        if (findSavingsAccount(user).isEmpty()) {
            throw new RuntimeException("Nu exista un cont de economii! Creati mai intai un cont SAVINGS.");
        }

        user.setRoundUpMultiple(multiple);
        userRepository.save(user);
        return multiple;
    }

    @Transactional
    public void disableRoundUp(String email) {
        User user = findUser(email);
        user.setRoundUpMultiple(null);
        userRepository.save(user);
    }

    /**
     * Muta diferenta pana la urmatorul multiplu din contul sursa in contul de economii.
     * Se apeleaza dupa ce suma transferului a fost scazuta din contul sursa, obligatoriu
     * in tranzactia DB a transferului. Cand rotunjirea nu se poate aplica, nu face nimic.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public void applyRoundUp(Account fromAccount, Account toAccount, BigDecimal amount) {
        User user = fromAccount.getUser();
        Integer multiple = user.getRoundUpMultiple();
        if (multiple == null) {
            return;
        }

        // Fara rotunjire la transferuri intre conturile proprii
        if (user.getId().equals(toAccount.getUser().getId())) {
            return;
        }

        // Banii trimisi direct din economii nu au unde sa fie rotunjiti
        if (fromAccount.getType() == Account.AccountType.SAVINGS) {
            return;
        }

        BigDecimal difference = roundUpDifference(amount, multiple);
        if (difference.signum() == 0 || fromAccount.getBalance().compareTo(difference) < 0) {
            return;
        }

        Account savingsAccount = findSavingsAccount(user).orElse(null);
        if (savingsAccount == null) {
            return;
        }

        fromAccount.setBalance(fromAccount.getBalance().subtract(difference));
        savingsAccount.setBalance(savingsAccount.getBalance().add(difference));
        accountRepository.save(fromAccount);
        accountRepository.save(savingsAccount);

        Transaction roundUp = new Transaction();
        roundUp.setFromAccount(fromAccount);
        roundUp.setToAccount(savingsAccount);
        roundUp.setAmount(difference);
        // Nu adaugam un tip nou: constrangerea CHECK din bazele existente nu e
        // actualizata de ddl-auto=update si ar respinge valoarea.
        roundUp.setType(Transaction.TransactionType.TRANSFER);
        roundUp.setDescription("Rotunjire Smart Savings");
        roundUp.setStatus("COMPLETED");
        transactionRepository.save(roundUp);
    }

    /** Diferenta pana la urmatorul multiplu; zero daca suma este deja multiplu. */
    static BigDecimal roundUpDifference(BigDecimal amount, int multiple) {
        BigDecimal step = BigDecimal.valueOf(multiple);
        return amount.divide(step, 0, RoundingMode.CEILING).multiply(step).subtract(amount);
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Userul nu a fost gasit!"));
    }

    // Daca userul are mai multe conturi de economii, il folosim mereu pe cel mai vechi
    private Optional<Account> findSavingsAccount(User user) {
        return accountRepository.findByUser(user).stream()
                .filter(a -> a.getType() == Account.AccountType.SAVINGS)
                .min(Comparator.comparing(Account::getId));
    }
}

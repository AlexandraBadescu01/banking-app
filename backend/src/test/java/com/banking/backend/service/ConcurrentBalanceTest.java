package com.banking.backend.service;

import com.banking.backend.model.Account;
import com.banking.backend.model.Account.AccountType;
import com.banking.backend.model.Deposit;
import com.banking.backend.model.User;
import com.banking.backend.repository.AccountRepository;
import com.banking.backend.repository.DepositRepository;
import com.banking.backend.repository.TransactionRepository;
import com.banking.backend.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Operatii simultane pe aceleasi conturi: niciun ban nu se pierde si nu apar deadlock-uri. */
@SpringBootTest
@ActiveProfiles("test")
@Timeout(60)
class ConcurrentBalanceTest {

    private static final String ANA = "ana@example.com";
    private static final String DAN = "dan@example.com";

    @Autowired private TransactionService transactionService;
    @Autowired private SmartSavingsService smartSavingsService;
    @Autowired private DepositService depositService;
    @Autowired private UserRepository userRepository;
    @Autowired private AccountRepository accountRepository;
    @Autowired private TransactionRepository transactionRepository;
    @Autowired private DepositRepository depositRepository;

    private Account anaCurrent;
    private Account anaSavings;
    private Account danCurrent;

    @BeforeEach
    void setUp() {
        User ana = user(ANA);
        anaCurrent = account(ana, AccountType.CURRENT, "1000.00");
        anaSavings = account(ana, AccountType.SAVINGS, "1000.00");
        danCurrent = account(user(DAN), AccountType.CURRENT, "1000.00");
    }

    @AfterEach
    void cleanUp() {
        transactionRepository.deleteAll();
        depositRepository.deleteAll();
        accountRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void oppositeTransfersAndDepositsKeepExactBalances() throws Exception {
        smartSavingsService.enableRoundUp(ANA, 10);
        List<Callable<Object>> tasks = new ArrayList<>();
        for (int i = 0; i < 20; i++) {
            tasks.add(() -> transfer(ANA, anaCurrent, danCurrent, "9.00"));   // + 1.00 in economii
            tasks.add(() -> transfer(DAN, danCurrent, anaSavings, "2.00"));
            tasks.add(() -> depositService.createDeposit(ANA, "FLEXIBIL", new BigDecimal("3.00")));
        }

        assertThat(runTogether(tasks)).isEmpty();

        assertBalance(anaCurrent, "800.00");    // 1000 - 20 * 10
        assertBalance(danCurrent, "1140.00");   // 1000 + 20 * 9 - 20 * 2
        assertBalance(anaSavings, "1000.00");   // 1000 + 20 * 1 + 20 * 2 - 20 * 3
    }

    @Test
    void parallelTransfersCannotOverspend() throws Exception {
        List<Callable<Object>> tasks = new ArrayList<>();
        for (int i = 0; i < 10; i++) {
            tasks.add(() -> transfer(ANA, anaCurrent, danCurrent, "300.00"));
        }

        assertThat(runTogether(tasks)).hasSize(7)
                .allSatisfy(e -> assertThat(e).hasMessageContaining("Fonduri insuficiente"));

        assertBalance(anaCurrent, "100.00");
        assertBalance(danCurrent, "1900.00");
    }

    @Test
    void depositIsPaidBackOnlyOnce() throws Exception {
        Deposit deposit = depositService.createDeposit(ANA, "FLEXIBIL", new BigDecimal("100.00"));
        List<Callable<Object>> tasks = new ArrayList<>();
        for (int i = 0; i < 8; i++) {
            tasks.add(() -> depositService.closeDeposit(deposit.getId(), ANA));
        }

        assertThat(runTogether(tasks)).hasSize(7)
                .allSatisfy(e -> assertThat(e).hasMessageContaining("deja inchis"));

        assertBalance(anaSavings, "1000.00");
    }

    @Test
    void depositRejectsMoreThanTwoDecimals() {
        assertThatThrownBy(() -> depositService.createDeposit(ANA, "FLEXIBIL", new BigDecimal("10.005")))
                .hasMessageContaining("2 zecimale");

        assertBalance(anaSavings, "1000.00");
    }

    /** Porneste toate operatiile deodata si intoarce erorile aparute. */
    private static List<Throwable> runTogether(List<Callable<Object>> tasks) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(tasks.size());
        try {
            CountDownLatch start = new CountDownLatch(1);
            List<Future<Object>> futures = tasks.stream().map(task -> pool.submit(() -> {
                start.await();
                return task.call();
            })).toList();
            start.countDown();

            List<Throwable> errors = new ArrayList<>();
            for (Future<Object> future : futures) {
                try {
                    future.get();
                } catch (ExecutionException e) {
                    errors.add(e.getCause());
                }
            }
            return errors;
        } finally {
            pool.shutdownNow();
        }
    }

    private Object transfer(String email, Account from, Account to, String amount) {
        return transactionService.transfer(email, from.getId(), to.getId(), new BigDecimal(amount), "");
    }

    private void assertBalance(Account account, String expected) {
        assertThat(accountRepository.findById(account.getId()).orElseThrow().getBalance())
                .isEqualByComparingTo(expected);
    }

    private User user(String email) {
        User user = new User();
        user.setEmail(email);
        user.setPassword("nefolosit");
        user.setFirstName("Test");
        user.setLastName("Test");
        return userRepository.save(user);
    }

    private Account account(User owner, AccountType type, String balance) {
        Account account = new Account();
        account.setUser(owner);
        account.setType(type);
        account.setIban("RO" + UUID.randomUUID());
        account.setBalance(new BigDecimal(balance));
        return accountRepository.save(account);
    }
}

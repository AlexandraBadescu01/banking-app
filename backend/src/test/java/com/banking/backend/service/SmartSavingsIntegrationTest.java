package com.banking.backend.service;

import com.banking.backend.model.Account;
import com.banking.backend.model.Account.AccountType;
import com.banking.backend.model.Transaction;
import com.banking.backend.model.User;
import com.banking.backend.repository.AccountRepository;
import com.banking.backend.repository.TransactionRepository;
import com.banking.backend.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.transaction.IllegalTransactionStateException;

import java.math.BigDecimal;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.doThrow;

/** Transferuri cu rotunjire, cu tranzactii DB reale pe H2. */
@SpringBootTest
@ActiveProfiles("test")
class SmartSavingsIntegrationTest {

    private static final String EMAIL = "ana@example.com";

    @Autowired private TransactionService transactionService;
    @Autowired private SmartSavingsService smartSavingsService;
    @Autowired private UserRepository userRepository;
    @Autowired private AccountRepository accountRepository;
    @MockitoSpyBean private TransactionRepository transactionRepository;

    private User ana;
    private Account current;
    private Account savings;
    private Account external;

    @BeforeEach
    void setUp() {
        ana = user(EMAIL);
        current = account(ana, AccountType.CURRENT, "100.00");
        savings = account(ana, AccountType.SAVINGS, "0.00");
        external = account(user("dan@example.com"), AccountType.CURRENT, "0.00");
    }

    @AfterEach
    void cleanUp() {
        transactionRepository.deleteAll();
        accountRepository.deleteAll();
        userRepository.deleteAll();
    }

    @ParameterizedTest
    @CsvSource({
        "1,  12.30, 0.70",
        "5,  12.30, 2.70",
        "10, 12.30, 7.70",
        "10, 0.01,  9.99",
        "5,  15.01, 4.99",
    })
    void movesDifferenceToSavings(int multiple, BigDecimal amount, BigDecimal difference) {
        smartSavingsService.enableRoundUp(EMAIL, multiple);

        Transaction result = transfer(current, external, amount);

        assertThat(result.getAmount()).isEqualByComparingTo(amount);
        assertBalance(current, new BigDecimal("100.00").subtract(amount).subtract(difference));
        assertBalance(external, amount);
        assertBalance(savings, difference);

        assertThat(transactionService.getHistory(EMAIL)).hasSize(2)
                .filteredOn(t -> t.getToAccount().getId().equals(savings.getId()))
                .singleElement()
                .satisfies(t -> {
                    assertThat(t.getFromAccount().getId()).isEqualTo(current.getId());
                    assertThat(t.getAmount()).isEqualByComparingTo(difference);
                });
    }

    @Test
    void doesNothingWhenDisabled() {
        smartSavingsService.enableRoundUp(EMAIL, 10);
        smartSavingsService.disableRoundUp(EMAIL);

        transfer(current, external, new BigDecimal("12.30"));

        assertNoRoundUp("87.70");
    }

    @Test
    void doesNothingWhenAmountIsAlreadyAMultiple() {
        smartSavingsService.enableRoundUp(EMAIL, 5);

        transfer(current, external, new BigDecimal("15.00"));

        assertNoRoundUp("85.00");
    }

    @Test
    void roundsWhenRemainingBalanceIsExactlyEnough() {
        smartSavingsService.enableRoundUp(EMAIL, 10);

        transfer(current, external, new BigDecimal("91.00"));

        assertBalance(savings, new BigDecimal("9.00"));
        assertBalance(current, BigDecimal.ZERO);
    }

    @Test
    void transferSucceedsWithoutRoundUpWhenFundsAreInsufficient() {
        current.setBalance(new BigDecimal("99.99"));
        accountRepository.save(current);
        smartSavingsService.enableRoundUp(EMAIL, 10);

        // Raman 8.99 lei, dar rotunjirea ar cere 9.00
        transfer(current, external, new BigDecimal("91.00"));

        assertNoRoundUp("8.99");
        assertBalance(external, new BigDecimal("91.00"));
    }

    @Test
    void doesNotRoundTransfersBetweenOwnAccounts() {
        Account secondCurrent = account(ana, AccountType.CURRENT, "0.00");
        smartSavingsService.enableRoundUp(EMAIL, 10);

        transfer(current, secondCurrent, new BigDecimal("12.30"));

        assertNoRoundUp("87.70");
    }

    @Test
    void doesNotRoundTransfersFromSavings() {
        savings.setBalance(new BigDecimal("50.00"));
        accountRepository.save(savings);
        smartSavingsService.enableRoundUp(EMAIL, 10);

        transfer(savings, external, new BigDecimal("12.30"));

        assertBalance(savings, new BigDecimal("37.70"));
        assertThat(transactionRepository.count()).isEqualTo(1);
    }

    @Test
    void usesOnlyTheSendersSetting() {
        account(external.getUser(), AccountType.SAVINGS, "0.00");
        smartSavingsService.enableRoundUp("dan@example.com", 10);

        transfer(current, external, new BigDecimal("12.30"));

        assertNoRoundUp("87.70");
    }

    @Test
    void failureWhileRoundingRollsBackTheWholeTransfer() {
        smartSavingsService.enableRoundUp(EMAIL, 10);
        doThrow(new IllegalStateException("eroare simulata")).when(transactionRepository)
                .save(argThat(t -> t != null && t.getToAccount().getId().equals(savings.getId())));

        assertThatThrownBy(() -> transfer(current, external, new BigDecimal("12.30")))
                .hasMessageContaining("eroare simulata");

        assertBalance(current, new BigDecimal("100.00"));
        assertBalance(external, BigDecimal.ZERO);
        assertBalance(savings, BigDecimal.ZERO);
        assertThat(transactionRepository.count()).isZero();
    }

    @Test
    void roundUpCannotRunOutsideATransaction() {
        assertThatThrownBy(() -> smartSavingsService.applyRoundUp(current, external, savings, BigDecimal.ONE))
                .isInstanceOf(IllegalTransactionStateException.class);
    }

    private Transaction transfer(Account from, Account to, BigDecimal amount) {
        return transactionService.transfer(EMAIL, from.getId(), to.getId(), amount, "");
    }

    private void assertNoRoundUp(String expectedCurrentBalance) {
        assertBalance(current, new BigDecimal(expectedCurrentBalance));
        assertBalance(savings, BigDecimal.ZERO);
        assertThat(transactionRepository.count()).isEqualTo(1);
    }

    private void assertBalance(Account account, BigDecimal expected) {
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

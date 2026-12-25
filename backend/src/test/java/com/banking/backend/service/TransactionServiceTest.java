package com.banking.backend.service;

import com.banking.backend.model.Account;
import com.banking.backend.model.Transaction;
import com.banking.backend.model.User;
import com.banking.backend.repository.AccountRepository;
import com.banking.backend.repository.TransactionRepository;
import com.banking.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TransactionServiceTest {

    private static final String EMAIL = "ana@example.com";

    @Mock private TransactionRepository transactionRepository;
    @Mock private AccountRepository accountRepository;
    @Mock private UserRepository userRepository;
    @Mock private SmartSavingsService smartSavingsService;
    @InjectMocks private TransactionService transactionService;

    private User ana;
    private Account source;
    private Account destination;

    @BeforeEach
    void setUp() {
        ana = user(1L, EMAIL);
        source = account(10L, ana, "100.00");
        destination = account(20L, user(2L, "dan@example.com"), "5.50");
        lenient().when(accountRepository.findById(10L)).thenReturn(Optional.of(source));
        lenient().when(accountRepository.findById(20L)).thenReturn(Optional.of(destination));
        lenient().when(transactionRepository.save(any())).thenAnswer(i -> i.getArgument(0));
    }

    @Test
    void transferMovesMoneyAndRecordsTransaction() {
        Transaction result = transactionService.transfer(EMAIL, 10L, 20L, new BigDecimal("30.25"), "chirie");

        assertThat(source.getBalance()).isEqualByComparingTo("69.75");
        assertThat(destination.getBalance()).isEqualByComparingTo("35.75");
        verify(accountRepository).save(source);
        verify(accountRepository).save(destination);

        assertThat(result.getFromAccount()).isSameAs(source);
        assertThat(result.getToAccount()).isSameAs(destination);
        assertThat(result.getAmount()).isEqualByComparingTo("30.25");
        assertThat(result.getType()).isEqualTo(Transaction.TransactionType.TRANSFER);
        assertThat(result.getDescription()).isEqualTo("chirie");
        assertThat(result.getStatus()).isEqualTo("COMPLETED");
        verify(smartSavingsService).applyRoundUp(source, destination, new BigDecimal("30.25"));
    }

    @Test
    void transferCanUseEntireBalance() {
        transactionService.transfer(EMAIL, 10L, 20L, new BigDecimal("100.00"), "");

        assertThat(source.getBalance()).isEqualByComparingTo("0");
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"0", "-1.00"})
    void rejectsMissingOrNonPositiveAmount(BigDecimal amount) {
        assertRejected(10L, 20L, amount, "mai mare decat 0");
    }

    @Test
    void rejectsInsufficientFunds() {
        assertRejected(10L, 20L, new BigDecimal("100.01"), "Fonduri insuficiente");
    }

    @Test
    void rejectsSourceAccountOwnedBySomeoneElse() {
        assertRejected(20L, 10L, BigDecimal.ONE, "permisiunea");
    }

    @Test
    void rejectsSameSourceAndDestination() {
        assertRejected(10L, 10L, BigDecimal.ONE, "identice");
    }

    @Test
    void rejectsUnknownAccounts() {
        assertRejected(99L, 20L, BigDecimal.ONE, "Contul sursa nu a fost gasit");
        assertRejected(10L, 99L, BigDecimal.ONE, "Contul destinatie nu a fost gasit");
    }

    @Test
    void historyReturnsTransactionsOfAllUserAccounts() {
        List<Transaction> expected = List.of(new Transaction());
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(ana));
        when(accountRepository.findByUser(ana)).thenReturn(List.of(source));
        when(transactionRepository.findByAccounts(List.of(source))).thenReturn(expected);

        assertThat(transactionService.getHistory(EMAIL)).isEqualTo(expected);
    }

    @Test
    void historyIsEmptyWithoutAccounts() {
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(ana));
        when(accountRepository.findByUser(ana)).thenReturn(List.of());

        assertThat(transactionService.getHistory(EMAIL)).isEmpty();
        verifyNoInteractions(transactionRepository);
    }

    @Test
    void historyRejectsUnknownUser() {
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> transactionService.getHistory(EMAIL)).hasMessageContaining("Userul nu a fost gasit");
    }

    private void assertRejected(Long from, Long to, BigDecimal amount, String message) {
        assertThatThrownBy(() -> transactionService.transfer(EMAIL, from, to, amount, ""))
                .hasMessageContaining(message);

        assertThat(source.getBalance()).isEqualByComparingTo("100.00");
        assertThat(destination.getBalance()).isEqualByComparingTo("5.50");
        verify(accountRepository, never()).save(any());
        verifyNoInteractions(transactionRepository, smartSavingsService);
    }

    private static User user(Long id, String email) {
        User user = new User();
        user.setId(id);
        user.setEmail(email);
        return user;
    }

    private static Account account(Long id, User owner, String balance) {
        Account account = new Account();
        account.setId(id);
        account.setUser(owner);
        account.setType(Account.AccountType.CURRENT);
        account.setBalance(new BigDecimal(balance));
        return account;
    }
}

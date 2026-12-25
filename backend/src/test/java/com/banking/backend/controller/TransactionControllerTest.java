package com.banking.backend.controller;

import com.banking.backend.model.Account;
import com.banking.backend.model.User;
import com.banking.backend.repository.AccountRepository;
import com.banking.backend.repository.TransactionRepository;
import com.banking.backend.repository.UserRepository;
import com.banking.backend.security.JwtService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.UUID;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Transferul si istoricul nu dezvaluie soldul celeilalte persoane. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TransactionControllerTest {

    private static final String[] VISIBLE_FIELDS = {"id", "type", "iban", "currency"};

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private UserRepository userRepository;
    @Autowired private AccountRepository accountRepository;
    @Autowired private TransactionRepository transactionRepository;

    private Account ana;
    private Account dan;

    @BeforeEach
    void setUp() {
        ana = account("ana@example.com");
        dan = account("dan@example.com");
    }

    @AfterEach
    void cleanUp() {
        transactionRepository.deleteAll();
        accountRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void transferAndHistoryShowOnlyIdentificationFields() throws Exception {
        mockMvc.perform(post("/api/transactions/transfer").header("Authorization", bearer("ana@example.com"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fromAccountId\":" + ana.getId() + ",\"toAccountId\":" + dan.getId()
                                + ",\"amount\":10}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.toAccount.iban").value(dan.getIban()))
                .andExpect(jsonPath("$.toAccount.keys()", containsInAnyOrder(VISIBLE_FIELDS)));

        for (String email : new String[] {"ana@example.com", "dan@example.com"}) {
            mockMvc.perform(get("/api/transactions/history").header("Authorization", bearer(email)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$[0].fromAccount.iban").value(ana.getIban()))
                    .andExpect(jsonPath("$[0].fromAccount.keys()", containsInAnyOrder(VISIBLE_FIELDS)))
                    .andExpect(jsonPath("$[0].toAccount.keys()", containsInAnyOrder(VISIBLE_FIELDS)));
        }
    }

    private String bearer(String email) {
        return "Bearer " + jwtService.generateToken(email);
    }

    private Account account(String email) {
        User user = new User();
        user.setEmail(email);
        user.setPassword("nefolosit");
        user.setFirstName("Test");
        user.setLastName("Test");
        Account account = new Account();
        account.setUser(userRepository.save(user));
        account.setType(Account.AccountType.CURRENT);
        account.setIban("RO" + UUID.randomUUID());
        account.setBalance(new BigDecimal("100.00"));
        return accountRepository.save(account);
    }
}

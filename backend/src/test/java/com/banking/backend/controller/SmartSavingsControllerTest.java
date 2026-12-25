package com.banking.backend.controller;

import com.banking.backend.model.User;
import com.banking.backend.repository.AccountRepository;
import com.banking.backend.repository.UserRepository;
import com.banking.backend.security.JwtService;
import com.banking.backend.service.AccountService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SmartSavingsControllerTest {

    private static final String EMAIL = "ana@example.com";
    private static final String URL = "/api/savings/round-up";

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private AccountService accountService;
    @Autowired private UserRepository userRepository;
    @Autowired private AccountRepository accountRepository;

    @BeforeEach
    void setUp() {
        User user = new User();
        user.setEmail(EMAIL);
        user.setPassword("nefolosit");
        user.setFirstName("Ana");
        user.setLastName("Test");
        userRepository.save(user);
    }

    @AfterEach
    void cleanUp() {
        accountRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void isDisabledByDefault() throws Exception {
        assertSettings(false, null);
    }

    @ParameterizedTest
    @ValueSource(ints = {1, 5, 10})
    void enablesThenDisables(int multiple) throws Exception {
        accountService.createAccount(EMAIL, "SAVINGS");

        update("{\"enabled\":true,\"multiple\":" + multiple + "}").andExpect(status().isOk());
        assertSettings(true, multiple);

        update("{\"enabled\":false}").andExpect(status().isOk());
        assertSettings(false, null);
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "{\"enabled\":true,\"multiple\":2}",
        "{\"enabled\":true,\"multiple\":0}",
        "{\"enabled\":true,\"multiple\":-5}",
        "{\"enabled\":true}",
        "{\"multiple\":5}",
    })
    void rejectsInvalidSettings(String body) throws Exception {
        accountService.createAccount(EMAIL, "SAVINGS");

        update(body).andExpect(status().isBadRequest());
        assertSettings(false, null);
    }

    @Test
    void requiresASavingsAccount() throws Exception {
        accountService.createAccount(EMAIL, "CURRENT");

        update("{\"enabled\":true,\"multiple\":5}").andExpect(status().isBadRequest());
        assertSettings(false, null);
    }

    @Test
    void requiresAuthentication() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isForbidden());
        mockMvc.perform(put(URL).contentType(MediaType.APPLICATION_JSON).content("{\"enabled\":false}"))
                .andExpect(status().isForbidden());
    }

    private ResultActions update(String body) throws Exception {
        return mockMvc.perform(put(URL).header("Authorization", bearer())
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private void assertSettings(boolean enabled, Integer multiple) throws Exception {
        mockMvc.perform(get(URL).header("Authorization", bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(enabled))
                .andExpect(jsonPath("$.multiple").value(multiple));
    }

    private String bearer() {
        return "Bearer " + jwtService.generateToken(EMAIL);
    }
}

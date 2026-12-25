package com.banking.backend.controller;

import com.banking.backend.model.User;
import com.banking.backend.repository.UserRepository;
import com.banking.backend.security.JwtService;
import com.banking.backend.service.EmailService;
import com.banking.backend.service.UserService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.function.Consumer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class UserControllerTest {

    private static final String EMAIL = "ana@example.com";

    private static final String PASSWORD = UUID.randomUUID().toString();

    @Autowired private MockMvc mockMvc;
    @Autowired private BCryptPasswordEncoder passwordEncoder;
    @Autowired private JwtService jwtService;
    @Autowired private UserRepository userRepository;

    @Autowired private UserService userService;
    @MockitoBean private EmailService emailService;

    private User ana;

    @BeforeEach
    void setUp() {
        User user = new User();
        user.setEmail(EMAIL);
        user.setPassword(passwordEncoder.encode(PASSWORD));
        user.setFirstName("Ana");
        user.setLastName("Test");
        user.setEnabled(true);
        user.setTwoFactorCode("123456");
        user.setTwoFactorExpiry(LocalDateTime.now().plusMinutes(5));
        ana = userRepository.save(user);
    }

    @AfterEach
    void cleanUp() {
        userRepository.deleteAll();
    }

    @Test
    void usersCannotBeListedOrReadById() throws Exception {
        for (String url : new String[] {"/api/users", "/api/users/" + ana.getId()}) {
            mockMvc.perform(get(url).header("Authorization", "Bearer " + jwtService.generateToken(EMAIL)))
                    .andExpect(status().isNotFound());
        }
    }

    @Test
    void profileDoesNotExposeTwoFactorCode() throws Exception {
        mockMvc.perform(get("/api/users/profile")
                        .header("Authorization", "Bearer " + jwtService.generateToken(EMAIL)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(EMAIL))
                .andExpect(jsonPath("$.twoFactorCode").doesNotExist())
                .andExpect(jsonPath("$.twoFactorExpiry").doesNotExist())
                .andExpect(jsonPath("$.password").doesNotExist());
    }

    @Test
    void twoFactorCodeWorksOnlyOnce() throws Exception {
        verify("123456").andExpect(status().isOk());
        verify("123456").andExpect(status().isBadRequest());
    }

    @Test
    void codeStillWorksAfterFourWrongAttempts() throws Exception {
        for (int i = 0; i < 4; i++) {
            verify("000000").andExpect(status().isBadRequest());
        }
        verify("123456").andExpect(status().isOk());
    }

    @Test
    void codeIsCancelledAfterFiveWrongAttempts() throws Exception {
        for (int i = 0; i < 5; i++) {
            verify("000000").andExpect(status().isBadRequest());
        }
        verify("123456").andExpect(status().isBadRequest());
    }

    @Test
    void resendReplacesTheCodeAndIsLimited() throws Exception {
        resend().andExpect(status().isBadRequest());    // cod trimis acum mai putin de un minut
        verifyNoInteractions(emailService);

        for (int i = 0; i < 3; i++) {
            verify("000000");
            passCooldown();
            resend().andExpect(status().isOk());
        }
        passCooldown();
        resend().andExpect(status().isBadRequest());

        ArgumentCaptor<String> codes = ArgumentCaptor.forClass(String.class);
        Mockito.verify(emailService, times(3)).sendVerificationCode(eq(EMAIL), codes.capture());
        verify(codes.getValue()).andExpect(status().isOk());
    }

    @Test
    void resendRequiresAPendingLogin() throws Exception {
        verify("123456").andExpect(status().isOk());

        resend().andExpect(status().isBadRequest());
        verifyNoInteractions(emailService);
    }

    @Test
    void loginSendsAtMostOneCodePerMinute() throws Exception {
        login(PASSWORD).andExpect(status().isOk());
        verifyNoInteractions(emailService);
        verify("123456").andExpect(status().isOk());

        login(PASSWORD).andExpect(status().isOk());
        login(PASSWORD).andExpect(status().isOk());
        Mockito.verify(emailService, times(1)).sendVerificationCode(eq(EMAIL), any());
    }

    @Test
    void failedEmailCanBeRetriedImmediately() throws Exception {
        verify("123456").andExpect(status().isOk());
        doThrow(new IllegalStateException("smtp")).doNothing()
                .when(emailService).sendVerificationCode(any(), any());

        login(PASSWORD).andExpect(status().isBadRequest());
        login(PASSWORD).andExpect(status().isOk());
        Mockito.verify(emailService, times(2)).sendVerificationCode(eq(EMAIL), any());
    }

    @Test
    void loginIsLockedAfterTenWrongPasswordsAndUnlocksLater() throws Exception {
        for (int i = 0; i < 10; i++) {
            login("gresita").andExpect(status().isBadRequest());
        }
        login(PASSWORD).andExpect(status().isBadRequest())
                .andExpect(content().string(containsString("Prea multe incercari")));
        verify("123456").andExpect(status().isBadRequest());

        update(user -> user.setLoginLockedUntil(LocalDateTime.now().minusSeconds(1)));
        login(PASSWORD).andExpect(status().isOk());
    }

    @Test
    void wrongCodesCountTowardsTheLoginLockEvenWithNewCodes() throws Exception {
        for (int round = 0; round < 2; round++) {
            update(user -> {
                user.setTwoFactorCode("123456");
                user.setTwoFactorExpiry(LocalDateTime.now().plusMinutes(5));
            });
            for (int i = 0; i < 5; i++) {
                verify("000000").andExpect(status().isBadRequest());
            }
        }
        login(PASSWORD).andExpect(status().isBadRequest())
                .andExpect(content().string(containsString("Prea multe incercari")));
    }

    @Test
    void completeLoginResetsTheFailureCounter() throws Exception {
        for (int i = 0; i < 9; i++) {
            login("gresita").andExpect(status().isBadRequest());
        }
        verify("123456").andExpect(status().isOk());

        login("gresita").andExpect(status().isBadRequest());
        login(PASSWORD).andExpect(status().isOk());
    }

    @Test
    void simultaneousRequestsCanUseTheCodeOnlyOnce() throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(8);
        try {
            List<Callable<Boolean>> tasks =
                    Collections.nCopies(8, () -> userService.verifyTwoFactorCode(EMAIL, "123456"));
            int accepted = 0;
            for (Future<Boolean> result : pool.invokeAll(tasks)) {
                if (result.get()) accepted++;
            }
            assertThat(accepted).isEqualTo(1);
        } finally {
            pool.shutdownNow();
        }
    }

    @Test
    void twoFactorLoginStillWorksWithoutExposingTheCode() throws Exception {
        verify("123456")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.email").value(EMAIL))
                .andExpect(jsonPath("$.user.twoFactorCode").doesNotExist());
    }

    private ResultActions login(String password) throws Exception {
        return mockMvc.perform(post("/api/users/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + EMAIL + "\",\"password\":\"" + password + "\"}"));
    }

    private ResultActions resend() throws Exception {
        return mockMvc.perform(post("/api/users/resend-2fa").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + EMAIL + "\"}"));
    }

    private void passCooldown() {
        update(user -> user.setTwoFactorExpiry(user.getTwoFactorExpiry().minusMinutes(1)));
    }

    private void update(Consumer<User> change) {
        User user = userRepository.findByEmail(EMAIL).orElseThrow();
        change.accept(user);
        userRepository.save(user);
    }

    private ResultActions verify(String code) throws Exception {
        return mockMvc.perform(post("/api/users/verify-2fa").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + EMAIL + "\",\"code\":\"" + code + "\"}"));
    }
}

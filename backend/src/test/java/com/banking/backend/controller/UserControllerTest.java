package com.banking.backend.controller;

import com.banking.backend.model.User;
import com.banking.backend.repository.UserRepository;
import com.banking.backend.security.JwtService;
import com.banking.backend.service.EmailService;
import com.banking.backend.service.UserService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class UserControllerTest {

    private static final String EMAIL = "ana@example.com";

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private UserRepository userRepository;

    @Autowired private UserService userService;
    @MockitoBean private EmailService emailService;

    private User ana;

    @BeforeEach
    void setUp() {
        User user = new User();
        user.setEmail(EMAIL);
        user.setPassword("nefolosit");
        user.setFirstName("Ana");
        user.setLastName("Test");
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
    void newCodeResetsTheAttemptCounter() throws Exception {
        for (int i = 0; i < 4; i++) {
            verify("000000").andExpect(status().isBadRequest());
        }
        userService.sendTwoFactorCode(EMAIL);
        String newCode = userRepository.findByEmail(EMAIL).orElseThrow().getTwoFactorCode();

        verify(newCode.equals("000000") ? "000001" : "000000").andExpect(status().isBadRequest());
        verify(newCode).andExpect(status().isOk());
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

    private ResultActions verify(String code) throws Exception {
        return mockMvc.perform(post("/api/users/verify-2fa").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + EMAIL + "\",\"code\":\"" + code + "\"}"));
    }
}

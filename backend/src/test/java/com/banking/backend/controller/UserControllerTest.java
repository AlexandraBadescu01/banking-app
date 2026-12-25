package com.banking.backend.controller;

import com.banking.backend.model.User;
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

import java.time.LocalDateTime;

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
    void twoFactorLoginStillWorksWithoutExposingTheCode() throws Exception {
        mockMvc.perform(post("/api/users/verify-2fa").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + EMAIL + "\",\"code\":\"123456\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.email").value(EMAIL))
                .andExpect(jsonPath("$.user.twoFactorCode").doesNotExist());
    }
}

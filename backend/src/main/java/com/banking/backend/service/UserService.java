package com.banking.backend.service;

import com.banking.backend.model.User;
import com.banking.backend.repository.UserRepository;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Random;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final BCryptPasswordEncoder passwordEncoder;
    private final EmailService emailService;

    public UserService(UserRepository userRepository,
                       BCryptPasswordEncoder passwordEncoder,
                       EmailService emailService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
    }

    public User registerUser(String email, String password,
                             String firstName, String lastName) {
        if (userRepository.existsByEmail(email)) {
            throw new RuntimeException("Email-ul este deja folosit!");
        }

        User user = new User();
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(password));
        user.setFirstName(firstName);
        user.setLastName(lastName);
        user.setRole("USER");
        user.setEnabled(true);

        return userRepository.save(user);
    }

    public User loginUser(String email, String password) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Email sau parola gresite!"));

        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new RuntimeException("Email sau parola gresite!");
        }

        if (!user.isEnabled()) {
            throw new RuntimeException("Contul nu este activ!");
        }

        return user;
    }

    public void sendTwoFactorCode(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Userul nu a fost gasit!"));

        String code = String.format("%06d", new Random().nextInt(999999));

        user.setTwoFactorCode(code);
        user.setTwoFactorExpiry(LocalDateTime.now().plusMinutes(5));
        userRepository.save(user);

        try {
            emailService.sendVerificationCode(email, code);
        } catch (Exception e) {
            System.out.println("Eroare la email: " + e.getMessage());
            throw new RuntimeException("Nu s-a putut trimite emailul: " + e.getMessage());
        }
    }

    public boolean verifyTwoFactorCode(String email, String code) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Userul nu a fost gasit!"));

        if (user.getTwoFactorCode() == null || user.getTwoFactorExpiry() == null) {
            return false;
        }

        if (LocalDateTime.now().isAfter(user.getTwoFactorExpiry())) {
            return false;
        }

        return user.getTwoFactorCode().equals(code);
    }

    public User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Userul nu a fost gasit!"));
    }

    public User updateProfile(String email, String firstName, String lastName, String phone) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Userul nu a fost gasit!"));

        if (firstName != null && !firstName.isBlank()) user.setFirstName(firstName);
        if (lastName  != null && !lastName.isBlank())  user.setLastName(lastName);
        if (phone     != null)                          user.setPhone(phone);

        return userRepository.save(user);
    }

    public void changePassword(String email, String currentPassword, String newPassword) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Userul nu a fost gasit!"));

        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new RuntimeException("Parola actuala este incorecta!");
        }

        if (newPassword == null || newPassword.length() < 6) {
            throw new RuntimeException("Parola noua trebuie sa aiba cel putin 6 caractere!");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }
}
package com.banking.backend.service;

import com.banking.backend.model.User;
import com.banking.backend.repository.UserRepository;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;

@Service
public class UserService {

    public static final int MAX_TWO_FACTOR_ATTEMPTS = 5;
    static final int MAX_TWO_FACTOR_RESENDS = 3;
    static final int MAX_LOGIN_FAILURES = 10;

    private static final Duration CODE_VALIDITY = Duration.ofMinutes(5);
    private static final Duration CODE_COOLDOWN = Duration.ofMinutes(1);
    private static final Duration LOGIN_LOCK = Duration.ofMinutes(15);
    private static final SecureRandom RANDOM = new SecureRandom();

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

    /**
     * Verifica parola si trimite codul 2FA. Erorile nu anuleaza tranzactia, altfel
     * incercarile gresite nu ar ramane numarate.
     */
    @Transactional(noRollbackFor = RuntimeException.class)
    public User login(String email, String password) {
        User user = userRepository.findByEmailForUpdate(email)
                .orElseThrow(() -> new RuntimeException("Email sau parola gresite!"));

        requireNotLocked(user);

        if (password == null || !passwordEncoder.matches(password, user.getPassword())) {
            registerFailedAttempt(user);
            throw new RuntimeException("Email sau parola gresite!");
        }

        if (!user.isEnabled()) {
            throw new RuntimeException("Contul nu este activ!");
        }

        // Daca tocmai am trimis un cod, acela ramane valabil: cel mult un email pe minut
        if (!hasActiveCode(user) || secondsUntilNewCode(user) <= 0) {
            user.setTwoFactorResends(0);
            sendNewCode(user);
        }
        return user;
    }

    /** Retrimiterea nu cere parola, deci e permisa doar cat timp exista un cod activ. */
    @Transactional(noRollbackFor = RuntimeException.class)
    public void resendTwoFactorCode(String email) {
        User user = userRepository.findByEmailForUpdate(email)
                .filter(this::hasActiveCode)
                .orElseThrow(() -> new RuntimeException("Codul nu poate fi retrimis. Autentificati-va din nou!"));

        requireNotLocked(user);

        int resends = orZero(user.getTwoFactorResends());
        if (resends >= MAX_TWO_FACTOR_RESENDS) {
            throw new RuntimeException("Ati cerut prea multe coduri. Autentificati-va din nou!");
        }

        long wait = secondsUntilNewCode(user);
        if (wait > 0) {
            throw new RuntimeException("Puteti cere un cod nou peste " + wait + " secunde.");
        }

        user.setTwoFactorResends(resends + 1);
        sendNewCode(user);
    }

    private void sendNewCode(User user) {
        String code = String.format("%06d", RANDOM.nextInt(1_000_000));

        user.setTwoFactorCode(code);
        user.setTwoFactorExpiry(LocalDateTime.now().plus(CODE_VALIDITY));
        user.setTwoFactorFailedAttempts(0);

        try {
            emailService.sendVerificationCode(user.getEmail(), code);
        } catch (Exception e) {
            clearTwoFactorCode(user);
            System.out.println("Eroare la email: " + e.getMessage());
            throw new RuntimeException("Nu s-a putut trimite emailul: " + e.getMessage());
        }
    }

    private boolean hasActiveCode(User user) {
        return user.getTwoFactorCode() != null && user.getTwoFactorExpiry() != null
                && !LocalDateTime.now().isAfter(user.getTwoFactorExpiry());
    }

    private long secondsUntilNewCode(User user) {
        LocalDateTime sentAt = user.getTwoFactorExpiry().minus(CODE_VALIDITY);
        return Duration.between(LocalDateTime.now(), sentAt.plus(CODE_COOLDOWN)).toSeconds();
    }

    private void requireNotLocked(User user) {
        LocalDateTime now = LocalDateTime.now();
        if (user.getLoginLockedUntil() != null && now.isBefore(user.getLoginLockedUntil())) {
            long minutes = Duration.between(now, user.getLoginLockedUntil()).toMinutes() + 1;
            throw new RuntimeException("Prea multe incercari gresite. Incercati din nou peste " + minutes + " min.");
        }
    }

    private void registerFailedAttempt(User user) {
        int failed = orZero(user.getFailedLoginAttempts()) + 1;
        if (failed >= MAX_LOGIN_FAILURES) {
            user.setLoginLockedUntil(LocalDateTime.now().plus(LOGIN_LOCK));
            user.setFailedLoginAttempts(0);
            clearTwoFactorCode(user);
        } else {
            user.setFailedLoginAttempts(failed);
        }
    }

    private static int orZero(Integer value) {
        return value == null ? 0 : value;
    }

    /** Codul e de unica folosinta si se anuleaza dupa prea multe incercari gresite. */
    @Transactional
    public boolean verifyTwoFactorCode(String email, String code) {
        User user = userRepository.findByEmailForUpdate(email)
                .orElseThrow(() -> new RuntimeException("Userul nu a fost gasit!"));

        requireNotLocked(user);

        if (!hasActiveCode(user)) {
            return false;
        }

        if (user.getTwoFactorCode().equals(code)) {
            clearTwoFactorCode(user);
            user.setFailedLoginAttempts(0);
            user.setLoginLockedUntil(null);
            return true;
        }

        int failed = orZero(user.getTwoFactorFailedAttempts()) + 1;
        if (failed >= MAX_TWO_FACTOR_ATTEMPTS) {
            clearTwoFactorCode(user);
        } else {
            user.setTwoFactorFailedAttempts(failed);
        }
        registerFailedAttempt(user);
        return false;
    }

    private void clearTwoFactorCode(User user) {
        user.setTwoFactorCode(null);
        user.setTwoFactorExpiry(null);
        user.setTwoFactorFailedAttempts(null);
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
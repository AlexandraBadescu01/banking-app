package com.banking.backend.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import org.hibernate.annotations.DynamicUpdate;
import java.time.LocalDateTime;

// Se scriu doar coloanele modificate, ca o salvare de profil sa nu suprascrie starea 2FA
@DynamicUpdate
@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String email;

    @JsonIgnore
    @Column(nullable = false)
    private String password;

    @Column(nullable = false)
    private String firstName;

    @Column(nullable = false)
    private String lastName;

    private String phone;

    @Column(nullable = false)
    private String role = "USER";

    @Column(nullable = false)
    private boolean enabled = false;

    private LocalDateTime createdAt;

    // Codul 2FA nu se trimite niciodata in raspunsuri
    @JsonIgnore
    private String twoFactorCode;
    @JsonIgnore
    private LocalDateTime twoFactorExpiry;
    // Incercari gresite pentru codul curent; null = 0 (coloana noua, nullable pentru userii existenti)
    @JsonIgnore
    private Integer twoFactorFailedAttempts;
    @JsonIgnore
    private Integer twoFactorResends;

    // Parole si coduri gresite de la ultima autentificare completa; null = 0
    @JsonIgnore
    private Integer failedLoginAttempts;
    @JsonIgnore
    private LocalDateTime loginLockedUntil;

    // Smart savings: multiplul de rotunjire (1, 5 sau 10 lei); null = dezactivat.
    // Coloana ramane nullable ca ddl-auto=update sa o poata adauga peste userii existenti.
    @JsonIgnore
    private Integer roundUpMultiple;

    @PrePersist
    public void prePersist() {
        this.createdAt = LocalDateTime.now();
    }

    // Getters si Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public String getFirstName() { return firstName; }
    public void setFirstName(String firstName) { this.firstName = firstName; }

    public String getLastName() { return lastName; }
    public void setLastName(String lastName) { this.lastName = lastName; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public String getTwoFactorCode() { return twoFactorCode; }
    public void setTwoFactorCode(String twoFactorCode) { this.twoFactorCode = twoFactorCode; }

    public LocalDateTime getTwoFactorExpiry() { return twoFactorExpiry; }
    public void setTwoFactorExpiry(LocalDateTime twoFactorExpiry) { this.twoFactorExpiry = twoFactorExpiry; }

    public Integer getTwoFactorFailedAttempts() { return twoFactorFailedAttempts; }
    public void setTwoFactorFailedAttempts(Integer attempts) { this.twoFactorFailedAttempts = attempts; }

    public Integer getTwoFactorResends() { return twoFactorResends; }
    public void setTwoFactorResends(Integer twoFactorResends) { this.twoFactorResends = twoFactorResends; }

    public Integer getFailedLoginAttempts() { return failedLoginAttempts; }
    public void setFailedLoginAttempts(Integer attempts) { this.failedLoginAttempts = attempts; }

    public LocalDateTime getLoginLockedUntil() { return loginLockedUntil; }
    public void setLoginLockedUntil(LocalDateTime loginLockedUntil) { this.loginLockedUntil = loginLockedUntil; }

    public Integer getRoundUpMultiple() { return roundUpMultiple; }
    public void setRoundUpMultiple(Integer roundUpMultiple) { this.roundUpMultiple = roundUpMultiple; }
}

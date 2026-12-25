package com.banking.backend.repository;

import com.banking.backend.model.Account;
import com.banking.backend.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AccountRepository extends JpaRepository<Account, Long> {
    List<Account> findByUser(User user);
    boolean existsByIban(String iban);
}

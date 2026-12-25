package com.banking.backend.repository;

import com.banking.backend.model.Deposit;
import com.banking.backend.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DepositRepository extends JpaRepository<Deposit, Long> {
    List<Deposit> findByUser(User user);
    List<Deposit> findByUserAndStatus(User user, Deposit.DepositStatus status);
}

package com.banking.backend.repository;

import com.banking.backend.model.Deposit;
import com.banking.backend.model.User;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface DepositRepository extends JpaRepository<Deposit, Long> {
    List<Deposit> findByUser(User user);

    /** Blocheaza depozitul, ca doua cereri simultane sa nu il poata inchide de doua ori. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT d FROM Deposit d WHERE d.id = :id")
    Optional<Deposit> findByIdForUpdate(@Param("id") Long id);

    List<Deposit> findByUserAndStatus(User user, Deposit.DepositStatus status);
}

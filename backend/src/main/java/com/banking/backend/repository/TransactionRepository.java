package com.banking.backend.repository;

import com.banking.backend.model.Account;
import com.banking.backend.model.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    @Query("SELECT t FROM Transaction t WHERE t.fromAccount = :account OR t.toAccount = :account ORDER BY t.createdAt DESC")
    List<Transaction> findByAccount(@Param("account") Account account);

    @Query("SELECT t FROM Transaction t WHERE t.fromAccount IN :accounts OR t.toAccount IN :accounts ORDER BY t.createdAt DESC")
    List<Transaction> findByAccounts(@Param("accounts") List<Account> accounts);
}

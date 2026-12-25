package com.banking.backend.repository;

import com.banking.backend.model.Account;
import com.banking.backend.model.User;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface AccountRepository extends JpaRepository<Account, Long> {
    List<Account> findByUser(User user);

    /**
     * Blocheaza conturile pana la finalul tranzactiei, ca soldul citit sa nu poata fi modificat
     * in paralel. Toate conturile unei operatii se cer dintr-un singur apel: ordinea fixa dupa id
     * evita deadlock-urile. Conturile nu trebuie incarcate inainte in aceeasi tranzactie,
     * altfel Hibernate intoarce soldul vechi.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT a FROM Account a WHERE a.id IN :ids ORDER BY a.id")
    List<Account> findAllForUpdate(@Param("ids") Collection<Long> ids);

    /** Id-ul celui mai vechi cont de economii al userului, fara a incarca entitatea. */
    @Query("SELECT MIN(a.id) FROM Account a WHERE a.user.email = :email AND a.type = SAVINGS")
    Optional<Long> findSavingsAccountId(@Param("email") String email);

    boolean existsByIban(String iban);
}

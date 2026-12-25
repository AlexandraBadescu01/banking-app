package com.banking.backend.repository;

import com.banking.backend.model.Card;
import com.banking.backend.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CardRepository extends JpaRepository<Card, Long> {
    List<Card> findByUser(User user);
    List<Card> findByUserAndStatus(User user, Card.CardStatus status);
    boolean existsByCardNumber(String cardNumber);
}

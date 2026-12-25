package com.banking.backend.service;

import java.math.BigDecimal;

final class AmountValidator {

    private AmountValidator() {}

    /** Suma trebuie sa fie pozitiva si exprimabila exact in bani (cel mult 2 zecimale). */
    static void requireValid(BigDecimal amount) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new RuntimeException("Suma trebuie sa fie mai mare decat 0!");
        }
        if (amount.stripTrailingZeros().scale() > 2) {
            throw new RuntimeException("Suma poate avea cel mult 2 zecimale!");
        }
    }
}

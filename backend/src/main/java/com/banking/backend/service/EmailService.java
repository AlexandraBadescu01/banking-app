package com.banking.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private final JavaMailSender mailSender;
    private final String fromEmail;

    public EmailService(JavaMailSender mailSender,
                        @Value("${spring.mail.username}") String fromEmail) {
        this.mailSender = mailSender;
        this.fromEmail = fromEmail;
    }

    public void sendVerificationCode(String toEmail, String code) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromEmail);
        message.setTo(toEmail);
        message.setSubject("Nexus Bank - Cod de verificare");
        message.setText(
            "Bună!\n\n" +
            "Codul tău de verificare pentru Nexus Bank este:\n\n" +
            "🔐 " + code + "\n\n" +
            "Codul este valabil 5 minute.\n\n" +
            "Nexus Bank"
        );
        mailSender.send(message);
    }
}
package com.example.AutomateEmailSenderAgent.service;

import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class EmailSenderService {
    private final JavaMailSender mailSender;

    public void sendEmail(String to, String subject, String body, String messageId) {
        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, "UTF-8");

            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(body);

            if (messageId != null && !messageId.isBlank()) {
                mimeMessage.setHeader("Message-ID", messageId);
            }
            mailSender.send(mimeMessage);
        } catch (Exception e) {
            throw new RuntimeException("Mail Not Sent : " + e);
        }
    }
}

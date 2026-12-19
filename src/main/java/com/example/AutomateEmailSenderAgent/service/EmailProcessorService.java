package com.example.AutomateEmailSenderAgent.service;

import com.example.AutomateEmailSenderAgent.dto.GenerateReplyResponse;
import com.example.AutomateEmailSenderAgent.model.Conversation;
import com.example.AutomateEmailSenderAgent.repository.ConversationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class EmailProcessorService {

    private final EmailListenerService listenerService;
    private final ConversationRepository repository;
    private final ConversationService conversationService;
    private final AiEmailWriterService aiService;

    @Value("${spring.mail.username:Sudhanshu}")
    private String ownerEmail;

    @Value("${app.owner-name:Sudhanshu}")
    private String ownerName;

    @Scheduled(fixedDelay = 60000)
    public void processReplies() {
        System.out.println("Checking Inbox...");

        listenerService.pollUnreadEmails(incoming -> {
            Conversation original = repository.findByMessageId(incoming.inReplyTo())
                    .orElse(null);

            if (original == null) {
                System.out.println("No matching thread found");
                return false;
            }

            String cleanBody = ConversationService.stripQuotedReply(incoming.body());

            Conversation incomingRecord = Conversation.builder()
                    .threadId(original.getThreadId())
                    .customerEmail(original.getCustomerEmail())
                    .subject(incoming.subject())
                    .message(cleanBody)
                    .role("user")
                    .status("received")
                    .messageId(incoming.messageId())
                    .build();
            repository.save(incomingRecord);

            String context = conversationService.buildConversationContext(
                    original.getThreadId(),
                    ownerName,
                    ownerEmail
            );

            GenerateReplyResponse reply = aiService.generateReply(
                    original.getThreadId(),
                    ownerName,
                    ownerEmail,
                    original.getCustomerEmail(),
                    context
            );

            String replyMessageId = "<" + UUID.randomUUID() + "@emailagent.com>";
            String replySubject = original.getSubject() != null && original.getSubject().startsWith("Re:")
                    ? original.getSubject()
                    : "Re: " + (original.getSubject() != null ? original.getSubject() : "");

            Conversation draft = Conversation.builder()
                    .threadId(original.getThreadId())
                    .customerEmail(original.getCustomerEmail())
                    .subject(replySubject)
                    .message(reply.getReply())
                    .role("agent")
                    .status("draft")
                    .messageId(replyMessageId)
                    .build();

            repository.save(draft);
            System.out.println("AI Draft Generated");
            return true;
        });
    }
}

package com.example.AutomateEmailSenderAgent.service;

import com.example.AutomateEmailSenderAgent.dto.ConversationResponse;
import com.example.AutomateEmailSenderAgent.dto.GenerateEmailResponse;
import com.example.AutomateEmailSenderAgent.model.Conversation;
import com.example.AutomateEmailSenderAgent.repository.ConversationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ConversationService {

    private final ConversationRepository repository;
    private final EmailSenderService emailSenderService;
    private final AiEmailWriterService aiEmailWriterService;

    public void sendAndSaveEmail(String email, String subject, String body, String threadId) {
        String actualThreadId = (threadId == null || threadId.isBlank())
                ? UUID.randomUUID().toString()
                : threadId;

        String messageId = "<" + UUID.randomUUID() + "@emailagent.com>";

        emailSenderService.sendEmail(
                email,
                subject,
                body,
                messageId
        );

        Conversation conversation = Conversation.builder()
                .customerEmail(email)
                .subject(subject)
                .message(body)
                .role("agent")
                .status("sent")
                .threadId(actualThreadId)
                .messageId(messageId)
                .build();

        repository.save(conversation);
    }

    private ConversationResponse mapToResponse(Conversation userSaved) {
        ConversationResponse response = new ConversationResponse();
        response.setId(userSaved.getId());
        response.setEmail(userSaved.getCustomerEmail());
        response.setSubject(userSaved.getSubject());
        response.setMessage(userSaved.getMessage());
        response.setRole(userSaved.getRole());
        response.setStatus(userSaved.getStatus());
        response.setThreadId(userSaved.getThreadId());
        response.setTimestamp(userSaved.getTimestamp());
        return response;
    }

    public Conversation saveDraft(String email, String subject, String body, String threadId) {
        String actualThreadId = threadId == null || threadId.isBlank()
                ? UUID.randomUUID().toString()
                : threadId;

        String messageId = "<" + UUID.randomUUID() + "@emailagent.com>";

        Conversation conversation = Conversation.builder()
                .customerEmail(email)
                .subject(subject)
                .message(body)
                .role("agent")
                .status("draft")
                .threadId(actualThreadId)
                .messageId(messageId)
                .build();

        return repository.save(conversation);
    }

    public ConversationResponse sendDraft(Integer conversationId) {
        Conversation draft = repository.findById(conversationId)
                .orElseThrow(() -> new RuntimeException("Draft not found"));

        String messageId = (draft.getMessageId() == null || draft.getMessageId().isBlank())
                ? "<" + UUID.randomUUID() + "@emailagent.com>"
                : draft.getMessageId();

        emailSenderService.sendEmail(
                draft.getCustomerEmail(),
                draft.getSubject(),
                draft.getMessage(),
                messageId
        );

        draft.setMessageId(messageId);
        draft.setStatus("sent");
        Conversation saved = repository.save(draft);
        return mapToResponse(saved);
    }

    public List<ConversationResponse> getConversationByEmail(String email) {
        return repository.findByCustomerEmailOrderByTimestampAsc(email).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<ConversationResponse> findThread(String threadId) {
        return repository.findByThreadIdOrderByTimestampAsc(threadId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<ConversationResponse> getDrafts() {
        return repository
                .findByStatusOrderByTimestampDesc("draft")
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    public List<ConversationResponse> getSentEmails() {
        return repository
                .findByStatusOrderByTimestampDesc("sent")
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    public String buildConversationContext(String threadId) {
        return buildConversationContext(threadId, null, null);
    }

    public String buildConversationContext(String threadId, String ownerName, String ownerEmail) {
        List<Conversation> conversations = repository.findByThreadIdOrderByTimestampAsc(threadId);

        String senderLabel = (ownerName != null && !ownerName.isBlank())
                ? ownerName + (ownerEmail != null && !ownerEmail.isBlank() ? " <" + ownerEmail + ">" : "")
                : (ownerEmail != null && !ownerEmail.isBlank() ? ownerEmail : "Account Owner");

        StringBuilder context = new StringBuilder();
        for (Conversation conversation : conversations) {
            if ("draft".equalsIgnoreCase(conversation.getStatus())) {
                continue;
            }

            boolean isOurs = "agent".equalsIgnoreCase(conversation.getRole())
                    || "sent".equalsIgnoreCase(conversation.getStatus());

            String cleanMessage = isOurs
                    ? safeText(conversation.getMessage())
                    : stripQuotedReply(conversation.getMessage());

            if (isOurs) {
                context.append("[SENT BY YOU (").append(senderLabel).append(") TO ")
                        .append(safeText(conversation.getCustomerEmail())).append("]\n");
            } else {
                context.append("[RECEIVED FROM RECIPIENT (")
                        .append(safeText(conversation.getCustomerEmail())).append(") TO YOU (")
                        .append(senderLabel).append(")]\n");
            }

            if (conversation.getSubject() != null && !conversation.getSubject().isBlank()) {
                context.append("Subject: ").append(conversation.getSubject().trim()).append("\n");
            }
            context.append(cleanMessage).append("\n\n");
        }
        return context.toString().trim();
    }

    public static String stripQuotedReply(String rawMessage) {
        if (rawMessage == null || rawMessage.isBlank()) {
            return "";
        }

        String normalized = rawMessage.replace("\r\n", "\n");
        String[] lines = normalized.split("\n");
        StringBuilder cleaned = new StringBuilder();

        for (int i = 0; i < lines.length; i++) {
            String trimmed = lines[i].trim();
            String nextTrimmed = (i + 1 < lines.length) ? lines[i + 1].trim() : "";

            if (trimmed.matches("^On .+ wrote:$")
                    || (trimmed.startsWith("On ") && nextTrimmed.equals("wrote:"))
                    || (trimmed.startsWith("On ") && nextTrimmed.endsWith("wrote:"))
                    || trimmed.startsWith("-----Original Message-----")
                    || trimmed.startsWith("________________________________")) {
                break;
            }
            if (trimmed.startsWith(">")) {
                continue;
            }
            cleaned.append(lines[i]).append("\n");
        }

        String result = cleaned.toString().trim();
        return result.isEmpty() ? rawMessage.trim() : result;
    }

    private String safeText(String val) {
        return val != null ? val.trim() : "";
    }

    public ConversationResponse refineDraft(Integer draftId, String instructions) {
        Conversation draft = repository.findById(draftId)
                .orElseThrow(() -> new RuntimeException("Draft Not Found."));

        GenerateEmailResponse response =
                aiEmailWriterService.refineDraft(draft.getSubject(), draft.getMessage(), instructions);

        draft.setSubject(response.getSubject());
        draft.setMessage(response.getBody());
        draft.setStatus("draft");

        Conversation updatedDraft = repository.save(draft);
        return mapToResponse(updatedDraft);
    }

    public void deleteDraft(Integer id) {
        Conversation draft = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Draft Not found."));

        repository.delete(draft);
    }
}

package com.example.AutomateEmailSenderAgent.service;

import com.example.AutomateEmailSenderAgent.dto.GenerateEmailResponse;
import com.example.AutomateEmailSenderAgent.dto.GenerateReplyResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AiEmailWriterService {

    private final RestTemplate restTemplate;

    @Value("${groq.api.key}")
    private String apiKey;

    @Value("${groq.api.url}")
    private String apiUrl;

    @Value("${groq.model:qwen/qwen3.8-27b}")
    private String model;

    public GenerateEmailResponse generateEmail(String prompt) {
        String systemPrompt = """
                You are a Professional Email Assistant.

                Rules:
                1. You can ONLY generate, improve, rewrite, refine, summarize, or reply to emails (including drafting an email on any topic requested by the user).
                2. If the user request is completely unrelated to email writing or email communication (e.g. math, coding, general trivia), return exactly:

                Subject: Not Applicable

                Body:
                Sorry, I can only help with email generation, email refinement, and email replies.

                3. Always return your response in this exact format with no extra commentary:

                Subject: <subject>

                Body:
                <body>
                """;

        return callGroqAndParse(systemPrompt, "User Request:\n" + prompt);
    }

    public GenerateReplyResponse generateReply(String threadId, String context) {
        return generateReply(threadId, "the sender", "", "", context);
    }

    public GenerateReplyResponse generateReply(
            String threadId,
            String ownerName,
            String ownerEmail,
            String customerEmail,
            String context
    ) {
        String safeOwnerName = (ownerName != null && !ownerName.isBlank()) ? ownerName.trim() : "Sender";
        String safeOwnerEmail = (ownerEmail != null && !ownerEmail.isBlank()) ? ownerEmail.trim() : "our account";
        String safeCustomer = (customerEmail != null && !customerEmail.isBlank()) ? customerEmail.trim() : "the recipient";

        String systemPrompt = """
                You are a Professional Email Reply Assistant writing ON BEHALF OF %s (%s).

                CRITICAL PERSPECTIVE RULES:
                1. You are drafting a reply FROM %s (%s) TO %s.
                2. Messages labeled [SENT BY YOU] in the history were written earlier by %s.
                3. Messages labeled [RECEIVED FROM RECIPIENT] in the history were sent by %s.
                4. Read the latest [RECEIVED FROM RECIPIENT] message and reply naturally from %s's perspective.
                5. NEVER swap roles, NEVER impersonate %s, and NEVER sign the email with the recipient's name. Always sign off as %s.
                6. Keep the reply concise, polite, accurate to what actually happened in the thread, and context-aware.
                7. If the conversation does not contain a valid email discussion, return:

                Subject: Not Applicable

                Body:
                Sorry, I can only generate replies for email conversations.

                8. Always return your response in this exact format with no extra commentary:

                Subject: <subject>

                Body:
                <body>
                """.formatted(
                safeOwnerName, safeOwnerEmail,
                safeOwnerName, safeOwnerEmail, safeCustomer,
                safeOwnerName,
                safeCustomer,
                safeOwnerName,
                safeCustomer,
                safeOwnerName
        );

        String userPrompt = "Email Thread History (oldest to newest):\n\n" + context;
        GenerateEmailResponse response = callGroqAndParse(systemPrompt, userPrompt);
        return new GenerateReplyResponse(threadId, response.getBody());
    }

    public GenerateEmailResponse refineDraft(String subject, String message, String instructions) {
        String systemPrompt = """
                You are a Professional Email Assistant.
                You can ONLY improve, edit, translate, or rewrite email content according to the user's instruction.

                If the instruction is completely unrelated to email writing, return:

                Subject: Not Applicable

                Body:
                Sorry, I can only assist with email-related tasks.

                Preserve the original sender/recipient perspective unless instructed otherwise.
                Always return your response in this exact format with no extra commentary:

                Subject: <subject>

                Body:
                <body>
                """;

        String userPrompt = """
                Instruction:
                %s

                Current Subject:
                %s

                Current Email:
                %s
                """.formatted(instructions, subject, message);

        return callGroqAndParse(systemPrompt, userPrompt);
    }

    @SuppressWarnings("unchecked")
    private GenerateEmailResponse callGroqAndParse(String systemPrompt, String userPrompt) {
        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("model", model);
        requestBody.put("max_tokens", 512);
        requestBody.put("messages", List.of(
                Map.of("role", "system", "content", systemPrompt),
                Map.of("role", "user", "content", userPrompt)
        ));

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(apiKey);
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

        ResponseEntity<Map> response = restTemplate.exchange(
                apiUrl,
                HttpMethod.POST,
                entity,
                Map.class
        );

        Map<?, ?> responseBody = response.getBody();
        if (responseBody == null || !(responseBody.get("choices") instanceof List<?> choices) || choices.isEmpty()) {
            throw new IllegalStateException("Empty response received from Groq API");
        }

        Map<?, ?> firstChoice = (Map<?, ?>) choices.get(0);
        Map<?, ?> message = (Map<?, ?>) firstChoice.get("message");
        if (message == null || message.get("content") == null) {
            throw new IllegalStateException("Missing message content in Groq API response");
        }

        String aiResponse = message.get("content").toString()
                .replaceAll("(?s)<think>.*?</think>", "")
                .trim();

        return parseSubjectAndBody(aiResponse);
    }

    GenerateEmailResponse parseSubjectAndBody(String aiResponse) {
        String subject = "";
        String body = aiResponse != null ? aiResponse.trim() : "";

        if (body.startsWith("Subject:")) {
            String[] parts = body.split("\\R", 2);
            subject = parts[0]
                    .replaceFirst("^Subject:\\s*", "")
                    .trim();
            body = parts.length > 1
                    ? parts[1].replaceFirst("^\\s*Body:\\s*", "").trim()
                    : "";
        }

        return new GenerateEmailResponse(subject, body);
    }
}

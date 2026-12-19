package com.example.AutomateEmailSenderAgent.controller;

import com.example.AutomateEmailSenderAgent.dto.*;
import com.example.AutomateEmailSenderAgent.service.AiEmailWriterService;
import com.example.AutomateEmailSenderAgent.service.ConversationService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/email")
@RequiredArgsConstructor
public class UserController {

    private final ConversationService conversationService;
    private final AiEmailWriterService aiEmailWriterService;

    @Value("${spring.mail.username:}")
    private String ownerEmail;

    @Value("${app.owner-name:Sudhanshu}")
    private String ownerName;

    @PostMapping("/send")
    public ResponseEntity<String> sendEmail(@RequestBody SendEmailRequest request) {
        conversationService.sendAndSaveEmail(
                request.getTo(),
                request.getSubject(),
                request.getBody(),
                request.getThreadId());
        return ResponseEntity.ok("Email Sent Successfully");
    }

    @GetMapping("/conversations/{email}")
    public List<ConversationResponse> getConversation(@PathVariable String email) {
        return conversationService.getConversationByEmail(email);
    }

    @GetMapping("/thread/{threadId}")
    public List<ConversationResponse> getThread(@PathVariable String threadId) {
        return conversationService.findThread(threadId);
    }

    @PostMapping("/generate")
    public GenerateEmailResponse generateEmail(@RequestBody GenerateEmailRequest request) {
        return aiEmailWriterService.generateEmail(request.getPrompt());
    }

    @PostMapping("/generate-save")
    public GenerateEmailResponse generateAndSave(@RequestBody GenerateAndSaveRequest request) {
        GenerateEmailResponse draft = aiEmailWriterService.generateEmail(request.getPrompt());
        conversationService.saveDraft(
                request.getEmail(),
                draft.getSubject(),
                draft.getBody(),
                request.getThreadId());
        return draft;
    }

    @PostMapping("/draft/save-custom")
    public ResponseEntity<String> saveCustomDraft(@RequestBody SendEmailRequest request) {
        conversationService.saveDraft(
                request.getTo(),
                request.getSubject(),
                request.getBody(),
                request.getThreadId());
        return ResponseEntity.ok("Draft Saved Successfully");
    }

    @GetMapping("/drafts")
    public List<ConversationResponse> getDrafts() {
        return conversationService.getDrafts();
    }

    @PostMapping("/draft/send")
    public ConversationResponse sendDraft(@RequestBody SendDraftRequest request) {
        return conversationService.sendDraft(request.getConversationId());
    }

    @DeleteMapping("/draft/{id}")
    public ResponseEntity<String> deleteDraft(@PathVariable Integer id) {
        conversationService.deleteDraft(id);
        return ResponseEntity.ok("Draft deleted successfully");
    }

    @GetMapping("/sent")
    public List<ConversationResponse> getSentEmails() {
        return conversationService.getSentEmails();
    }

    @PostMapping("/generate-reply")
    public GenerateReplyResponse generateReply(@RequestBody GenerateReplyRequest request) {
        List<ConversationResponse> threadMessages = conversationService.findThread(request.getThreadId());
        String customerEmail = threadMessages.isEmpty() ? "" : threadMessages.get(0).getEmail();

        String context = conversationService.buildConversationContext(
                request.getThreadId(),
                ownerName,
                ownerEmail);

        return aiEmailWriterService.generateReply(
                request.getThreadId(),
                ownerName,
                ownerEmail,
                customerEmail,
                context);
    }

    @PostMapping("/draft/refine")
    public ConversationResponse refineDraft(@RequestBody RefineDraftRequest request) {
        return conversationService.refineDraft(
                request.getDraftId(),
                request.getInstructions());
    }
}

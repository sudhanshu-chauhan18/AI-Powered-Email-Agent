package com.example.AutomateEmailSenderAgent.service;

import com.example.AutomateEmailSenderAgent.model.Conversation;
import com.example.AutomateEmailSenderAgent.repository.ConversationRepository;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Proxy;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class ConversationServiceTest {

    @Test
    void stripQuotedReplyRemovesGmailQuoteChain() {
        String raw = """
                ok I accepted.

                On Sun, Dec 20, 2026 at 1:06 AM <sudhanshuc150@gmail.com> wrote:
                > Hi Rajesh,
                >
                > Please accept my apologies for the late reply.
                """;

        assertEquals("ok I accepted.", ConversationService.stripQuotedReply(raw));
    }

    @Test
    void buildConversationContextLabelsSenderAndRecipientClearlyAndSkipsDrafts() {
        Conversation sent = Conversation.builder()
                .threadId("t-1")
                .customerEmail("sudhanshuchauhan9141@gmail.com")
                .subject("Apology for delayed response")
                .message("Hi Rajesh,\nPlease accept my apologies.")
                .role("agent")
                .status("sent")
                .build();

        Conversation received = Conversation.builder()
                .threadId("t-1")
                .customerEmail("sudhanshuchauhan9141@gmail.com")
                .subject("Re: Apology for delayed response")
                .message("ok I accepted.\n\nOn Sun, Dec 20, 2026 at 1:06 AM <sudhanshuc150@gmail.com> wrote:\n> Hi Rajesh")
                .role("user")
                .status("received")
                .build();

        Conversation oldDraft = Conversation.builder()
                .threadId("t-1")
                .customerEmail("sudhanshuchauhan9141@gmail.com")
                .subject("Re: Apology for delayed response")
                .message("Stale unsent draft")
                .role("agent")
                .status("draft")
                .build();

        ConversationRepository repo = (ConversationRepository) Proxy.newProxyInstance(
                ConversationRepository.class.getClassLoader(),
                new Class<?>[]{ConversationRepository.class},
                (proxy, method, args) -> {
                    if ("findByThreadIdOrderByTimestampAsc".equals(method.getName())) {
                        return List.of(sent, received, oldDraft);
                    }
                    return null;
                }
        );

        ConversationService service = new ConversationService(repo, null, null);

        String context = service.buildConversationContext("t-1", "Sudhanshu Chauhan", "sudhanshuc150@gmail.com");

        assertTrue(context.contains("[SENT BY YOU (Sudhanshu Chauhan <sudhanshuc150@gmail.com>) TO sudhanshuchauhan9141@gmail.com]"));
        assertTrue(context.contains("[RECEIVED FROM RECIPIENT (sudhanshuchauhan9141@gmail.com) TO YOU (Sudhanshu Chauhan <sudhanshuc150@gmail.com>)]"));
        assertTrue(context.contains("ok I accepted."));
        assertFalse(context.contains("> Hi Rajesh"));
        assertFalse(context.contains("Stale unsent draft"));
    }
}

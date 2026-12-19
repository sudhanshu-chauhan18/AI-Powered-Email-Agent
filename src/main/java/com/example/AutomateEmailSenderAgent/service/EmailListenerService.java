package com.example.AutomateEmailSenderAgent.service;

import jakarta.mail.*;
import jakarta.mail.search.FlagTerm;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Properties;
import java.util.function.Function;

@Service
public class EmailListenerService {

    @Value("${imap.host}")
    private String host;

    @Value("${imap.port}")
    private String port;

    @Value("${imap.username}")
    private String username;

    @Value("${imap.password}")
    private String password;

    public record IncomingEmail(
            String messageId,
            String inReplyTo,
            String subject,
            String body
    ) {}

    public void pollUnreadEmails(Function<IncomingEmail, Boolean> onUnreadEmail) {
        Store store = null;
        Folder inbox = null;
        try {
            Properties props = new Properties();
            props.put("mail.store.protocol", "imaps");
            props.put("mail.imaps.host", host);
            props.put("mail.imaps.port", port);

            Session session = Session.getInstance(props);
            store = session.getStore("imaps");
            store.connect(host, username, password);

            inbox = store.getFolder("INBOX");
            inbox.open(Folder.READ_WRITE);

            Message[] messages = inbox.search(new FlagTerm(new Flags(Flags.Flag.SEEN), false));
            for (Message message : messages) {
                try {
                    String[] inReplyTo = message.getHeader("In-Reply-To");
                    if (inReplyTo == null || inReplyTo.length == 0) {
                        continue;
                    }

                    String[] messageIdHeader = message.getHeader("Message-ID");
                    String msgId = (messageIdHeader != null && messageIdHeader.length > 0) ? messageIdHeader[0] : null;
                    String body = extractBody(message);

                    boolean handled = Boolean.TRUE.equals(
                            onUnreadEmail.apply(new IncomingEmail(msgId, inReplyTo[0], message.getSubject(), body))
                    );
                    if (handled) {
                        message.setFlag(Flags.Flag.SEEN, true);
                    }
                } catch (Exception e) {
                    e.printStackTrace();
                }
            }
        } catch (Exception e) {
            throw new RuntimeException(e);
        } finally {
            if (inbox != null && inbox.isOpen()) {
                try {
                    inbox.close(false);
                } catch (Exception ignored) {
                }
            }
            if (store != null && store.isConnected()) {
                try {
                    store.close();
                } catch (Exception ignored) {
                }
            }
        }
    }

    public String extractBody(Part part) throws Exception {
        if (part.isMimeType("text/plain")) {
            Object content = part.getContent();
            return content != null ? content.toString() : "";
        }

        if (part.isMimeType("multipart/*")) {
            Multipart multipart = (Multipart) part.getContent();
            for (int i = 0; i < multipart.getCount(); i++) {
                BodyPart bodyPart = multipart.getBodyPart(i);
                String extracted = extractBody(bodyPart);
                if (!extracted.isBlank()) {
                    return extracted;
                }
            }
        }
        return "";
    }
}

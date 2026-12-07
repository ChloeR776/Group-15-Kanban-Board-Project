package com.team.kanban.support;

import io.quarkus.mailer.Mail;
import io.quarkus.mailer.MockMailbox;

import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class MailLinks {

	private MailLinks() {
	}

	public static String latestToken(MockMailbox mailbox, String email, String path) {
		Pattern link = Pattern.compile("/" + path + "/([A-Za-z0-9_-]+)");
		List<Mail> mails = mailbox.getMailsSentTo(email);
		for (int index = mails.size() - 1; index >= 0; index--) {
			Matcher matcher = link.matcher(mails.get(index).getText());
			if (matcher.find()) {
				return matcher.group(1);
			}
		}
		throw new AssertionError("No " + path + " email sent to " + email);
	}

	public static long count(MockMailbox mailbox, String email, String path) {
		return mailbox.getMailsSentTo(email).stream()
				.filter(mail -> mail.getText().contains("/" + path + "/"))
				.count();
	}
}

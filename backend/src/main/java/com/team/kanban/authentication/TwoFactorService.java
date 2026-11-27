package com.team.kanban.authentication;

import com.team.kanban.user.User;
import dev.samstevens.totp.code.CodeGenerator;
import dev.samstevens.totp.code.DefaultCodeGenerator;
import dev.samstevens.totp.code.HashingAlgorithm;
import dev.samstevens.totp.exceptions.CodeGenerationException;
import dev.samstevens.totp.exceptions.QrGenerationException;
import dev.samstevens.totp.qr.QrData;
import dev.samstevens.totp.qr.ZxingPngQrGenerator;
import dev.samstevens.totp.recovery.RecoveryCodeGenerator;
import dev.samstevens.totp.secret.DefaultSecretGenerator;
import dev.samstevens.totp.util.Utils;
import jakarta.enterprise.context.ApplicationScoped;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.List;
import java.util.regex.Pattern;

@ApplicationScoped
public class TwoFactorService {

	public static final int MAX_FAILED_ATTEMPTS = 5;
	public static final Duration LOCKOUT = Duration.ofMinutes(15);
	public static final int RECOVERY_CODE_COUNT = 8;
	private static final int PERIOD_SECONDS = 30;
	private static final int ALLOWED_STEP_DRIFT = 1;
	private static final Pattern APP_CODE_FORMAT = Pattern.compile("^\\d{6}$");

	private final DefaultSecretGenerator secretGenerator = new DefaultSecretGenerator();
	private final CodeGenerator codeGenerator = new DefaultCodeGenerator(HashingAlgorithm.SHA1, 6);
	private final RecoveryCodeGenerator recoveryCodeGenerator = new RecoveryCodeGenerator();

	public String newSecret() {
		return secretGenerator.generate();
	}

	public String qrCodeFor(User user, String secret) {
		QrData data = new QrData.Builder()
				.label(user.userEmail)
				.secret(secret)
				.issuer("Kanban")
				.algorithm(HashingAlgorithm.SHA1)
				.digits(6)
				.period(PERIOD_SECONDS)
				.build();
		ZxingPngQrGenerator generator = new ZxingPngQrGenerator();
		try {
			return Utils.getDataUriForImage(generator.generate(data), generator.getImageMimeType());
		} catch (QrGenerationException e) {
			throw new IllegalStateException("Couldn't create the QR code", e);
		}
	}

	public List<String> replaceRecoveryCodes(User user) {
		RecoveryCode.deleteForUser(user.userId);
		List<String> codes = List.of(recoveryCodeGenerator.generateCodes(RECOVERY_CODE_COUNT));
		for (String code : codes) {
			RecoveryCode recoveryCode = new RecoveryCode();
			recoveryCode.userId = user.userId;
			recoveryCode.codeHash = hashRecoveryCode(code);
			recoveryCode.persist();
		}
		return codes;
	}

	public CodeCheck check(User user, String code, boolean allowRecoveryCode) {
		if (isLocked(user)) {
			return CodeCheck.LOCKED;
		}

		String trimmedCode = code == null ? "" : code.replace(" ", "");
		boolean accepted = APP_CODE_FORMAT.matcher(trimmedCode).matches()
				? acceptsAppCode(user, trimmedCode)
				: allowRecoveryCode && acceptsRecoveryCode(user, trimmedCode);

		if (accepted) {
			user.failedTotpAttempts = 0;
			user.totpLockedUntil = null;
			return CodeCheck.ACCEPTED;
		}

		user.failedTotpAttempts++;
		if (user.failedTotpAttempts >= MAX_FAILED_ATTEMPTS) {
			user.failedTotpAttempts = 0;
			user.totpLockedUntil = LocalDateTime.now().plus(LOCKOUT);
			return CodeCheck.LOCKED;
		}
		return CodeCheck.REJECTED;
	}

	private boolean isLocked(User user) {
		return user.totpLockedUntil != null && user.totpLockedUntil.isAfter(LocalDateTime.now());
	}

	private boolean acceptsAppCode(User user, String code) {
		if (user.totpSecret == null) {
			return false;
		}
		long currentStep = Instant.now().getEpochSecond() / PERIOD_SECONDS;
		for (long step = currentStep - ALLOWED_STEP_DRIFT; step <= currentStep + ALLOWED_STEP_DRIFT; step++) {
			boolean alreadyUsed = user.lastTotpStep != null && step <= user.lastTotpStep;
			if (!alreadyUsed && sameCode(expectedCode(user.totpSecret, step), code)) {
				user.lastTotpStep = step;
				return true;
			}
		}
		return false;
	}

	private boolean acceptsRecoveryCode(User user, String code) {
		String codeHash = hashRecoveryCode(code);
		for (RecoveryCode recoveryCode : RecoveryCode.listForUser(user.userId)) {
			if (sameCode(recoveryCode.codeHash, codeHash)) {
				recoveryCode.delete();
				return true;
			}
		}
		return false;
	}

	private String expectedCode(String secret, long step) {
		try {
			return codeGenerator.generate(secret, step);
		} catch (CodeGenerationException e) {
			throw new IllegalStateException("Couldn't generate a code", e);
		}
	}

	private static boolean sameCode(String expected, String given) {
		return MessageDigest.isEqual(
				expected.getBytes(StandardCharsets.UTF_8),
				given.getBytes(StandardCharsets.UTF_8));
	}

	private static String hashRecoveryCode(String code) {
		String normalisedCode = code.trim().toLowerCase().replace("-", "");
		try {
			byte[] digest = MessageDigest.getInstance("SHA-256").digest(normalisedCode.getBytes(StandardCharsets.UTF_8));
			return HexFormat.of().formatHex(digest);
		} catch (NoSuchAlgorithmException e) {
			throw new IllegalStateException(e);
		}
	}
}

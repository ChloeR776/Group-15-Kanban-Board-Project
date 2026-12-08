package com.team.kanban.authentication;

import io.quarkus.security.identity.AuthenticationRequestContext;
import io.quarkus.security.identity.SecurityIdentity;
import io.quarkus.security.identity.SecurityIdentityAugmentor;
import io.quarkus.security.runtime.QuarkusSecurityIdentity;
import io.smallrye.mutiny.Uni;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import org.eclipse.microprofile.jwt.JsonWebToken;

@ApplicationScoped
public class SignedOutSessionCheck implements SecurityIdentityAugmentor {

	@Inject
	SessionVersions sessionVersions;

	@Override
	public Uni<SecurityIdentity> augment(SecurityIdentity identity, AuthenticationRequestContext context) {
		if (identity.isAnonymous() || !identity.hasRole("user") || !(identity.getPrincipal() instanceof JsonWebToken token)) {
			return Uni.createFrom().item(identity);
		}
		return context.runBlocking(() -> sessionVersions.isCurrent(token)
				? identity
				: QuarkusSecurityIdentity.builder().setAnonymous(true).build());
	}
}

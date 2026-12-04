package com.team.kanban.email;

import io.quarkus.hibernate.orm.panache.PanacheEntity;
import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.*;
import jakarta.validation.constraints.Email;

import java.math.BigInteger;
import java.time.Instant;
import java.util.Date;
import java.util.Optional;

@Entity
@Table(name="Email_Invitation")
public class EmailInvitation extends PanacheEntityBase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "inviteId")
    public Long id;

    @Column(name = "boardId")
    public Long boardId;

    @Email
    @Column(name = "email")
    public String email;

    @Column(name = "tokenHash")
    public String tokenHash;

    @Column(name = "invitedBy")
    public Long invitedBy;

    @Column(name = "expiresAt")
    public Instant expiresAt;

    @Column(name = "acceptedAt")
    public Instant acceptedAt;

    @Column(name = "createdAt")
    public Instant createdAt;

    public static Optional<EmailInvitation> findByTokenHash(String tokenHash) {
        return find("tokenHash", tokenHash).firstResultOptional();
    }


}

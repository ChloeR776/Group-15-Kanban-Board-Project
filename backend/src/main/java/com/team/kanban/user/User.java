package com.team.kanban.user;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.*;

@Entity
@Table(name = "Users")
public class User extends PanacheEntityBase {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long userId;

    public String username;
    public String userEmail;
    public String userPassword;   // bcrypt hash, never plain text
    public String totpSecret;
    public boolean totpEnabled;
    public boolean emailVerified;
    public boolean emailNotifications = true;

    public static User findByEmail(String email) {
        return find("userEmail", email).firstResult();
    }

    public static User findById(int userId) {
        return find("userId", userId).firstResult();
    }
}
package com.team.kanban.email;

public class SendMail {

    public void inviteLink(int userId){
        MailResource m = new MailResource();
        m.sendJoinEmail(userId);
    }
}

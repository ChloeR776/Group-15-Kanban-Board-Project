package com.team.kanban.task;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "Task")
public class Task extends PanacheEntityBase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "taskId")
    public Long id;

    @Column(name = "taskName")
    public String title;

    @Column(name = "taskStatus")
    public String status;

    @Column(name = "taskDescription")
    public String description;

    @Column(name = "taskCreationDate", insertable = false, updatable = false)
    public LocalDateTime creationDate;

    @Column(name = "taskDueDate")
    public LocalDateTime dueDate;

    @Column(name = "taskContext")
    public String context;

    @Column(name = "aiToolUsed")
    public String aiToolUsed;

    @Column(name = "assignedBoard")
    public Long boardId;

    @Column(name = "typeLabel")
    public String type;

    @Column(name = "taskAssignee")
    public Long assigneeId;

    @Version
    @Column(name = "taskVersion")
    public Long version;

    @Column(name = "taskPosition")
    public int position;

    @Column(name = "aiContextUpdatedAt")
    public LocalDateTime aiContextUpdatedAt;
}

package com.team.kanban.board;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.*;

@Entity
@Table(name = "Board")
public class Board extends PanacheEntityBase {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "boardId")
	public Long id;

	@Column(name = "boardName")
	public String name;

	@Column(name = "presentationLink")
	public String presentationLink;

	@Column(name = "demoLink")
	public String demoLink;

	@Column(name = "reportLink")
	public String reportLink;

	@Column(name = "documentationLink")
	public String documentationLink;
}

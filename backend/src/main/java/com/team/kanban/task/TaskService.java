package com.team.kanban.task;

import com.team.kanban.board.BoardAccess;
import com.team.kanban.board.BoardMember;
import com.team.kanban.board.BoardRole;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import java.util.List;

@ApplicationScoped
public class TaskService {
    @Inject
    BoardAccess boardAccess;

    public List<Task> getTasksForBoard(Long boardId){
        boardAccess.require(boardId, BoardRole.GUEST);
        return Task.list("boardId", boardId);
    }
}

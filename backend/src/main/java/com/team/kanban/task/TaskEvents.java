package com.team.kanban.task;

import io.smallrye.mutiny.Multi;
import io.smallrye.mutiny.operators.multi.processors.BroadcastProcessor;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import jakarta.enterprise.event.TransactionPhase;

import java.util.Objects;

@ApplicationScoped
public class TaskEvents {
    private final BroadcastProcessor<Long> boardChanges = BroadcastProcessor.create();

    void onTaskChanged(@Observes(during = TransactionPhase.AFTER_SUCCESS) TaskChangedEvent event) {
        boardChanges.onNext(event.boardId());
    }

    public Multi<Long> getChangesForBoard (Long boardId){
        return boardChanges.select().where(changedBoardId -> Objects.equals(changedBoardId, boardId));
    }
}

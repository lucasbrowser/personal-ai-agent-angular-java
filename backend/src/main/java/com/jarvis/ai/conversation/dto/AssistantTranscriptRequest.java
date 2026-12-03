package com.jarvis.ai.conversation.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Browser-reported final transcript and deterministic Realtime response identity. */
public record AssistantTranscriptRequest(
        @NotBlank @Size(max = 20_000) String content,
        @NotBlank @Size(max = 200) String externalEventId) {
}

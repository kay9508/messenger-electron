package com.sy.messenger.dto;

import com.sy.messenger.entity.Message;
import lombok.*;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import java.time.LocalDateTime;

public class MessageDto {
    
    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SendRequest {
        @NotNull(message = "채팅방 ID는 필수입니다")
        private Long chatRoomId;
        
        private String content;
        
        @Builder.Default
        private Message.MessageType messageType = Message.MessageType.TEXT;
        
        private String fileUrl;
        private String fileName;
        private Long fileSize;
    }
    
    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private String content;
        private Message.MessageType messageType;
        private String fileUrl;
        private String fileName;
        private Long fileSize;
        private Boolean isRead;
        private LocalDateTime createdAt;
        private Long senderId;
        private String senderUsername;
        private String senderDisplayName;
        private Long chatRoomId;
        private Boolean isOwn; // 현재 사용자가 작성한 메시지인지 여부
        private Long unreadCount; // 해당 메시지를 읽지 않은 사용자 수
    }
    
    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class FileUploadResponse {
        private String fileUrl;
        private String fileName;
        private Long fileSize;
        private String contentType;
    }
    
    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ErrorResponse {
        private String error;
        private long timestamp;
    }
} 
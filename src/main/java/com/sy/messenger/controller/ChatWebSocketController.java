package com.sy.messenger.controller;

import com.sy.messenger.dto.MessageDto;
import com.sy.messenger.service.MessageService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
@Slf4j
public class ChatWebSocketController {

    private final MessageService messageService;
    private final SimpMessagingTemplate messagingTemplate;

    /**
     * 채팅방에 메시지 전송
     * 클라이언트에서 /app/chat/{roomId}/send 로 메시지를 보내면 이 메서드가 처리
     */
    @MessageMapping("/chat/{roomId}/send")
    public void sendMessage(
            @DestinationVariable Long roomId,
            @Payload MessageDto.SendRequest request,
            Authentication authentication) {
        
        try {
            String username = authentication.getName();
            log.info("WebSocket 메시지 수신 - Room: {}, User: {}, Content: {}", 
                    roomId, username, request.getContent());
            
            // 메시지를 데이터베이스에 저장
            MessageDto.Response savedMessage = messageService.sendMessage(request, username);
            
            // 해당 채팅방의 모든 참여자에게 메시지 브로드캐스트
            messagingTemplate.convertAndSend(
                    "/topic/chatroom/" + roomId,
                    savedMessage
            );
            
            log.info("메시지 브로드캐스트 완료 - Room: {}, MessageId: {}", 
                    roomId, savedMessage.getId());
            
        } catch (Exception e) {
            log.error("메시지 전송 중 오류 발생", e);
            
            // 에러 메시지를 발신자에게만 전송
            MessageDto.ErrorResponse errorResponse = MessageDto.ErrorResponse.builder()
                    .error("메시지 전송에 실패했습니다: " + e.getMessage())
                    .timestamp(System.currentTimeMillis())
                    .build();
            
            messagingTemplate.convertAndSendToUser(
                    authentication.getName(),
                    "/queue/errors",
                    errorResponse
            );
        }
    }

    /**
     * 사용자 상태 업데이트 (온라인/오프라인)
     */
    @MessageMapping("/status")
    public void updateUserStatus(
            @Payload UserStatusDto statusDto,
            Authentication authentication) {
        
        String username = authentication.getName();
        log.info("사용자 상태 업데이트 - User: {}, Status: {}", username, statusDto.getStatus());
        
        // 모든 사용자에게 상태 변경 알림
        messagingTemplate.convertAndSend(
                "/topic/user-status",
                UserStatusDto.builder()
                        .username(username)
                        .status(statusDto.getStatus())
                        .timestamp(System.currentTimeMillis())
                        .build()
        );
    }

    /**
     * 타이핑 상태 알림
     */
    @MessageMapping("/chat/{roomId}/typing")
    public void notifyTyping(
            @DestinationVariable Long roomId,
            @Payload TypingDto typingDto,
            Authentication authentication) {
        
        String username = authentication.getName();
        
        // 타이핑 상태를 해당 채팅방의 다른 참여자들에게 전송
        messagingTemplate.convertAndSend(
                "/topic/chatroom/" + roomId + "/typing",
                TypingDto.builder()
                        .username(username)
                        .isTyping(typingDto.isTyping())
                        .timestamp(System.currentTimeMillis())
                        .build()
        );
    }

    // DTO 클래스들
    public static class UserStatusDto {
        private String username;
        private String status;
        private long timestamp;
        
        // 생성자, getter, setter
        public static UserStatusDtoBuilder builder() {
            return new UserStatusDtoBuilder();
        }
        
        public String getUsername() { return username; }
        public String getStatus() { return status; }
        public long getTimestamp() { return timestamp; }
        
        public static class UserStatusDtoBuilder {
            private String username;
            private String status;
            private long timestamp;
            
            public UserStatusDtoBuilder username(String username) { this.username = username; return this; }
            public UserStatusDtoBuilder status(String status) { this.status = status; return this; }
            public UserStatusDtoBuilder timestamp(long timestamp) { this.timestamp = timestamp; return this; }
            
            public UserStatusDto build() {
                UserStatusDto dto = new UserStatusDto();
                dto.username = this.username;
                dto.status = this.status;
                dto.timestamp = this.timestamp;
                return dto;
            }
        }
    }

    public static class TypingDto {
        private String username;
        private boolean isTyping;
        private long timestamp;
        
        public static TypingDtoBuilder builder() {
            return new TypingDtoBuilder();
        }
        
        public String getUsername() { return username; }
        public boolean isTyping() { return isTyping; }
        public long getTimestamp() { return timestamp; }
        
        public static class TypingDtoBuilder {
            private String username;
            private boolean isTyping;
            private long timestamp;
            
            public TypingDtoBuilder username(String username) { this.username = username; return this; }
            public TypingDtoBuilder isTyping(boolean isTyping) { this.isTyping = isTyping; return this; }
            public TypingDtoBuilder timestamp(long timestamp) { this.timestamp = timestamp; return this; }
            
            public TypingDto build() {
                TypingDto dto = new TypingDto();
                dto.username = this.username;
                dto.isTyping = this.isTyping;
                dto.timestamp = this.timestamp;
                return dto;
            }
        }
    }
} 
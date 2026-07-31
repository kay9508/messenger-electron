package com.sy.messenger.dto;

import com.sy.messenger.entity.ChatRoom;
import lombok.*;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Size;
import java.time.LocalDateTime;
import java.util.List;

public class ChatRoomDto {
    
    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CreateRequest {
        @NotBlank(message = "채팅방 이름은 필수입니다")
        @Size(max = 50, message = "채팅방 이름은 50자 이하여야 합니다")
        private String roomName;
        
        private String roomDescription;
        
        @Builder.Default
        private ChatRoom.RoomType roomType = ChatRoom.RoomType.PRIVATE;
        
        private String roomImage;
        
        @Builder.Default
        private Integer maxParticipants = 50;
        
        private List<Long> memberIds; // 초대할 멤버 ID 목록
    }
    
    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private String roomName;
        private String roomDescription;
        private ChatRoom.RoomType roomType;
        private String roomImage;
        private Integer maxParticipants;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
        private Integer memberCount;
        private Long unreadMessageCount;
        private MessageDto.Response lastMessage;
        private List<UserDto.Response> members;
    }
    
    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class UpdateRequest {
        private String roomName;
        private String roomDescription;
        private String roomImage;
        private Integer maxParticipants;
    }
    
    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class InviteRequest {
        private List<Long> userIds;
    }
} 
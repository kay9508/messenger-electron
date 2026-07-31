package com.sy.messenger.service;

import com.sy.messenger.dto.ChatRoomDto;
import com.sy.messenger.dto.MessageDto;
import com.sy.messenger.dto.UserDto;
import com.sy.messenger.entity.ChatRoom;
import com.sy.messenger.entity.ChatRoomUser;
import com.sy.messenger.entity.Message;
import com.sy.messenger.entity.User;
import com.sy.messenger.repository.ChatRoomRepository;
import com.sy.messenger.repository.ChatRoomUserRepository;
import com.sy.messenger.repository.MessageRepository;
import com.sy.messenger.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.PageRequest;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class ChatRoomService {
    
    private final ChatRoomRepository chatRoomRepository;
    private final ChatRoomUserRepository chatRoomUserRepository;
    private final UserRepository userRepository;
    private final MessageRepository messageRepository;
    private final SimpMessagingTemplate messagingTemplate;
    
    public List<ChatRoomDto.Response> getUserChatRooms(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다"));
        
        List<ChatRoomUser> chatRoomUsers = chatRoomUserRepository.findActiveChatRoomsByUserId(user.getId());
        
        return chatRoomUsers.stream()
                .map(cru -> convertToDto(cru.getChatRoom(), user.getId()))
                .collect(Collectors.toList());
    }
    
    public ChatRoomDto.Response createChatRoom(ChatRoomDto.CreateRequest request, String username) {
        User creator = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다"));
        
        // 채팅방 생성
        ChatRoom chatRoom = ChatRoom.builder()
                .roomName(request.getRoomName())
                .roomDescription(request.getRoomDescription())
                .roomType(request.getRoomType())
                .roomImage(request.getRoomImage())
                .maxParticipants(request.getMaxParticipants())
                .build();
        
        ChatRoom savedChatRoom = chatRoomRepository.save(chatRoom);
        
        // 생성자를 채팅방에 추가 (OWNER 권한)
        ChatRoomUser ownerChatRoomUser = ChatRoomUser.builder()
                .user(creator)
                .chatRoom(savedChatRoom)
                .role(ChatRoomUser.Role.OWNER)
                .isActive(true)
                .build();
        
        chatRoomUserRepository.save(ownerChatRoomUser);
        
        // 초대할 멤버들 추가
        if (request.getMemberIds() != null && !request.getMemberIds().isEmpty()) {
            for (Long memberId : request.getMemberIds()) {
                User member = userRepository.findById(memberId)
                        .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다: " + memberId));
                
                ChatRoomUser memberChatRoomUser = ChatRoomUser.builder()
                        .user(member)
                        .chatRoom(savedChatRoom)
                        .role(ChatRoomUser.Role.MEMBER)
                        .isActive(true)
                        .build();
                
                chatRoomUserRepository.save(memberChatRoomUser);
            }
        }
        
        // 새 채팅방 생성 알림을 모든 참여자에게 전송
        ChatRoomDto.Response chatRoomResponse = convertToDto(savedChatRoom, creator.getId());
        notifyNewChatRoomToParticipants(chatRoomResponse);
        
        return chatRoomResponse;
    }
    
    public ChatRoomDto.Response getChatRoom(Long roomId) {
        ChatRoom chatRoom = chatRoomRepository.findById(roomId)
                .orElseThrow(() -> new RuntimeException("채팅방을 찾을 수 없습니다"));
        
        return convertToDto(chatRoom, null);
    }
    
    public ChatRoomDto.Response updateChatRoom(Long roomId, ChatRoomDto.UpdateRequest request, String username) {
        ChatRoom chatRoom = chatRoomRepository.findById(roomId)
                .orElseThrow(() -> new RuntimeException("채팅방을 찾을 수 없습니다"));
        
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다"));
        
        // 권한 확인 (OWNER 또는 ADMIN만 수정 가능)
        ChatRoomUser chatRoomUser = chatRoomUserRepository.findByUserIdAndChatRoomId(user.getId(), roomId)
                .orElseThrow(() -> new RuntimeException("채팅방에 참여하지 않은 사용자입니다"));
        
        if (chatRoomUser.getRole() != ChatRoomUser.Role.OWNER && 
            chatRoomUser.getRole() != ChatRoomUser.Role.ADMIN) {
            throw new RuntimeException("채팅방을 수정할 권한이 없습니다");
        }
        
        // 채팅방 정보 업데이트
        if (request.getRoomName() != null) {
            chatRoom.setRoomName(request.getRoomName());
        }
        if (request.getRoomDescription() != null) {
            chatRoom.setRoomDescription(request.getRoomDescription());
        }
        if (request.getRoomImage() != null) {
            chatRoom.setRoomImage(request.getRoomImage());
        }
        if (request.getMaxParticipants() != null) {
            chatRoom.setMaxParticipants(request.getMaxParticipants());
        }
        
        ChatRoom savedChatRoom = chatRoomRepository.save(chatRoom);
        return convertToDto(savedChatRoom, user.getId());
    }
    
    public void inviteUsers(Long roomId, List<Long> userIds, String username) {
        ChatRoom chatRoom = chatRoomRepository.findById(roomId)
                .orElseThrow(() -> new RuntimeException("채팅방을 찾을 수 없습니다"));
        
        User inviter = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다"));
        
        // 권한 확인
        ChatRoomUser inviterChatRoomUser = chatRoomUserRepository.findByUserIdAndChatRoomId(inviter.getId(), roomId)
                .orElseThrow(() -> new RuntimeException("채팅방에 참여하지 않은 사용자입니다"));
        
        if (inviterChatRoomUser.getRole() != ChatRoomUser.Role.OWNER && 
            inviterChatRoomUser.getRole() != ChatRoomUser.Role.ADMIN) {
            throw new RuntimeException("사용자를 초대할 권한이 없습니다");
        }
        
        // 사용자들 초대
        for (Long userId : userIds) {
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다: " + userId));
            
            // 이미 참여 중인지 확인
            if (!chatRoomUserRepository.existsByUserIdAndChatRoomIdAndIsActiveTrue(userId, roomId)) {
                ChatRoomUser chatRoomUser = ChatRoomUser.builder()
                        .user(user)
                        .chatRoom(chatRoom)
                        .role(ChatRoomUser.Role.MEMBER)
                        .isActive(true)
                        .build();
                
                chatRoomUserRepository.save(chatRoomUser);
            }
        }
    }
    
    public void leaveChatRoom(Long roomId, String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다"));
        
        ChatRoomUser chatRoomUser = chatRoomUserRepository.findByUserIdAndChatRoomId(user.getId(), roomId)
                .orElseThrow(() -> new RuntimeException("채팅방에 참여하지 않은 사용자입니다"));
        
        chatRoomUser.setIsActive(false);
        chatRoomUser.setLeftAt(LocalDateTime.now());
        chatRoomUserRepository.save(chatRoomUser);
    }
    
    /**
     * 사용자가 채팅방에 접근할 권한이 있는지 확인
     */
    public void validateUserAccess(Long roomId, String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다"));
        
        ChatRoomUser chatRoomUser = chatRoomUserRepository.findByUserIdAndChatRoomId(user.getId(), roomId)
                .orElseThrow(() -> new RuntimeException("채팅방에 접근할 권한이 없습니다"));
        
        if (!chatRoomUser.getIsActive()) {
            throw new RuntimeException("채팅방에서 나간 사용자입니다");
        }
    }
    
    private ChatRoomDto.Response convertToDto(ChatRoom chatRoom, Long currentUserId) {
        // 채팅방 멤버 목록
        List<ChatRoomUser> members = chatRoomUserRepository.findActiveMembersByChatRoomId(chatRoom.getId());
        List<UserDto.Response> memberDtos = members.stream()
                .map(cru -> convertUserToDto(cru.getUser()))
                .collect(Collectors.toList());
        
        // 최근 메시지
        List<Message> latestMessages = messageRepository.findLatestMessageByChatRoomId(chatRoom.getId(), PageRequest.of(0, 1));
        MessageDto.Response lastMessageDto = null;
        if (!latestMessages.isEmpty()) {
            lastMessageDto = convertMessageToDto(latestMessages.get(0));
        }
        
        // 읽지 않은 메시지 수 (현재 사용자가 있는 경우)
        Long unreadCount = 0L;
        if (currentUserId != null) {
            ChatRoomUser currentUserChatRoom = chatRoomUserRepository.findByUserIdAndChatRoomId(currentUserId, chatRoom.getId())
                    .orElse(null);
            if (currentUserChatRoom != null && currentUserChatRoom.getLastReadMessageId() != null) {
                unreadCount = messageRepository.countUnreadMessages(chatRoom.getId(), currentUserChatRoom.getLastReadMessageId());
            }
        }
        
        return ChatRoomDto.Response.builder()
                .id(chatRoom.getId())
                .roomName(chatRoom.getRoomName())
                .roomDescription(chatRoom.getRoomDescription())
                .roomType(chatRoom.getRoomType())
                .roomImage(chatRoom.getRoomImage())
                .maxParticipants(chatRoom.getMaxParticipants())
                .createdAt(chatRoom.getCreatedAt())
                .updatedAt(chatRoom.getUpdatedAt())
                .memberCount(members.size())
                .unreadMessageCount(unreadCount)
                .lastMessage(lastMessageDto)
                .members(memberDtos)
                .build();
    }
    
    private UserDto.Response convertUserToDto(User user) {
        return UserDto.Response.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .displayName(user.getDisplayName())
                .profileImage(user.getProfileImage())
                .status(user.getStatus())
                .lastSeen(user.getLastSeen())
                .createdAt(user.getCreatedAt())
                .build();
    }
    
    private MessageDto.Response convertMessageToDto(Message message) {
        return MessageDto.Response.builder()
                .id(message.getId())
                .content(message.getContent())
                .messageType(message.getMessageType())
                .fileUrl(message.getFileUrl())
                .fileName(message.getFileName())
                .fileSize(message.getFileSize())
                .isRead(message.getIsRead())
                .createdAt(message.getCreatedAt())
                .senderId(message.getSender().getId())
                .senderUsername(message.getSender().getUsername())
                .senderDisplayName(message.getSender().getDisplayName())
                .chatRoomId(message.getChatRoom().getId())
                .build();
    }
    
    /**
     * 새 채팅방 생성을 모든 참여자에게 알림
     */
    private void notifyNewChatRoomToParticipants(ChatRoomDto.Response chatRoom) {
        try {
            // 채팅방의 모든 참여자에게 새 채팅방 알림 전송
            List<ChatRoomUser> participants = chatRoomUserRepository.findActiveMembersByChatRoomId(chatRoom.getId());
            
            for (ChatRoomUser participant : participants) {
                String username = participant.getUser().getUsername();
                
                // 각 사용자의 개인 큐로 새 채팅방 알림 전송
                messagingTemplate.convertAndSendToUser(
                    username,
                    "/queue/new-chatroom",
                    chatRoom
                );
                
                log.info("새 채팅방 알림 전송: {} -> {}", chatRoom.getId(), username);
            }
        } catch (Exception e) {
            log.error("새 채팅방 알림 전송 실패: {}", e.getMessage());
        }
    }
} 
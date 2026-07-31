package com.sy.messenger.service;

import com.sy.messenger.dto.MessageDto;
import com.sy.messenger.entity.ChatRoom;
import com.sy.messenger.entity.ChatRoomUser;
import com.sy.messenger.entity.Message;
import com.sy.messenger.entity.User;
import com.sy.messenger.repository.ChatRoomRepository;
import com.sy.messenger.repository.ChatRoomUserRepository;
import com.sy.messenger.repository.MessageRepository;
import com.sy.messenger.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class MessageService {
    
    private final MessageRepository messageRepository;
    private final UserRepository userRepository;
    private final ChatRoomRepository chatRoomRepository;
    private final ChatRoomUserRepository chatRoomUserRepository;
    
    public MessageDto.Response sendMessage(MessageDto.SendRequest request, String username) {
        User sender = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다"));
        
        ChatRoom chatRoom = chatRoomRepository.findById(request.getChatRoomId())
                .orElseThrow(() -> new RuntimeException("채팅방을 찾을 수 없습니다"));
        
        // 사용자가 채팅방에 참여하고 있는지 확인
        ChatRoomUser chatRoomUser = chatRoomUserRepository.findByUserIdAndChatRoomId(sender.getId(), request.getChatRoomId())
                .orElseThrow(() -> new RuntimeException("채팅방에 참여하지 않은 사용자입니다"));
        
        if (!chatRoomUser.getIsActive()) {
            throw new RuntimeException("비활성화된 채팅방입니다");
        }
        
        // 메시지 생성
        Message message = Message.builder()
                .content(request.getContent())
                .messageType(request.getMessageType())
                .fileUrl(request.getFileUrl())
                .fileName(request.getFileName())
                .fileSize(request.getFileSize())
                .sender(sender)
                .chatRoom(chatRoom)
                .isRead(false)
                .build();
        
        Message savedMessage = messageRepository.save(message);

        /*chatRoomUserRepository.updateLastReadMessageId(sender.getId(), chatRoom.getId(), savedMessage.getId());
        QChatRoo*/
        return convertToDto(savedMessage);
    }
    
    public Page<MessageDto.Response> getChatRoomMessages(Long roomId, Pageable pageable) {
        Page<Message> messages = messageRepository.findByChatRoomId(roomId, pageable);
        return messages.map(this::convertToDto);
    }
    
    public Page<MessageDto.Response> getChatRoomMessages(Long roomId, Pageable pageable, String username) {
        Page<Message> messages = messageRepository.findByChatRoomId(roomId, pageable);
        return messages.map(message -> convertToDtoWithUser(message, username));
    }
    
    public void markAsRead(Long messageId, String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다"));
        
        Message message = messageRepository.findById(messageId)
                .orElseThrow(() -> new RuntimeException("메시지를 찾을 수 없습니다"));
        
        // 사용자가 해당 채팅방에 참여하고 있는지 확인
        ChatRoomUser chatRoomUser = chatRoomUserRepository.findByUserIdAndChatRoomId(user.getId(), message.getChatRoom().getId())
                .orElseThrow(() -> new RuntimeException("채팅방에 참여하지 않은 사용자입니다"));
        
        // 마지막 읽은 메시지 ID 업데이트
        chatRoomUser.setLastReadMessageId(messageId);
        chatRoomUserRepository.save(chatRoomUser);
    }
    
    public List<MessageDto.Response> searchMessages(Long chatRoomId, String keyword) {
        List<Message> messages = messageRepository.searchMessagesInChatRoom(chatRoomId, keyword);
        return messages.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }
    
    public void markMessagesAsReadUpTo(Long roomId, Long messageId, String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다"));
        
        // 사용자가 해당 채팅방에 참여하고 있는지 확인
        ChatRoomUser chatRoomUser = chatRoomUserRepository.findByUserIdAndChatRoomId(user.getId(), roomId)
                .orElseThrow(() -> new RuntimeException("채팅방에 참여하지 않은 사용자입니다"));
        
        // 마지막 읽은 메시지 ID 업데이트
        chatRoomUser.setLastReadMessageId(messageId);
        chatRoomUserRepository.save(chatRoomUser);
    }
    
    public Long getUnreadCount(Long messageId) {
        Message message = messageRepository.findById(messageId)
                .orElseThrow(() -> new RuntimeException("메시지를 찾을 수 없습니다"));
        
        // 해당 메시지를 읽지 않은 사용자 수 계산 (메시지 보낸 사람 제외)
        return chatRoomUserRepository.countByLastReadMessageIdLessThanAndChatRoomIdAndIsActiveTrueExcludingSender(
                messageId, message.getChatRoom().getId(), message.getSender().getId());
    }
    
    private MessageDto.Response convertToDto(Message message) {
        // 해당 메시지를 읽지 않은 사용자 수 계산 (메시지 보낸 사람 제외)
        Long unreadCount = chatRoomUserRepository.countByLastReadMessageIdLessThanAndChatRoomIdAndIsActiveTrueExcludingSender(
                message.getId(), message.getChatRoom().getId(), message.getSender().getId());
        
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
                .isOwn(false) // 기본값
                .unreadCount(unreadCount)
                .build();
    }
    
    private MessageDto.Response convertToDtoWithUser(Message message, String currentUsername) {
        boolean isOwn = message.getSender().getUsername().equals(currentUsername);
        
        // 해당 메시지를 읽지 않은 사용자 수 계산 (메시지 보낸 사람 제외)
        Long unreadCount = chatRoomUserRepository.countByLastReadMessageIdLessThanAndChatRoomIdAndIsActiveTrueExcludingSender(
                message.getId(), message.getChatRoom().getId(), message.getSender().getId());
        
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
                .isOwn(isOwn)
                .unreadCount(unreadCount)
                .build();
    }
} 
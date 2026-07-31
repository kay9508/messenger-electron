package com.sy.messenger.controller;

import com.sy.messenger.dto.MessageDto;
import com.sy.messenger.service.MessageService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;

@RestController
@RequestMapping("/api/messages")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class MessageController {
    
    private final MessageService messageService;
    
    @PostMapping
    public ResponseEntity<MessageDto.Response> sendMessage(
            @Valid @RequestBody MessageDto.SendRequest request,
            Authentication authentication) {
        String username = authentication.getName();
        MessageDto.Response message = messageService.sendMessage(request, username);
        return ResponseEntity.ok(message);
    }
    
    @GetMapping("/chatroom/{roomId}")
    public ResponseEntity<Page<MessageDto.Response>> getChatRoomMessages(
            @PathVariable Long roomId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<MessageDto.Response> messages = messageService.getChatRoomMessages(roomId, pageable);
        return ResponseEntity.ok(messages);
    }
    
    @PutMapping("/{messageId}/read")
    public ResponseEntity<?> markAsRead(@PathVariable Long messageId, Authentication authentication) {
        String username = authentication.getName();
        messageService.markAsRead(messageId, username);
        return ResponseEntity.ok("메시지를 읽음으로 표시했습니다");
    }
    
    @PutMapping("/chatroom/{roomId}/read-up-to/{messageId}")
    public ResponseEntity<?> markMessagesAsReadUpTo(
            @PathVariable Long roomId,
            @PathVariable Long messageId,
            Authentication authentication) {
        String username = authentication.getName();
        messageService.markMessagesAsReadUpTo(roomId, messageId, username);
        return ResponseEntity.ok("메시지를 읽음으로 표시했습니다");
    }
    
    @GetMapping("/{messageId}/unread-count")
    public ResponseEntity<Long> getUnreadCount(@PathVariable Long messageId) {
        Long unreadCount = messageService.getUnreadCount(messageId);
        return ResponseEntity.ok(unreadCount);
    }
    
    @GetMapping("/search")
    public ResponseEntity<?> searchMessages(
            @RequestParam Long chatRoomId,
            @RequestParam String keyword) {
        var messages = messageService.searchMessages(chatRoomId, keyword);
        return ResponseEntity.ok(messages);
    }
} 
package com.sy.messenger.controller;

import com.sy.messenger.dto.ChatRoomDto;
import com.sy.messenger.dto.MessageDto;
import com.sy.messenger.service.ChatRoomService;
import com.sy.messenger.service.MessageService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;
import java.util.List;

@RestController
@RequestMapping("/api/chatrooms")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class ChatRoomController {
    
    private final ChatRoomService chatRoomService;
    private final MessageService messageService;
    
    @GetMapping
    public ResponseEntity<List<ChatRoomDto.Response>> getChatRooms(Authentication authentication) {
        String username = authentication.getName();
        List<ChatRoomDto.Response> chatRooms = chatRoomService.getUserChatRooms(username);
        return ResponseEntity.ok(chatRooms);
    }
    
    @PostMapping
    public ResponseEntity<ChatRoomDto.Response> createChatRoom(
            @Valid @RequestBody ChatRoomDto.CreateRequest request,
            Authentication authentication) {
        String username = authentication.getName();
        ChatRoomDto.Response chatRoom = chatRoomService.createChatRoom(request, username);
        return ResponseEntity.ok(chatRoom);
    }
    
    @GetMapping("/{roomId}")
    public ResponseEntity<ChatRoomDto.Response> getChatRoom(@PathVariable Long roomId) {
        ChatRoomDto.Response chatRoom = chatRoomService.getChatRoom(roomId);
        return ResponseEntity.ok(chatRoom);
    }
    
    @PutMapping("/{roomId}")
    public ResponseEntity<ChatRoomDto.Response> updateChatRoom(
            @PathVariable Long roomId,
            @Valid @RequestBody ChatRoomDto.UpdateRequest request,
            Authentication authentication) {
        String username = authentication.getName();
        ChatRoomDto.Response chatRoom = chatRoomService.updateChatRoom(roomId, request, username);
        return ResponseEntity.ok(chatRoom);
    }
    
    @PostMapping("/{roomId}/invite")
    public ResponseEntity<?> inviteUsers(
            @PathVariable Long roomId,
            @Valid @RequestBody ChatRoomDto.InviteRequest request,
            Authentication authentication) {
        String username = authentication.getName();
        chatRoomService.inviteUsers(roomId, request.getUserIds(), username);
        return ResponseEntity.ok("사용자가 초대되었습니다");
    }
    
    @DeleteMapping("/{roomId}/leave")
    public ResponseEntity<?> leaveChatRoom(@PathVariable Long roomId, Authentication authentication) {
        String username = authentication.getName();
        chatRoomService.leaveChatRoom(roomId, username);
        return ResponseEntity.ok("채팅방에서 나갔습니다");
    }
    
    /**
     * 채팅방 메시지 조회 (페이지네이션)
     * 클라이언트 호환성을 위해 /api/chatrooms/{roomId}/messages 경로 추가
     */
    @GetMapping("/{roomId}/messages")
    public ResponseEntity<Page<MessageDto.Response>> getChatRoomMessages(
            @PathVariable Long roomId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication authentication) {
        
        // 사용자가 해당 채팅방에 접근 권한이 있는지 확인
        String username = authentication.getName();
        chatRoomService.validateUserAccess(roomId, username);
        
        // 페이지네이션 설정 (최신 메시지가 먼저 오도록 정렬)
        Pageable pageable = PageRequest.of(page, size);
        Page<MessageDto.Response> messages = messageService.getChatRoomMessages(roomId, pageable, username);
        
        return ResponseEntity.ok(messages);
    }
} 
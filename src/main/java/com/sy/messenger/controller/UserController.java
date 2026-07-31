package com.sy.messenger.controller;

import com.sy.messenger.dto.UserDto;
import com.sy.messenger.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;
import java.util.List;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class UserController {
    
    private final UserService userService;
    
    @GetMapping("/me")
    public ResponseEntity<UserDto.Response> getCurrentUser(Authentication authentication) {
        String username = authentication.getName();
        UserDto.Response user = userService.findByUsername(username)
                .map(u -> UserDto.Response.builder()
                        .id(u.getId())
                        .username(u.getUsername())
                        .email(u.getEmail())
                        .displayName(u.getDisplayName())
                        .profileImage(u.getProfileImage())
                        .status(u.getStatus())
                        .lastSeen(u.getLastSeen())
                        .createdAt(u.getCreatedAt())
                        .build())
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다"));
        return ResponseEntity.ok(user);
    }
    
    @PutMapping("/me")
    public ResponseEntity<UserDto.Response> updateCurrentUser(
            @Valid @RequestBody UserDto.UpdateRequest request,
            Authentication authentication) {
        String username = authentication.getName();
        Long userId = userService.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다"))
                .getId();
        
        UserDto.Response user = userService.updateUser(userId, request);
        return ResponseEntity.ok(user);
    }
    
    @GetMapping("/search")
    public ResponseEntity<List<UserDto.Response>> searchUsers(@RequestParam String keyword) {
        List<UserDto.Response> users = userService.searchUsers(keyword);
        return ResponseEntity.ok(users);
    }
    
    @GetMapping("/online")
    public ResponseEntity<List<UserDto.Response>> getOnlineUsers() {
        List<UserDto.Response> users = userService.getOnlineUsers();
        return ResponseEntity.ok(users);
    }
} 
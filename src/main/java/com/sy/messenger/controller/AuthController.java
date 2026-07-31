package com.sy.messenger.controller;

import com.sy.messenger.config.JwtUtil;
import com.sy.messenger.dto.UserDto;
import com.sy.messenger.entity.User;
import com.sy.messenger.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class AuthController {
    
    private final UserService userService;
    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;
    private final PasswordEncoder passwordEncoder;
    
    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody UserDto.RegisterRequest request) {
        try {
            UserDto.Response user = userService.register(request);
            return ResponseEntity.ok(user);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
    
    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody UserDto.LoginRequest request) {
        try {
            // 사용자 존재 여부 확인
            Optional<User> userOpt = userService.findByUsername(request.getUsername());
            if (userOpt.isEmpty()) {
                return ResponseEntity.badRequest().body("사용자를 찾을 수 없습니다");
            }
            
            User user = userOpt.get();
            
            // 비밀번호 확인
            if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
                return ResponseEntity.badRequest().body("비밀번호가 일치하지 않습니다");
            }
            
            // 인증
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.getUsername(), request.getPassword())
            );
            
            // JWT 토큰 생성
            String token = jwtUtil.generateToken(request.getUsername());
            
            // 사용자 상태를 ONLINE으로 변경
            UserDto.Response userResponse = userService.updateUser(user.getId(), 
                    UserDto.UpdateRequest.builder()
                            .status(User.UserStatus.ONLINE)
                            .build());
            
            UserDto.LoginResponse response = UserDto.LoginResponse.builder()
                    .token(token)
                    .user(userResponse)
                    .build();
            
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("로그인에 실패했습니다: " + e.getMessage());
        }
    }
    
    @PostMapping("/logout")
    public ResponseEntity<?> logout(@RequestHeader("Authorization") String token) {
        try {
            // Bearer 토큰에서 실제 토큰 추출
            String jwtToken = token.substring(7);
            String username = jwtUtil.getUsernameFromToken(jwtToken);
            
            Optional<User> userOpt = userService.findByUsername(username);
            if (userOpt.isPresent()) {
                User user = userOpt.get();
                // 사용자 상태를 OFFLINE으로 변경
                userService.updateUser(user.getId(), 
                        UserDto.UpdateRequest.builder()
                                .status(User.UserStatus.OFFLINE)
                                .build());
            }
            
            return ResponseEntity.ok("로그아웃 되었습니다");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("로그아웃에 실패했습니다: " + e.getMessage());
        }
    }
} 
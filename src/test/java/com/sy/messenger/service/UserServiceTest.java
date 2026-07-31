package com.sy.messenger.service;

import com.sy.messenger.dto.UserDto;
import com.sy.messenger.entity.User;
import com.sy.messenger.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private UserService userService;

    private static UserDto.RegisterRequest registerRequest(String username, String email, String displayName) {
        UserDto.RegisterRequest request = new UserDto.RegisterRequest();
        request.setUsername(username);
        request.setPassword("raw-password");
        request.setEmail(email);
        request.setDisplayName(displayName);
        return request;
    }

    @Nested
    @DisplayName("회원 가입")
    class Register {

        @Test
        @DisplayName("비밀번호는 인코딩해서 저장한다")
        void encodesPasswordBeforeSaving() {
            given(userRepository.existsByUsername("alice")).willReturn(false);
            given(userRepository.existsByEmail("alice@example.com")).willReturn(false);
            given(passwordEncoder.encode("raw-password")).willReturn("encoded-password");
            given(userRepository.save(any(User.class))).willAnswer(inv -> inv.getArgument(0));

            userService.register(registerRequest("alice", "alice@example.com", "Alice"));

            ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
            verify(userRepository).save(captor.capture());
            assertThat(captor.getValue().getPassword())
                    .as("평문 비밀번호가 그대로 저장되면 DB 유출 시 계정이 그대로 털린다")
                    .isEqualTo("encoded-password")
                    .isNotEqualTo("raw-password");
        }

        @Test
        @DisplayName("응답에 비밀번호를 담지 않는다")
        void responseNeverCarriesPassword() {
            given(userRepository.existsByUsername(anyString())).willReturn(false);
            given(userRepository.existsByEmail(anyString())).willReturn(false);
            given(passwordEncoder.encode(anyString())).willReturn("encoded-password");
            given(userRepository.save(any(User.class))).willAnswer(inv -> inv.getArgument(0));

            UserDto.Response response = userService.register(
                    registerRequest("alice", "alice@example.com", "Alice"));

            assertThat(response.getUsername()).isEqualTo("alice");
            assertThat(response.toString())
                    .doesNotContain("raw-password")
                    .doesNotContain("encoded-password");
        }

        @Test
        @DisplayName("표시 이름을 생략하면 사용자명을 쓴다")
        void fallsBackToUsernameWhenDisplayNameMissing() {
            given(userRepository.existsByUsername(anyString())).willReturn(false);
            given(userRepository.existsByEmail(anyString())).willReturn(false);
            given(passwordEncoder.encode(anyString())).willReturn("encoded-password");
            given(userRepository.save(any(User.class))).willAnswer(inv -> inv.getArgument(0));

            UserDto.Response response = userService.register(
                    registerRequest("alice", "alice@example.com", null));

            assertThat(response.getDisplayName()).isEqualTo("alice");
        }

        @Test
        @DisplayName("중복 사용자명이면 저장까지 가지 않는다")
        void rejectsDuplicateUsername() {
            given(userRepository.existsByUsername("alice")).willReturn(true);

            assertThatThrownBy(() -> userService.register(
                    registerRequest("alice", "alice@example.com", "Alice")))
                    .isInstanceOf(RuntimeException.class)
                    .hasMessageContaining("사용자명");

            verify(userRepository, never()).save(any(User.class));
        }

        @Test
        @DisplayName("중복 이메일이면 저장까지 가지 않는다")
        void rejectsDuplicateEmail() {
            given(userRepository.existsByUsername("alice")).willReturn(false);
            given(userRepository.existsByEmail("alice@example.com")).willReturn(true);

            assertThatThrownBy(() -> userService.register(
                    registerRequest("alice", "alice@example.com", "Alice")))
                    .isInstanceOf(RuntimeException.class)
                    .hasMessageContaining("이메일");

            verify(userRepository, never()).save(any(User.class));
        }
    }

    @Nested
    @DisplayName("인증 조회")
    class LoadUser {

        @Test
        @DisplayName("저장된 인코딩 비밀번호를 그대로 넘긴다")
        void returnsStoredCredentials() {
            User user = User.builder()
                    .username("alice")
                    .password("encoded-password")
                    .email("alice@example.com")
                    .build();
            given(userRepository.findByUsername("alice")).willReturn(Optional.of(user));

            UserDetails details = userService.loadUserByUsername("alice");

            assertThat(details.getUsername()).isEqualTo("alice");
            assertThat(details.getPassword()).isEqualTo("encoded-password");
        }

        @Test
        @DisplayName("없는 사용자면 UsernameNotFoundException")
        void throwsWhenMissing() {
            given(userRepository.findByUsername("ghost")).willReturn(Optional.empty());

            assertThatThrownBy(() -> userService.loadUserByUsername("ghost"))
                    .isInstanceOf(UsernameNotFoundException.class);
        }
    }

    @Nested
    @DisplayName("사용자 수정")
    class UpdateUser {

        private User existing() {
            return User.builder()
                    .id(1L)
                    .username("alice")
                    .password("encoded-password")
                    .email("alice@example.com")
                    .displayName("Alice")
                    .status(User.UserStatus.ONLINE)
                    .build();
        }

        @Test
        @DisplayName("null 필드는 기존 값을 유지한다")
        void nullFieldsAreLeftUntouched() {
            User user = existing();
            given(userRepository.findById(1L)).willReturn(Optional.of(user));
            given(userRepository.save(any(User.class))).willAnswer(inv -> inv.getArgument(0));

            UserDto.UpdateRequest request = new UserDto.UpdateRequest();
            request.setDisplayName("Alice Kim");

            UserDto.Response response = userService.updateUser(1L, request);

            assertThat(response.getDisplayName()).isEqualTo("Alice Kim");
            assertThat(response.getStatus())
                    .as("보내지 않은 필드가 초기화되면 부분 수정이 불가능해진다")
                    .isEqualTo(User.UserStatus.ONLINE);
        }

        @Test
        @DisplayName("OFFLINE 으로 바꾸면 마지막 접속 시각을 기록한다")
        void recordsLastSeenWhenGoingOffline() {
            User user = existing();
            given(userRepository.findById(1L)).willReturn(Optional.of(user));
            given(userRepository.save(any(User.class))).willAnswer(inv -> inv.getArgument(0));

            LocalDateTime before = LocalDateTime.now().minusSeconds(1);
            UserDto.UpdateRequest request = new UserDto.UpdateRequest();
            request.setStatus(User.UserStatus.OFFLINE);

            UserDto.Response response = userService.updateUser(1L, request);

            assertThat(response.getStatus()).isEqualTo(User.UserStatus.OFFLINE);
            assertThat(response.getLastSeen()).isNotNull().isAfter(before);
        }

        @Test
        @DisplayName("ONLINE 으로 바꿀 때는 마지막 접속 시각을 건드리지 않는다")
        void keepsLastSeenWhenGoingOnline() {
            User user = existing();
            user.setStatus(User.UserStatus.OFFLINE);
            given(userRepository.findById(1L)).willReturn(Optional.of(user));
            given(userRepository.save(any(User.class))).willAnswer(inv -> inv.getArgument(0));

            UserDto.UpdateRequest request = new UserDto.UpdateRequest();
            request.setStatus(User.UserStatus.ONLINE);

            UserDto.Response response = userService.updateUser(1L, request);

            assertThat(response.getLastSeen()).isNull();
        }

        @Test
        @DisplayName("없는 사용자면 예외")
        void throwsWhenUserMissing() {
            given(userRepository.findById(99L)).willReturn(Optional.empty());

            assertThatThrownBy(() -> userService.updateUser(99L, new UserDto.UpdateRequest()))
                    .isInstanceOf(RuntimeException.class);
        }
    }
}

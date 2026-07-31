package com.sy.messenger.service;

import com.sy.messenger.entity.ChatRoom;
import com.sy.messenger.entity.ChatRoomUser;
import com.sy.messenger.entity.User;
import com.sy.messenger.repository.ChatRoomRepository;
import com.sy.messenger.repository.ChatRoomUserRepository;
import com.sy.messenger.repository.MessageRepository;
import com.sy.messenger.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

/**
 * 권한 판정에 집중한 테스트.
 *
 * <p>채팅방 서비스에서 잘못되면 가장 손해가 큰 부분은 조회 결과가 아니라
 * "누가 무엇을 할 수 있는가" 다. 일반 멤버가 방을 수정하거나 사람을 초대할 수 있으면
 * 그대로 권한 상승이 된다.
 */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class ChatRoomServiceTest {

    private static final String ACTOR = "alice";
    private static final Long ROOM_ID = 10L;

    @Mock
    private ChatRoomRepository chatRoomRepository;
    @Mock
    private ChatRoomUserRepository chatRoomUserRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private MessageRepository messageRepository;
    @Mock
    private SimpMessagingTemplate messagingTemplate;

    @InjectMocks
    private ChatRoomService chatRoomService;

    private User alice;
    private ChatRoom room;

    @BeforeEach
    void setUp() {
        alice = User.builder().id(1L).username(ACTOR).displayName("Alice").build();
        room = ChatRoom.builder().id(ROOM_ID).roomName("팀 채팅방")
                .roomType(ChatRoom.RoomType.GROUP).maxParticipants(50).build();

        given(userRepository.findByUsername(ACTOR)).willReturn(Optional.of(alice));
        given(chatRoomRepository.findById(ROOM_ID)).willReturn(Optional.of(room));
    }

    private ChatRoomUser membershipWith(ChatRoomUser.Role role, boolean active) {
        return ChatRoomUser.builder().id(100L).user(alice).chatRoom(room)
                .role(role).isActive(active).build();
    }

    private void givenActorRole(ChatRoomUser.Role role) {
        given(chatRoomUserRepository.findByUserIdAndChatRoomId(1L, ROOM_ID))
                .willReturn(Optional.of(membershipWith(role, true)));
    }

    @Nested
    @DisplayName("사용자 초대 권한")
    class InviteUsers {

        @ParameterizedTest(name = "{0} 은 초대할 수 있다")
        @EnumSource(value = ChatRoomUser.Role.class, names = {"OWNER", "ADMIN"})
        @DisplayName("OWNER 와 ADMIN 만 초대할 수 있다")
        void privilegedRolesCanInvite(ChatRoomUser.Role role) {
            givenActorRole(role);
            User bob = User.builder().id(2L).username("bob").build();
            given(userRepository.findById(2L)).willReturn(Optional.of(bob));
            given(chatRoomUserRepository.existsByUserIdAndChatRoomIdAndIsActiveTrue(2L, ROOM_ID))
                    .willReturn(false);

            chatRoomService.inviteUsers(ROOM_ID, List.of(2L), ACTOR);

            verify(chatRoomUserRepository).save(any(ChatRoomUser.class));
        }

        @Test
        @DisplayName("일반 멤버는 초대할 수 없다")
        void memberCannotInvite() {
            givenActorRole(ChatRoomUser.Role.MEMBER);

            assertThatThrownBy(() -> chatRoomService.inviteUsers(ROOM_ID, List.of(2L), ACTOR))
                    .isInstanceOf(RuntimeException.class)
                    .hasMessageContaining("초대할 권한");

            verify(chatRoomUserRepository, never()).save(any(ChatRoomUser.class));
        }

        @Test
        @DisplayName("참여하지 않은 사용자는 초대할 수 없다")
        void nonMemberCannotInvite() {
            given(chatRoomUserRepository.findByUserIdAndChatRoomId(1L, ROOM_ID))
                    .willReturn(Optional.empty());

            assertThatThrownBy(() -> chatRoomService.inviteUsers(ROOM_ID, List.of(2L), ACTOR))
                    .isInstanceOf(RuntimeException.class)
                    .hasMessageContaining("참여하지 않은");

            verify(chatRoomUserRepository, never()).save(any(ChatRoomUser.class));
        }

        @Test
        @DisplayName("이미 참여 중인 사용자는 중복으로 추가하지 않는다")
        void skipsExistingMember() {
            givenActorRole(ChatRoomUser.Role.OWNER);
            User bob = User.builder().id(2L).username("bob").build();
            User carol = User.builder().id(3L).username("carol").build();
            given(userRepository.findById(2L)).willReturn(Optional.of(bob));
            given(userRepository.findById(3L)).willReturn(Optional.of(carol));
            given(chatRoomUserRepository.existsByUserIdAndChatRoomIdAndIsActiveTrue(2L, ROOM_ID))
                    .willReturn(true);   // 이미 참여
            given(chatRoomUserRepository.existsByUserIdAndChatRoomIdAndIsActiveTrue(3L, ROOM_ID))
                    .willReturn(false);

            chatRoomService.inviteUsers(ROOM_ID, List.of(2L, 3L), ACTOR);

            verify(chatRoomUserRepository, times(1)).save(any(ChatRoomUser.class));
        }

        @Test
        @DisplayName("초대 대상이 존재하지 않으면 예외")
        void rejectsUnknownInvitee() {
            givenActorRole(ChatRoomUser.Role.OWNER);
            given(userRepository.findById(99L)).willReturn(Optional.empty());

            assertThatThrownBy(() -> chatRoomService.inviteUsers(ROOM_ID, List.of(99L), ACTOR))
                    .isInstanceOf(RuntimeException.class);
        }
    }

    @Nested
    @DisplayName("채팅방 접근 권한")
    class ValidateAccess {

        @Test
        @DisplayName("참여 중이면 통과한다")
        void allowsActiveMember() {
            givenActorRole(ChatRoomUser.Role.MEMBER);

            assertThatCode(() -> chatRoomService.validateUserAccess(ROOM_ID, ACTOR))
                    .doesNotThrowAnyException();
        }

        @Test
        @DisplayName("참여한 적 없으면 거부한다")
        void rejectsNonMember() {
            given(chatRoomUserRepository.findByUserIdAndChatRoomId(1L, ROOM_ID))
                    .willReturn(Optional.empty());

            assertThatThrownBy(() -> chatRoomService.validateUserAccess(ROOM_ID, ACTOR))
                    .isInstanceOf(RuntimeException.class)
                    .hasMessageContaining("접근할 권한");
        }

        @Test
        @DisplayName("나간 사용자는 거부한다")
        void rejectsLeftMember() {
            given(chatRoomUserRepository.findByUserIdAndChatRoomId(1L, ROOM_ID))
                    .willReturn(Optional.of(membershipWith(ChatRoomUser.Role.MEMBER, false)));

            assertThatThrownBy(() -> chatRoomService.validateUserAccess(ROOM_ID, ACTOR))
                    .as("나간 사용자가 계속 메시지를 볼 수 있으면 안 된다")
                    .isInstanceOf(RuntimeException.class)
                    .hasMessageContaining("나간 사용자");
        }
    }

    @Nested
    @DisplayName("채팅방 나가기")
    class LeaveChatRoom {

        @Test
        @DisplayName("행을 지우지 않고 비활성으로 표시한다")
        void marksInactiveInsteadOfDeleting() {
            ChatRoomUser membership = membershipWith(ChatRoomUser.Role.MEMBER, true);
            given(chatRoomUserRepository.findByUserIdAndChatRoomId(1L, ROOM_ID))
                    .willReturn(Optional.of(membership));

            chatRoomService.leaveChatRoom(ROOM_ID, ACTOR);

            assertThat(membership.getIsActive()).isFalse();
            assertThat(membership.getLeftAt())
                    .as("나간 시각이 남아야 이후 재입장·이력 조회가 가능하다")
                    .isNotNull();
            verify(chatRoomUserRepository).save(membership);
            verify(chatRoomUserRepository, never()).delete(any(ChatRoomUser.class));
        }

        @Test
        @DisplayName("참여하지 않은 채팅방은 나갈 수 없다")
        void rejectsNonMember() {
            given(chatRoomUserRepository.findByUserIdAndChatRoomId(1L, ROOM_ID))
                    .willReturn(Optional.empty());

            assertThatThrownBy(() -> chatRoomService.leaveChatRoom(ROOM_ID, ACTOR))
                    .isInstanceOf(RuntimeException.class)
                    .hasMessageContaining("참여하지 않은");

            verify(chatRoomUserRepository, never()).save(any(ChatRoomUser.class));
        }

        @Test
        @DisplayName("없는 사용자면 아무것도 바꾸지 않는다")
        void rejectsUnknownUser() {
            given(userRepository.findByUsername("ghost")).willReturn(Optional.empty());

            assertThatThrownBy(() -> chatRoomService.leaveChatRoom(ROOM_ID, "ghost"))
                    .isInstanceOf(RuntimeException.class);

            verify(chatRoomUserRepository, never()).save(any(ChatRoomUser.class));
        }
    }

    @Nested
    @DisplayName("채팅방 조회")
    class GetChatRoom {

        @Test
        @DisplayName("없는 채팅방이면 예외")
        void throwsWhenRoomMissing() {
            given(chatRoomRepository.findById(999L)).willReturn(Optional.empty());
            given(chatRoomUserRepository.findActiveMembersByChatRoomId(anyLong()))
                    .willReturn(List.of());

            assertThatThrownBy(() -> chatRoomService.getChatRoom(999L))
                    .isInstanceOf(RuntimeException.class)
                    .hasMessageContaining("채팅방");
        }
    }
}

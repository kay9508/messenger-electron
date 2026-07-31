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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class MessageServiceTest {

    private static final String SENDER = "alice";
    private static final Long ROOM_ID = 10L;

    @Mock
    private MessageRepository messageRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private ChatRoomRepository chatRoomRepository;
    @Mock
    private ChatRoomUserRepository chatRoomUserRepository;

    @InjectMocks
    private MessageService messageService;

    private User alice;
    private ChatRoom room;

    @BeforeEach
    void setUp() {
        alice = User.builder().id(1L).username(SENDER).displayName("Alice").build();
        room = ChatRoom.builder().id(ROOM_ID).build();
        given(chatRoomUserRepository
                .countByLastReadMessageIdLessThanAndChatRoomIdAndIsActiveTrueExcludingSender(
                        any(), anyLong(), anyLong()))
                .willReturn(2L);
    }

    private MessageDto.SendRequest sendRequest(String content) {
        MessageDto.SendRequest request = new MessageDto.SendRequest();
        request.setChatRoomId(ROOM_ID);
        request.setContent(content);
        request.setMessageType(Message.MessageType.TEXT);
        return request;
    }

    private ChatRoomUser membership(boolean active) {
        return ChatRoomUser.builder().id(100L).user(alice).chatRoom(room).isActive(active).build();
    }

    private Message message(Long id, User sender) {
        return Message.builder().id(id).content("hi").messageType(Message.MessageType.TEXT)
                .sender(sender).chatRoom(room).isRead(false).build();
    }

    @Nested
    @DisplayName("메시지 전송")
    class SendMessage {

        @Test
        @DisplayName("참여 중인 사용자는 메시지를 보낼 수 있다")
        void sendsWhenMember() {
            given(userRepository.findByUsername(SENDER)).willReturn(Optional.of(alice));
            given(chatRoomRepository.findById(ROOM_ID)).willReturn(Optional.of(room));
            given(chatRoomUserRepository.findByUserIdAndChatRoomId(1L, ROOM_ID))
                    .willReturn(Optional.of(membership(true)));
            given(messageRepository.save(any(Message.class))).willAnswer(inv -> {
                Message m = inv.getArgument(0);
                return Message.builder().id(500L).content(m.getContent())
                        .messageType(m.getMessageType()).sender(m.getSender())
                        .chatRoom(m.getChatRoom()).isRead(false).build();
            });

            MessageDto.Response response = messageService.sendMessage(sendRequest("안녕"), SENDER);

            assertThat(response.getId()).isEqualTo(500L);
            assertThat(response.getContent()).isEqualTo("안녕");
            assertThat(response.getSenderUsername()).isEqualTo(SENDER);
            assertThat(response.getChatRoomId()).isEqualTo(ROOM_ID);
        }

        @Test
        @DisplayName("참여하지 않은 채팅방에는 보낼 수 없다")
        void rejectsNonMember() {
            given(userRepository.findByUsername(SENDER)).willReturn(Optional.of(alice));
            given(chatRoomRepository.findById(ROOM_ID)).willReturn(Optional.of(room));
            given(chatRoomUserRepository.findByUserIdAndChatRoomId(1L, ROOM_ID))
                    .willReturn(Optional.empty());

            assertThatThrownBy(() -> messageService.sendMessage(sendRequest("안녕"), SENDER))
                    .isInstanceOf(RuntimeException.class)
                    .hasMessageContaining("참여하지 않은");

            verify(messageRepository, never()).save(any(Message.class));
        }

        @Test
        @DisplayName("나간 채팅방에는 보낼 수 없다")
        void rejectsInactiveMembership() {
            given(userRepository.findByUsername(SENDER)).willReturn(Optional.of(alice));
            given(chatRoomRepository.findById(ROOM_ID)).willReturn(Optional.of(room));
            given(chatRoomUserRepository.findByUserIdAndChatRoomId(1L, ROOM_ID))
                    .willReturn(Optional.of(membership(false)));

            assertThatThrownBy(() -> messageService.sendMessage(sendRequest("안녕"), SENDER))
                    .isInstanceOf(RuntimeException.class)
                    .hasMessageContaining("비활성화");

            verify(messageRepository, never()).save(any(Message.class));
        }

        @Test
        @DisplayName("없는 채팅방이면 저장하지 않는다")
        void rejectsMissingRoom() {
            given(userRepository.findByUsername(SENDER)).willReturn(Optional.of(alice));
            given(chatRoomRepository.findById(ROOM_ID)).willReturn(Optional.empty());

            assertThatThrownBy(() -> messageService.sendMessage(sendRequest("안녕"), SENDER))
                    .isInstanceOf(RuntimeException.class)
                    .hasMessageContaining("채팅방");

            verify(messageRepository, never()).save(any(Message.class));
        }
    }

    @Nested
    @DisplayName("메시지 조회")
    class GetMessages {

        @Test
        @DisplayName("isOwn 은 조회한 사용자 기준으로 정해진다")
        void marksOwnMessagesPerViewer() {
            User bob = User.builder().id(2L).username("bob").displayName("Bob").build();
            Pageable pageable = PageRequest.of(0, 10);
            Page<Message> page = new PageImpl<>(List.of(message(1L, alice), message(2L, bob)));
            given(messageRepository.findByChatRoomId(ROOM_ID, pageable)).willReturn(page);

            List<MessageDto.Response> asAlice =
                    messageService.getChatRoomMessages(ROOM_ID, pageable, SENDER).getContent();

            assertThat(asAlice.get(0).getIsOwn()).isTrue();
            assertThat(asAlice.get(1).getIsOwn())
                    .as("다른 사람이 보낸 메시지가 내 것으로 표시되면 화면 좌우가 뒤집힌다")
                    .isFalse();
        }

        @Test
        @DisplayName("사용자를 지정하지 않은 조회는 isOwn 을 항상 false 로 둔다")
        void withoutViewerOwnIsFalse() {
            Pageable pageable = PageRequest.of(0, 10);
            given(messageRepository.findByChatRoomId(ROOM_ID, pageable))
                    .willReturn(new PageImpl<>(List.of(message(1L, alice))));

            List<MessageDto.Response> result =
                    messageService.getChatRoomMessages(ROOM_ID, pageable).getContent();

            assertThat(result.get(0).getIsOwn()).isFalse();
        }

        @Test
        @DisplayName("응답에 미읽음 수를 함께 담는다")
        void includesUnreadCount() {
            Pageable pageable = PageRequest.of(0, 10);
            given(messageRepository.findByChatRoomId(ROOM_ID, pageable))
                    .willReturn(new PageImpl<>(List.of(message(1L, alice))));

            assertThat(messageService.getChatRoomMessages(ROOM_ID, pageable).getContent().get(0)
                    .getUnreadCount()).isEqualTo(2L);
        }
    }

    @Nested
    @DisplayName("읽음 처리")
    class MarkAsRead {

        @Test
        @DisplayName("마지막 읽은 메시지 ID 를 갱신한다")
        void updatesLastReadMessageId() {
            ChatRoomUser membership = membership(true);
            given(userRepository.findByUsername(SENDER)).willReturn(Optional.of(alice));
            given(messageRepository.findById(500L)).willReturn(Optional.of(message(500L, alice)));
            given(chatRoomUserRepository.findByUserIdAndChatRoomId(1L, ROOM_ID))
                    .willReturn(Optional.of(membership));

            messageService.markAsRead(500L, SENDER);

            assertThat(membership.getLastReadMessageId()).isEqualTo(500L);
            verify(chatRoomUserRepository).save(membership);
        }

        @Test
        @DisplayName("참여하지 않은 채팅방의 메시지는 읽음 처리할 수 없다")
        void rejectsNonMember() {
            given(userRepository.findByUsername(SENDER)).willReturn(Optional.of(alice));
            given(messageRepository.findById(500L)).willReturn(Optional.of(message(500L, alice)));
            given(chatRoomUserRepository.findByUserIdAndChatRoomId(1L, ROOM_ID))
                    .willReturn(Optional.empty());

            assertThatThrownBy(() -> messageService.markAsRead(500L, SENDER))
                    .isInstanceOf(RuntimeException.class)
                    .hasMessageContaining("참여하지 않은");

            verify(chatRoomUserRepository, never()).save(any(ChatRoomUser.class));
        }

        @Test
        @DisplayName("특정 지점까지 한 번에 읽음 처리한다")
        void marksUpToGivenMessage() {
            ChatRoomUser membership = membership(true);
            given(userRepository.findByUsername(SENDER)).willReturn(Optional.of(alice));
            given(chatRoomUserRepository.findByUserIdAndChatRoomId(1L, ROOM_ID))
                    .willReturn(Optional.of(membership));

            messageService.markMessagesAsReadUpTo(ROOM_ID, 700L, SENDER);

            assertThat(membership.getLastReadMessageId()).isEqualTo(700L);
            verify(chatRoomUserRepository).save(membership);
        }

        @Test
        @DisplayName("없는 사용자면 읽음 처리하지 않는다")
        void rejectsUnknownUser() {
            given(userRepository.findByUsername("ghost")).willReturn(Optional.empty());

            assertThatThrownBy(() -> messageService.markMessagesAsReadUpTo(ROOM_ID, 700L, "ghost"))
                    .isInstanceOf(RuntimeException.class);

            verify(chatRoomUserRepository, never()).save(any(ChatRoomUser.class));
        }
    }

    @Nested
    @DisplayName("미읽음 수")
    class UnreadCount {

        @Test
        @DisplayName("보낸 사람은 집계에서 제외된다")
        void excludesSender() {
            given(messageRepository.findById(500L)).willReturn(Optional.of(message(500L, alice)));

            assertThat(messageService.getUnreadCount(500L)).isEqualTo(2L);

            verify(chatRoomUserRepository)
                    .countByLastReadMessageIdLessThanAndChatRoomIdAndIsActiveTrueExcludingSender(
                            500L, ROOM_ID, alice.getId());
        }

        @Test
        @DisplayName("없는 메시지면 예외")
        void throwsWhenMessageMissing() {
            given(messageRepository.findById(999L)).willReturn(Optional.empty());

            assertThatThrownBy(() -> messageService.getUnreadCount(999L))
                    .isInstanceOf(RuntimeException.class);
        }
    }
}

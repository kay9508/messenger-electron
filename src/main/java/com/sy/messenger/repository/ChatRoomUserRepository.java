package com.sy.messenger.repository;

import com.sy.messenger.entity.ChatRoomUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ChatRoomUserRepository extends JpaRepository<ChatRoomUser, Long> {
    
    @Query("SELECT cru FROM ChatRoomUser cru WHERE cru.chatRoom.id = :chatRoomId AND cru.isActive = true")
    List<ChatRoomUser> findActiveMembersByChatRoomId(@Param("chatRoomId") Long chatRoomId);
    
    @Query("SELECT cru FROM ChatRoomUser cru WHERE cru.user.id = :userId AND cru.isActive = true")
    List<ChatRoomUser> findActiveChatRoomsByUserId(@Param("userId") Long userId);
    
    @Query("SELECT cru FROM ChatRoomUser cru WHERE cru.user.id = :userId AND cru.chatRoom.id = :chatRoomId")
    Optional<ChatRoomUser> findByUserIdAndChatRoomId(@Param("userId") Long userId, @Param("chatRoomId") Long chatRoomId);
    
    @Query("SELECT COUNT(cru) FROM ChatRoomUser cru WHERE cru.chatRoom.id = :chatRoomId AND cru.isActive = true")
    Long countActiveMembersByChatRoomId(@Param("chatRoomId") Long chatRoomId);
    
    @Query("SELECT COUNT(cru) FROM ChatRoomUser cru WHERE cru.chatRoom.id = :chatRoomId AND cru.isActive = true AND cru.user.id != :senderId AND (cru.lastReadMessageId IS NULL OR cru.lastReadMessageId < :messageId)")
    Long countByLastReadMessageIdLessThanAndChatRoomIdAndIsActiveTrueExcludingSender(@Param("messageId") Long messageId, @Param("chatRoomId") Long chatRoomId, @Param("senderId") Long senderId);
    
    @Query("SELECT COUNT(cru) FROM ChatRoomUser cru WHERE cru.chatRoom.id = :chatRoomId AND cru.isActive = true AND (cru.lastReadMessageId IS NULL OR cru.lastReadMessageId < :messageId)")
    Long countByLastReadMessageIdLessThanAndChatRoomIdAndIsActiveTrue(@Param("messageId") Long messageId, @Param("chatRoomId") Long chatRoomId);
    
    boolean existsByUserIdAndChatRoomIdAndIsActiveTrue(Long userId, Long chatRoomId);
} 
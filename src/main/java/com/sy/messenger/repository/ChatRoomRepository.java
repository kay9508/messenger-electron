package com.sy.messenger.repository;

import com.sy.messenger.entity.ChatRoom;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ChatRoomRepository extends JpaRepository<ChatRoom, Long> {
    
    @Query("SELECT cr FROM ChatRoom cr JOIN cr.chatRoomUsers cru WHERE cru.user.id = :userId AND cru.isActive = true")
    List<ChatRoom> findByUserId(@Param("userId") Long userId);
    
    @Query("SELECT cr FROM ChatRoom cr WHERE cr.roomType = :roomType")
    List<ChatRoom> findByRoomType(@Param("roomType") ChatRoom.RoomType roomType);
    
    @Query("SELECT cr FROM ChatRoom cr WHERE cr.roomName LIKE %:keyword%")
    List<ChatRoom> searchByRoomName(@Param("keyword") String keyword);
} 
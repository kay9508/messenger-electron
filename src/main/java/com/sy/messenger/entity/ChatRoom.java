package com.sy.messenger.entity;

import javax.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "chat_rooms")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EntityListeners(AuditingEntityListener.class)
public class ChatRoom {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(name = "room_name", nullable = false)
    private String roomName;
    
    @Column(name = "room_description")
    private String roomDescription;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "room_type")
    @Builder.Default
    private RoomType roomType = RoomType.PRIVATE;
    
    @Column(name = "room_image")
    private String roomImage;
    
    @Column(name = "max_participants")
    @Builder.Default
    private Integer maxParticipants = 50;
    
    @CreatedDate
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
    
    @LastModifiedDate
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
    
    @OneToMany(mappedBy = "chatRoom", cascade = CascadeType.ALL)
    @Builder.Default
    private List<Message> messages = new ArrayList<>();
    
    @OneToMany(mappedBy = "chatRoom", cascade = CascadeType.ALL)
    @Builder.Default
    private List<ChatRoomUser> chatRoomUsers = new ArrayList<>();
    
    public enum RoomType {
        PRIVATE, GROUP, PUBLIC
    }
} 
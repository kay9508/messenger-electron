// 채팅 관련 변수들
let chats = {};
let currentChatId = null;
let messageIdCounter = 1;

// 페이지네이션 관련 변수
let messagePagination = {
    // chatId: { currentPage: 0, hasMore: true, loading: false }
};
const MESSAGES_PER_PAGE = 20;
const INITIAL_MESSAGES_COUNT = 50; // 초기 로딩 시 더 많은 메시지 로드

// 샘플 채팅 데이터 생성 함수
function createSampleChats() {
    // app.js에서 정의된 currentUser를 사용
    const user = window.currentUser || '사용자';
    
    return {
        'chat1': {
            id: 'chat1',
            name: '프로젝트 팀',
            participants: [
                { name: '김철수', role: 'admin', status: 'online' },
                { name: '이영희', role: 'member', status: 'away' },
                { name: '박민수', role: 'member', status: 'online' },
                { name: user, role: 'member', status: 'online' }
            ],
            messages: [
                {
                    id: 1,
                    sender: '김철수',
                    content: '안녕하세요! 프로젝트 진행 상황 공유드립니다.',
                    timestamp: new Date(Date.now() - 3600000),
                    isOwn: false
                },
                {
                    id: 2,
                    sender: '이영희',
                    content: '네, 확인했습니다. 다음 단계는 언제 시작하나요?',
                    timestamp: new Date(Date.now() - 3000000),
                    isOwn: false
                }
            ],
            lastMessage: '네, 확인했습니다. 다음 단계는 언제 시작하나요?',
            lastActivity: new Date(Date.now() - 3000000),
            unreadCount: 0
        },
        'chat2': {
            id: 'chat2',
            name: '가족',
            participants: [
                { name: '엄마', role: 'admin', status: 'online' },
                { name: '아빠', role: 'member', status: 'offline' },
                { name: '형', role: 'member', status: 'away' },
                { name: user, role: 'member', status: 'online' }
            ],
            messages: [
                {
                    id: 3,
                    sender: '엄마',
                    content: '저녁에 집에 와서 같이 밥 먹자',
                    timestamp: new Date(Date.now() - 1800000),
                    isOwn: false
                }
            ],
            lastMessage: '저녁에 집에 와서 같이 밥 먹자',
            lastActivity: new Date(Date.now() - 1800000),
            unreadCount: 1
        },
        'chat3': {
            id: 'chat3',
            name: '대학 동기들',
            participants: [
                { name: '정민호', role: 'admin', status: 'online' },
                { name: '송지은', role: 'member', status: 'online' },
                { name: '최준영', role: 'member', status: 'offline' },
                { name: user, role: 'member', status: 'online' }
            ],
            messages: [
                {
                    id: 4,
                    sender: '정민호',
                    content: '이번 주말에 모임 어때?',
                    timestamp: new Date(Date.now() - 7200000),
                    isOwn: false
                },
                {
                    id: 5,
                    sender: '송지은',
                    content: '좋아요! 시간 맞춰보죠',
                    timestamp: new Date(Date.now() - 6000000),
                    isOwn: false
                }
            ],
            lastMessage: '좋아요! 시간 맞춰보죠',
            lastActivity: new Date(Date.now() - 6000000),
            unreadCount: 2
        }
    };
}

// 채팅 기능 초기화
function initializeChats() {
    loadChatRooms();
    initializeWebSocket();
}

// WebSocket 초기화
async function initializeWebSocket() {
    try {
        if (window.webSocketClient) {
            await window.webSocketClient.connect();
            console.log('WebSocket 연결 완료');
        }
    } catch (error) {
        console.error('WebSocket 연결 실패:', error);
    }
}

// 채팅방 목록 로드
async function loadChatRooms() {
    try {
        console.log('채팅방 목록 로드 중...');
        const response = await window.apiClient.getChatRooms();
        console.log('채팅방 목록 응답:', response);
        
        // 응답을 로컬 채팅 형식으로 변환
        chats = {};
        if (response && Array.isArray(response)) {
            response.forEach(room => {
                console.log('채팅방 데이터:', room);
                console.log('멤버 데이터:', room.members);
                
                // 참여자 데이터 변환
                const participants = (room.members || []).map(member => ({
                    id: member.id,
                    name: member.displayName || member.username,
                    email: member.email,
                    role: 'member', // 기본값, 나중에 실제 역할 데이터가 있으면 사용
                    status: member.status ? member.status.toLowerCase() : 'offline'
                }));
                
                chats[room.id] = {
                    id: room.id,
                    name: room.roomName,
                    roomType: room.roomType,
                    participants: participants,
                    messages: [],
                    lastMessage: room.lastMessage?.content || '',
                    lastActivity: room.lastMessage?.createdAt ? new Date(room.lastMessage.createdAt) : new Date(room.createdAt),
                    unreadCount: room.unreadMessageCount || 0
                };
            });
        }
        
        renderChatList();
        console.log('채팅방 목록 로드 완료');
        
        // WebSocket 연결이 완료된 후 모든 채팅방 구독
        setTimeout(() => {
            subscribeToAllChatRooms();
            // 주기적으로 WebSocket 연결 상태 확인 및 재구독
            startWebSocketHealthCheck();
        }, 1000); // 1초 대기 후 구독
        
        // 마지막으로 선택한 채팅 복원
        const lastChatId = localStorage.getItem('lastSelectedChatId');
        if (lastChatId && chats[lastChatId]) {
            selectChat(lastChatId);
        }
        
    } catch (error) {
        console.error('채팅방 목록 로드 실패:', error);
        // 에러 발생 시 샘플 데이터 사용
        const sampleChats = createSampleChats();
        chats = { ...sampleChats };
        renderChatList();
        
        // 마지막으로 선택한 채팅 복원
        const lastChatId = localStorage.getItem('lastSelectedChatId');
        if (lastChatId && chats[lastChatId]) {
            selectChat(lastChatId);
        }
    }
}

// 채팅방 표시 이름 가져오기
function getChatDisplayName(chat) {
    // 1:1 채팅방인 경우
    if (chat.roomType === 'PRIVATE') {
        // 상대방 찾기 (현재 사용자가 아닌 참여자)
        const otherParticipant = chat.participants.find(p => p.id !== window.currentUser.id);
        return otherParticipant ? otherParticipant.name : chat.name;
    }
    // 그룹 채팅방인 경우 기존 채팅방 이름 사용
    return chat.name;
}

// 채팅 목록 렌더링
function renderChatList() {
    const chatList = document.getElementById('chatList');
    chatList.innerHTML = '';
    
    // 최근 활동순으로 정렬
    const sortedChats = Object.values(chats).sort((a, b) => 
        new Date(b.lastActivity) - new Date(a.lastActivity)
    );
    
    sortedChats.forEach(chat => {
        const chatItem = document.createElement('div');
        chatItem.className = `chat-item ${currentChatId === chat.id ? 'active' : ''}`;
        chatItem.dataset.chatId = chat.id;
        
        chatItem.innerHTML = `
            <div class="chat-avatar">
                <i class="${getChatIcon(chat.name)}"></i>
            </div>
            <div class="chat-info">
                <div class="chat-name">${getChatDisplayName(chat)}</div>
                <div class="chat-preview">${chat.lastMessage || '새 채팅방입니다'}</div>
            </div>
            <div class="chat-meta">
                <div class="chat-time">${formatTime(chat.lastActivity)}</div>
                ${chat.unreadCount > 0 ? `<div class="unread-count">${chat.unreadCount}</div>` : ''}
            </div>
        `;
        
        chatItem.addEventListener('click', () => selectChat(chat.id));
        chatItem.addEventListener('contextmenu', (e) => showChatContextMenu(e, chat.id));
        
        chatList.appendChild(chatItem);
    });
}

// 채팅 선택
function selectChat(chatId) {
    if (!chats[chatId]) return;
    
    // WebSocket으로 채팅방 구독
    if (window.webSocketClient && window.webSocketClient.isWebSocketConnected()) {
        window.webSocketClient.subscribeToChatRoom(chatId);
    }
    
    // 이전 선택 해제
    document.querySelectorAll('.chat-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // 새 선택 활성화
    const chatItem = document.querySelector(`[data-chat-id="${chatId}"]`);
    if (chatItem) {
        chatItem.classList.add('active');
    }
    
    currentChatId = chatId;
    const chat = chats[chatId];
    
    // ✅ 즉시 이전 채팅방 메시지 화면 클리어
    const chatMessages = document.getElementById('chatMessages');
    chatMessages.innerHTML = '';
    
    // 읽지 않은 메시지 수 초기화
    chat.unreadCount = 0;
    
    // 읽음 처리 (채팅방 진입 시)
    markAllMessagesAsRead(chatId);
    
    // 헤더 업데이트
    updateChatHeader(chat);
    
    // 페이지네이션 초기화
    if (!messagePagination[chatId]) {
        messagePagination[chatId] = {
            currentPage: 0,
            hasMore: true,
            loading: false
        };
        console.log(`채팅방 ${chatId} 페이지네이션 초기화:`, messagePagination[chatId]);
    } else {
        // 기존 페이지네이션 리셋
        messagePagination[chatId] = {
            currentPage: 0,
            hasMore: true,
            loading: false
        };
        console.log(`채팅방 ${chatId} 페이지네이션 리셋:`, messagePagination[chatId]);
    }
    
    // ✅ 현재 채팅방에 이미 메시지가 있다면 즉시 렌더링
    if (chat.messages && chat.messages.length > 0) {
        console.log(`채팅방 ${chatId}에 ${chat.messages.length}개의 기존 메시지가 있어 즉시 렌더링`);
        renderMessages(chat.messages, true);
    } else {
        console.log(`채팅방 ${chatId}에 메시지가 없어 빈 화면 표시`);
        // 메시지가 없는 경우 빈 화면 유지 (이미 위에서 클리어함)
    }
    
    // 메시지 로드 및 렌더링
    loadChatMessages(chatId, true).then(() => {
        // 초기 로딩 후 충분한 메시지 확보를 위해 추가 로딩 검토
        setTimeout(() => {
            ensureSufficientMessages(chatId);
        }, 500);
    });
    
    // 입력창 활성화
    enableChatInput();
    
    // 마지막 선택 저장
    localStorage.setItem('lastSelectedChatId', chatId);
    
    // 채팅방 선택 시 읽음 처리
    setTimeout(() => {
        markAllMessagesAsRead(chatId);
    }, 1000); // 1초 후 읽음 처리
    
    // 채팅 목록 업데이트
    renderChatList();
}

// 채팅 헤더 업데이트
function updateChatHeader(chat) {
    const chatHeader = document.getElementById('chatHeader');
    const onlineCount = chat.participants.filter(p => p.status === 'online').length;
    
    chatHeader.innerHTML = `
        <div class="chat-info">
            <div class="chat-avatar">
                <i class="${getChatIcon(chat.name)}"></i>
            </div>
            <div class="chat-details">
                <div class="chat-name">${getChatDisplayName(chat)}</div>
                <div class="chat-status">참여자 ${chat.participants.length}명 • 온라인 ${onlineCount}명</div>
            </div>
        </div>
        <div class="chat-actions">
            <button class="action-btn" id="participantsBtn" title="참여자 목록">
                <i class="fas fa-users"></i>
            </button>
            <button class="action-btn" id="chatSettingsBtn" title="채팅방 설정">
                <i class="fas fa-cog"></i>
            </button>
        </div>
    `;
    
    // 이벤트 리스너 재설정
    setupHeaderButtons();
}

// 헤더 버튼 이벤트 설정
function setupHeaderButtons() {
    const participantsBtn = document.getElementById('participantsBtn');
    const chatSettingsBtn = document.getElementById('chatSettingsBtn');
    
    if (participantsBtn) {
        participantsBtn.addEventListener('click', showParticipantsModal);
    }
    
    if (chatSettingsBtn) {
        chatSettingsBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            showChatContextMenu(e, currentChatId);
        });
    }
}

// 충분한 메시지 확보 (초기 로딩 후 자동 추가 로딩)
async function ensureSufficientMessages(chatId) {
    if (!chats[chatId] || !messagePagination[chatId]) return;
    
    const messageCount = chats[chatId].messages.length;
    const pagination = messagePagination[chatId];
    
    console.log(`현재 메시지 수: ${messageCount}, hasMore: ${pagination.hasMore}`);
    
    // 메시지가 30개 미만이고 더 있으면 자동으로 추가 로딩
    if (messageCount < 30 && pagination.hasMore && !pagination.loading) {
        console.log('메시지가 부족하여 자동 추가 로딩 수행');
        await loadChatMessages(chatId, false);
        
        // 재귀적으로 충분한지 다시 확인
        setTimeout(() => {
            ensureSufficientMessages(chatId);
        }, 300);
    } else {
        console.log('충분한 메시지가 확보되었거나 더 이상 로드할 메시지가 없음');
    }
}

// 채팅방 메시지 로드 (페이지네이션)
async function loadChatMessages(chatId, isInitial = false) {
    if (!chatId || !messagePagination[chatId]) return;
    
    const pagination = messagePagination[chatId];
    
    // 이미 로딩 중이거나 더 이상 메시지가 없으면 종료
    if (pagination.loading || !pagination.hasMore) return;
    
    pagination.loading = true;
    
    try {
        console.log(`채팅방 ${chatId} 메시지 로드 - 페이지: ${pagination.currentPage}`);
        
        // 로딩 인디케이터 표시
        if (!isInitial) {
            showLoadingIndicator();
        }
        
        // 서버에서 메시지 로드
        console.log('🚀 서버 API로 메시지 로드 시작');
        
        // 토큰 새로고침
        window.apiClient.refreshToken();
        
        // 초기 로딩 시 더 많은 메시지, 추가 로딩 시 일반 수량
        const messagesCount = isInitial ? INITIAL_MESSAGES_COUNT : MESSAGES_PER_PAGE;
        console.log(`메시지 로드 수량: ${messagesCount} (초기 로딩: ${isInitial})`);
        
        const response = await window.apiClient.getChatRoomMessages(chatId, pagination.currentPage, messagesCount);
        console.log('메시지 로드 응답:', response);
        
        // Spring Boot Page 응답 처리
        let messages = [];
        let hasMore = true;
        
        if (response && response.content && Array.isArray(response.content)) {
            // Spring Boot Page 응답 형식
            messages = response.content;
            hasMore = !response.last; // last가 false면 더 있음
            console.log(`페이지 정보: ${response.number + 1}/${response.totalPages}, 총 ${response.totalElements}개 메시지`);
        } else if (response && Array.isArray(response)) {
            // 배열 응답 형식 (호환성)
            messages = response;
            hasMore = messages.length >= messagesCount;
        } else {
            console.log('메시지 응답이 비어있거나 잘못된 형식입니다');
            pagination.hasMore = false;
            return;
        }
        
        if (messages.length > 0) {
            // 현재 사용자 정보 가져오기
            const currentUser = getCurrentUser();
            const currentUsername = currentUser?.username || currentUser?.displayName;
            
            console.log('=== 메시지 소유권 판별 디버깅 ===');
            console.log('현재 사용자:', currentUser);
            console.log('현재 사용자명:', currentUsername);
            
            // 서버 응답을 로컬 메시지 형식으로 변환
            const newMessages = messages.map(msg => {
                const msgSender = msg.senderDisplayName || msg.senderUsername || msg.sender;
                const isOwnMessage = currentUsername && (msgSender === currentUsername || msg.senderUsername === currentUsername);
                
                console.log('메시지 처리:', {
                    msgId: msg.id,
                    senderDisplayName: msg.senderDisplayName,
                    senderUsername: msg.senderUsername,
                    sender: msg.sender,
                    finalSender: msgSender,
                    currentUsername: currentUsername,
                    isOwnMessage: isOwnMessage,
                    unreadCount: msg.unreadCount,
                    content: msg.content?.substring(0, 30) + '...'
                });
                
                return {
                id: msg.id,
                    sender: msgSender || 'Unknown',
                content: msg.content || '',
                timestamp: new Date(msg.createdAt || msg.timestamp || Date.now()),
                    createdAt: msg.createdAt, // 서버의 정확한 생성 시간 보존
                    isOwn: isOwnMessage,
                    unreadCount: msg.unreadCount || 0 // 서버에서 받은 읽지 않은 사용자 수
                };
            });
            
            if (isInitial) {
                // 처음 로드 시 메시지 초기화
                chats[chatId].messages = sortMessagesByTime(newMessages);
            } else {
                // 추가 로드 시 기존 메시지와 합쳐서 정렬
                const allMessages = [...newMessages, ...chats[chatId].messages];
                chats[chatId].messages = sortMessagesByTime(allMessages);
            }
            
            pagination.currentPage++;
            pagination.hasMore = hasMore;
            
            // 메시지 렌더링
            renderMessages(chats[chatId].messages, isInitial);
            
            console.log(`✅ ${newMessages.length}개 메시지 로드 완료, 더 있음: ${hasMore}`);
        } else {
            pagination.hasMore = false;
            console.log('더 이상 로드할 메시지가 없습니다');
            
            // ✅ 메시지가 하나도 없는 경우 빈 화면 렌더링
            if (isInitial) {
                chats[chatId].messages = [];
                renderMessages([], true);
                console.log(`채팅방 ${chatId}에 메시지가 없어 빈 화면 렌더링`);
            }
        }
        
    } catch (error) {
        console.error('메시지 로드 실패:', error);
        
        // 오류 시 처리
        if (isInitial) {
            // 초기 로드 실패 시 - 기존 샘플 메시지 또는 빈 메시지 배열 사용
            if (!chats[chatId].messages || chats[chatId].messages.length === 0) {
                const sampleMessages = createSampleMessages(chatId);
                chats[chatId].messages = sampleMessages;
                renderMessages(sampleMessages, true);
                console.log('서버 메시지 로드 실패, 샘플 메시지 사용');
            } else {
                // 기존 메시지가 있으면 그대로 표시
                renderMessages(chats[chatId].messages, true);
                console.log('서버 메시지 로드 실패, 기존 메시지 사용');
            }
        } else {
            // 추가 로드 실패 시 - 더 이상 로드할 수 없음을 표시
            pagination.hasMore = false;
            console.log('추가 메시지 로드 실패, 페이지네이션 종료');
        }
    } finally {
        pagination.loading = false;
        hideLoadingIndicator();
    }
}

// 메시지 렌더링
function renderMessages(messages, isInitial = false) {
    const chatMessages = document.getElementById('chatMessages');
    
    // 렌더링 전 메시지 시간 순 정렬
    const sortedMessages = sortMessagesByTime([...messages]); // 원본 배열 보호를 위해 복사
    console.log('렌더링 전 메시지 정렬 완료:', sortedMessages.length, '개 메시지');
    
    if (isInitial) {
        // 처음 로드 시 전체 메시지 렌더링
        chatMessages.innerHTML = '';
        
        sortedMessages.forEach(message => {
            const messageElement = createMessageElement(message);
            chatMessages.appendChild(messageElement);
        });
        
        // 스크롤을 맨 아래로
        chatMessages.scrollTop = chatMessages.scrollHeight;
        
        // 스크롤 이벤트 리스너 추가
        setupScrollListener(chatMessages);
    } else {
        // 추가 로드 시 전체 다시 렌더링 (정확한 순서 보장)
        const oldScrollHeight = chatMessages.scrollHeight;
        const oldScrollTop = chatMessages.scrollTop;
        
        // 전체 메시지 다시 렌더링
        chatMessages.innerHTML = '';
        
        sortedMessages.forEach(message => {
            const messageElement = createMessageElement(message);
            chatMessages.appendChild(messageElement);
        });
        
        // 스크롤 위치 조정 (새로 추가된 만큼 보정)
        const newScrollHeight = chatMessages.scrollHeight;
        const heightDiff = newScrollHeight - oldScrollHeight;
        chatMessages.scrollTop = oldScrollTop + heightDiff;
    }
}

// 실시간 메시지 추가 (시간 순서에 맞게 삽입)
function addNewMessageToView(message) {
    console.log('실시간 메시지 UI 추가:', message);
    
    const chatMessages = document.getElementById('chatMessages');
    if (!chatMessages) {
        console.error('chatMessages 엘리먼트를 찾을 수 없습니다');
        return;
    }
    
    // 새 메시지 엘리먼트 생성
    const messageElement = createMessageElement(message);
    
    // 스크롤이 맨 아래에 있었는지 확인
    const wasAtBottom = isScrollAtBottom();
    
    // 메시지 추가
    chatMessages.appendChild(messageElement);
    
    // 스크롤이 맨 아래에 있었다면 새 메시지 후에도 맨 아래로
    if (wasAtBottom) {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
    
    console.log('실시간 메시지 UI 추가 완료');
}

// 스크롤이 맨 아래에 있는지 확인
function isScrollAtBottom() {
    const chatMessages = document.getElementById('chatMessages');
    const threshold = 50; // 50px 이내면 맨 아래로 간주
    return chatMessages.scrollTop + chatMessages.clientHeight + threshold >= chatMessages.scrollHeight;
}

// 메시지 요소 생성
function createMessageElement(message) {
    const messageDiv = document.createElement('div');
    let messageClass = `message ${message.isOwn ? 'own' : ''}`;
    
    // 임시 메시지나 오류 상태 표시
    if (message.id && message.id.toString().startsWith('temp_')) {
        messageClass += ' temp';
    }
    if (message.error) {
        messageClass += ' error';
    }
    
    messageDiv.className = messageClass;
    
    if (!message.isOwn) {
        const avatar = document.createElement('div');
        avatar.className = 'message-avatar';
        avatar.innerHTML = `<i class="fas fa-user"></i>`;
        messageDiv.appendChild(avatar);
    }
    
    const content = document.createElement('div');
    content.className = 'message-content';
    
    const info = document.createElement('div');
    info.className = 'message-info';
    
    // 상태 표시 아이콘 추가
    let statusIcon = '';
    if (message.error) {
        statusIcon = '<i class="fas fa-exclamation-triangle error-icon" title="전송 실패"></i>';
    } else if (message.id && message.id.toString().startsWith('temp_')) {
        statusIcon = '<i class="fas fa-clock temp-icon" title="전송 중"></i>';
    }
    
    info.innerHTML = `
        ${!message.isOwn ? `<span class="message-sender">${message.sender}</span>` : ''}
        <span class="message-time">${formatTime(message.timestamp)}</span>
        ${statusIcon}
    `;
    
    // 읽지 않은 사용자 수 표시 (모든 메시지에 대해)
    let unreadCountDisplay = '';
    if (message.unreadCount !== undefined && message.unreadCount > 0) {
        unreadCountDisplay = `<span class="unread-count-badge" title="${message.unreadCount}명이 읽지 않음">${message.unreadCount}</span>`;
    }
    
    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    bubble.innerHTML = `<pre>${message.content}</pre>`;
    
    // 말풍선과 읽음 표시를 담을 컨테이너 생성
    const bubbleContainer = document.createElement('div');
    bubbleContainer.className = 'bubble-container';
    bubbleContainer.appendChild(bubble);
    
    // 읽음 표시가 있으면 말풍선 옆에 추가
    if (unreadCountDisplay) {
        bubbleContainer.innerHTML += unreadCountDisplay;
    }
    
    content.appendChild(info);
    content.appendChild(bubbleContainer);
    messageDiv.appendChild(content);
    
    return messageDiv;
}

// 메시지 전송
function sendMessage() {
    const messageInput = document.getElementById('messageInput');
    const content = messageInput.value.trim();
    
    if (!content || !currentChatId) return;
    
    try {
        // WebSocket을 통한 실시간 메시지 전송
        if (window.webSocketClient && window.webSocketClient.isWebSocketConnected()) {
            console.log('WebSocket으로 메시지 전송:', content);
            
            // 본인 메시지를 로컬에 바로 추가 (즉시 UI 업데이트)
            const currentUser = getCurrentUser();
            const localMessage = {
                id: 'temp_' + Date.now(), // 임시 ID (서버 응답으로 업데이트될 예정)
                sender: currentUser?.displayName || currentUser?.username || 'Unknown',
                content: content,
                timestamp: new Date(),
                isOwn: true,
                unreadCount: 0 // 임시 메시지는 읽지 않은 사용자 수 0으로 시작
            };
            
            addMessageToChat(currentChatId, localMessage);
            
            // 서버로 메시지 전송
            window.webSocketClient.sendMessage(currentChatId, content);
        } else {
            // WebSocket이 연결되지 않은 경우 API 호출
            console.log('API로 메시지 전송:', content);
            sendMessageViaAPI(content);
        }
        
        // 입력창 초기화
        messageInput.value = '';
        autoResizeTextarea(messageInput);
        
    } catch (error) {
        console.error('메시지 전송 실패:', error);
        
        // 오류 시 API 대안 사용
        sendMessageViaAPI(content);
        messageInput.value = '';
        autoResizeTextarea(messageInput);
    }
}

// API를 통한 메시지 전송 (백업용)
async function sendMessageViaAPI(content) {
    try {
        // 먼저 로컬에 임시 메시지 추가 (즉시 UI 업데이트)
        const currentUser = getCurrentUser();
        const tempMessage = {
            id: 'temp_' + Date.now(),
            sender: currentUser?.displayName || currentUser?.username || 'Unknown',
            content: content,
            timestamp: new Date(),
            isOwn: true,
            unreadCount: 0 // 임시 메시지는 읽지 않은 사용자 수 0으로 시작
        };
        
        addMessageToChat(currentChatId, tempMessage);
        
        // 서버에 메시지 전송
        const messageData = {
            chatRoomId: parseInt(currentChatId),
            content: content,
            messageType: 'TEXT'
        };
        
        const response = await window.apiClient.sendMessage(messageData);
        console.log('API 메시지 전송 성공:', response);
        
        // 임시 메시지를 실제 서버 응답으로 교체
        const realMessage = {
            id: response.id || Date.now(),
            sender: currentUser?.displayName || currentUser?.username || 'Unknown',
            content: content,
            timestamp: new Date(response.createdAt || Date.now()),
            isOwn: true,
            unreadCount: response.unreadCount || 0 // 서버에서 받은 읽지 않은 사용자 수
        };
        
        replaceTemporaryMessage(currentChatId, realMessage);
        
        // 메시지 전송 후 읽음 수 업데이트
        setTimeout(() => {
            refreshUnreadCounts();
        }, 1000);
        
    } catch (error) {
        console.error('API 메시지 전송 실패:', error);
        
        // 실패한 경우 임시 메시지를 오류 상태로 표시하거나 제거
        const tempMessages = chats[currentChatId].messages.filter(m => 
            m.id.toString().startsWith('temp_') && 
            m.content === content &&
            m.isOwn === true
        );
        
        if (tempMessages.length > 0) {
            // 가장 최근 임시 메시지에 오류 표시
            const latestTemp = tempMessages[tempMessages.length - 1];
            latestTemp.error = true;
            latestTemp.content += ' (전송 실패)';
            
            if (currentChatId) {
                renderMessages(chats[currentChatId].messages, true);
            }
        }
        
        // 오류 알림
        if (window.showNotification) {
            window.showNotification('오류', '메시지 전송에 실패했습니다.', 'error');
        }
    }
}

// 자동 응답 시뮬레이션
function simulateResponse() {
    if (!currentChatId || !chats[currentChatId]) return;
    
    const chat = chats[currentChatId];
    const otherParticipants = chat.participants.filter(p => p.name !== currentUser);
    
    if (otherParticipants.length === 0) return;
    
    const randomParticipant = otherParticipants[Math.floor(Math.random() * otherParticipants.length)];
    const responses = [
        '네, 알겠습니다!',
        '좋은 생각이네요 👍',
        '확인했습니다.',
        '동의합니다!',
        '그렇게 하죠.',
        '괜찮은 것 같아요.',
        '네네, 좋아요!',
        '오케이! 😊',
        '알겠어요~',
        '좋습니다!'
    ];
    
    const response = {
        id: messageIdCounter++,
        sender: randomParticipant.name,
        content: responses[Math.floor(Math.random() * responses.length)],
        timestamp: new Date(),
        isOwn: false,
        unreadCount: 0 // 임시 메시지는 읽지 않은 사용자 수 0으로 시작
    };
    
    chat.messages.push(response);
    chat.lastMessage = response.content;
    chat.lastActivity = new Date();
    
    // 현재 채팅인 경우에만 실시간 업데이트
    if (currentChatId === chat.id) {
        renderMessages(chat.messages);
    } else {
        chat.unreadCount++;
    }
    
    renderChatList();
    
    // 알림 표시
    if (window.electronAPI) {
        window.electronAPI.showNotification(
            `${chat.name} - ${randomParticipant.name}`,
            response.content
        );
    }
}

// 채팅 입력창 활성화
function enableChatInput() {
    const chatInputContainer = document.getElementById('chatInputContainer');
    chatInputContainer.style.display = 'block';
    
    const messageInput = document.getElementById('messageInput');
    messageInput.disabled = false;
    messageInput.placeholder = '메시지를 입력하세요...';
}

// 채팅 검색
function searchChats(query) {
    const chatItems = document.querySelectorAll('.chat-item');
    
    chatItems.forEach(item => {
        const chatName = item.querySelector('.chat-name').textContent.toLowerCase();
        const chatPreview = item.querySelector('.chat-preview').textContent.toLowerCase();
        const searchTerm = query.toLowerCase();
        
        if (chatName.includes(searchTerm) || chatPreview.includes(searchTerm)) {
            item.style.display = 'flex';
        } else {
            item.style.display = 'none';
        }
    });
}

// 새 채팅 생성
function createNewChat(name, description) {
    const chatId = 'chat' + Date.now();
    const newChat = {
        id: chatId,
        name: name,
        participants: [
            { name: currentUser, role: 'admin', status: 'online' }
        ],
        messages: [],
        lastMessage: '',
        lastActivity: new Date(),
        unreadCount: 0
    };
    
    chats[chatId] = newChat;
    renderChatList();
    selectChat(chatId);
    
    return chatId;
}

// 채팅방 이름 변경
function renameChatRoom(chatId, newName) {
    if (chats[chatId]) {
        chats[chatId].name = newName;
        renderChatList();
        if (currentChatId === chatId) {
            updateChatHeader(chats[chatId]);
        }
    }
}

// 채팅방 나가기
async function leaveChatRoom(chatId) {
    try {
        console.log('채팅방 나가기 시도:', chatId);
        
        // 서버에 채팅방 나가기 요청
        await window.apiClient.leaveChatRoom(chatId);
        console.log('서버에서 채팅방 나가기 성공');
        
        // 로컬 데이터에서 채팅방 제거
        if (chats[chatId]) {
            delete chats[chatId];
            
            if (currentChatId === chatId) {
                currentChatId = null;
                
                // 헤더 초기화
                const chatHeader = document.getElementById('chatHeader');
                chatHeader.innerHTML = `
                    <div class="chat-info">
                        <div class="chat-avatar">
                            <i class="fas fa-user"></i>
                        </div>
                        <div class="chat-details">
                            <div class="chat-name">채팅방을 선택해주세요</div>
                            <div class="chat-status">채팅을 시작하려면 왼쪽에서 채팅방을 선택하세요</div>
                        </div>
                    </div>
                    <div class="chat-actions">
                        <button class="action-btn disabled">
                            <i class="fas fa-users"></i>
                        </button>
                        <button class="action-btn disabled">
                            <i class="fas fa-cog"></i>
                        </button>
                    </div>
                `;
                
                // 메시지 영역 초기화
                const chatMessages = document.getElementById('chatMessages');
                chatMessages.innerHTML = `
                    <div class="welcome-message">
                        <div class="welcome-icon">
                            <i class="fas fa-comments"></i>
                        </div>
                        <h2>Desktop Messenger에 오신 것을 환영합니다!</h2>
                        <p>친구들과 실시간으로 채팅을 시작해보세요.</p>
                    </div>
                `;
                
                // 입력창 비활성화
                const chatInputContainer = document.getElementById('chatInputContainer');
                chatInputContainer.style.display = 'none';
            }
            
            renderChatList();
            localStorage.removeItem('lastSelectedChatId');
            
            // 성공 알림
            showNotification('채팅방 나가기', '채팅방에서 성공적으로 나갔습니다.', 'success');
        }
    } catch (error) {
        console.error('채팅방 나가기 실패:', error);
        showNotification('오류', '채팅방 나가기에 실패했습니다: ' + error.message, 'error');
    }
}

// WebSocket으로 수신된 메시지 처리
function handleWebSocketMessage(messageData) {
    console.log('==== WebSocket 메시지 수신 시작 ====');
    console.log('원본 messageData:', messageData);
    console.log('messageData 타입:', typeof messageData);
    console.log('messageData 키들:', Object.keys(messageData));
    console.log('현재 chatId:', currentChatId);
    console.log('현재 사용자:', getCurrentUser());
    
    try {
        // chatRoomId 확인 및 변환
        let chatRoomId = messageData.chatRoomId || messageData.roomId || messageData.id;
        if (!chatRoomId) {
            console.error('chatRoomId를 찾을 수 없습니다:', messageData);
            return;
        }
        
        // 문자열로 변환 (프론트엔드 채팅방 ID는 문자열)
        chatRoomId = String(chatRoomId);
        console.log('처리할 chatRoomId:', chatRoomId);
        
        // 현재 사용자 정보
        const currentUser = getCurrentUser();
        if (!currentUser) {
            console.error('현재 사용자 정보를 찾을 수 없습니다');
            return;
        }
        
        const message = {
            id: messageData.id || Date.now(),
            sender: messageData.senderDisplayName || messageData.senderUsername || messageData.sender || 'Unknown',
            content: messageData.content || '',
            timestamp: messageData.createdAt ? new Date(messageData.createdAt) : new Date(),
            createdAt: messageData.createdAt, // 서버의 정확한 생성 시간 보존
            isOwn: (messageData.senderUsername || messageData.sender) === currentUser.username,
            unreadCount: 0 // 임시 메시지는 읽지 않은 사용자 수 0으로 시작
        };
        
        console.log('생성된 message 객체:', message);
        console.log('메시지가 본인 것인지:', message.isOwn);
        console.log('채팅방 존재 여부:', !!chats[chatRoomId]);
        console.log('현재 사용자:', currentUser.username);
        console.log('메시지 발신자:', messageData.senderUsername || messageData.sender);
        
        // 본인 메시지의 경우 임시 메시지를 실제 서버 메시지로 교체
        if (message.isOwn) {
            console.log('본인 메시지 - 임시 메시지를 실제 메시지로 교체 시도:', message.content);
            replaceTemporaryMessage(chatRoomId, message);
            return;
        }
        
        console.log('상대방 메시지 - addMessageToChat 호출:', message.content);
        addMessageToChat(chatRoomId, message);
        
        console.log('==== WebSocket 메시지 처리 완료 ====');
        
    } catch (error) {
        console.error('WebSocket 메시지 처리 중 오류:', error);
        console.error('오류 스택:', error.stack);
    }
}

// 채팅에 메시지 추가하는 공통 함수
function addMessageToChat(chatId, message) {
    console.log('==== addMessageToChat 시작 ====');
    console.log('chatId:', chatId, '타입:', typeof chatId);
    console.log('message:', message);
    console.log('chats 객체:', chats);
    console.log('채팅방 존재 확인:', !!chats[chatId]);
    
    if (!chats[chatId]) {
        console.error('채팅방을 찾을 수 없습니다. chatId:', chatId);
        console.log('사용 가능한 채팅방 ID들:', Object.keys(chats));
        return;
    }
    
    // 중복 메시지 방지 - ID 기반 (유효한 ID가 있는 경우에만)
    if (message.id && message.id !== 'undefined' && message.id !== null) {
    const existingMessage = chats[chatId].messages.find(m => m.id === message.id);
    if (existingMessage) {
            console.log('ID가 같은 기존 메시지 발견:', {
                기존메시지: existingMessage,
                새메시지: message,
                내용같음: existingMessage.content === message.content,
                발신자같음: existingMessage.sender === message.sender,
                시간차이: Math.abs(new Date(existingMessage.timestamp) - new Date(message.timestamp))
            });
            
            // 내용과 발신자가 같고 시간차이가 10초 이내면 진짜 중복으로 판단
            const timeDiff = Math.abs(new Date(existingMessage.timestamp) - new Date(message.timestamp));
            const isRealDuplicate = existingMessage.content === message.content && 
                                  existingMessage.sender === message.sender && 
                                  timeDiff < 10000; // 10초
            
            if (isRealDuplicate) {
                console.log('진짜 중복 메시지로 판단하여 무시합니다. ID:', message.id);
        return;
            } else {
                console.log('ID는 같지만 내용이 다르므로 새 메시지로 처리합니다.');
                // ID는 같지만 내용이 다른 경우 새로운 ID 생성
                message.id = 'dup_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
                console.log('새로운 ID 할당:', message.id);
    }
        }
    } else {
        console.log('메시지 ID가 없거나 유효하지 않음:', message.id);
    
        // ID가 없는 경우 내용과 시간 기반으로 중복 검사 (상대방 메시지용)
        if (!message.isOwn) {
        const recentSimilarMessages = chats[chatId].messages.filter(m => {
            const timeDiff = Math.abs(new Date(message.timestamp) - new Date(m.timestamp));
                return !m.isOwn && 
                   m.content.trim() === message.content.trim() && 
                       m.sender === message.sender &&
                       timeDiff < 3000; // 3초 내 같은 내용 메시지 중복 방지
        });
        
        if (recentSimilarMessages.length > 0) {
                console.log('중복된 상대방 메시지 무시 (ID 없음):', {
                기존메시지: recentSimilarMessages[0],
                새메시지: message,
                시간차이: Math.abs(new Date(message.timestamp) - new Date(recentSimilarMessages[0].timestamp))
                });
                return;
            }
        }
    }
    
    // 본인 메시지 중복 방지 - 개선된 로직 (임시 메시지 제외)
    if (message.isOwn && !message.id.toString().startsWith('temp_')) {
        // 임시 메시지가 아닌 경우에만 중복 검사
        // 최근 5초 내의 정확히 같은 내용과 발신자를 가진 메시지 확인
        const recentDuplicateMessages = chats[chatId].messages.filter(m => {
            const timeDiff = Math.abs(new Date(message.timestamp) - new Date(m.timestamp));
            return m.isOwn && 
                   m.content.trim() === message.content.trim() && 
                   m.sender === message.sender &&
                   !m.id.toString().startsWith('temp_') && // 임시 메시지는 제외
                   timeDiff < 5000; // 5초로 단축
        });
        
        if (recentDuplicateMessages.length > 0) {
            console.log('중복된 본인 메시지 무시 (임시 메시지 제외):', {
                기존메시지: recentDuplicateMessages[0],
                새메시지: message,
                시간차이: Math.abs(new Date(message.timestamp) - new Date(recentDuplicateMessages[0].timestamp))
            });
            return;
        }
    }
    
    console.log('메시지를 채팅방에 추가 중...');
    
    // 메시지 추가
    chats[chatId].messages.push(message);
    
    // 메시지를 시간 순서대로 정렬
    chats[chatId].messages = sortMessagesByTime(chats[chatId].messages);
    console.log('메시지 시간 순 정렬 완료');
    
    chats[chatId].lastMessage = message.content;
    chats[chatId].lastActivity = message.timestamp;
    
    console.log('메시지 추가 완료. 총 메시지 수:', chats[chatId].messages.length);
    console.log('현재 선택된 채팅방:', currentChatId);
    console.log('메시지가 추가된 채팅방:', chatId);
    
    // 현재 채팅방인 경우 실시간 렌더링
    if (currentChatId === chatId) {
        console.log('현재 채팅방이므로 메시지를 화면에 렌더링합니다');
        addNewMessageToView(message);
    } else {
        console.log('다른 채팅방의 메시지이므로 읽지 않은 메시지 수를 증가시킵니다');
        // 다른 채팅방인 경우 읽지 않은 메시지 수 증가
        if (!message.isOwn) {
            chats[chatId].unreadCount = (chats[chatId].unreadCount || 0) + 1;
            console.log('읽지 않은 메시지 수:', chats[chatId].unreadCount);
        }
    }
    
    // 채팅 목록 업데이트
    renderChatList();
    console.log('채팅 목록 업데이트 완료');
    
    // 알림 표시 (자신이 보낸 메시지가 아닌 경우)
    if (!message.isOwn && window.electronAPI) {
        console.log('알림 표시 중...');
        window.electronAPI.showNotification(
            `${chats[chatId].name} - ${message.sender}`,
            message.content
        );
    }
    
    console.log('==== addMessageToChat 완료 ====');
}

// 임시 메시지를 실제 서버 메시지로 교체
function replaceTemporaryMessage(chatId, realMessage) {
    console.log('==== replaceTemporaryMessage 시작 ====');
    console.log('chatId:', chatId);
    console.log('realMessage:', realMessage);
    
    if (!chats[chatId]) {
        console.error('채팅방을 찾을 수 없습니다:', chatId);
        return;
    }
    
    // 최근 30초 내의 같은 내용을 가진 임시 메시지 찾기
    const now = new Date();
    const thirtySecondsAgo = new Date(now.getTime() - 30000);
    
    const temporaryMessageIndex = chats[chatId].messages.findIndex(m => {
        const isTemporary = m.id && m.id.toString().startsWith('temp_');
        const sameContent = m.content.trim() === realMessage.content.trim();
        const recentTime = new Date(m.timestamp) > thirtySecondsAgo;
        const isOwn = m.isOwn === true;
        
        return isTemporary && sameContent && recentTime && isOwn;
    });
    
    if (temporaryMessageIndex !== -1) {
        console.log('임시 메시지를 실제 메시지로 교체:', {
            기존임시메시지: chats[chatId].messages[temporaryMessageIndex],
            새실제메시지: realMessage
        });
        
        // 임시 메시지를 실제 메시지로 교체
        chats[chatId].messages[temporaryMessageIndex] = realMessage;
        
        // 메시지를 시간 순서대로 정렬 (실제 서버 시간으로 정렬)
        chats[chatId].messages = sortMessagesByTime(chats[chatId].messages);
        console.log('임시 메시지 교체 후 시간 순 정렬 완료');
        
        // 현재 채팅방인 경우 UI 업데이트
        if (currentChatId === chatId) {
            renderMessages(chats[chatId].messages, true);
        }
    } else {
        console.log('교체할 임시 메시지를 찾지 못했습니다. 새 메시지로 추가합니다.');
        // 임시 메시지를 찾지 못한 경우 새로운 메시지로 추가
        addMessageToChat(chatId, realMessage);
    }
    
    console.log('==== replaceTemporaryMessage 완료 ====');
}

// 메시지를 시간 순서대로 정렬
function sortMessagesByTime(messages) {
    return messages.sort((a, b) => {
        // created_at이 있으면 우선 사용, 없으면 timestamp 사용
        const timeA = a.createdAt ? new Date(a.createdAt) : new Date(a.timestamp);
        const timeB = b.createdAt ? new Date(b.createdAt) : new Date(b.timestamp);
        
        return timeA - timeB; // 오래된 것부터 최신 순으로 정렬
    });
}

// 현재 사용자 정보 가져오기
function getCurrentUser() {
    const userStr = localStorage.getItem('currentUser');
    return userStr ? JSON.parse(userStr) : null;
}

// 새 채팅방 알림 처리
function handleNewChatRoom(chatRoomData) {
    console.log('새 채팅방 추가:', chatRoomData);
    
    // 이미 존재하는 채팅방인지 확인
    if (chats[chatRoomData.id]) {
        console.log('이미 존재하는 채팅방입니다:', chatRoomData.id);
        return;
    }
    
    // 새 채팅방을 로컬 채팅 목록에 추가
    const participants = (chatRoomData.members || []).map(member => ({
        id: member.id,
        name: member.displayName || member.username,
        email: member.email,
        role: 'member',
        status: member.status ? member.status.toLowerCase() : 'offline'
    }));
    
    chats[chatRoomData.id] = {
        id: chatRoomData.id,
        name: chatRoomData.roomName,
        roomType: chatRoomData.roomType,
        participants: participants,
        messages: [],
        lastMessage: chatRoomData.lastMessage?.content || '',
        lastActivity: chatRoomData.lastMessage?.createdAt ? new Date(chatRoomData.lastMessage.createdAt) : new Date(chatRoomData.createdAt),
        unreadCount: chatRoomData.unreadMessageCount || 0
    };
    
    // 채팅방 목록 다시 렌더링
    renderChatList();
    
    // 새 채팅방 구독
    if (window.webSocketClient && window.webSocketClient.isWebSocketConnected()) {
        window.webSocketClient.subscribeToChatRoom(chatRoomData.id);
    }
    
    // 알림 표시
    if (window.showNotification) {
        window.showNotification('새 채팅방', `${chatRoomData.roomName}에 초대되었습니다.`, 'info');
    }
    
    console.log('새 채팅방 추가 완료:', chatRoomData.id);
}

// 전역으로 노출
window.handleWebSocketMessage = handleWebSocketMessage;
window.handleNewChatRoom = handleNewChatRoom;

// 모든 채팅방 자동 구독
// 스크롤 이벤트 리스너 설정
function setupScrollListener(chatMessages) {
    // 기존 리스너 제거
    chatMessages.removeEventListener('scroll', handleScroll);
    
    // 새 리스너 추가
    chatMessages.addEventListener('scroll', handleScroll);
}

// 스크롤 이벤트 핸들러
function handleScroll(event) {
    const chatMessages = event.target;
    const scrollTop = chatMessages.scrollTop;
    
    console.log('스크롤 이벤트:', {
        scrollTop: scrollTop,
        currentChatId: currentChatId,
        pagination: messagePagination[currentChatId]
    });
    
    // 스크롤이 맨 위에 가까우면 (50px 이내) 이전 메시지 로드
    if (scrollTop < 50 && currentChatId && messagePagination[currentChatId]) {
        const pagination = messagePagination[currentChatId];
        
        // 이미 로딩 중이거나 더 이상 메시지가 없으면 중단
        if (pagination.loading || !pagination.hasMore) {
            console.log('스크롤 로딩 중단:', {
                loading: pagination.loading,
                hasMore: pagination.hasMore
            });
            return;
        }
        
        console.log('스크롤로 인한 추가 메시지 로드 시작');
        loadChatMessages(currentChatId, false);
    }
    
    // 스크롤 시 화면에 보이는 메시지 읽음 처리
    clearTimeout(window.scrollReadTimeout);
    window.scrollReadTimeout = setTimeout(() => {
        markVisibleMessagesAsRead();
    }, 1000); // 1초 후 읽음 처리
}

// 로딩 인디케이터 표시
function showLoadingIndicator() {
    const chatMessages = document.getElementById('chatMessages');
    let loadingIndicator = chatMessages.querySelector('.loading-indicator');
    
    if (!loadingIndicator) {
        loadingIndicator = document.createElement('div');
        loadingIndicator.className = 'loading-indicator';
        loadingIndicator.innerHTML = `
            <div class="loading-spinner">
                <i class="fas fa-spinner fa-spin"></i>
                <span>이전 메시지를 불러오는 중...</span>
            </div>
        `;
        chatMessages.insertBefore(loadingIndicator, chatMessages.firstChild);
    }
}

// 로딩 인디케이터 숨기기
function hideLoadingIndicator() {
    const chatMessages = document.getElementById('chatMessages');
    const loadingIndicator = chatMessages.querySelector('.loading-indicator');
    if (loadingIndicator) {
        loadingIndicator.remove();
    }
}

// 샘플 메시지 생성 (서버 연결 실패 시 사용)
function createSampleMessages(chatId) {
    const currentUser = getCurrentUser();
    const userName = currentUser?.displayName || currentUser?.username || '사용자';
    
    // 페이지네이션 테스트를 위해 더 많은 샘플 메시지 생성
    const sampleMessages = [];
    const chatNames = ['김철수', '이영희', '박민수', '정민호', '송지은'];
    
    // 최근 20개 메시지 생성
    for (let i = 0; i < 20; i++) {
        const isOwn = i % 3 === 0; // 3개 중 1개는 본인 메시지
        const sender = isOwn ? userName : chatNames[i % chatNames.length];
        const contents = [
            '안녕하세요!',
            '오늘 회의는 몇 시인가요?',
            '자료 확인했습니다.',
            '수고하셨습니다!',
            '내일 뵙겠습니다.',
            '좋은 아이디어네요!',
            '진행 상황 어떤가요?',
            '확인하겠습니다.',
            '감사합니다!',
            '질문이 있습니다.',
            '다음 단계는 무엇인가요?',
            '잘 부탁드립니다.',
            '완료했습니다.',
            '검토 부탁드립니다.',
            '의견 공유해주세요.'
        ];
        
        sampleMessages.push({
            id: `sample_${chatId}_${i + 1}`,
            sender: sender,
            content: contents[i % contents.length],
            timestamp: new Date(Date.now() - (20 - i) * 300000), // 5분 간격
            isOwn: isOwn
        });
    }
    
    // 환영 메시지 추가
    sampleMessages.unshift({
        id: `sample_${chatId}_welcome`,
        sender: '시스템',
        content: '채팅방에 오신 것을 환영합니다! (샘플 데이터)',
        timestamp: new Date(Date.now() - 7200000), // 2시간 전
        isOwn: false
    });
    
    return sampleMessages;
}

function subscribeToAllChatRooms() {
    if (!window.webSocketClient || !window.webSocketClient.isWebSocketConnected()) {
        console.warn('WebSocket이 연결되지 않아 채팅방 구독을 진행할 수 없습니다.');
        return;
    }
    
    console.log('=== 모든 채팅방 자동 구독 시작 ===');
    const chatIds = Object.keys(chats);
    console.log('구독할 채팅방 ID들:', chatIds);
    
    chatIds.forEach(chatId => {
        console.log(`채팅방 ${chatId} 구독 중...`);
        window.webSocketClient.subscribeToChatRoom(chatId);
    });
    
    console.log(`총 ${chatIds.length}개 채팅방 구독 완료`);
}

// WebSocket 연결 상태 주기적 확인 및 재연결
function startWebSocketHealthCheck() {
    // 30초마다 WebSocket 연결 상태 확인
    setInterval(() => {
        if (!window.webSocketClient || !window.webSocketClient.isWebSocketConnected()) {
            console.warn('WebSocket 연결이 끊어짐. 재연결 시도...');
            
            // 재연결 시도
            initializeWebSocket().then(() => {
                console.log('WebSocket 재연결 성공');
                // 재연결 후 모든 채팅방 다시 구독
                setTimeout(() => {
                    subscribeToAllChatRooms();
                }, 1000);
            }).catch(error => {
                console.error('WebSocket 재연결 실패:', error);
            });
        } else {
            console.log('WebSocket 연결 상태 양호');
        }
    }, 30000); // 30초마다 확인
}

// 메시지 읽음 처리
async function markMessageAsRead(messageId) {
    try {
        if (window.apiClient) {
            await window.apiClient.markMessageAsRead(messageId);
            console.log('메시지 읽음 처리 완료:', messageId);
        }
    } catch (error) {
        console.error('메시지 읽음 처리 실패:', error);
    }
}

// 채팅방의 모든 읽지 않은 메시지를 읽음 처리
async function markAllMessagesAsRead(chatId) {
    try {
        if (!chats[chatId] || !chats[chatId].messages) return;
        
        const allMessages = chats[chatId].messages.filter(m => 
            m.id && !m.id.toString().startsWith('temp_')
        );
        
        if (allMessages.length > 0) {
            // 가장 최근 메시지를 읽음 처리 (Last Read Message 방식)
            const latestMessage = allMessages[allMessages.length - 1];
            
            // API 호출로 읽음 처리
            if (window.apiClient) {
                await window.apiClient.markMessagesAsReadUpTo(chatId, latestMessage.id);
                console.log('읽음 처리 완료:', chatId, latestMessage.id);
            }
            
            // 읽지 않은 메시지 수 초기화
            chats[chatId].unreadCount = 0;
            renderChatList();
            
            // 읽음 수 업데이트
            refreshUnreadCounts();
        }
    } catch (error) {
        console.error('메시지 읽음 처리 실패:', error);
    }
}

// 화면에 보이는 메시지들을 읽음 처리
async function markVisibleMessagesAsRead() {
    if (!currentChatId || !chats[currentChatId]) return;
    
    try {
    const chatMessages = document.getElementById('chatMessages');
        if (!chatMessages) return;
        
        // 화면에 보이는 메시지 요소들 찾기
    const messageElements = chatMessages.querySelectorAll('.message:not(.own)');
        const visibleMessages = [];
    
    messageElements.forEach(element => {
        const rect = element.getBoundingClientRect();
        const containerRect = chatMessages.getBoundingClientRect();
        
        // 메시지가 화면에 보이는지 확인
        if (rect.top >= containerRect.top && rect.bottom <= containerRect.bottom) {
                const messageId = element.dataset.messageId;
                if (messageId && !messageId.startsWith('temp_')) {
                    visibleMessages.push(messageId);
                }
        }
    });
    
        if (visibleMessages.length > 0) {
            // 가장 최근 보이는 메시지를 읽음 처리
            const latestVisibleMessageId = visibleMessages[visibleMessages.length - 1];
            
            if (window.apiClient) {
                await window.apiClient.markMessagesAsReadUpTo(currentChatId, latestVisibleMessageId);
                console.log('화면에 보이는 메시지 읽음 처리 완료:', latestVisibleMessageId);
        
                // 읽음 수 업데이트
                refreshUnreadCounts();
            }
        }
    } catch (error) {
        console.error('화면에 보이는 메시지 읽음 처리 실패:', error);
    }
}

// 읽지 않은 메시지 수 새로고침
async function refreshUnreadCounts() {
    if (!currentChatId || !window.apiClient) return;
    
    try {
        // 현재 채팅방의 모든 메시지에 대해 읽지 않은 수 업데이트
        const messages = chats[currentChatId].messages.filter(m => 
            m.isOwn && m.id && !m.id.toString().startsWith('temp_')
        );
        
        for (const message of messages) {
            try {
                const unreadCount = await window.apiClient.getUnreadCount(message.id);
                message.unreadCount = unreadCount;
                
                // 화면에 표시된 메시지 요소 업데이트
                const messageElement = document.querySelector(`[data-message-id="${message.id}"]`);
                if (messageElement) {
                    const unreadBadge = messageElement.querySelector('.unread-count');
                    if (unreadBadge) {
                        if (unreadCount > 0) {
                            unreadBadge.textContent = unreadCount;
                            unreadBadge.style.display = 'inline-block';
                        } else {
                            unreadBadge.style.display = 'none';
                        }
                    }
                }
            } catch (error) {
                console.error('개별 메시지 읽지 않은 수 조회 실패:', message.id, error);
            }
        }
    } catch (error) {
        console.error('읽지 않은 메시지 수 새로고침 실패:', error);
    }
} 
// WebSocket 클라이언트 관리 모듈
class WebSocketClient {
    constructor() {
        this.stompClient = null;
        this.isConnected = false;
        this.subscriptions = new Map();
        this.reconnectInterval = null;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectDelay = 3000; // 3초
    }

    // WebSocket 연결
    connect() {
        return new Promise((resolve, reject) => {
            try {
                const token = localStorage.getItem('authToken');
                if (!token) {
                    reject(new Error('인증 토큰이 없습니다.'));
                    return;
                }

                console.log('WebSocket 연결 시도 중...');
                
                // SockJS 및 STOMP 클라이언트 생성  
                const socket = new SockJS('http://localhost:8080/ws-chat');
                this.stompClient = Stomp.over(socket);
                
                // 디버그 활성화 (연결 문제 해결을 위해)
                this.stompClient.debug = (str) => {
                    console.log('STOMP Debug: ' + str);
                };

                // 연결 설정 - Authorization 헤더에 JWT 토큰 포함
                const headers = {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                };

                this.stompClient.connect(headers, 
                    (frame) => {
                        console.log('WebSocket 연결 성공:', frame);
                        this.isConnected = true;
                        this.reconnectAttempts = 0;
                        
                        // 연결 완료 후 약간의 지연을 두고 기본 구독 설정
                        setTimeout(() => {
                            this.setupDefaultSubscriptions();
                            
                            // 사용자 상태를 온라인으로 업데이트
                            this.updateUserStatus('ONLINE');
                        }, 100); // 100ms 지연
                        
                        resolve();
                    },
                    (error) => {
                        console.error('WebSocket 연결 실패:', error);
                        this.isConnected = false;
                        this.handleConnectionError();
                        reject(error);
                    }
                );

            } catch (error) {
                console.error('WebSocket 연결 중 오류:', error);
                reject(error);
            }
        });
    }

    // 기본 구독 설정
    setupDefaultSubscriptions() {
        console.log('기본 구독 설정 시작');
        const currentUser = this.getCurrentUser();
        if (!currentUser) {
            console.log('현재 사용자 정보가 없습니다.');
            return;
        }

        if (!this.isConnected || !this.stompClient) {
            console.log('WebSocket이 연결되지 않아 기본 구독을 건너뜁니다.');
            return;
        }

        try {
            // 개인 에러 메시지 구독
            this.subscribe(`/user/queue/errors`, (message) => {
                const errorData = JSON.parse(message.body);
                console.error('서버 오류:', errorData.error);
                this.showNotification('오류', errorData.error, 'error');
            });

            // 사용자 상태 업데이트 구독
            this.subscribe('/topic/user-status', (message) => {
                const statusData = JSON.parse(message.body);
                this.handleUserStatusUpdate(statusData);
            });
            
            // 새 채팅방 알림 구독
            this.subscribe('/user/queue/new-chatroom', (message) => {
                const chatRoomData = JSON.parse(message.body);
                this.handleNewChatRoomNotification(chatRoomData);
            });
            
            console.log('기본 구독 설정 완료');
        } catch (error) {
            console.error('기본 구독 설정 중 오류:', error);
        }
    }

    // 채팅방 구독
    subscribeToChatRoom(roomId) {
        console.log('==== subscribeToChatRoom 시작 ====');
        console.log('구독할 roomId:', roomId);
        console.log('WebSocket 연결 상태:', this.isConnected);
        console.log('STOMP 클라이언트 존재:', !!this.stompClient);
        
        if (!this.isConnected || !this.stompClient) {
            console.warn('WebSocket이 연결되지 않았습니다.');
            return;
        }

        const topicPath = `/topic/chatroom/${roomId}`;
        console.log(`채팅방 구독 경로: ${topicPath}`);
         
        // 기존 구독이 있다면 해제
        if (this.subscriptions.has(roomId)) {
            console.log('기존 구독 해제 중:', roomId);
            this.subscriptions.get(roomId).unsubscribe();
            this.subscriptions.delete(roomId);
        }

        // 메시지 구독
        const messageSubscription = this.stompClient.subscribe(topicPath, (message) => {
            console.log('==== STOMP 메시지 수신 ====');
            console.log('수신 경로:', topicPath);
            console.log('원본 message 객체:', message);
            console.log('message.body:', message.body);
            
            try {
                const messageData = JSON.parse(message.body);
                console.log('파싱된 messageData:', messageData);
                this.handleIncomingMessage(messageData);
            } catch (error) {
                console.error('메시지 파싱 오류:', error);
                console.error('원본 body:', message.body);
            }
        });

        this.subscriptions.set(roomId, messageSubscription);
        console.log('채팅방 구독 완료:', roomId);
        console.log('현재 구독 목록:', Array.from(this.subscriptions.keys()));
        console.log('==== subscribeToChatRoom 완료 ====');
    }



    // 메시지 전송
    sendMessage(roomId, content, messageType = 'TEXT') {
        if (!this.isConnected || !this.stompClient) {
            throw new Error('WebSocket이 연결되지 않았습니다.');
        }

        const messageData = {
            chatRoomId: parseInt(roomId),
            content: content,
            messageType: messageType
        };

        console.log('메시지 전송:', messageData);
        
        this.stompClient.send(`/app/chat/${roomId}/send`, {}, JSON.stringify(messageData));
    }

    // 타이핑 상태 전송
    sendTypingStatus(roomId, isTyping) {
        if (!this.isConnected || !this.stompClient) return;

        const typingData = {
            isTyping: isTyping
        };

        this.stompClient.send(`/app/chat/${roomId}/typing`, {}, JSON.stringify(typingData));
    }

    // 사용자 상태 업데이트
    updateUserStatus(status) {
        if (!this.isConnected || !this.stompClient) return;

        const statusData = {
            status: status
        };

        this.stompClient.send('/app/status', {}, JSON.stringify(statusData));
    }

    // 일반 구독 (내부 사용)
    subscribe(destination, callback) {
        if (!this.isConnected || !this.stompClient) {
            console.warn(`구독 실패: WebSocket이 연결되지 않음 (${destination})`);
            return null;
        }
        
        try {
            console.log(`구독 시도: ${destination}`);
            const subscription = this.stompClient.subscribe(destination, callback);
            console.log(`구독 성공: ${destination}`);
            return subscription;
        } catch (error) {
            console.error(`구독 실패: ${destination}`, error);
            return null;
        }
    }

    // 연결 해제
    disconnect() {
        if (this.isConnected && this.stompClient) {
            console.log('WebSocket 연결 해제 중...');
            this.stompClient.disconnect();
            this.isConnected = false;
            this.stompClient = null;
        }
    }

    // 연결 오류 처리
    handleConnectionError() {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            console.log(`WebSocket 재연결 시도 ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);
            
            this.reconnectInterval = setTimeout(() => {
                this.connect().catch(error => {
                    console.error('재연결 실패:', error);
                });
            }, this.reconnectDelay * this.reconnectAttempts);
        } else {
            console.error('WebSocket 재연결 최대 시도 횟수 초과');
            this.showNotification('연결 오류', '서버와의 연결이 끊어졌습니다. 페이지를 새로고침해주세요.', 'error');
        }
    }

    // 수신된 메시지 처리
    handleIncomingMessage(messageData) {
        console.log('수신된 메시지:', messageData);
        
        // chat.js의 메시지 처리 함수 호출
        if (window.handleWebSocketMessage) {
            window.handleWebSocketMessage(messageData);
        }
    }

    // 타이핑 상태 처리
    handleTypingStatus(typingData) {
        console.log('타이핑 상태:', typingData);
        
        // UI 업데이트 (chat.js에서 처리)
        if (window.handleTypingStatus) {
            window.handleTypingStatus(typingData);
        }
    }

    // 사용자 상태 업데이트 처리
    handleUserStatusUpdate(statusData) {
        console.log('사용자 상태 업데이트:', statusData);
        
        // UI 업데이트 (채팅 참여자 목록 등)
        if (window.handleUserStatusUpdate) {
            window.handleUserStatusUpdate(statusData);
        }
    }
    
    // 새 채팅방 알림 처리
    handleNewChatRoomNotification(chatRoomData) {
        console.log('새 채팅방 알림 수신:', chatRoomData);
        
        // chat.js의 새 채팅방 처리 함수 호출
        if (window.handleNewChatRoom) {
            window.handleNewChatRoom(chatRoomData);
        }
    }

    // 현재 사용자 정보 가져오기
    getCurrentUser() {
        const userStr = localStorage.getItem('currentUser');
        return userStr ? JSON.parse(userStr) : null;
    }

    // 알림 표시
    showNotification(title, message, type = 'info') {
        if (window.showNotification) {
            window.showNotification(title, message, type);
        }
    }

    // 연결 상태 확인
    isWebSocketConnected() {
        return this.isConnected && this.stompClient && this.stompClient.connected;
    }
}

// 전역 WebSocket 클라이언트 인스턴스
window.webSocketClient = new WebSocketClient(); 
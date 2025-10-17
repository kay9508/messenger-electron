// API 서버와 통신하기 위한 클라이언트 모듈
class ApiClient {
    constructor() {
        this.baseURL = 'http://localhost:8080/api';
        this.token = localStorage.getItem('authToken');
        console.log('ApiClient 초기화됨. 토큰:', this.token ? '존재함' : '없음');
    }
    
    // 토큰 새로고침
    refreshToken() {
        this.token = localStorage.getItem('authToken');
        console.log('토큰 새로고침됨:', this.token ? '존재함' : '없음');
    }

    // 공통 요청 헤더 설정
    getHeaders() {
        const headers = {
            'Content-Type': 'application/json',
        };
        
        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }
        
        return headers;
    }

    // 공통 요청 메서드
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const config = {
            headers: this.getHeaders(),
            ...options
        };

        console.log(`API 요청 시작: ${options.method || 'GET'} ${url}`);
        console.log('현재 토큰:', this.token);
        console.log('요청 설정:', config);

        try {
            const response = await fetch(url, config);
            console.log(`API 응답 상태: ${response.status} ${response.statusText}`);
            
            if (!response.ok) {
                const errorText = await response.text();
                console.error(`API 에러 응답: ${errorText}`);
                throw new Error(errorText || `HTTP error! status: ${response.status}`);
            }
            
            const contentType = response.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
                const jsonResponse = await response.json();
                console.log('API JSON 응답:', jsonResponse);
                return jsonResponse;
            } else {
                const textResponse = await response.text();
                console.log('API 텍스트 응답:', textResponse);
                return textResponse;
            }
        } catch (error) {
            console.error('API 요청 실패:', error);
            throw error;
        }
    }

    // 인증 관련 API
    async register(userData) {
        console.log('회원가입 시도:', userData);
        try {
            const response = await this.request('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
            console.log('회원가입 API 응답 성공:', response);
            return response;
        } catch (error) {
            console.error('회원가입 API 응답 실패:', error);
            throw error;
        }
    }

    async login(credentials) {
        const response = await this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify(credentials)
        });
        
        if (response.token) {
            this.token = response.token;
            localStorage.setItem('authToken', this.token);
            localStorage.setItem('currentUser', JSON.stringify(response.user));
        }
        
        return response;
    }

    async logout() {
        try {
            await this.request('/auth/logout', {
                method: 'POST'
            });
        } finally {
            this.token = null;
            localStorage.removeItem('authToken');
            localStorage.removeItem('currentUser');
        }
    }

    // 사용자 관련 API
    async updateUser(userId, userData) {
        return await this.request(`/users/${userId}`, {
            method: 'PUT',
            body: JSON.stringify(userData)
        });
    }

    async searchUsers(keyword) {
        return await this.request(`/users/search?keyword=${encodeURIComponent(keyword)}`);
    }

    async getOnlineUsers() {
        return await this.request('/users/online');
    }

    // 채팅방 관련 API
    async getChatRooms() {
        return await this.request('/chatrooms');
    }

    async createChatRoom(roomData) {
        return await this.request('/chatrooms', {
            method: 'POST',
            body: JSON.stringify(roomData)
        });
    }

    async leaveChatRoom(roomId) {
        return await this.request(`/chatrooms/${roomId}/leave`, {
            method: 'DELETE'
        });
    }

    async getChatRoomMessages(roomId, page = 0, size = 20) {
        console.log(`=== 채팅방 ${roomId} 메시지 로드 시작 ===`);
        
        // 여러 가능한 엔드포인트 시도
        const possibleEndpoints = [
            `/messages/chatroom/${roomId}?page=${page}&size=${size}`,  // 서버의 실제 엔드포인트
            `/messages?chatRoomId=${roomId}&page=${page}&size=${size}`,
            `/chat/${roomId}/messages?page=${page}&size=${size}`,
            `/chatrooms/${roomId}/messages?page=${page}&size=${size}`
        ];
        
        let lastError = null;
        
        for (let i = 0; i < possibleEndpoints.length; i++) {
            const endpoint = possibleEndpoints[i];
            try {
                console.log(`[${i+1}/${possibleEndpoints.length}] 메시지 API 시도: ${endpoint}`);
                const result = await this.request(endpoint);
                console.log(`✅ 메시지 API 성공: ${endpoint}`, result);
                return result;
            } catch (error) {
                console.log(`❌ API 엔드포인트 ${endpoint} 실패:`, error.message);
                lastError = error;
                
                // 마지막 엔드포인트가 아니면 다음 시도
                if (i < possibleEndpoints.length - 1) {
                    console.log(`다음 엔드포인트 시도 중...`);
                    continue;
                }
            }
        }
        
        // 모든 엔드포인트 실패
        console.log(`❌ 모든 메시지 API 엔드포인트 실패. 마지막 오류:`, lastError);
        throw lastError;
    }

    async sendMessage(messageData) {
        return await this.request('/messages', {
            method: 'POST',
            body: JSON.stringify(messageData)
        });
    }

    // 메시지 읽음 처리
    async markMessageAsRead(messageId) {
        return await this.request(`/messages/${messageId}/read`, {
            method: 'PUT'
        });
    }

    // 특정 메시지까지 읽음 처리 (Last Read Message 방식)
    async markMessagesAsReadUpTo(chatRoomId, messageId) {
        return await this.request(`/messages/chatroom/${chatRoomId}/read-up-to/${messageId}`, {
            method: 'PUT'
        });
    }

    // 메시지의 읽지 않은 사용자 수 조회
    async getUnreadCount(messageId) {
        return await this.request(`/messages/${messageId}/unread-count`);
    }

    // 파일 업로드 API
    async uploadFile(file) {
        const formData = new FormData();
        formData.append('file', file);

        return await this.request('/files/upload', {
            method: 'POST',
            body: formData,
            headers: {
                'Authorization': `Bearer ${this.token}`
                // Content-Type은 FormData 사용 시 자동 설정됨
            }
        });
    }

    // 토큰 유효성 검사
    isAuthenticated() {
        return !!this.token;
    }

    // 현재 사용자 정보 가져오기
    getCurrentUser() {
        const userStr = localStorage.getItem('currentUser');
        return userStr ? JSON.parse(userStr) : null;
    }
}

// 전역 API 클라이언트 인스턴스
window.apiClient = new ApiClient();

// 인증 상태 확인 함수
function checkAuthStatus() {
    const token = localStorage.getItem('authToken');
    const currentUser = localStorage.getItem('currentUser');
    
    if (token && currentUser) {
        window.currentUser = JSON.parse(currentUser);
        return true;
    }
    
    return false;
}

// 로그인 페이지로 리다이렉트
function redirectToLogin() {
    // 현재 페이지가 pages 폴더 안에 있는지 확인
    if (window.location.pathname.includes('/pages/')) {
        window.location.href = 'login.html';
    } else {
    window.location.href = 'pages/login.html';
    }
}

// 채팅 페이지로 리다이렉트
function redirectToChat() {
    window.location.href = 'pages/chat.html';
}

// API 에러 처리
function handleApiError(error) {
    console.error('API 에러:', error);
    
    if (error.message.includes('401') || error.message.includes('Unauthorized')) {
        // 인증 토큰이 만료되었거나 유효하지 않음
        localStorage.removeItem('authToken');
        localStorage.removeItem('currentUser');
        redirectToLogin();
    } else {
        // 기타 에러는 사용자에게 알림
        showNotification('오류', error.message, 'error');
    }
}

// 알림 표시 함수
function showNotification(title, message, type = 'info') {
    if (window.electronAPI && window.electronAPI.showNotification) {
        window.electronAPI.showNotification(title, message);
    } else {
        // Electron API가 없는 경우 브라우저 알림 사용
        if (Notification.permission === 'granted') {
            new Notification(title, { body: message });
        } else {
            alert(`${title}: ${message}`);
        }
    }
} 
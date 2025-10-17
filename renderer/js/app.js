// 전역 변수들
const currentUser = localStorage.getItem('currentUser') || '사용자';

// currentUser를 전역적으로 사용할 수 있도록 설정
window.currentUser = currentUser;

// 애플리케이션 초기화
document.addEventListener('DOMContentLoaded', function() {
    // 로그인 체크
    if (!localStorage.getItem('currentUser')) {
        window.location.href = 'login.html';
        return;
    }
    
    initializeApp();
    // updateUserProfile은 chat.html에서 처리됨
});

// 메인 앱 초기화 함수
function initializeApp() {
    console.log('Desktop Messenger 앱 초기화 중...');
    
    // 채팅 기능 초기화
    initializeChats();
    
    // 파일 처리 초기화
    initializeFileHandling();
    
    // 이벤트 리스너 설정
    setupEventListeners();
    
    // 키보드 단축키 설정
    setupKeyboardShortcuts();
    
    console.log('앱 초기화 완료!');
}

// 이벤트 리스너 설정
function setupEventListeners() {
    // 검색 입력
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            searchChats(e.target.value);
        });
    }
    
    // 새 채팅 버튼
    const newChatBtn = document.getElementById('newChatBtn');
    if (newChatBtn) {
        newChatBtn.addEventListener('click', showNewChatModal);
    }
    
    // 메시지 입력 관련
    const messageInput = document.getElementById('messageInput');
    if (messageInput) {
        messageInput.addEventListener('keydown', handleMessageInputKeydown);
        messageInput.addEventListener('input', (e) => {
            autoResizeTextarea(e.target);
            updateSendButton();
        });
        messageInput.addEventListener('paste', handlePaste);
    }
    
    // 전송 버튼
    const sendBtn = document.getElementById('sendBtn');
    if (sendBtn) {
        sendBtn.addEventListener('click', handleSendMessage);
    }
    
    // 이모지 버튼
    const emojiBtn = document.getElementById('emojiBtn');
    if (emojiBtn) {
        emojiBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleEmojiPicker();
        });
    }
    
    // 설정 버튼
    const settingsBtn = document.getElementById('settingsBtn');
    if (settingsBtn) {
        settingsBtn.addEventListener('click', showSettingsModal);
    }
    
    // 로그아웃 버튼
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
    
    // 전역 클릭 이벤트 (컨텍스트 메뉴 닫기)
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.context-menu')) {
            hideContextMenu();
        }
    });
    
    // 윈도우 크기 변경 시 이모지 피커 위치 조정
    window.addEventListener('resize', () => {
        if (currentEmojiPicker) {
            hideEmojiPicker();
        }
    });
}

// 메시지 입력 키보드 처리
function handleMessageInputKeydown(e) {
    if (e.key === 'Enter') {
        if (e.shiftKey) {
            // Shift+Enter: 줄바꿈
            return;
        } else {
            // Enter: 메시지 전송
            e.preventDefault();
            handleSendMessage();
        }
    }
}

// 메시지 전송 처리
function handleSendMessage() {
    if (attachedFiles.length > 0) {
        sendMessageWithFiles();
    } else {
        sendMessage();
    }
}

// 전송 버튼 상태 업데이트
function updateSendButton() {
    const messageInput = document.getElementById('messageInput');
    const sendBtn = document.getElementById('sendBtn');
    
    if (!messageInput || !sendBtn) return;
    
    const hasText = messageInput.value.trim().length > 0;
    const hasFiles = attachedFiles.length > 0;
    
    sendBtn.disabled = !hasText && !hasFiles;
}

// 붙여넣기 처리
function handlePaste(e) {
    const items = e.clipboardData.items;
    
    for (let item of items) {
        if (item.type.indexOf('image') !== -1) {
            const file = item.getAsFile();
            if (file) {
                attachFile(file);
            }
        }
    }
}

// 로그아웃 처리
function handleLogout() {
    showConfirm(
        '로그아웃',
        '정말 로그아웃 하시겠습니까?',
        async () => {
            try {
                console.log('로그아웃 시작');
                
                // WebSocket 연결 해제
                if (window.webSocketClient) {
                    console.log('WebSocket 연결 해제 중...');
                    window.webSocketClient.disconnect();
                }
                
                // 서버에 로그아웃 요청
                if (window.apiClient) {
                    try {
                        await window.apiClient.logout();
                        console.log('서버 로그아웃 완료');
                    } catch (error) {
                        console.warn('서버 로그아웃 실패:', error);
                    }
                }
                
            // 로컬 스토리지 정리
            localStorage.clear();
                console.log('로컬 데이터 정리 완료');
            
            // 로그인 페이지로 이동
                console.log('로그인 페이지로 이동 중...');
                window.location.href = 'pages/login.html';
                
            } catch (error) {
                console.error('로그아웃 중 오류:', error);
                // 오류 발생 시에도 강제로 로그인 페이지로 이동
                localStorage.clear();
                window.location.href = 'pages/login.html';
            }
        }
    );
}

// 텍스트 이스케이프
function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    
    return text.replace(/[&<>"']/g, function(m) { return map[m]; });
}

// URL 감지 및 링크 변환
function linkifyText(text) {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    return text.replace(urlRegex, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
}

// 알림 권한 요청
function requestNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission().then(permission => {
            console.log('알림 권한:', permission);
        });
    }
}

// 브라우저 알림 표시
function showBrowserNotification(title, body, icon = null) {
    if ('Notification' in window && Notification.permission === 'granted') {
        const notification = new Notification(title, {
            body: body,
            icon: icon || 'assets/icon.png',
            badge: 'assets/icon.png'
        });
        
        notification.onclick = () => {
            window.focus();
            notification.close();
        };
        
        // 5초 후 자동 닫기
        setTimeout(() => {
            notification.close();
        }, 5000);
    }
}

// 디버그 함수들
function debugChats() {
    console.log('현재 채팅 목록:', chats);
    console.log('선택된 채팅:', currentChatId);
}

function debugApp() {
    console.log('앱 상태:');
    console.log('- 현재 사용자:', currentUser);
    console.log('- 채팅 개수:', Object.keys(chats).length);
    console.log('- 선택된 채팅:', currentChatId);
    console.log('- 첨부된 파일:', attachedFiles.length);
    console.log('- 최근 이모지:', recentEmojis.length);
}

// 개발 모드 전용 기능들
if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
    // 개발 모드에서만 사용할 수 있는 전역 함수들
    window.debugChats = debugChats;
    window.debugApp = debugApp;
    window.chats = chats;
    
    console.log('개발 모드: 디버그 함수들이 활성화되었습니다.');
    console.log('사용 가능한 함수: debugChats(), debugApp()');
}

// 에러 처리
window.addEventListener('error', (e) => {
    console.error('JavaScript 에러:', e.error);
    
    // 중요한 에러인 경우 사용자에게 알림
    if (e.error.name === 'TypeError' || e.error.name === 'ReferenceError') {
        showAlert('오류 발생', '애플리케이션에서 오류가 발생했습니다. 페이지를 새로고침해주세요.');
    }
});

// 페이지 언로드 시 정리
window.addEventListener('beforeunload', () => {
    // 첨부된 파일들의 URL 객체 해제
    attachedFiles.forEach(fileObj => {
        if (fileObj.url) {
            URL.revokeObjectURL(fileObj.url);
        }
    });
    
    // 이벤트 리스너 정리
    document.removeEventListener('click', hideContextMenu);
    document.removeEventListener('keydown', handleModalKeydown);
});

// 사용자 프로필 업데이트
function updateUserProfile(user) {
    // 사용자 객체가 전달되지 않은 경우 localStorage에서 가져오기
    if (!user) {
        const userStr = localStorage.getItem('currentUser');
        if (userStr) {
            try {
                user = JSON.parse(userStr);
            } catch (e) {
                console.error('사용자 정보 파싱 실패:', e);
                return;
            }
        } else {
            console.error('사용자 정보가 없습니다');
            return;
        }
    }
    
    console.log('updateUserProfile 호출됨, user:', user);
    
    const userNameElement = document.querySelector('.user-name');
    const userStatusElement = document.querySelector('.user-status');
    
    if (userNameElement && user) {
        const displayName = user.displayName || user.username || '사용자';
        userNameElement.textContent = displayName;
        console.log('사용자 이름 설정됨:', displayName);
    }
    
    if (userStatusElement && user) {
        const status = user.status || 'ONLINE';
        const statusText = status === 'ONLINE' ? '온라인' : 
                          status === 'AWAY' ? '자리비움' : 
                          status === 'BUSY' ? '바쁨' : '오프라인';
        userStatusElement.textContent = statusText;
        userStatusElement.className = `user-status ${status.toLowerCase()}`;
        console.log('사용자 상태 설정됨:', status);
    }
}

console.log('app.js 로드 완료'); 
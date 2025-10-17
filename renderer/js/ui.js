// UI 관련 변수들
let currentModal = null;
let currentContextMenu = null;

// 모달 관련 함수들
function showModal(title, content, actions = []) {
    hideModal(); // 기존 모달 제거
    
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    
    const modal = document.createElement('div');
    modal.className = 'modal';
    
    // 헤더
    const header = document.createElement('div');
    header.className = 'modal-header';
    header.innerHTML = `
        <h3 class="modal-title">${title}</h3>
        <button class="modal-close">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    // 바디
    const body = document.createElement('div');
    body.className = 'modal-body';
    body.appendChild(content);
    
    // 푸터 (액션 버튼들이 있는 경우)
    if (actions.length > 0) {
        const footer = document.createElement('div');
        footer.className = 'modal-footer';
        
        actions.forEach(action => {
            const button = document.createElement('button');
            button.className = `modal-btn ${action.type || 'secondary'}`;
            button.textContent = action.text;
            button.onclick = action.handler;
            footer.appendChild(button);
        });
        
        modal.appendChild(header);
        modal.appendChild(body);
        modal.appendChild(footer);
    } else {
        modal.appendChild(header);
        modal.appendChild(body);
    }
    
    backdrop.appendChild(modal);
    
    // 이벤트 리스너
    const closeBtn = header.querySelector('.modal-close');
    closeBtn.addEventListener('click', hideModal);
    
    backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) {
            hideModal();
        }
    });
    
    // ESC 키로 닫기
    document.addEventListener('keydown', handleModalKeydown);
    
    // DOM에 추가
    const container = document.getElementById('modals-container');
    container.appendChild(backdrop);
    
    currentModal = backdrop;
    
    return backdrop;
}

function hideModal() {
    if (currentModal) {
        document.removeEventListener('keydown', handleModalKeydown);
        currentModal.remove();
        currentModal = null;
    }
}

function handleModalKeydown(e) {
    if (e.key === 'Escape') {
        hideModal();
    }
}

// 새 채팅 모달 관련 함수들
let selectedUsers = [];

// 새 채팅 모달 표시
async function showNewChatModal() {
    console.log('새 채팅 모달 열기');
    
    try {
        // 사용자 목록 가져오기
        const users = await window.apiClient.searchUsers('');
        console.log('사용자 목록:', users);
        
        // 모달 콘텐츠 생성
        const content = document.createElement('div');
        content.innerHTML = createNewChatContent(users);
        
        const actions = [
            {
                text: '취소',
                type: 'secondary',
                handler: () => hideModal()
            },
            {
                text: '다음',
                type: 'primary',
                handler: () => handleNewChatNext()
            }
        ];
        
        showModal('새 채팅', content, actions);
        selectedUsers = []; // 선택된 사용자 목록 초기화
        
        // 검색 기능 추가
        setTimeout(() => {
            const searchInput = document.getElementById('userSearchInput');
            if (searchInput) {
                searchInput.addEventListener('input', (e) => {
                    filterUsers(e.target.value, users);
                });
            }
        }, 100);
        
    } catch (error) {
        console.error('사용자 목록 로드 실패:', error);
        showAlert('오류', '사용자 목록을 불러올 수 없습니다.');
    }
}

// 새 채팅 모달 콘텐츠 생성
function createNewChatContent(users) {
    const currentUserId = window.apiClient.getCurrentUser()?.id;
    
    // 현재 사용자를 제외한 사용자 목록 필터링
    const filteredUsers = users.filter(user => user.id !== currentUserId);
    
    return `
        <div class="new-chat-content">
            <div class="search-section">
                <input type="text" id="userSearchInput" placeholder="사용자 검색..." class="search-input">
            </div>
            <div class="user-list" id="userList">
                ${filteredUsers.map(user => `
                    <div class="user-item" data-user-id="${user.id}">
                        <label class="user-checkbox">
                            <input type="checkbox" value="${user.id}" onchange="toggleUserSelection(${user.id}, '${user.displayName || user.username}')">
                            <div class="user-avatar">
                                <i class="fas fa-user"></i>
                            </div>
                            <div class="user-info">
                                <div class="user-name">${user.displayName || user.username}</div>
                                <div class="user-email">${user.email}</div>
                            </div>
                        </label>
                    </div>
                `).join('')}
            </div>
            <div class="selected-users" id="selectedUsers">
                <div class="selected-count">선택된 사용자: <span id="selectedCount">0</span>명</div>
                <div class="selected-list" id="selectedList"></div>
            </div>
        </div>
    `;
}

// 사용자 선택/해제 토글
function toggleUserSelection(userId, userName) {
    const userIndex = selectedUsers.findIndex(user => user.id === userId);
    
    if (userIndex === -1) {
        // 사용자 추가
        selectedUsers.push({ id: userId, name: userName });
    } else {
        // 사용자 제거
        selectedUsers.splice(userIndex, 1);
    }
    
    updateSelectedUsersDisplay();
}

// 선택된 사용자 표시 업데이트
function updateSelectedUsersDisplay() {
    const selectedCount = document.getElementById('selectedCount');
    const selectedList = document.getElementById('selectedList');
    
    if (selectedCount) {
        selectedCount.textContent = selectedUsers.length;
    }
    
    if (selectedList) {
        selectedList.innerHTML = selectedUsers.map(user => `
            <span class="selected-user-tag">
                ${user.name}
                <i class="fas fa-times" onclick="removeSelectedUser(${user.id})"></i>
            </span>
        `).join('');
    }
}

// 선택된 사용자 제거
function removeSelectedUser(userId) {
    const checkbox = document.querySelector(`input[value="${userId}"]`);
    if (checkbox) {
        checkbox.checked = false;
    }
    
    selectedUsers = selectedUsers.filter(user => user.id !== userId);
    updateSelectedUsersDisplay();
}

// 다음 버튼 클릭 처리
function handleNewChatNext() {
    if (selectedUsers.length === 0) {
        showAlert('알림', '채팅할 사용자를 선택해주세요.');
        return;
    }
    
    if (selectedUsers.length === 1) {
        // 다이렉트 메시지 생성
        createDirectMessage(selectedUsers[0]);
    } else {
        // 그룹 채팅방 이름 입력 모달 표시
        showGroupChatNameModal();
    }
}

// 다이렉트 메시지 생성
async function createDirectMessage(targetUser) {
    try {
        const chatRoomData = {
            roomName: targetUser.name,
            roomDescription: `${targetUser.name}님과의 다이렉트 메시지`,
            roomType: 'PRIVATE',
            memberIds: [targetUser.id]
        };
        
        console.log('다이렉트 메시지 생성:', chatRoomData);
        const response = await window.apiClient.createChatRoom(chatRoomData);
        
        hideModal();
        showAlert('성공', `${targetUser.name}님과의 채팅이 생성되었습니다.`);
        
        // 채팅방 목록 새로고침
        if (typeof loadChatRooms === 'function') {
            loadChatRooms();
        }
        
    } catch (error) {
        console.error('다이렉트 메시지 생성 실패:', error);
        showAlert('오류', '채팅 생성에 실패했습니다.');
    }
}

// 그룹 채팅방 이름 입력 모달 표시
function showGroupChatNameModal() {
    const participantNames = selectedUsers.map(user => user.name).join(', ');
    
    // 모달 콘텐츠 생성
    const content = document.createElement('div');
    content.innerHTML = `
        <div class="group-chat-form">
            <div class="form-group">
                <label>참여자</label>
                <div class="participants-info">${participantNames}</div>
            </div>
            <div class="form-group">
                <label for="groupChatName">채팅방 이름</label>
                <input type="text" id="groupChatName" placeholder="채팅방 이름을 입력하세요" maxlength="50">
            </div>
        </div>
    `;
    
    const actions = [
        {
            text: '이전',
            type: 'secondary',
            handler: () => showNewChatModal()
        },
        {
            text: '생성',
            type: 'primary',
            handler: () => createGroupChat()
        }
    ];
    
    showModal('그룹 채팅방 만들기', content, actions);
    
    // 입력 필드에 포커스
    setTimeout(() => {
        const nameInput = document.getElementById('groupChatName');
        if (nameInput) {
            nameInput.focus();
        }
    }, 100);
}

// 그룹 채팅 생성
async function createGroupChat() {
    const nameInput = document.getElementById('groupChatName');
    const chatName = nameInput?.value.trim();
    
    if (!chatName) {
        showAlert('알림', '채팅방 이름을 입력해주세요.');
        return;
    }
    
    try {
        const chatRoomData = {
            roomName: chatName,
            roomDescription: `${chatName} 그룹 채팅`,
            roomType: 'GROUP',
            memberIds: selectedUsers.map(user => user.id)
        };
        
        console.log('그룹 채팅 생성:', chatRoomData);
        const response = await window.apiClient.createChatRoom(chatRoomData);
        
    hideModal();
        showAlert('성공', `'${chatName}' 채팅방이 생성되었습니다.`);
        
        // 채팅방 목록 새로고침
        if (typeof loadChatRooms === 'function') {
            loadChatRooms();
        }
        
    } catch (error) {
        console.error('그룹 채팅 생성 실패:', error);
        showAlert('오류', '채팅방 생성에 실패했습니다.');
    }
}

// 사용자 필터링
function filterUsers(query, allUsers) {
    const currentUserId = window.apiClient.getCurrentUser()?.id;
    const filteredUsers = allUsers.filter(user => {
        if (user.id === currentUserId) return false;
        
        const searchText = query.toLowerCase();
        const userName = (user.displayName || user.username || '').toLowerCase();
        const userEmail = (user.email || '').toLowerCase();
        
        return userName.includes(searchText) || userEmail.includes(searchText);
    });
    
    const userList = document.getElementById('userList');
    if (userList) {
        userList.innerHTML = filteredUsers.map(user => `
            <div class="user-item" data-user-id="${user.id}">
                <label class="user-checkbox">
                    <input type="checkbox" value="${user.id}" 
                           ${selectedUsers.find(u => u.id === user.id) ? 'checked' : ''}
                           onchange="toggleUserSelection(${user.id}, '${user.displayName || user.username}')">
                    <div class="user-avatar">
                        <i class="fas fa-user"></i>
                    </div>
                    <div class="user-info">
                        <div class="user-name">${user.displayName || user.username}</div>
                        <div class="user-email">${user.email}</div>
                    </div>
                </label>
            </div>
        `).join('');
    }
}

// 전역 함수로 노출 (HTML에서 호출할 수 있도록)
window.toggleUserSelection = toggleUserSelection;
window.removeSelectedUser = removeSelectedUser;

// 참여자 목록 모달
function showParticipantsModal() {
    if (!currentChatId || !chats[currentChatId]) return;
    
    const chat = chats[currentChatId];
    console.log('참여자 모달 - 현재 채팅:', chat);
    console.log('참여자 목록:', chat.participants);
    
    const content = document.createElement('div');
    
    const participantsList = document.createElement('div');
    participantsList.className = 'participants-list';
    
    if (!chat.participants || chat.participants.length === 0) {
        participantsList.innerHTML = `
            <div class="empty-participants">
                <p>참여자 정보를 불러올 수 없습니다.</p>
            </div>
        `;
    } else {
    chat.participants.forEach(participant => {
            console.log('참여자 정보:', participant);
            
        const item = document.createElement('div');
        item.className = 'participant-item';
            
            // 안전한 데이터 접근
            const name = participant.name || participant.displayName || participant.username || '알 수 없는 사용자';
            const email = participant.email || '';
            const role = participant.role || 'member';
            const status = participant.status || 'offline';
            
        item.innerHTML = `
            <div class="participant-avatar">
                <i class="fas fa-user"></i>
            </div>
            <div class="participant-info">
                    <div class="participant-name">${name}</div>
                    <div class="participant-email">${email}</div>
                    <div class="participant-role">${role === 'admin' || role === 'ADMIN' || role === 'owner' || role === 'OWNER' ? '관리자' : '멤버'}</div>
            </div>
                <div class="participant-status ${status.toLowerCase()}">
                    ${getStatusText(status)}
            </div>
        `;
        participantsList.appendChild(item);
    });
    }
    
    content.appendChild(participantsList);
    
    showModal(`참여자 목록 (${chat.participants.length}명)`, content);
}

// 상태 텍스트 변환 함수
function getStatusText(status) {
    const statusMap = {
        'ONLINE': '온라인',
        'OFFLINE': '오프라인', 
        'AWAY': '자리비움',
        'BUSY': '바쁨',
        'online': '온라인',
        'offline': '오프라인',
        'away': '자리비움',
        'busy': '바쁨'
    };
    return statusMap[status] || '오프라인';
}

// 컨텍스트 메뉴 관련 함수들
function showContextMenu(x, y, items) {
    hideContextMenu(); // 기존 메뉴 제거
    
    const menu = document.createElement('div');
    menu.className = 'context-menu';
    menu.style.left = x + 'px';
    menu.style.top = y + 'px';
    
    items.forEach(item => {
        if (item.separator) {
            const separator = document.createElement('div');
            separator.className = 'context-menu-separator';
            menu.appendChild(separator);
        } else {
            const menuItem = document.createElement('button');
            menuItem.className = `context-menu-item ${item.danger ? 'danger' : ''}`;
            menuItem.innerHTML = `
                <i class="${item.icon}"></i>
                <span>${item.text}</span>
            `;
            menuItem.onclick = () => {
                item.handler();
                hideContextMenu();
            };
            menu.appendChild(menuItem);
        }
    });
    
    // 화면 경계 조정
    document.body.appendChild(menu);
    const rect = menu.getBoundingClientRect();
    
    if (rect.right > window.innerWidth) {
        menu.style.left = (x - rect.width) + 'px';
    }
    if (rect.bottom > window.innerHeight) {
        menu.style.top = (y - rect.height) + 'px';
    }
    
    // 외부 클릭으로 닫기
    setTimeout(() => {
        document.addEventListener('click', hideContextMenu);
        document.addEventListener('contextmenu', hideContextMenu);
    }, 0);
    
    currentContextMenu = menu;
    
    return menu;
}

function hideContextMenu() {
    if (currentContextMenu) {
        document.removeEventListener('click', hideContextMenu);
        document.removeEventListener('contextmenu', hideContextMenu);
        currentContextMenu.remove();
        currentContextMenu = null;
    }
}

// 채팅 컨텍스트 메뉴
function showChatContextMenu(event, chatId) {
    event.preventDefault();
    event.stopPropagation();
    
    if (!chats[chatId]) return;
    
    const items = [
        {
            icon: 'fas fa-edit',
            text: '채팅방 이름 변경',
            handler: () => showRenameChatModal(chatId)
        },
        {
            icon: 'fas fa-bell-slash',
            text: '알림 끄기',
            handler: () => toggleChatNotifications(chatId)
        },
        {
            separator: true
        },
        {
            icon: 'fas fa-sign-out-alt',
            text: '채팅방 나가기',
            danger: true,
            handler: () => showLeaveChatConfirm(chatId)
        }
    ];
    
    showContextMenu(event.clientX, event.clientY, items);
}

// 채팅방 이름 변경 모달
function showRenameChatModal(chatId) {
    const chat = chats[chatId];
    if (!chat) return;
    
    const content = document.createElement('div');
    content.innerHTML = `
        <form class="rename-chat-form" id="renameChatForm">
            <div class="form-group">
                <label for="newChatName">새 채팅방 이름</label>
                <input type="text" id="newChatName" value="${chat.name}" required>
            </div>
        </form>
    `;
    
    const actions = [
        {
            text: '취소',
            type: 'secondary',
            handler: hideModal
        },
        {
            text: '변경',
            type: 'primary',
            handler: () => handleRenameChat(chatId)
        }
    ];
    
    showModal('채팅방 이름 변경', content, actions);
    
    // 입력 필드 선택
    setTimeout(() => {
        const input = document.getElementById('newChatName');
        input.focus();
        input.select();
    }, 100);
}

function handleRenameChat(chatId) {
    const newName = document.getElementById('newChatName').value.trim();
    
    if (!newName) {
        document.getElementById('newChatName').focus();
        return;
    }
    
    renameChatRoom(chatId, newName);
    hideModal();
}

// 채팅방 나가기 확인
function showLeaveChatConfirm(chatId) {
    const chat = chats[chatId];
    if (!chat) return;
    
    const content = document.createElement('div');
    content.innerHTML = `
        <p><strong>"${chat.name}"</strong> 채팅방을 나가시겠습니까?</p>
        <p style="color: var(--text-secondary); font-size: 14px; margin-top: 12px;">
            채팅방을 나가면 모든 메시지 기록이 삭제되며, 다시 참여하려면 초대를 받아야 합니다.
        </p>
    `;
    
    const actions = [
        {
            text: '취소',
            type: 'secondary',
            handler: hideModal
        },
        {
            text: '나가기',
            type: 'primary',
            handler: () => {
                leaveChatRoom(chatId);
                hideModal();
            }
        }
    ];
    
    showModal('채팅방 나가기', content, actions);
}

// 알림 토글 (미구현)
function toggleChatNotifications(chatId) {
    // 추후 구현
    console.log(`채팅방 ${chatId}의 알림을 토글합니다.`);
}

// 확인 다이얼로그
function showConfirm(title, message, onConfirm, onCancel = null) {
    const content = document.createElement('div');
    content.innerHTML = `<p>${message}</p>`;
    
    const actions = [
        {
            text: '취소',
            type: 'secondary',
            handler: onCancel || hideModal
        },
        {
            text: '확인',
            type: 'primary',
            handler: () => {
                onConfirm();
                hideModal();
            }
        }
    ];
    
    showModal(title, content, actions);
}

// 알림 다이얼로그
function showAlert(title, message) {
    const content = document.createElement('div');
    content.innerHTML = `<p>${message}</p>`;
    
    const actions = [
        {
            text: '확인',
            type: 'primary',
            handler: hideModal
        }
    ];
    
    showModal(title, content, actions);
}

// 키보드 단축키 처리
function setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        // Ctrl+N: 새 채팅
        if (e.ctrlKey && e.key === 'n') {
            e.preventDefault();
            showNewChatModal();
        }
        
        // Ctrl+F: 검색에 포커스
        if (e.ctrlKey && e.key === 'f') {
            e.preventDefault();
            const searchInput = document.getElementById('searchInput');
            if (searchInput) {
                searchInput.focus();
            }
        }
        
        // Escape: 활성 요소 해제
        if (e.key === 'Escape') {
            hideContextMenu();
            // 이모지 피커도 닫기
            const emojiPicker = document.querySelector('.emoji-picker');
            if (emojiPicker) {
                emojiPicker.remove();
            }
        }
    });
}

// 설정 모달 관련 함수들
function showSettingsModal() {
    hideModal(); // 기존 모달 제거
    
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    
    const modal = document.createElement('div');
    modal.className = 'modal settings-modal';
    
    // 헤더
    const header = document.createElement('div');
    header.className = 'modal-header';
    header.innerHTML = `
        <h3 class="modal-title">설정</h3>
        <button class="modal-close">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    // 설정 콘텐츠
    const content = document.createElement('div');
    content.className = 'settings-content';
    
    // 사이드바
    const sidebar = document.createElement('div');
    sidebar.className = 'settings-sidebar';
    sidebar.innerHTML = `
        <button class="settings-category active" data-category="security">
            <i class="fas fa-shield-alt"></i> 보안
        </button>
        <button class="settings-category" data-category="notifications">
            <i class="fas fa-bell"></i> 알림
        </button>
        <button class="settings-category" data-category="chat">
            <i class="fas fa-comments"></i> 채팅
        </button>
    `;
    
    // 메인 설정 영역
    const main = document.createElement('div');
    main.className = 'settings-main';
    main.innerHTML = createSettingsSections();
    
    content.appendChild(sidebar);
    content.appendChild(main);
    
    modal.appendChild(header);
    modal.appendChild(content);
    backdrop.appendChild(modal);
    
    // 이벤트 리스너
    const closeBtn = header.querySelector('.modal-close');
    closeBtn.addEventListener('click', hideModal);
    
    backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) {
            hideModal();
        }
    });
    
    // 카테고리 클릭 이벤트
    sidebar.querySelectorAll('.settings-category').forEach(btn => {
        btn.addEventListener('click', () => {
            switchSettingsCategory(btn.dataset.category);
        });
    });
    
    // 토글 스위치 이벤트
    main.querySelectorAll('.toggle-switch').forEach(toggle => {
        toggle.addEventListener('click', () => {
            toggle.classList.toggle('active');
            const settingKey = toggle.dataset.setting;
            const isActive = toggle.classList.contains('active');
            localStorage.setItem(settingKey, isActive);
        });
    });
    
    // 선택 박스 이벤트
    main.querySelectorAll('.setting-select').forEach(select => {
        select.addEventListener('change', (e) => {
            const settingKey = e.target.dataset.setting;
            localStorage.setItem(settingKey, e.target.value);
        });
    });
    
    // ESC 키로 닫기
    document.addEventListener('keydown', handleModalKeydown);
    
    // DOM에 추가
    const container = document.getElementById('modals-container');
    container.appendChild(backdrop);
    
    currentModal = backdrop;
    
    // 기존 설정값 로드
    loadSettings();
    
    return backdrop;
}

function createSettingsSections() {
    return `
        <!-- 보안 설정 -->
        <div class="settings-section active" id="security-section">
            <h3>보안</h3>
            
            <div class="settings-group">
                <h4>로그인 보안</h4>
                <p>계정 보안을 강화하기 위한 설정입니다.</p>
                
                <div class="setting-item">
                    <div class="setting-label">
                        <h5>자동 로그인</h5>
                        <span>앱 시작 시 자동으로 로그인합니다</span>
                    </div>
                    <div class="setting-control">
                        <div class="toggle-switch" data-setting="autoLogin"></div>
                    </div>
                </div>
                
                <div class="setting-item">
                    <div class="setting-label">
                        <h5>비활성 시 자동 로그아웃</h5>
                        <span>일정 시간 비활성 상태일 때 자동으로 로그아웃합니다</span>
                    </div>
                    <div class="setting-control">
                        <div class="toggle-switch" data-setting="autoLogout"></div>
                    </div>
                </div>
            </div>
            
            <div class="settings-group">
                <h4>개인정보 보호</h4>
                <p>개인정보 보호 관련 설정입니다.</p>
                
                <div class="setting-item">
                    <div class="setting-label">
                        <h5>온라인 상태 표시</h5>
                        <span>다른 사용자에게 온라인 상태를 표시합니다</span>
                    </div>
                    <div class="setting-control">
                        <div class="toggle-switch active" data-setting="showOnlineStatus"></div>
                    </div>
                </div>
                
                <div class="setting-item">
                    <div class="setting-label">
                        <h5>읽음 표시</h5>
                        <span>메시지를 읽었을 때 상대방에게 알립니다</span>
                    </div>
                    <div class="setting-control">
                        <div class="toggle-switch active" data-setting="showReadReceipts"></div>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- 알림 설정 -->
        <div class="settings-section" id="notifications-section">
            <h3>알림</h3>
            
            <div class="settings-group">
                <h4>데스크톱 알림</h4>
                <p>새 메시지 알림에 대한 설정입니다.</p>
                
                <div class="setting-item">
                    <div class="setting-label">
                        <h5>데스크톱 알림 사용</h5>
                        <span>새 메시지가 도착하면 데스크톱 알림을 표시합니다</span>
                    </div>
                    <div class="setting-control">
                        <div class="toggle-switch active" data-setting="desktopNotifications"></div>
                    </div>
                </div>
                
                <div class="setting-item">
                    <div class="setting-label">
                        <h5>알림 소리</h5>
                        <span>새 메시지 알림 시 소리를 재생합니다</span>
                    </div>
                    <div class="setting-control">
                        <div class="toggle-switch active" data-setting="notificationSounds"></div>
                    </div>
                </div>
                
                <div class="setting-item">
                    <div class="setting-label">
                        <h5>메시지 미리보기</h5>
                        <span>알림에 메시지 내용을 포함합니다</span>
                    </div>
                    <div class="setting-control">
                        <div class="toggle-switch active" data-setting="messagePreview"></div>
                    </div>
                </div>
            </div>
            
            <div class="settings-group">
                <h4>알림 시간</h4>
                <p>알림을 받을 시간대를 설정합니다.</p>
                
                <div class="setting-item">
                    <div class="setting-label">
                        <h5>방해 금지 모드</h5>
                        <span>설정한 시간에는 알림을 받지 않습니다</span>
                    </div>
                    <div class="setting-control">
                        <div class="toggle-switch" data-setting="doNotDisturb"></div>
                    </div>
                </div>
                
                <div class="setting-item">
                    <div class="setting-label">
                        <h5>알림 빈도</h5>
                        <span>알림을 받을 빈도를 설정합니다</span>
                    </div>
                    <div class="setting-control">
                        <select class="setting-select" data-setting="notificationFrequency">
                            <option value="all">모든 메시지</option>
                            <option value="mentions">멘션만</option>
                            <option value="none">받지 않음</option>
                        </select>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- 채팅 설정 -->
        <div class="settings-section" id="chat-section">
            <h3>채팅</h3>
            
            <div class="settings-group">
                <h4>메시지 표시</h4>
                <p>메시지 표시 방식에 대한 설정입니다.</p>
                
                <div class="setting-item">
                    <div class="setting-label">
                        <h5>시간 표시 형식</h5>
                        <span>메시지 시간 표시 형식을 선택합니다</span>
                    </div>
                    <div class="setting-control">
                        <select class="setting-select" data-setting="timeFormat">
                            <option value="12">12시간 형식</option>
                            <option value="24">24시간 형식</option>
                        </select>
                    </div>
                </div>
                
                <div class="setting-item">
                    <div class="setting-label">
                        <h5>이모지 크기</h5>
                        <span>채팅에서 이모지 크기를 조정합니다</span>
                    </div>
                    <div class="setting-control">
                        <select class="setting-select" data-setting="emojiSize">
                            <option value="small">작게</option>
                            <option value="medium">보통</option>
                            <option value="large">크게</option>
                        </select>
                    </div>
                </div>
                
                <div class="setting-item">
                    <div class="setting-label">
                        <h5>Enter 키 동작</h5>
                        <span>Enter 키를 눌렀을 때의 동작을 설정합니다</span>
                    </div>
                    <div class="setting-control">
                        <select class="setting-select" data-setting="enterKeyAction">
                            <option value="send">메시지 전송</option>
                            <option value="newline">줄바꿈</option>
                        </select>
                    </div>
                </div>
            </div>
            
            <div class="settings-group">
                <h4>자동 기능</h4>
                <p>채팅 편의 기능에 대한 설정입니다.</p>
                
                <div class="setting-item">
                    <div class="setting-label">
                        <h5>URL 자동 링크</h5>
                        <span>URL을 자동으로 링크로 변환합니다</span>
                    </div>
                    <div class="setting-control">
                        <div class="toggle-switch active" data-setting="autoLinkUrls"></div>
                    </div>
                </div>
                
                <div class="setting-item">
                    <div class="setting-label">
                        <h5>파일 자동 다운로드</h5>
                        <span>이미지 파일을 자동으로 다운로드합니다</span>
                    </div>
                    <div class="setting-control">
                        <div class="toggle-switch" data-setting="autoDownloadImages"></div>
                    </div>
                </div>
                
                <div class="setting-item">
                    <div class="setting-label">
                        <h5>메시지 자동 저장</h5>
                        <span>채팅 내역을 자동으로 저장합니다</span>
                    </div>
                    <div class="setting-control">
                        <div class="toggle-switch active" data-setting="autoSaveMessages"></div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function switchSettingsCategory(category) {
    // 사이드바 버튼 활성화 상태 변경
    document.querySelectorAll('.settings-category').forEach(btn => {
        btn.classList.remove('active');
    });
    
    document.querySelector(`[data-category="${category}"]`).classList.add('active');
    
    // 설정 섹션 표시 변경
    document.querySelectorAll('.settings-section').forEach(section => {
        section.classList.remove('active');
    });
    
    document.getElementById(`${category}-section`).classList.add('active');
}

function loadSettings() {
    // 토글 스위치 상태 로드
    document.querySelectorAll('.toggle-switch').forEach(toggle => {
        const settingKey = toggle.dataset.setting;
        const saved = localStorage.getItem(settingKey);
        
        if (saved === 'true') {
            toggle.classList.add('active');
        } else if (saved === 'false') {
            toggle.classList.remove('active');
        }
        // saved가 null인 경우 기본값 유지
    });
    
    // 선택 박스 상태 로드
    document.querySelectorAll('.setting-select').forEach(select => {
        const settingKey = select.dataset.setting;
        const saved = localStorage.getItem(settingKey);
        
        if (saved) {
            select.value = saved;
        }
    });
} 
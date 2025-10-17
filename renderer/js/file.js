// 파일 관련 변수들
let attachedFiles = [];
let dragOverlay = null;

// 파일 첨부 초기화
function initializeFileHandling() {
    const attachmentBtn = document.getElementById('attachmentBtn');
    if (attachmentBtn) {
        attachmentBtn.addEventListener('click', openFileDialog);
    }
    
    // 드래그 앤 드롭 이벤트 설정
    setupDragAndDrop();
}

// 파일 다이얼로그 열기
function openFileDialog() {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept = '*/*';
    
    input.onchange = (e) => {
        const files = Array.from(e.target.files);
        files.forEach(file => attachFile(file));
    };
    
    input.click();
}

// 파일 첨부
function attachFile(file) {
    // 파일 크기 제한 (10MB)
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
        showAlert('파일 크기 제한', '10MB 이하의 파일만 첨부할 수 있습니다.');
        return;
    }
    
    // 중복 파일 확인
    const existingFile = attachedFiles.find(f => f.name === file.name && f.size === file.size);
    if (existingFile) {
        showAlert('파일 중복', '이미 첨부된 파일입니다.');
        return;
    }
    
    // 파일 객체 생성
    const fileObj = {
        id: Date.now() + Math.random(),
        file: file,
        name: file.name,
        size: file.size,
        type: file.type,
        url: URL.createObjectURL(file)
    };
    
    attachedFiles.push(fileObj);
    renderAttachedFiles();
}

// 첨부된 파일들 렌더링
function renderAttachedFiles() {
    const container = document.getElementById('attachedFiles');
    if (!container) return;
    
    if (attachedFiles.length === 0) {
        container.style.display = 'none';
        return;
    }
    
    container.style.display = 'block';
    container.innerHTML = '';
    
    attachedFiles.forEach(fileObj => {
        const fileElement = document.createElement('div');
        fileElement.className = 'attached-file';
        fileElement.innerHTML = `
            <i class="${getFileIcon(fileObj.type)}"></i>
            <span class="file-name">${fileObj.name}</span>
            <span class="file-size">(${formatFileSize(fileObj.size)})</span>
            <button class="remove-file" onclick="removeAttachedFile('${fileObj.id}')">
                <i class="fas fa-times"></i>
            </button>
        `;
        container.appendChild(fileElement);
    });
}

// 첨부 파일 제거
function removeAttachedFile(fileId) {
    const index = attachedFiles.findIndex(f => f.id == fileId);
    if (index > -1) {
        // URL 객체 해제
        URL.revokeObjectURL(attachedFiles[index].url);
        attachedFiles.splice(index, 1);
        renderAttachedFiles();
    }
}

// 파일 전송 (메시지와 함께)
function sendMessageWithFiles() {
    if (attachedFiles.length === 0) {
        sendMessage(); // 일반 메시지 전송
        return;
    }
    
    const messageInput = document.getElementById('messageInput');
    const content = messageInput.value.trim();
    
    if (!currentChatId) return;
    
    // 파일 메시지 생성
    attachedFiles.forEach(fileObj => {
        const message = {
            id: messageIdCounter++,
            sender: currentUser,
            content: content || `파일을 공유했습니다: ${fileObj.name}`,
            timestamp: new Date(),
            isOwn: true,
            file: {
                name: fileObj.name,
                size: fileObj.size,
                type: fileObj.type,
                url: fileObj.url
            }
        };
        
        // 채팅에 메시지 추가
        chats[currentChatId].messages.push(message);
    });
    
    // 마지막 메시지 업데이트
    const lastMessage = content || `파일 ${attachedFiles.length}개를 공유했습니다`;
    chats[currentChatId].lastMessage = lastMessage;
    chats[currentChatId].lastActivity = new Date();
    
    // 메시지 렌더링
    renderMessages(chats[currentChatId].messages);
    
    // 입력창 및 첨부 파일 초기화
    messageInput.value = '';
    autoResizeTextarea(messageInput);
    clearAttachedFiles();
    
    // 채팅 목록 업데이트
    renderChatList();
    
    // 알림 표시
    if (window.electronAPI) {
        window.electronAPI.showNotification('파일 전송됨', lastMessage);
    }
}

// 첨부 파일 모두 제거
function clearAttachedFiles() {
    // URL 객체들 해제
    attachedFiles.forEach(fileObj => {
        URL.revokeObjectURL(fileObj.url);
    });
    
    attachedFiles = [];
    renderAttachedFiles();
}

// 드래그 앤 드롭 설정
function setupDragAndDrop() {
    const mainContent = document.getElementById('mainContent');
    if (!mainContent) return;
    
    // 전체 영역에 드래그 이벤트 설정
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        mainContent.addEventListener(eventName, preventDefaults, false);
        document.body.addEventListener(eventName, preventDefaults, false);
    });
    
    // 드래그 진입/벗어남 처리
    ['dragenter', 'dragover'].forEach(eventName => {
        mainContent.addEventListener(eventName, showDragOverlay, false);
    });
    
    ['dragleave', 'drop'].forEach(eventName => {
        mainContent.addEventListener(eventName, hideDragOverlay, false);
    });
    
    // 파일 드롭 처리
    mainContent.addEventListener('drop', handleFileDrop, false);
}

// 기본 동작 방지
function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

// 드래그 오버레이 표시
function showDragOverlay(e) {
    // 파일이 드래그되고 있는지 확인
    if (!e.dataTransfer.types.includes('Files')) return;
    
    if (!dragOverlay) {
        dragOverlay = document.createElement('div');
        dragOverlay.className = 'drag-overlay';
        dragOverlay.innerHTML = `
            <div class="drag-content">
                <i class="fas fa-cloud-upload-alt"></i>
                <h3>파일을 여기에 놓으세요</h3>
                <p>파일을 채팅에 첨부합니다</p>
            </div>
        `;
        document.body.appendChild(dragOverlay);
    }
}

// 드래그 오버레이 숨기기
function hideDragOverlay(e) {
    // 실제로 영역을 벗어났는지 확인
    const rect = document.getElementById('mainContent').getBoundingClientRect();
    const x = e.clientX;
    const y = e.clientY;
    
    if (e.type === 'dragleave' && 
        (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom)) {
        return; // 아직 영역 안에 있음
    }
    
    if (dragOverlay) {
        dragOverlay.remove();
        dragOverlay = null;
    }
}

// 파일 드롭 처리
function handleFileDrop(e) {
    const files = Array.from(e.dataTransfer.files);
    
    if (files.length === 0) return;
    
    // 채팅이 선택되어 있는지 확인
    if (!currentChatId) {
        showAlert('채팅 선택 필요', '파일을 첨부하려면 먼저 채팅방을 선택해주세요.');
        return;
    }
    
    // 파일들 첨부
    files.forEach(file => attachFile(file));
    
    // 입력창에 포커스
    const messageInput = document.getElementById('messageInput');
    if (messageInput) {
        messageInput.focus();
    }
}

// 파일 아이콘 반환
function getFileIcon(fileType) {
    if (fileType.startsWith('image/')) {
        return 'fas fa-image';
    } else if (fileType.startsWith('video/')) {
        return 'fas fa-video';
    } else if (fileType.startsWith('audio/')) {
        return 'fas fa-music';
    } else if (fileType.includes('pdf')) {
        return 'fas fa-file-pdf';
    } else if (fileType.includes('document') || fileType.includes('msword')) {
        return 'fas fa-file-word';
    } else if (fileType.includes('spreadsheet') || fileType.includes('excel')) {
        return 'fas fa-file-excel';
    } else if (fileType.includes('presentation') || fileType.includes('powerpoint')) {
        return 'fas fa-file-powerpoint';
    } else if (fileType.includes('zip') || fileType.includes('rar') || fileType.includes('7z')) {
        return 'fas fa-file-archive';
    } else if (fileType.includes('text')) {
        return 'fas fa-file-alt';
    } else {
        return 'fas fa-file';
    }
}

// 파일 크기 포맷팅
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// 파일 다운로드
function downloadFile(fileUrl, fileName) {
    const link = document.createElement('a');
    link.href = fileUrl;
    link.download = fileName;
    link.click();
}

// 이미지 미리보기
function previewImage(fileUrl, fileName) {
    const content = document.createElement('div');
    content.innerHTML = `
        <div style="text-align: center;">
            <img src="${fileUrl}" alt="${fileName}" style="max-width: 100%; max-height: 400px; border-radius: 8px;">
            <p style="margin-top: 12px; color: var(--text-secondary);">${fileName}</p>
        </div>
    `;
    
    const actions = [
        {
            text: '다운로드',
            type: 'primary',
            handler: () => {
                downloadFile(fileUrl, fileName);
                hideModal();
            }
        },
        {
            text: '닫기',
            type: 'secondary',
            handler: hideModal
        }
    ];
    
    showModal('이미지 미리보기', content, actions);
} 
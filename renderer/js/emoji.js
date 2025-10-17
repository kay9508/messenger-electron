// 이모지 피커 관련 변수들
let currentEmojiPicker = null;
let recentEmojis = JSON.parse(localStorage.getItem('recentEmojis')) || [];
const maxRecentEmojis = 16;

// 이모지 카테고리 데이터
const emojiCategories = {
    recent: {
        name: '최근 사용',
        icon: '🕒',
        emojis: [] // 동적으로 채워짐
    },
    smileys: {
        name: '이모티콘',
        icon: '😀',
        emojis: [
            '😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂',
            '🙂', '🙃', '😉', '😊', '😇', '🥰', '😍', '🤩',
            '😘', '😗', '😚', '😙', '😋', '😛', '😜', '🤪',
            '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐', '🤨',
            '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '🤥',
            '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢',
            '🤮', '🤧', '🥵', '🥶', '🥴', '😵', '🤯', '🤠',
            '🥳', '😎', '🤓', '🧐', '😕', '😟', '🙁', '☹️',
            '😮', '😯', '😲', '😳', '🥺', '😦', '😧', '😨',
            '😰', '😥', '😢', '😭', '😱', '😖', '😣', '😞'
        ]
    },
    people: {
        name: '사람',
        icon: '👤',
        emojis: [
            '👶', '🧒', '👦', '👧', '🧑', '👨', '👩', '🧓',
            '👴', '👵', '👱', '👨‍🦰', '👩‍🦰', '👨‍🦱', '👩‍🦱', '👨‍🦲',
            '👩‍🦲', '👨‍🦳', '👩‍🦳', '🧔', '👯', '👭', '👫', '👬',
            '💏', '👨‍❤️‍💋‍👨', '👩‍❤️‍💋‍👩', '💑', '👨‍❤️‍👨', '👩‍❤️‍👩', '👪', '👨‍👩‍👧',
            '👨‍👩‍👧‍👦', '👨‍👩‍👦‍👦', '👨‍👩‍👧‍👧', '👨‍👨‍👦', '👨‍👨‍👧', '👨‍👨‍👧‍👦', '👨‍👨‍👦‍👦', '👨‍👨‍👧‍👧',
            '👩‍👩‍👦', '👩‍👩‍👧', '👩‍👩‍👧‍👦', '👩‍👩‍👦‍👦', '👩‍👩‍👧‍👧', '👨‍👦', '👨‍👦‍👦', '👨‍👧',
            '👨‍👧‍👦', '👨‍👧‍👧', '👩‍👦', '👩‍👦‍👦', '👩‍👧', '👩‍👧‍👦', '👩‍👧‍👧', '🤳',
            '💪', '👈', '👉', '☝️', '👆', '🖕', '👇', '✌️',
            '🤞', '🖖', '🤘', '🤙', '🖐️', '✋', '👌', '👍',
            '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '👐'
        ]
    },
    nature: {
        name: '자연',
        icon: '🌿',
        emojis: [
            '🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼',
            '🐨', '🐯', '🦁', '🐮', '🐷', '🐽', '🐸', '🐵',
            '🙈', '🙉', '🙊', '🐒', '🐔', '🐧', '🐦', '🐤',
            '🐣', '🐥', '🦆', '🦅', '🦉', '🦇', '🐺', '🐗',
            '🐴', '🦄', '🐝', '🐛', '🦋', '🐌', '🐞', '🐜',
            '🦟', '🦗', '🕷️', '🕸️', '🦂', '🐢', '🐍', '🦎',
            '🦖', '🦕', '🐙', '🦑', '🦐', '🦞', '🦀', '🐡',
            '🐠', '🐟', '🐬', '🐳', '🐋', '🦈', '🐊', '🐅',
            '🐆', '🦓', '🦍', '🐘', '🦏', '🦛', '🐪', '🐫',
            '🦒', '🐃', '🐂', '🐄', '🐎', '🐖', '🐏', '🐑'
        ]
    },
    food: {
        name: '음식',
        icon: '🍎',
        emojis: [
            '🍇', '🍈', '🍉', '🍊', '🍋', '🍌', '🍍', '🥭',
            '🍎', '🍏', '🍐', '🍑', '🍒', '🍓', '🥝', '🍅',
            '🥥', '🥑', '🍆', '🥔', '🥕', '🌽', '🌶️', '🥒',
            '🥬', '🥦', '🧄', '🧅', '🍄', '🥜', '🌰', '🍞',
            '🥐', '🥖', '🥨', '🥯', '🥞', '🧇', '🧀', '🍖',
            '🍗', '🥩', '🥓', '🍔', '🍟', '🍕', '🌭', '🥪',
            '🌮', '🌯', '🥙', '🧆', '🥚', '🍳', '🥘', '🍲',
            '🥣', '🥗', '🍿', '🧈', '🧂', '🥫', '🍱', '🍘',
            '🍙', '🍚', '🍛', '🍜', '🍝', '🍠', '🍢', '🍣',
            '🍤', '🍥', '🥮', '🍡', '🥟', '🥠', '🥡', '🦀'
        ]
    },
    activities: {
        name: '활동',
        icon: '⚽',
        emojis: [
            '⚽', '🏀', '🏈', '⚾', '🥎', '🎾', '🏐', '🏉',
            '🥏', '🎱', '🪀', '🏓', '🏸', '🏒', '🏑', '🥍',
            '🏏', '⛳', '🪁', '🏹', '🎣', '🤿', '🥊', '🥋',
            '🎽', '🛹', '🛷', '⛸️', '🥌', '🎿', '⛷️', '🏂',
            '🪂', '🏋️', '🤼', '🤸', '⛹️', '🤺', '🤾', '🏌️',
            '🏇', '🧘', '🏄', '🏊', '🤽', '🚣', '🧗', '🚵',
            '🚴', '🏆', '🥇', '🥈', '🥉', '🏅', '🎖️', '🏵️',
            '🎗️', '🎫', '🎟️', '🎪', '🤹', '🎭', '🩰', '🎨',
            '🎬', '🎤', '🎧', '🎼', '🎵', '🎶', '🥁', '🎷',
            '🎺', '🎸', '🪕', '🎻', '🎲', '♟️', '🎯', '🎳'
        ]
    },
    objects: {
        name: '사물',
        icon: '📱',
        emojis: [
            '⌚', '📱', '📲', '💻', '⌨️', '🖥️', '🖨️', '🖱️',
            '🖲️', '🕹️', '🗜️', '💽', '💾', '💿', '📀', '📼',
            '📷', '📸', '📹', '🎥', '📽️', '🎞️', '📞', '☎️',
            '📟', '📠', '📺', '📻', '🎙️', '🎚️', '🎛️', '🧭',
            '⏱️', '⏲️', '⏰', '🕰️', '⌛', '⏳', '📡', '🔋',
            '🔌', '💡', '🔦', '🕯️', '🪔', '🧯', '🛢️', '💸',
            '💵', '💴', '💶', '💷', '💰', '💳', '💎', '⚖️',
            '🧰', '🔧', '🔨', '⚒️', '🛠️', '⛏️', '🔩', '⚙️',
            '🧱', '⛓️', '🧲', '🔫', '💣', '🧨', '🪓', '🔪',
            '🗡️', '⚔️', '🛡️', '🚬', '⚰️', '⚱️', '🏺', '🔮'
        ]
    },
    symbols: {
        name: '기호',
        icon: '❤️',
        emojis: [
            '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍',
            '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖',
            '💘', '💝', '💟', '☮️', '✝️', '☪️', '🕉️', '☸️',
            '✡️', '🔯', '🕎', '☯️', '☦️', '🛐', '⛎', '♈',
            '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐',
            '♑', '♒', '♓', '🆔', '⚛️', '🉑', '☢️', '☣️',
            '📴', '📳', '🈶', '🈚', '🈸', '🈺', '🈷️', '✴️',
            '🆚', '💮', '🉐', '㊙️', '㊗️', '🈴', '🈵', '🈹',
            '🈲', '🅰️', '🅱️', '🆎', '🆑', '🅾️', '🆘', '❌',
            '⭕', '🛑', '⛔', '📛', '🚫', '💯', '💢', '♨️'
        ]
    }
};

// 이모지 피커 표시
function showEmojiPicker(button) {
    hideEmojiPicker(); // 기존 피커 제거
    
    const picker = document.createElement('div');
    picker.className = 'emoji-picker';
    
    // 헤더 (카테고리 버튼들)
    const header = document.createElement('div');
    header.className = 'emoji-picker-header';
    
    Object.keys(emojiCategories).forEach((categoryKey, index) => {
        const category = emojiCategories[categoryKey];
        const btn = document.createElement('button');
        btn.className = `emoji-category-btn ${index === 0 ? 'active' : ''}`;
        btn.innerHTML = category.icon;
        btn.title = category.name;
        btn.onclick = () => switchEmojiCategory(categoryKey);
        header.appendChild(btn);
    });
    
    // 바디 (이모지 그리드)
    const body = document.createElement('div');
    body.className = 'emoji-picker-body';
    body.id = 'emojiPickerBody';
    
    // 최근 사용 이모지 업데이트
    emojiCategories.recent.emojis = [...recentEmojis];
    
    // 첫 번째 카테고리 표시
    const firstCategory = Object.keys(emojiCategories)[0];
    showEmojiCategory(firstCategory);
    
    picker.appendChild(header);
    picker.appendChild(body);
    
    // 버튼 위치 기준으로 위치 조정
    const buttonRect = button.getBoundingClientRect();
    const inputContainer = document.getElementById('chatInputContainer');
    inputContainer.style.position = 'relative';
    inputContainer.appendChild(picker);
    
    // 위치 조정
    const pickerRect = picker.getBoundingClientRect();
    const containerRect = inputContainer.getBoundingClientRect();
    
    // 오른쪽 정렬
    picker.style.right = '0px';
    picker.style.bottom = '60px';
    
    // 화면 경계 확인 및 조정
    if (pickerRect.left < 10) {
        picker.style.left = '10px';
        picker.style.right = 'auto';
    }
    
    currentEmojiPicker = picker;
    
    // 외부 클릭으로 닫기
    setTimeout(() => {
        document.addEventListener('click', handleEmojiPickerOutsideClick);
        document.addEventListener('keydown', handleEmojiPickerKeydown);
    }, 0);
    
    return picker;
}

// 이모지 피커 숨기기
function hideEmojiPicker() {
    if (currentEmojiPicker) {
        document.removeEventListener('click', handleEmojiPickerOutsideClick);
        document.removeEventListener('keydown', handleEmojiPickerKeydown);
        currentEmojiPicker.remove();
        currentEmojiPicker = null;
    }
}

// 이모지 카테고리 전환
function switchEmojiCategory(categoryKey) {
    // 활성 버튼 변경
    document.querySelectorAll('.emoji-category-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    const categoryIndex = Object.keys(emojiCategories).indexOf(categoryKey);
    const activeBtn = document.querySelectorAll('.emoji-category-btn')[categoryIndex];
    if (activeBtn) {
        activeBtn.classList.add('active');
    }
    
    // 카테고리 표시
    showEmojiCategory(categoryKey);
}

// 이모지 카테고리 표시
function showEmojiCategory(categoryKey) {
    const body = document.getElementById('emojiPickerBody');
    if (!body) return;
    
    const category = emojiCategories[categoryKey];
    if (!category) return;
    
    body.innerHTML = '';
    
    if (category.emojis.length === 0 && categoryKey === 'recent') {
        body.innerHTML = '<div style="padding: 20px; text-align: center; color: var(--text-secondary);">최근 사용한 이모지가 없습니다</div>';
        return;
    }
    
    const grid = document.createElement('div');
    grid.className = 'emoji-grid';
    
    category.emojis.forEach(emoji => {
        const emojiBtn = document.createElement('button');
        emojiBtn.className = 'emoji-item';
        emojiBtn.textContent = emoji;
        emojiBtn.title = emoji;
        emojiBtn.onclick = () => insertEmoji(emoji);
        grid.appendChild(emojiBtn);
    });
    
    body.appendChild(grid);
}

// 이모지 삽입
function insertEmoji(emoji) {
    const messageInput = document.getElementById('messageInput');
    if (!messageInput) return;
    
    // 커서 위치 저장
    const cursorPosition = messageInput.selectionStart;
    const textBefore = messageInput.value.substring(0, cursorPosition);
    const textAfter = messageInput.value.substring(messageInput.selectionEnd);
    
    // 이모지 삽입
    messageInput.value = textBefore + emoji + textAfter;
    
    // 커서 위치 복원
    const newCursorPosition = cursorPosition + emoji.length;
    messageInput.setSelectionRange(newCursorPosition, newCursorPosition);
    
    // 포커스 복원
    messageInput.focus();
    
    // 최근 사용 이모지에 추가
    addToRecentEmojis(emoji);
    
    // 텍스트영역 크기 조정
    autoResizeTextarea(messageInput);
    
    // 이모지 피커 닫기
    hideEmojiPicker();
}

// 최근 사용 이모지에 추가
function addToRecentEmojis(emoji) {
    // 기존에 있으면 제거
    const existingIndex = recentEmojis.indexOf(emoji);
    if (existingIndex > -1) {
        recentEmojis.splice(existingIndex, 1);
    }
    
    // 맨 앞에 추가
    recentEmojis.unshift(emoji);
    
    // 최대 개수 제한
    if (recentEmojis.length > maxRecentEmojis) {
        recentEmojis = recentEmojis.slice(0, maxRecentEmojis);
    }
    
    // 로컬 스토리지에 저장
    localStorage.setItem('recentEmojis', JSON.stringify(recentEmojis));
    
    // 최근 카테고리 업데이트
    emojiCategories.recent.emojis = [...recentEmojis];
}

// 이모지 피커 외부 클릭 처리
function handleEmojiPickerOutsideClick(e) {
    if (!currentEmojiPicker) return;
    
    const picker = currentEmojiPicker;
    const emojiBtn = document.getElementById('emojiBtn');
    
    if (!picker.contains(e.target) && e.target !== emojiBtn) {
        hideEmojiPicker();
    }
}

// 이모지 피커 키보드 처리
function handleEmojiPickerKeydown(e) {
    if (e.key === 'Escape') {
        hideEmojiPicker();
        
        // 메시지 입력창에 포커스
        const messageInput = document.getElementById('messageInput');
        if (messageInput) {
            messageInput.focus();
        }
    }
}

// 이모지 피커 토글
function toggleEmojiPicker() {
    const emojiBtn = document.getElementById('emojiBtn');
    if (!emojiBtn) return;
    
    if (currentEmojiPicker) {
        hideEmojiPicker();
    } else {
        showEmojiPicker(emojiBtn);
    }
} 
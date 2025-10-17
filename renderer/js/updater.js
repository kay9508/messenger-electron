/**
 * 🔄 자동 업데이트 관리 모듈
 * autoUpdater와 연동하여 사용자에게 업데이트 알림 및 진행 상황을 표시
 */

class UpdateManager {
    constructor() {
        this.updateNotification = null;
        this.updateMessage = null;
        this.updateProgress = null;
        this.progressFill = null;
        this.progressText = null;
        this.updateBtn = null;
        this.closeUpdateBtn = null;
        
        this.currentUpdateInfo = null;
        this.isUpdateAvailable = false;
        
        this.init();
    }
    
    init() {
        // DOM 요소 가져오기
        this.updateNotification = document.getElementById('updateNotification');
        this.updateMessage = document.getElementById('updateMessage');
        this.updateProgress = document.getElementById('updateProgress');
        this.progressFill = document.getElementById('progressFill');
        this.progressText = document.getElementById('progressText');
        this.updateBtn = document.getElementById('updateBtn');
        this.closeUpdateBtn = document.getElementById('closeUpdateBtn');
        
        if (!this.updateNotification) {
            console.warn('업데이트 알림 UI가 없습니다. 관련 HTML을 확인하세요.');
            return;
        }
        
        // 이벤트 리스너 설정
        this.setupEventListeners();
        
        // autoUpdater 상태 리스너 등록
        this.setupUpdateListeners();
        
        console.log('✅ UpdateManager 초기화 완료');
    }
    
    setupEventListeners() {
        // 업데이트 버튼 클릭
        if (this.updateBtn) {
            this.updateBtn.addEventListener('click', () => {
                this.handleUpdateClick();
            });
        }
        
        // 알림 닫기 버튼
        if (this.closeUpdateBtn) {
            this.closeUpdateBtn.addEventListener('click', () => {
                this.hideUpdateNotification();
            });
        }
        
        // 설정 버튼에 수동 업데이트 확인 추가
        const settingsBtn = document.getElementById('settingsBtn');
        if (settingsBtn) {
            settingsBtn.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                this.showUpdateContextMenu(e);
            });
        }
    }
    
    setupUpdateListeners() {
        if (!window.electronAPI || !window.electronAPI.onUpdateStatus) {
            console.log('electron API가 없거나 업데이트 기능이 지원되지 않습니다.');
            return;
        }
        
        // 업데이트 상태 변경 리스너
        window.electronAPI.onUpdateStatus((data) => {
            console.log('업데이트 상태 변경:', data);
            this.handleUpdateStatus(data);
        });
    }
    
    handleUpdateStatus(data) {
        const { status } = data;
        
        switch (status) {
            case 'checking':
                this.showUpdateNotification('업데이트 확인 중...', 'checking');
                break;
                
            case 'available':
                this.currentUpdateInfo = data;
                this.isUpdateAvailable = true;
                this.showUpdateNotification(
                    `새로운 버전 ${data.version}이 사용 가능합니다.`,
                    'available'
                );
                break;
                
            case 'not-available':
                this.showUpdateNotification('최신 버전을 사용하고 있습니다.', 'up-to-date', true);
                break;
                
            case 'downloading':
                this.showDownloadProgress(data.percent, data.transferred, data.total);
                break;
                
            case 'downloaded':
                this.currentUpdateInfo = data;
                this.showUpdateNotification(
                    `버전 ${data.version} 다운로드 완료. 지금 설치하시겠습니까?`,
                    'downloaded'
                );
                this.updateBtn.textContent = '지금 설치';
                this.updateBtn.disabled = false;
                break;
                
            case 'error':
                this.showUpdateNotification(
                    `업데이트 오류: ${data.error}`,
                    'error',
                    true
                );
                break;
        }
    }
    
    showUpdateNotification(message, type = 'default', autoHide = false) {
        if (!this.updateNotification) return;
        
        // 메시지 업데이트
        if (this.updateMessage) {
            this.updateMessage.textContent = message;
        }
        
        // 타입별 스타일 적용
        this.updateNotification.className = `update-notification ${type}`;
        
        // 알림 표시
        this.updateNotification.style.display = 'block';
        
        // 진행 상황 표시 제어
        if (this.updateProgress) {
            this.updateProgress.style.display = type === 'downloading' ? 'block' : 'none';
        }
        
        // 버튼 상태 조정
        if (this.updateBtn) {
            switch (type) {
                case 'checking':
                    this.updateBtn.textContent = '확인 중...';
                    this.updateBtn.disabled = true;
                    break;
                case 'available':
                    this.updateBtn.textContent = '다운로드';
                    this.updateBtn.disabled = false;
                    break;
                case 'downloading':
                    this.updateBtn.textContent = '다운로드 중...';
                    this.updateBtn.disabled = true;
                    break;
                case 'downloaded':
                    this.updateBtn.textContent = '지금 설치';
                    this.updateBtn.disabled = false;
                    break;
                case 'up-to-date':
                case 'error':
                    this.updateBtn.style.display = 'none';
                    break;
                default:
                    this.updateBtn.textContent = '업데이트';
                    this.updateBtn.disabled = false;
            }
        }
        
        // 자동 숨김
        if (autoHide) {
            setTimeout(() => {
                this.hideUpdateNotification();
            }, 3000);
        }
    }
    
    showDownloadProgress(percent, transferred, total) {
        if (!this.updateProgress) return;
        
        // 진행 바 업데이트
        if (this.progressFill) {
            this.progressFill.style.width = `${percent}%`;
        }
        
        // 진행 텍스트 업데이트
        if (this.progressText) {
            const transferredMB = (transferred / 1024 / 1024).toFixed(1);
            const totalMB = (total / 1024 / 1024).toFixed(1);
            this.progressText.textContent = `${percent}% (${transferredMB}/${totalMB}MB)`;
        }
        
        // 진행 상황 표시
        this.updateProgress.style.display = 'block';
        
        this.showUpdateNotification(
            '업데이트를 다운로드하고 있습니다...',
            'downloading'
        );
    }
    
    hideUpdateNotification() {
        if (this.updateNotification) {
            this.updateNotification.style.display = 'none';
        }
        
        // 상태 초기화
        this.isUpdateAvailable = false;
        this.currentUpdateInfo = null;
        
        if (this.updateProgress) {
            this.updateProgress.style.display = 'none';
        }
        
        if (this.updateBtn) {
            this.updateBtn.style.display = 'block';
            this.updateBtn.textContent = '업데이트';
            this.updateBtn.disabled = false;
        }
    }
    
    async handleUpdateClick() {
        if (!window.electronAPI) return;
        
        if (this.currentUpdateInfo && this.currentUpdateInfo.status === 'downloaded') {
            // 다운로드 완료된 업데이트 설치
            try {
                await window.electronAPI.installUpdate();
            } catch (error) {
                console.error('업데이트 설치 실패:', error);
                this.showUpdateNotification('업데이트 설치에 실패했습니다.', 'error', true);
            }
        } else if (this.isUpdateAvailable) {
            // 자동으로 다운로드가 시작되므로 사용자에게 알림
            this.showUpdateNotification('업데이트 다운로드를 시작합니다...', 'downloading');
        } else {
            // 수동 업데이트 확인
            await this.checkForUpdates();
        }
    }
    
    async checkForUpdates() {
        if (!window.electronAPI || !window.electronAPI.checkForUpdates) {
            this.showUpdateNotification('업데이트 기능을 사용할 수 없습니다.', 'error', true);
            return;
        }
        
        this.showUpdateNotification('업데이트를 확인하고 있습니다...', 'checking');
        
        try {
            const result = await window.electronAPI.checkForUpdates();
            
            if (!result.success) {
                this.showUpdateNotification(
                    result.error || '업데이트 확인에 실패했습니다.',
                    'error',
                    true
                );
            }
            // 성공 시에는 autoUpdater 이벤트를 통해 상태가 업데이트됨
            
        } catch (error) {
            console.error('업데이트 확인 오류:', error);
            this.showUpdateNotification('업데이트 확인 중 오류가 발생했습니다.', 'error', true);
        }
    }
    
    showUpdateContextMenu(event) {
        // 간단한 컨텍스트 메뉴 (수동 업데이트 확인)
        event.preventDefault();
        
        const contextMenu = document.createElement('div');
        contextMenu.className = 'context-menu';
        contextMenu.style.cssText = `
            position: fixed;
            top: ${event.clientY}px;
            left: ${event.clientX}px;
            background: white;
            border: 1px solid #ddd;
            border-radius: 4px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            z-index: 10000;
            min-width: 150px;
        `;
        
        contextMenu.innerHTML = `
            <div style="padding: 8px 12px; cursor: pointer; hover:background: #f0f0f0;" 
                 onclick="window.updateManager.checkForUpdates(); this.parentElement.remove();">
                <i class="fas fa-sync-alt" style="margin-right: 8px;"></i>
                업데이트 확인
            </div>
        `;
        
        document.body.appendChild(contextMenu);
        
        // 외부 클릭 시 메뉴 제거
        const removeMenu = (e) => {
            if (!contextMenu.contains(e.target)) {
                contextMenu.remove();
                document.removeEventListener('click', removeMenu);
            }
        };
        
        setTimeout(() => {
            document.addEventListener('click', removeMenu);
        }, 100);
    }
}

// 전역 인스턴스 생성
window.updateManager = null;

// DOM 로드 완료 시 초기화
document.addEventListener('DOMContentLoaded', () => {
    window.updateManager = new UpdateManager();
});

// 모듈 익스포트 (필요 시)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = UpdateManager;
} 
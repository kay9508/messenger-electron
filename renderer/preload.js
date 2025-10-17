const { contextBridge, ipcRenderer } = require('electron');

// 렌더러 프로세스에서 사용할 수 있는 API 노출
contextBridge.exposeInMainWorld('electronAPI', {
  // 알림 표시
  showNotification: (title, body) => {
    return ipcRenderer.invoke('show-notification', { title, body });
  },
  
  // 메시지 박스 표시
  showMessageBox: (options) => {
    return ipcRenderer.invoke('show-message-box', options);
  },
  
  // 창 제어
  minimizeWindow: () => {
    return ipcRenderer.invoke('minimize-window');
  },
  
  maximizeWindow: () => {
    return ipcRenderer.invoke('maximize-window');
  },
  
  closeWindow: () => {
    return ipcRenderer.invoke('close-window');
  },
  
  // IPC 리스너
  onNewChat: (callback) => {
    ipcRenderer.on('new-chat', callback);
    return () => ipcRenderer.removeAllListeners('new-chat');
  },
  
  // 버전 정보
  getVersion: () => {
    return process.versions;
  },
  
  // 🔄 자동 업데이트 관련 API
  // 수동으로 업데이트 확인
  checkForUpdates: () => {
    return ipcRenderer.invoke('check-for-updates');
  },
  
  // 업데이트 설치
  installUpdate: () => {
    return ipcRenderer.invoke('install-update');
  },
  
  // 업데이트 상태 리스너
  onUpdateStatus: (callback) => {
    ipcRenderer.on('update-status', (event, data) => callback(data));
    return () => ipcRenderer.removeAllListeners('update-status');
  }
}); 
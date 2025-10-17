const { app, BrowserWindow, Menu, ipcMain, shell, dialog, Notification, autoUpdater } = require('electron');
const path = require('path');

let mainWindow;
let isQuitting = false;

function createWindow() {
  // 메인 윈도우 생성
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'renderer', 'preload.js')
    },
    icon: path.join(__dirname, 'assets', 'icon.png'),
    show: false
  });

  // HTML 파일 로드
  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  // 윈도우가 준비되면 보여주기
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    
    // 개발 모드에서 DevTools 열기
    if (process.env.NODE_ENV === 'development' || process.argv.includes('--dev')) {
      mainWindow.webContents.openDevTools();
    }
  });

  // 웹 콘텐츠 로드 에러 처리
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    console.error('페이지 로드 실패:', errorCode, errorDescription, validatedURL);
  });

  // 콘솔 메시지 로그
  mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
    console.log(`Console [${level}]: ${message}`);
  });

  // 윈도우 닫기 이벤트 처리
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
      
      // 알림 표시
      if (Notification.isSupported()) {
        new Notification({
          title: 'Desktop Messenger',
          body: '앱이 시스템 트레이로 최소화되었습니다.',
          icon: path.join(__dirname, 'assets', 'icon.png')
        }).show();
      }
    }
  });

  // 외부 링크는 기본 브라우저에서 열기
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

// 앱 준비 완료 시 윈도우 생성
app.whenReady().then(() => {
  createWindow();
  
  // macOS에서 독 아이콘 클릭 시 윈도우 보여주기
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    } else {
      mainWindow.show();
    }
  });

  // 메뉴 제거
  Menu.setApplicationMenu(null);
});

// 모든 윈도우가 닫혔을 때
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// 앱 종료 전
app.on('before-quit', () => {
  isQuitting = true;
});

// 메뉴 생성
function createMenu() {
  const template = [
    {
      label: '파일',
      submenu: [
        {
          label: '새 채팅',
          accelerator: 'CmdOrCtrl+N',
          click: () => {
            mainWindow.webContents.send('new-chat');
          }
        },
        { type: 'separator' },
        {
          label: '종료',
          accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
          click: () => {
            isQuitting = true;
            app.quit();
          }
        }
      ]
    },
    {
      label: '편집',
      submenu: [
        { label: '실행 취소', accelerator: 'CmdOrCtrl+Z', role: 'undo' },
        { label: '다시 실행', accelerator: 'Shift+CmdOrCtrl+Z', role: 'redo' },
        { type: 'separator' },
        { label: '잘라내기', accelerator: 'CmdOrCtrl+X', role: 'cut' },
        { label: '복사', accelerator: 'CmdOrCtrl+C', role: 'copy' },
        { label: '붙여넣기', accelerator: 'CmdOrCtrl+V', role: 'paste' }
      ]
    },
    {
      label: '보기',
      submenu: [
        { label: '새로고침', accelerator: 'CmdOrCtrl+R', role: 'reload' },
        { label: '강제 새로고침', accelerator: 'CmdOrCtrl+Shift+R', role: 'forceReload' },
        { label: '개발자 도구', accelerator: 'F12', role: 'toggleDevTools' },
        { type: 'separator' },
        { label: '실제 크기', accelerator: 'CmdOrCtrl+0', role: 'resetZoom' },
        { label: '확대', accelerator: 'CmdOrCtrl+Plus', role: 'zoomIn' },
        { label: '축소', accelerator: 'CmdOrCtrl+-', role: 'zoomOut' },
        { type: 'separator' },
        { label: '전체 화면', accelerator: 'F11', role: 'togglefullscreen' }
      ]
    },
    {
      label: '도움말',
      submenu: [
        {
          label: '정보',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'Desktop Messenger 정보',
              message: 'Desktop Messenger v1.0.0',
              detail: 'Electron 기반의 현대적인 데스크톱 메신저 애플리케이션'
            });
          }
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// IPC 이벤트 핸들러
ipcMain.handle('show-notification', async (event, { title, body }) => {
  if (Notification.isSupported()) {
    new Notification({
      title,
      body,
      icon: path.join(__dirname, 'assets', 'icon.png')
    }).show();
  }
});

ipcMain.handle('show-message-box', async (event, options) => {
  const result = await dialog.showMessageBox(mainWindow, options);
  return result;
});

// 창 제어 IPC 핸들러
ipcMain.handle('minimize-window', () => {
  if (mainWindow) {
    mainWindow.minimize();
  }
});

ipcMain.handle('maximize-window', () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  }
});

ipcMain.handle('close-window', () => {
  if (mainWindow) {
    mainWindow.close();
  }
});
// ============================
// 🔄 자동 업데이트 설정
// ============================

// 개발 모드에서는 자동 업데이트 비활성화
const isDev = process.env.NODE_ENV === 'development' || process.argv.includes('--dev');

if (!isDev) {
  // GitHub Releases를 통한 업데이트 서버 설정
  autoUpdater.setFeedURL({
    provider: 'gitlab',
    owner: 'your-gitlab-username',  // 여기에 실제 GitLab 사용자명 입력
    repo: 'desktop-messenger',      // 여기에 실제 리포지토리명 입력
    private: false
  });

  // 앱 시작 시 업데이트 확인
  app.whenReady().then(() => {
    // 3초 후 업데이트 확인 (앱 로딩 완료 후)
    setTimeout(() => {
      autoUpdater.checkForUpdatesAndNotify();
    }, 3000);
  });

  // 업데이트 이벤트 리스너
  autoUpdater.on('checking-for-update', () => {
    console.log('업데이트 확인 중...');
    if (mainWindow) {
      mainWindow.webContents.send('update-status', { status: 'checking' });
    }
  });

  autoUpdater.on('update-available', (info) => {
    console.log('업데이트 사용 가능:', info.version);
    if (mainWindow) {
      mainWindow.webContents.send('update-status', { 
        status: 'available', 
        version: info.version 
      });
    }
    
    // 사용자에게 업데이트 알림
    if (Notification.isSupported()) {
      new Notification({
        title: 'Desktop Messenger 업데이트',
        body: `새로운 버전 ${info.version}이 사용 가능합니다. 다운로드 중...`,
        icon: path.join(__dirname, 'assets', 'icon.png')
      }).show();
    }
  });

  autoUpdater.on('update-not-available', (info) => {
    console.log('업데이트 없음:', info.version);
    if (mainWindow) {
      mainWindow.webContents.send('update-status', { 
        status: 'not-available', 
        version: info.version 
      });
    }
  });

  autoUpdater.on('error', (err) => {
    console.error('업데이트 오류:', err);
    if (mainWindow) {
      mainWindow.webContents.send('update-status', { 
        status: 'error', 
        error: err.message 
      });
    }
  });

  autoUpdater.on('download-progress', (progressObj) => {
    const log = `다운로드 진행률: ${Math.round(progressObj.percent)}% (${progressObj.transferred}/${progressObj.total})`;
    console.log(log);
    
    if (mainWindow) {
      mainWindow.webContents.send('update-status', { 
        status: 'downloading', 
        percent: Math.round(progressObj.percent),
        transferred: progressObj.transferred,
        total: progressObj.total
      });
    }
  });

  autoUpdater.on('update-downloaded', (info) => {
    console.log('업데이트 다운로드 완료:', info.version);
    if (mainWindow) {
      mainWindow.webContents.send('update-status', { 
        status: 'downloaded', 
        version: info.version 
      });
    }

    // 사용자에게 재시작 확인
    dialog.showMessageBox(mainWindow, {
      type: 'info',
      title: '업데이트 준비 완료',
      message: '새로운 버전이 다운로드되었습니다.',
      detail: `버전 ${info.version}으로 업데이트하려면 앱을 재시작해야 합니다.`,
      buttons: ['지금 재시작', '나중에'],
      defaultId: 0,
      cancelId: 1
    }).then((result) => {
      if (result.response === 0) {
        // 즉시 재시작하고 업데이트 적용
        autoUpdater.quitAndInstall();
      }
    });
  });
}

// 수동 업데이트 확인 IPC 핸들러
ipcMain.handle('check-for-updates', async () => {
  if (!isDev) {
    try {
      const result = await autoUpdater.checkForUpdatesAndNotify();
      return { success: true, result };
    } catch (error) {
      console.error('수동 업데이트 확인 실패:', error);
      return { success: false, error: error.message };
    }
  } else {
    return { success: false, error: '개발 모드에서는 업데이트를 확인할 수 없습니다.' };
  }
});

// 업데이트 설치 IPC 핸들러
ipcMain.handle('install-update', async () => {
  if (!isDev) {
    autoUpdater.quitAndInstall();
  }
});

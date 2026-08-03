# Desktop Messenger

현대적이고 아름다운 UI를 가진 Electron 기반 데스크톱 메신저 애플리케이션입니다.

![Desktop Messenger](https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-blue)
![Electron](https://img.shields.io/badge/Electron-27.0.0-brightgreen)
![License](https://img.shields.io/badge/License-MIT-yellow)

## 🚀 주요 기능

- **현대적인 UI/UX**: 깔끔하고 직관적인 인터페이스
- **실시간 채팅**: 빠르고 안정적인 메시지 전송
- **채팅방 관리**: 새 채팅방 생성 및 관리
- **검색 기능**: 채팅방과 메시지 검색
- **알림 시스템**: 데스크톱 알림 지원
- **크로스 플랫폼**: Windows, macOS, Linux 지원
- **다크 모드**: 시스템 테마 자동 감지
- **키보드 단축키**: 생산성을 위한 단축키 지원

## 📸 화면

| 로그인 | 채팅 |
|:---:|:---:|
| <img src="docs/images/login.png" width="420" alt="로그인 화면"> | <img src="docs/images/chat.png" width="420" alt="채팅 화면"> |

## 🏗️ 구조

데스크톱 클라이언트와 API 서버가 한 저장소에 있습니다.

```
messenger-electron/
├── main.js, renderer/          Electron 클라이언트
│   ├── js/api.js               REST 호출 + 토큰 보관
│   ├── js/websocket-client.js  실시간 메시지 수신
│   ├── js/chat.js, ui.js       채팅 화면
│   └── pages/                  로그인 · 채팅
│
└── src/main/java/com/sy/messenger/   Spring Boot API
    ├── config/                 JWT 필터 · Security · WebSocket
    ├── controller/             인증 · 채팅방 · 메시지 · 사용자
    ├── entity/                 User · ChatRoom · ChatRoomUser · Message
    ├── repository/             Spring Data JPA
    └── service/                도메인 로직
```

인증은 JWT 를 쓰고, `JwtAuthenticationFilter` 가 요청마다 토큰을 검증합니다.
세션을 두지 않는 `STATELESS` 구성이라 서버를 수평 확장해도 로그인 상태가 유지됩니다.
메시지는 REST 로 보내고 WebSocket 으로 받습니다.

## 🛠️ 기술 스택

| 영역 | 사용 기술 |
|---|---|
| 데스크톱 클라이언트 | Electron, HTML/CSS/JavaScript |
| API 서버 | Java 17, Spring Boot 2.7, Spring Security, Spring WebSocket |
| 영속성 | Spring Data JPA, QueryDSL, PostgreSQL |
| 인증 | JJWT (HMAC-SHA256) |
| 배포 | Docker, docker-compose |

## 📦 설치 및 실행

### 필수 요구사항

- Node.js 16 이상
- **JDK 17** — Gradle 8.13 이 JDK 24 이상에서 동작하지 않으므로 17 로 실행하세요
- Docker (PostgreSQL 을 컨테이너로 띄우는 경우)

### 실행

```bash
git clone https://github.com/kay9508/messenger-electron.git
cd messenger-electron

# 1. DB + API 서버
docker compose up -d

# 또는 API 서버를 직접 실행
./gradlew bootRun

# 2. 데스크톱 클라이언트
npm install
npm run dev
```

### 환경 변수

기본값은 로컬 개발용입니다. **운영에서는 `JWT_SECRET` 을 반드시 지정하세요** — 기본값이 알려지면 누구나 토큰을 위조할 수 있습니다.

| 변수 | 기본값 | 설명 |
|---|---|---|
| `JWT_SECRET` | 로컬 개발용 문자열 | JWT 서명 키 |
| `JWT_EXPIRATION` | `86400000` | 토큰 만료(ms) |
| `DB_URL` | `jdbc:postgresql://postgres:5432/messenger_db` | DB 접속 URL |
| `DB_USERNAME` / `DB_PASSWORD` | `messenger_user` / `messenger_password` | DB 계정 |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | 허용 출처(쉼표 구분) |
| `SERVER_PORT` | `8080` | API 포트 |

### 테스트

```bash
./gradlew test
```

## 🔨 빌드

### 개발 빌드
```bash
npm run dev
```

### 프로덕션 빌드
```bash
npm run build
```

### 플랫폼별 빌드
```bash
# Windows
npm run build-win

# macOS
npm run build-mac

# Linux
npm run build-linux
```

## 🎯 사용 방법

### 기본 사용법

1. **새 채팅 시작**
   - 왼쪽 사이드바 하단의 "새 채팅" 버튼 클릭
   - 채팅방 이름 입력 후 생성

2. **메시지 전송**
   - 하단 입력 필드에 메시지 입력
   - Enter 키 또는 전송 버튼으로 메시지 전송
   - Shift + Enter로 줄바꿈

3. **채팅방 검색**
   - 상단 검색 필드에 채팅방 이름 또는 메시지 내용 입력

### 키보드 단축키

- `Ctrl/Cmd + N`: 새 채팅 생성
- `Ctrl/Cmd + F`: 검색 포커스
- `Ctrl/Cmd + Q`: 앱 종료
- `F12`: 개발자 도구 열기
- `Esc`: 모달 닫기

## 🎨 UI/UX 특징

### 디자인 철학
- **미니멀리즘**: 불필요한 요소 제거, 핵심 기능에 집중
- **일관성**: 통일된 색상, 타이포그래피, 간격 시스템
- **접근성**: 키보드 네비게이션, 적절한 색상 대비

### 색상 팔레트
- **Primary**: #0084ff (파란색)
- **Sidebar**: #2f3349 (진한 남색)
- **Background**: #ffffff (흰색)
- **Text**: #1c1e21 (진한 회색)
- **Secondary**: #65676b (회색)

### 애니메이션
- **전환 효과**: 0.2초 ease 전환
- **호버 효과**: 부드러운 색상 변화
- **메시지 등장**: 슬라이드 인 애니메이션

## 🔧 커스터마이징

### 테마 수정
`renderer/styles.css` 파일의 `:root` 변수들을 수정하여 색상 테마를 변경할 수 있습니다.

```css
:root {
    --primary-color: #your-color;
    --sidebar-bg: #your-color;
    /* 기타 변수들... */
}
```

### 기능 확장
- `renderer/app.js`에서 새로운 기능 추가
- `main.js`에서 Electron 네이티브 기능 추가
- `renderer/preload.js`에서 IPC 통신 API 확장

## 📝 개발 가이드

### 프로젝트 구조
```
desktop-messenger/
├── main.js                 # Electron 메인 프로세스
├── package.json            # 프로젝트 설정
├── README.md              # 프로젝트 문서
├── renderer/              # 렌더러 프로세스
│   ├── index.html         # 메인 HTML
│   ├── styles.css         # 스타일시트
│   ├── app.js            # 애플리케이션 로직
│   └── preload.js        # Preload 스크립트
└── assets/               # 리소스 파일
    └── icon.png          # 앱 아이콘
```

### 코드 스타일
- ES6+ 문법 사용
- 함수형 프로그래밍 선호
- 명료한 변수명과 함수명
- 적절한 주석 작성

## 🚀 향후 계획

- [ ] 실시간 Socket.io 연동
- [ ] 파일 첨부 기능
- [ ] 이모티콘 피커
- [ ] 음성/화상 통화
- [ ] 메시지 암호화
- [ ] 채팅방 설정
- [ ] 사용자 프로필 관리
- [ ] 푸시 알림
- [ ] 다국어 지원

## 🤝 기여하기

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 라이선스

이 프로젝트는 MIT 라이선스 하에 배포됩니다. 자세한 내용은 `LICENSE` 파일을 참조하세요.

## 📞 지원

- 이슈 리포트: GitHub Issues
- 이메일: support@desktpmessenger.com
- 문서: [GitHub Wiki](link-to-wiki)

## 🙏 감사의 말

- [Electron](https://www.electronjs.org/) - 크로스 플랫폼 데스크톱 앱 프레임워크
- [Font Awesome](https://fontawesome.com/) - 아이콘 라이브러리
- [Inter Font](https://rsms.me/inter/) - 타이포그래피

---

**Desktop Messenger** - 현대적인 데스크톱 메신저의 새로운 표준 ✨ 
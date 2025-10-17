@echo off
echo === Desktop Messenger 배포 스크립트 ===

REM 기존 컨테이너 정리
echo 기존 컨테이너 정리 중...
docker-compose down

REM Gradle 빌드
echo 애플리케이션 빌드 중...
gradlew.bat clean build -x test

REM Docker 이미지 빌드 및 컨테이너 실행
echo Docker 컨테이너 시작 중...
docker-compose up -d

REM 컨테이너 상태 확인
echo 컨테이너 상태 확인 중...
docker-compose ps

REM 로그 확인
echo 애플리케이션 로그:
docker-compose logs app

echo === 배포 완료 ===
echo 애플리케이션 URL: http://---:8080
echo PostgreSQL 포트: 5432
pause 
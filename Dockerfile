# OpenJDK 11을 베이스 이미지로 사용
FROM openjdk:11-jre-slim

# 작업 디렉토리 설정
WORKDIR /app

# 실행 가능한 JAR 파일만 복사 (-plain.jar 제외)
COPY build/libs/*-SNAPSHOT.jar app.jar

# 포트 8080 노출
EXPOSE 8080

# 애플리케이션 실행
ENTRYPOINT ["java", "-jar", "app.jar"] 
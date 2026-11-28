# JDK 22, Spring Boot 3.3.0.
FROM eclipse-temurin:22-jdk-alpine AS build
WORKDIR /app
RUN apk add --no-cache bash curl
COPY mvnw pom.xml ./
COPY .mvn .mvn
COPY src src
RUN chmod +x mvnw && ./mvnw -B -DskipTests package

FROM eclipse-temurin:22-jdk-alpine
WORKDIR /app
RUN addgroup -S app && adduser -S app -G app
COPY --from=build /app/target/*.jar app.jar
USER app
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]

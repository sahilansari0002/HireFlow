FROM node:22-alpine AS frontend
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY index.html vite.config.js ./
COPY src ./src
COPY scripts ./scripts
COPY public ./public
ENV VITE_DEMO=false
RUN npm run build

FROM maven:3.9-eclipse-temurin-21 AS backend
WORKDIR /app
COPY backend/pom.xml ./
COPY backend/src ./src
COPY --from=frontend /app/dist/ ./src/main/resources/static/
RUN mvn -B -DskipTests package

FROM eclipse-temurin:21-jre
WORKDIR /app
RUN groupadd -r hireflow && useradd -r -g hireflow hireflow
COPY --from=backend /app/target/hireflow-1.0.0.jar /app/hireflow.jar
USER hireflow
EXPOSE 8080
ENTRYPOINT ["java","-jar","/app/hireflow.jar"]

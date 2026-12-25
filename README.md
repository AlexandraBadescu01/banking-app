# BankApp — Aplicatie bancara pentru disertatie

## Stack
- **Backend**: Spring Boot 3, Spring Security, PostgreSQL, Redis, JWT
- **Frontend**: React 18, TypeScript, Redux Toolkit, Tailwind CSS

## Pornire rapida

```bash
# 1. Cloneaza proiectul si intra in director
cd banking-app

# 2. Porneste infrastructura (PostgreSQL + Redis)
docker-compose up postgres redis -d

# 3. Backend
cd backend
./mvnw spring-boot:run

# 4. Frontend (alt terminal)
cd frontend
npm install
npm start
```

## Swagger UI
http://localhost:8080/swagger-ui/index.html

## Module implementate
- [x] Autentificare JWT + 2FA
- [x] Gestionare conturi si carduri
- [x] Transferuri si tranzactii
- [x] AI Assistant (chat financiar)
- [x] Fraud detection
- [x] Smart savings (round-up)
- [x] Notificari

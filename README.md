# BankApp — Aplicatie bancara pentru disertatie

## Stack
- **Backend**: Spring Boot 3, Spring Security, PostgreSQL, JWT
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS

## Pornire rapida

```bash
# 1. Cloneaza proiectul si intra in director
cd banking-app

# 2. Configureaza variabilele de mediu: completeaza DB_PASSWORD si JWT_SECRET in .env
cp .env.example .env

# 3. Porneste baza de date (PostgreSQL)
docker-compose up postgres -d

# 4. Backend (Spring Boot nu citeste singur .env, deci il incarcam in shell)
set -a; source .env; set +a
cd backend
./mvnw spring-boot:run

# 5. Frontend (alt terminal)
cd frontend
npm install
npm start
```

Aplicatia porneste la http://localhost:5173

## Teste

Testele backend folosesc H2 in memorie, deci nu au nevoie de PostgreSQL, email sau variabile de mediu.

```bash
cd backend
./mvnw test
```

## Limite la autentificare

- Codul 2FA e valabil 5 minute, merge o singura data si se anuleaza dupa 5 incercari gresite.
- Se trimite cel mult un cod pe minut, cu cel mult 3 retrimiteri per autentificare (`POST /api/users/resend-2fa`).
- Dupa 10 parole sau coduri gresite, autentificarea in cont se blocheaza 15 minute.

## Smart savings (rotunjire)

Din Setari, utilizatorul poate activa rotunjirea la multiplu de 1, 5 sau 10 lei. La un transfer
catre alt utilizator, diferenta merge din contul sursa in contul lui de economii (cel mai vechi, daca are mai multe).
Daca nu ajung banii pentru diferenta, transferul se face fara rotunjire.

- `GET /api/savings/round-up` — setarea curenta, ex. `{"enabled": true, "multiple": 5}`
- `PUT /api/savings/round-up` — acelasi format; `{"enabled": false}` dezactiveaza rotunjirea

## Module implementate
- [x] Autentificare JWT + 2FA prin email
- [x] Gestionare conturi si carduri
- [x] Depozite
- [x] Transferuri si tranzactii
- [x] Smart savings (round-up)

## Planificate
- [ ] Transferuri catre alti utilizatori din interfata (momentan doar prin API)
- [ ] AI Assistant (chat financiar)
- [ ] Fraud detection
- [ ] Notificari
- [ ] Swagger UI
- [ ] Redis

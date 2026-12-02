# NestFull · Users and Books API

A TypeScript REST API for user accounts and a shared book catalog. It uses NestJS, MongoDB, Mongoose, JWT sessions, and Swagger. The project is designed to run locally as a portfolio sample.

## Quick start

Requirements: Docker with Compose and OpenSSL.

```bash
git clone https://github.com/Oleksandr-Kazachkov-dev/NestFull.git
cd NestFull
cp .env.example .env
printf '\nJWT_SECRET=%s\n' "$(openssl rand -hex 32)" >> .env
docker compose up --build
```

Open [Swagger UI](http://localhost:3000/api/usersBooks). The API and database ports bind to loopback in the supplied Compose file.

### Run without the API container

Use Node.js 22 or newer and a running MongoDB 7. After creating `.env` as shown above, set `MONGODB_URL` there if needed. You can use `docker compose up -d mongodb` to run only the database.

```bash
npm ci
npm run start:dev
```

## Try the API

1. Call `POST /sign-up` with `{"name":"Demo Reader","email":"reader@example.test","password":"local-demo-only"}`.
2. Call `POST /sign-in` with the same JSON. In Swagger, click **Authorize** and enter the returned `accessToken`.
3. Call `POST /createBook` with `{"name":"Demo Book","style":"Fiction","rate":5,"author":"Sample Author"}`, then list it with `GET /findAllBooks`.

| Method and path | Behavior |
| --- | --- |
| `GET /api/hi` | Check that the server is responding |
| `POST /sign-up` | Register a user |
| `POST /sign-in` | Issue an access token and a refresh token |
| `POST /refreshTokens` | Send `{"refreshToken":"..."}` to rotate both tokens |
| `POST /logout` | Send the current bearer access token to end its session |
| `GET /findAll`, `POST /findById` | List or look up user IDs and names with an access token |
| `POST /createBook`, `GET /findAllBooks` | Create or list books with an access token |

Passwords are hashed with scrypt. JWTs contain a user ID and token purpose, while MongoDB holds token digests for the current session. Signing in again or refreshing replaces the previous session tokens.

Older snapshots used a different token format. Sign in again after upgrading. Existing accounts created before password hashing are upgraded on their next successful sign-in.

## Tests

With MongoDB listening locally on port 27017, run `npm test`. Set `TEST_MONGODB_URL` to use another MongoDB host. The test creates and removes its own uniquely named database and exercises registration, sign-in, authorization, catalog creation, refresh rotation, and logout.

- [Auth controller](src/auth/auth.controller.ts)
- [Books module](src/books)
- [API integration test](test/api.test.cjs)

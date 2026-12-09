# Authentication integration

The client uses the server's cookie-based session endpoints:

| Purpose | Method and path |
| --- | --- |
| Sign in | `POST /api/auth/login` |
| Current session | `GET /api/auth/me` |
| Sign out | `POST /api/auth/logout` |

During local development, Vite proxies `/api` to `http://127.0.0.1:3001`.
`VITE_API_BASE_URL` is the backend origin; the client adds `/api` to it
automatically. Requests include credentials; the browser handles the HttpOnly
session cookie, and the client never stores credentials or tokens in browser
storage.

## Sign-in

The client sends `{ "email": "...", "password": "..." }`. The session uses
the server's 24-hour default.

The server responds with a `user` containing `id`, `email`, `name`, `role`, and
`permissions`. The client maps `name` to `displayName` and `role` to a
single-element `roles` array. The server does not currently return branch IDs,
so the client does not grant branch-scoped access.

## Current limitations

The server does not currently implement password recovery, token refresh, or
mobile-number sign-in. The client must not treat those endpoints as available.
Role and permission authorization must continue to be enforced by the server;
the client's route checks are only for presentation.

## Member management

The member screens use the same cookie-authenticated API client:

| Purpose | Method and path |
| --- | --- |
| List members | `GET /api/members?page=1&limit=20` |
| Register member | `POST /api/members` |
| Read a member | `GET /api/members/{id}` |
| Update a member | `PATCH /api/members/{id}` |
| Deactivate a member | `DELETE /api/members/{id}` |
| Request a private file upload | `POST /api/members/files/upload` |
| Request a member file URL | `GET /api/members/{id}/files/download?key=...` |

Registration and update payloads use the server's flat `snake_case` fields.
Member numbers and IDs are assigned by the server; the client maps API records
to its `MemberRecord` view model. Branch IDs come from `GET /api/branches` for
administrators; other authorized staff can register against the server's
default active branch.

For photographs and supporting documents, the client requests a short-lived
presigned POST, uploads the file directly to private S3 storage, then sends the
returned object key with the member payload. A failed upload prevents the
member request. Sensitive identity, NRLM, and bank-account values are never
returned in plaintext; the server encrypts them and returns masked values.

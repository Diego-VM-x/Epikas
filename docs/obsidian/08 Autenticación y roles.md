---
tipo: nota
area: seguridad
actualizado: 2026-12-08
tags: [epikas, auth, roles]
---

# 08 Autenticación y roles

## Cliente

`src/contexts/AuthContext.tsx`:

- Envuelve la app en `AuthProvider`; `useAuth()` lanza **"useAuth must be used within an AuthProvider"** si falta el provider.
- `user` tiene al menos `id`/`uid` y `email`.
- `isAdmin` se resuelve leyendo `perfiles/{uid}` (`role === "admin"`).
- Métodos: registro/login con email, login con Google, logout (`signOut`), recuperación.
- Errores traducidos en `src/lib/authErrores.ts`.

## Reglas

- `perfiles/{uid}`: el usuario solo puede leer su propio documento; **nadie escribe desde el cliente**.
- El rol se pone a mano en la consola de Firebase: documento `perfiles/<uid>` con `role: "admin"`.
- `firestore.rules` define `esAdmin()` como `get(perfiles/uid).data.role == 'admin'`.

## Admins documentados

- `mjsdiegoverde@gmail.com`
- `scmontesnorelys@gmail.com`

## Implicaciones

- Favoritos y carrito **no** exigen sesión: son local-first y sincronizan si hay usuario.
- El header muestra login/logout según sesión; el acceso admin se valida dos veces (UI + reglas).
- En tests de componentes que usan `useAuth` hay que mockear el contexto o montar el provider; varios fallos preexistentes vienen de ahí.

## Relacionado

[[05 Favoritos y carrito]] · [[07 Panel de administración]] · [[12 Tests y deuda técnica]]

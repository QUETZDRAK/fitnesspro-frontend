# FITNESS PRO · Frontend
React 19 + Vite + TypeScript. Desarrollado por QUETZDRAK (https://www.quetzdrak.com).

```bash
npm install
cp .env.example .env     # VITE_API_URL=http://localhost:8000/api  (solo valores públicos)
npm run dev
npm run typecheck && npm test && npm run build
```
- `src/config/corporate.ts` y `src/components/layout/Footer.tsx`: atribución corporativa centralizada (© 2026 QUETZDRAK).
- `src/config/navigation.ts` + `src/routes/router.tsx`: pantallas por rol (alumno 15, coach 19, administrador 16), todas conectadas a la API.
- `src/components/ui/Kit.tsx`: tabla, formulario con validación, modal, paginador.
- La sesión vive en `sessionStorage` (se borra al cerrar la pestaña). La autorización real siempre ocurre en el backend.
- Chat: actualiza por sondeo cada 5 s. La API ya emite eventos para Laravel Reverb; conectar Laravel Echo en el cliente queda pendiente.
- Push (FCM): el backend envía a los tokens registrados en `POST /me/devices`; este cliente web aún no registra tokens (las apps móviles sí podrán).

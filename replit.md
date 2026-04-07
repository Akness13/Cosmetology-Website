# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Artifacts

### cosmo-clinic (Aesthetic Medicine Clinic)

A premium multi-page cosmetology clinic website with luxury design.

- **Preview path**: `/`
- **Tech**: React + Vite + Tailwind CSS + Framer Motion
- **Features**:
  - 6 pages: Home, Services, About, Gallery, Pricing, Contact
  - Bilingual: Russian (RU) and Romanian (RO) with language switcher
  - Before/after comparison gallery with draggable slider
  - Appointment booking form (saves to PostgreSQL via API)
  - Glassmorphism sticky header
  - Scroll-triggered animations (framer-motion)
  - Mobile-first responsive design
- **Key files**:
  - `artifacts/cosmo-clinic/src/locales/ru.json` — Russian translations
  - `artifacts/cosmo-clinic/src/locales/ro.json` — Romanian translations
  - `artifacts/cosmo-clinic/src/contexts/LanguageContext.tsx` — language state
  - `artifacts/cosmo-clinic/src/hooks/useTranslation.ts` — i18n hook
  - `artifacts/cosmo-clinic/src/components/BookingForm.tsx` — booking form
  - `artifacts/cosmo-clinic/src/pages/` — all page components
  - `artifacts/cosmo-clinic/src/assets/` — generated images

### api-server (API Server)

Express 5 backend serving the REST API at `/api`.

- **Endpoints**:
  - `GET /api/healthz` — health check
  - `GET /api/appointments` — list appointments
  - `POST /api/appointments` — create appointment booking
  - `GET /api/appointments/:id` — get single appointment

### Database Schema

- **appointments** table: id, name, phone, email, service, preferredDate, message, status, createdAt

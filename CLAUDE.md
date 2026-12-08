# gym-management-web

Web app for the platform owner (super admin) and for gym and independent personal trainer owners.
Stack: React 19, Vite, HeroUI v3 (`@heroui/react`), Tailwind CSS 4, React Router 7, TypeScript (strict).

## UI rules

- Use HeroUI components for every interactive or form element: `Button`, `Input`, `TextField`, `Select`, `Form`, `Table`, `Modal`, `Link`, `Checkbox`.
- Do not use native `<button>`, `<input>`, `<select>`, `<textarea>`, `<table>`, `<form>`, `<a>` or `<dialog>`. ESLint reports them as errors.
- Exception: `<input type="file">` has no HeroUI equivalent. Keep it hidden and add `// eslint-disable-next-line no-restricted-syntax -- <reason>` above it.
- Layout and text elements (`div`, `section`, `header`, `main`, `p`, `span`, `h1`–`h3`, `ul`, `li`) are fine.
- Buttons use `onPress`, not `onClick`.
- Forms use HeroUI `Form` with `TextField`, `Label`, `Input` and `FieldError`.
- For HeroUI APIs, follow the `heroui-react` skill in `.claude/skills/heroui-react`. This is HeroUI v3. Do not use v2 patterns.
- Icons come from `@heroicons/react/24/outline`.
- Styling uses Tailwind classes. Avoid inline `style` unless there is no class equivalent.

## Reuse before creating

- Before creating a component, search `src/shared/components` and `src/modules/*/components`.
- Reusable UI goes in `src/shared/components`. UI that only one feature uses goes in `src/modules/<feature>/components`.
- If a shared component almost fits, extend it with a prop instead of creating a near-duplicate.

## Code conventions

- TypeScript strict mode. Do not use `any`.
- Call the API only through `src/shared/lib/api.ts` (`api<T>()`). Do not call `fetch` directly for API routes.
- Feature code lives in `src/modules/<feature>`. App shell, routes and guards live in `src/app`.
- UI text and code comments are in Brazilian Portuguese.

## Before finishing a task

- Run `npm run typecheck`.
- Run `npm run lint`.
- For larger changes, run `npm run build`.

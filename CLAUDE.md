# CLAUDE.md: Focus list

Personal task app. One user, phone and computer.

- TypeScript strict. No `any`.
- Rules live in `src/domain/` as pure functions. Pass "now" as a parameter. Never store urgency or matrix boxes.
- Write tests first for domain logic. Run `npm test` and `npm run build` before you say a task is done.
- Save only changed fields (PATCH). Never send a whole item to change it: another device can have newer data.
- A new field needs a check in `server/schema.ts`.
- Colors are CSS variables in `src/styles.css`. Red only means "do now", overdue, missed or delete.
- Every input has a label. Icon buttons have `aria-label`. Touch targets on phone are at least 44 px.
- Text in the app is simple English.

The database is `focus-list-v2`. Never point the app at `focus-list`: that is the data of the old version, with a different data model.

Ask before: a new library, a change of the data model or the matrix rules, anything that deletes user data.

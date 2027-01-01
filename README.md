# Melodify
Your Music. Your Mood. Your World.

Next.js, TypeScript, Tailwind CSS, PostgreSQL and Drizzle ORM.

## Setup
1. Install Node.js 20.9+ and PostgreSQL.
2. `npm install`
3. `npm run setup` (asks for your PostgreSQL password)
4. `npm run dev`

## Demo accounts (development only)
`demo@melodify.app` and `admin@melodify.app`, password `melodify123`.

## Deployment note
Uploads are saved to `storage/uploads` on local disk. Use a host with a persistent disk, or move uploads to object storage before deploying to Vercel.

Demo audio and artwork are generated placeholders.

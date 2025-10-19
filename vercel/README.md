Vercel serverless templates for RN-GraphQuiz

Files:
- `api/publish.js` - POST handler to accept `{ expr, meta?, samples?, domain?, level? }`. If `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` are set, the function inserts into Supabase `public_functions` table; otherwise returns a mock success response.
- `api/public-functions.js` - GET handler to return public functions from Supabase (if configured) or a static mock list.

How to use locally:
1. (Optional) Install dependencies for Supabase support:
   npm install @supabase/supabase-js

2. Deploy to Vercel: create a Vercel project in this repo and set environment variables if using Supabase:
   - SUPABASE_URL
   - SUPABASE_SERVICE_KEY

3. After deploy:
   - GET https://<your-vercel>/api/public-functions
   - POST https://<your-vercel>/api/publish

Note: these templates are minimal and intended for quick prototyping. For production you should add input validation, rate limiting, authentication, and persistent storage (Supabase or another DB).

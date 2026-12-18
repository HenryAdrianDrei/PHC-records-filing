# PHC Records – Front End

React front end for PHC's company records and filing system. Admins and the filing
team sign in, add companies, upload files and search/retrieve them.

## Run it

```bash
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:5173. With `VITE_USE_MOCK=true` (the default) it uses fake data stored
in your browser, so you can work without the back end.

Demo logins: `admin@phc.test / admin123` (admin) and `filing@phc.test / filing123` (filing team).

## Connect to the real back end

1. In `.env` set `VITE_USE_MOCK=false` and `VITE_API_URL` to the back end address.
2. Make sure the endpoints in `src/api/client.js` match what your back end offers.
   That file is the only place that talks to the API.
3. The back end must allow requests from `http://localhost:5173` (CORS).

## Structure

```
src/
  api/client.js    real API calls (edit endpoints here)
  api/mock.js      fake data for development
  auth/            login state and token
  components/      layout, file table
  pages/           Login, Dashboard, Companies, CompanyForm, CompanyProfile, Upload, Search
```

## Still to do

- User management screen (admin only)
- File preview, delete and edit file details
- Pagination for large result lists

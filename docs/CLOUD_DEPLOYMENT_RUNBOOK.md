# Cloud Deployment Runbook

Record of how the live deployment was set up, the values it uses, and the fixes for every
problem encountered. Use this when you need to redeploy, debug, or explain the project.

> **Never commit secrets.** `MONGODB_URI`, `JWT_SECRET`, Cloudinary keys, SMTP passwords, and
> API keys live only in the Render dashboard (and in local `backend/.env`, which is gitignored).

---

## 1. Live architecture

| Layer | Service | Source | Notes |
|---|---|---|---|
| Repository | GitHub | `Abrishcs/tendering-management-system` | branch `main` |
| Database | MongoDB Atlas | Free M0 cluster | database name `wsutendering` |
| API | Render | `backend/` | Node web service, `npm start` |
| Web app | Vercel | `web/` | Create React App, `build/` |
| Android | Local build / GitHub Releases | `mobile/` | points at the Render API |

### Live URLs (fill these in)

| What | URL |
|---|---|
| Web app | `https://<project>.vercel.app` |
| API base | `https://<service>.onrender.com` |
| Health check | `https://<service>.onrender.com/api/health` |
| GitHub repo | https://github.com/Abrishcs/tendering-management-system |

---

## 2. Environment variables

### Render (backend)

| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `NODE_VERSION` | `22` |
| `MONGODB_URI` | `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/wsutendering?retryWrites=true&w=majority` |
| `JWT_SECRET` | 96-char hex string (see command below) |
| `FRONTEND_URL` | the Vercel production URL |
| `CORS_ORIGINS` | `https://<project>.vercel.app,http://localhost:3000` |
| `CLOUDINARY_DISABLED` | `true`, or `false` with the three keys below |
| `CLOUDINARY_CLOUD_NAME` | optional |
| `CLOUDINARY_API_KEY` | optional |
| `CLOUDINARY_API_SECRET` | optional |
| `GEMINI_API_KEY` | optional (AI assistant / anti-corruption analysis) |
| `SMTP_*` | optional — **blocked on Render Free**, see section 7 |

Do **not** set `PORT`; Render injects it (usually `10000`) and `backend/server.js` reads
`process.env.PORT`.

Generate the JWT secret:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Vercel (web)

| Key | Value |
|---|---|
| `REACT_APP_API_URL` | `https://<service>.onrender.com` (no trailing slash) |
| `CI` | `false` (otherwise ESLint warnings fail the CRA build) |
| `GENERATE_SOURCEMAP` | `false` (optional, faster builds) |
| `NODE_OPTIONS` | `--max-old-space-size=4096` (only if the build runs out of memory) |

`REACT_APP_*` values are baked in at build time. Changing one requires a **redeploy**, not just
saving the variable.

### Render settings used

| Field | Value |
|---|---|
| Root Directory | `backend` |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |
| Instance Type | Free |
| Region | Frankfurt (EU Central) |

### Vercel settings used

| Field | Value |
|---|---|
| Root Directory | `web` |
| Framework Preset | Create React App |
| Build Command | `npm run build` |
| Output Directory | `build` |

`web/vercel.json` rewrites all routes to `index.html` so React Router works on refresh.

---

## 3. First-time setup (what was done)

1. **Clean repository**
   - Created an orphan `main` with a single initial commit.
   - Pushed to the new GitHub repo (the old remote was a different repository).
   - Removed `backend/uploads/` from tracking: 514 sample PDFs, ~801 MB, already covered by
     `.gitignore`. Files remain on disk but are not in git.

2. **MongoDB Atlas**
   - Free M0 cluster on AWS, region Frankfurt (`eu-central-1`).
   - Database user with read/write privileges.
   - Network Access allowing `0.0.0.0/0` (see the `/0` input issue in section 6).
   - Connection string includes the database name `/wsutendering`.

3. **Seed the cloud database** (the app ships code, not data)

   ```powershell
   cd "C:\Users\Administrator\OneDrive\final projuct\wsu-tendering-system22\wsu-tendering-system\backend"
   $env:MONGODB_URI="mongodb+srv://<user>:<password>@<cluster>.mongodb.net/wsutendering?retryWrites=true&w=majority"
   node seed-database.js
   ```

   This **deletes existing data first**. Run it only on a fresh/empty database. It creates
   9 users, 4 tenders, 3 bids, 3 payments, 2 complaints, 3 documents.

4. **Render**
   - Web Service from the GitHub repo, root `backend`.
   - Environment variables from section 2.
   - Deployed, then verified `/api/health` and `/api/tenders`.

5. **Vercel**
   - Imported the same repo, root `web`, env var pointing at Render.
   - Deployed, then added the Vercel origin to `FRONTEND_URL` / `CORS_ORIGINS` on Render and
     redeployed the backend.

6. **Local development**
   - MongoDB Community service, database `wsutendering`, seeded with the same script.
   - Backend on `http://localhost:5000`, web on `http://localhost:3000`.
   - `web/src/setupProxy.js` proxies `/api` and `/uploads` to port 5000.

---

## 4. Demo accounts

`seed-database.js` creates all users with password **`password`**:

| Role | Email |
|---|---|
| Admin | `admin@wsu.edu.et` |
| Purchasing Officer | `purchase@wsu.edu.et` |
| Finance Officer | `finance@wsu.edu.et` |
| Committee Member | `committee@wsu.edu.et` |
| Technical Evaluator | `technical@wsu.edu.et` |
| Bidders | `bidder1@company.com`, `bidder2@company.com`, `bidder3@company.com` |

**Change the admin password before sharing the link publicly.** Anyone who reads
`seed-database.js` knows the credentials.

---

## 5. Verification checklist

Run these after every backend deploy:

```powershell
curl.exe -sS https://<service>.onrender.com/api/health
# {"success":true,"message":"Backend is working!"}

curl.exe -sS https://<service>.onrender.com/api/tenders
# JSON array with 4 tenders -> DB connection is good
```

Then in the browser:

1. Web app loads and shows public tenders.
2. Login with the admin account.
3. Dashboard, tender details, notification bell (Socket.IO) work.
4. Hard refresh keeps you logged in (token is in `sessionStorage`).

> `/api/health` does **not** touch the database. It can return success while Atlas is
> unreachable. Always check `/api/tenders` too.

---

## 6. Troubleshooting (real issues hit during setup)

### `Operation tenders.find() buffering timed out after 10000ms`

Mongoose has no database connection, so it queued the query for 10 s. The health endpoint still
works because it does not use the DB.

1. Render → **Logs** → find `MongoDB connection error:` at startup.
2. Check `MONGODB_URI` in Render:
   - exact name (not `MONGODB_URL`), no quotes, no spaces/newlines;
   - password placeholder replaced;
   - database name `/wsutendering` before the `?`;
   - special characters in the password URL-encoded (`@` -> `%40`, `#` -> `%23`, `%` -> `%25`).
3. Check Atlas: cluster Active, user exists, Network Access entry Active.
4. Fix, then **Manual Deploy -> Clear build cache & deploy**.

### `querySrv ENODATA _mongodb._tcp.<cluster>.mongodb.net`

The SRV record does not exist for that hostname — usually a placeholder (`cluster0.xxxxx`) or a
deleted/recreated cluster. Copy the string from Atlas **Connect -> Drivers**, do not retype it.

Verify DNS:

```powershell
Resolve-DnsName -Type SRV "_mongodb._tcp.<cluster>.mongodb.net"
Resolve-DnsName -Type SRV "_mongodb._tcp.<cluster>.mongodb.net" -Server 1.1.1.1
```

If public DNS works but the local one does not, change the PC DNS to `1.1.1.1` / `8.8.8.8`, or
use the standard (non-SRV) string:

```
mongodb://host1:27017,host2:27017,host3:27017/wsutendering?ssl=true&authSource=admin&retryWrites=true&w=majority
```

### Atlas rejects `0.0.0.0/0`

The value is valid; the input usually contains a paste artifact. Use the **Allow access from
anywhere** button, or add two entries instead:

- `0.0.0.0/1`
- `128.0.0.0/1`

Together they cover all IPv4 addresses without the `/0` special case.

### CORS errors in the browser console

The origin must match exactly. Add the Vercel production domain (and any preview domain you
use) to `CORS_ORIGINS` and `FRONTEND_URL`, then redeploy Render. No trailing slash.

### Vercel build fails on ESLint warnings

Set `CI=false` in Vercel environment variables. CRA treats warnings as errors when `CI=true`.

### Vercel build runs out of memory

Set `NODE_OPTIONS=--max-old-space-size=4096`. The production build of this app is large; it was
verified locally with that setting.

### Git push: `RPC failed; curl 55 ... Connection was reset`

Transient network reset while uploading. Retry the push; it succeeded on a later attempt. For
large pushes, `git config http.version HTTP/1.1` and `http.postBuffer 524288000` help.

---

## 7. Free-tier limitations to remember

| Limitation | Effect | Workaround |
|---|---|---|
| Render Free sleeps after 15 min idle | First request takes ~60 s | Wake it before a demo; upgrade for always-on |
| Render Free filesystem is ephemeral | Uploaded PDFs/images disappear on restart | Set `CLOUDINARY_DISABLED=false` + Cloudinary keys |
| Render Free blocks SMTP ports 465/587 | Email sending fails on the free plan | Use an HTTP email API (Resend/Brevo) or a paid instance |
| Atlas M0 has 512 MB storage | Enough for a demo, not for production data | Upgrade the cluster |
| `0.0.0.0/0` opens the DB to the internet | Password is the only protection | Use a strong password; restrict IPs when Render has static egress |

---

## 8. Security TODOs before making the repo public/pinned

- [ ] Change the seeded `admin` password (all demo users currently use `password`).
- [ ] Remove or gate the offline demo login in
      `web/src/components/auth/AuthContext.js` — it accepts `admin@wsu.edu.et` / `password`
      with a `mock-admin-token` when the backend is unreachable.
- [ ] Confirm `.env`, `node_modules`, `backend/uploads`, and APK/AAB files are not tracked
      (`.gitignore` covers them; verify with `git status`).
- [ ] Rotate any credential that ever lived in old scripts or the previous repo.
- [ ] Keep `MONGODB_URI`, `JWT_SECRET`, Cloudinary and SMTP secrets in the Render dashboard only.

---

## 9. Routine operations

### Deploy a code change

```powershell
git add .
git commit -m "your message"
git push origin main
```

Render and Vercel auto-deploy from `main`. Watch the Render **Logs** and Vercel **Build Logs**.

### Change a backend env var

Render -> Environment -> edit -> Save. A new deploy starts automatically; confirm in **Events**.

### Change the backend URL used by the web app

Vercel -> Settings -> Environment Variables -> update `REACT_APP_API_URL` -> **Redeploy**
(the value is compiled into the JS bundle).

### Run locally

```powershell
# terminal 1
cd backend
npm install
npm start          # http://localhost:5000

# terminal 2
cd web
npm install
npm start          # http://localhost:3000 (proxies /api to :5000)
```

### Seed / reset the database

```powershell
cd backend
$env:MONGODB_URI="<atlas-uri>"
node seed-database.js
```

### Test the connection string without changing data

```powershell
cd backend
$env:MONGODB_URI="<atlas-uri>"
node -e "const m=require('mongoose');m.connect(process.env.MONGODB_URI,{serverSelectionTimeoutMS:8000}).then(async()=>{await m.connection.db.admin().ping();console.log('CONNECT OK');process.exit(0)}).catch(e=>{console.error('FAIL:',e.message);process.exit(1)})"
```

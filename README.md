# FrostBite

FrostBite is a full-stack ice cream ordering web app built with a React/Vite frontend and a Node.js/Express backend. It supports customer registration, owner registration, product browsing, cart management, checkout, owner product management, and MongoDB storage.

## Tech Stack

- Frontend: React, Vite, React Router, Axios
- Backend: Node.js, Express.js, Mongoose
- Database: MongoDB Atlas
- Authentication: JWT, Google auth support
- Hosting recommendation: Vercel for frontend, Render/Railway for backend

## Project Structure

```txt
.
├── frontend/          # React + Vite client app
├── backend/           # Express API server
│   ├── models/        # Mongoose models
│   ├── uploads/       # Uploaded product images
│   └── server.js      # Main backend server
└── README.md
```

## Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend development server usually runs at:

```txt
http://localhost:5173
```

## Backend Setup

```bash
cd backend
npm install
npm start
```

The backend currently runs at:

```txt
http://localhost:5000
```

## Environment Variables

For production hosting, do not keep secrets directly inside the code. Use environment variables instead.

Recommended backend variables:

```env
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_long_random_secret
PORT=5000
```

Recommended frontend variable:

```env
VITE_API_URL=https://your-backend-url.onrender.com
```

In the frontend API file, use:

```js
baseURL: import.meta.env.VITE_API_URL
```

instead of:

```js
baseURL: "http://localhost:5000"
```

## Build Frontend

```bash
cd frontend
npm run build
```

The production build is created inside:

```txt
frontend/dist
```

## Deploy Frontend On Vercel

1. Push this project to GitHub.
2. Open Vercel and import the GitHub repository.
3. Use these settings:

```txt
Framework Preset: Vite
Root Directory: frontend
Build Command: npm run build
Output Directory: dist
Install Command: npm install
```

4. Add this environment variable after hosting the backend:

```txt
VITE_API_URL=https://your-backend-url.onrender.com
```

5. Click Deploy.

Vercel will give a live frontend URL like:

```txt
https://your-project.vercel.app
```

## Deploy Backend

A simple backend hosting option is Render.

Use these settings:

```txt
Root Directory: backend
Build Command: npm install
Start Command: npm start
```

Add environment variables in Render:

```txt
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_long_random_secret
```

After deployment, copy the Render backend URL and add it to Vercel as `VITE_API_URL`.

## Important Notes

- Hosted frontends cannot call `http://localhost:5000`; they must call the deployed backend URL.
- Change any exposed MongoDB password before pushing the repository publicly.
- Uploaded files in `backend/uploads` may not persist forever on free backend hosts. For production, use Cloudinary, S3, or another file storage service.

## Scripts

Frontend:

```bash
npm run dev
npm run build
npm run preview
```

Backend:

```bash
npm start
npm run dev
```

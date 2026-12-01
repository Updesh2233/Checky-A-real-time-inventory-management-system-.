# Backend setup

The API requires MongoDB and does not start if it cannot connect, so write operations cannot appear to succeed while the database is unavailable.

1. Install and start MongoDB locally, or create a MongoDB Atlas database.
2. Copy `.env.example` to `.env`.
3. Set `MONGO_URL` in `.env` to your MongoDB connection string. Keep credentials private; `.env` is ignored by Git.
4. Start the API with `npm install` and `npm run dev`.

The default example connects to a local MongoDB database named `checky`. For Atlas, replace it with the connection string from your cluster and ensure your IP is allowed in Atlas Network Access.

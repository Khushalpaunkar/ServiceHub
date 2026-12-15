const session = require('express-session');
const { MongoStore } = require('connect-mongo');

function buildSession(app) {
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);

  app.use(
    session({
      name: 'servicehub.sid',
      secret: process.env.SESSION_SECRET || 'insecure-dev-secret-change-me',
      resave: false,
      saveUninitialized: false,
      store: MongoStore.create({
        mongoUrl: process.env.MONGODB_URI,
        collectionName: 'sessions',
        ttl: 60 * 60 * 24 * 7, // 7 days
        autoRemove: 'native',
      }),
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProd,
        maxAge: 1000 * 60 * 60 * 24 * 7,
      },
    })
  );
}

module.exports = buildSession;

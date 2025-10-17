const express = require('express');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const csrf = require('csurf');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const hpp = require('hpp');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');
const passport = require('passport');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Import the new database configuration
const { userDB, adminDB } = require('./config/database');
const { configureFacebookStrategy } = require('./config/facebookStrategy');

app.set('trust proxy', 1);

// =========================================================================
// 1. BASIC MIDDLEWARE (CAN RUN BEFORE DB CONNECTION)
// =========================================================================

// Body parsing middleware
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Cookie parser (needed for CSRF)
app.use(cookieParser());

// CORS
app.use(cors({
  origin: ['https://instabot.brainyvoyage.com', 'https://6da114665990.ngrok-free.app', 'http://localhost:3000'],
  credentials: true
}));

// =========================================================================
// 2. SECURITY MIDDLEWARE
// =========================================================================

// Security Middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdnjs.cloudflare.com"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://connect.facebook.net",],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'",
        "https://connect.facebook.net", // Add for Facebook API calls
        "https://graph.facebook.com",   // Add Facebook Graph API
        "https://api.instagram.com",    // For Instagram integration
        "https://graph.instagram.com", // Instagram api
        "https://www.facebook.com", // Add this for Facebook OAuth and status calls
        "https://web.facebook.com"
      ],
      scriptSrcElem: [
        "'self'", 
        "'unsafe-inline'",
        "https://cdnjs.cloudflare.com",  // Add if you use Font Awesome JS
        "https://connect.facebook.net",
        "https://www.facebook.com",
        "https://fonts.googleapis.com",
      ],
      frameSrc: [
        "'self'",
        "https://www.facebook.com",
        "https://web.facebook.com",
        "https://staticxx.facebook.com" // Add for Facebook iframes
      ],
      childSrc: [
        "'self'",
        "https://www.facebook.com",
        "https://web.facebook.com"
      ],
      manifestSrc: ["'self'"]
    }
  },
  crossOriginEmbedderPolicy: false
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// Data sanitization
app.use(mongoSanitize());
app.use(xss());
app.use(hpp());

// =========================================================================
// 3. DATABASE CONNECTION CHECK & SESSION SETUP
// =========================================================================

// Wait for both databases to connect before starting server
Promise.all([
  new Promise((resolve) => userDB.once('connected', resolve)),
  new Promise((resolve) => adminDB.once('connected', resolve))
]).then(() => {
  console.log('✅ Both user and admin databases connected successfully');

  // Session configuration - UPDATED for separate databases
  app.use(session({
    name: 'instabot.sid',
    secret: process.env.SESSION_SECRET || 'your-secret-key-change-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000,
      sameSite: 'lax',
    },
    store: MongoStore.create({
      // Use user database for sessions since it's the main app
      client: userDB.getClient(),
      dbName: 'instabot_users',
      collectionName: 'sessions',
      ttl: 24 * 60 * 60,
      autoRemove: 'native'
    })
  }));

  // =========================================================================
  // 3.1 PASSPORT INITIALIZATION (FACEBOOK AUTH)
  // =========================================================================

  // Initialize Passport
  app.use(passport.initialize());
  app.use(passport.session());

  // Configure Facebook Strategy
  configureFacebookStrategy(passport);

  // Passport serialization
  passport.serializeUser((user, done) => {
    done(null, user._id);
  });

  passport.deserializeUser(async (id, done) => {
    try {
      const User = require('./models/User');
      const user = await User.findById(id);
      done(null, user);
    } catch (error) {
      done(error, null);
    }
  });

  // =========================================================================
  // 4. CSRF PROTECTION
  // =========================================================================

  // CSRF protection
  const csrfProtection = csrf({ 
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax'
    }
  });

  // Apply CSRF to all routes except static files
  app.use(csrfProtection);

  // Serve static files
  app.use(express.static(path.join(__dirname, '../client/public')));

  // =========================================================================
  // 5. CSRF TOKEN ENDPOINT
  // =========================================================================

  app.get('/api/csrf-token', (req, res) => {
    res.json({
      success: true,
      csrfToken: req.csrfToken()
    });
  });

  // =========================================================================
  // 6. ROUTES
  // =========================================================================

  // Auth routes (regular user authentication + Facebook)
  app.use('/api/auth', require('./routes/auth'));

  // Admin routes (separate admin authentication)
  app.use('/api/admin', require('./routes/admin'));

  // =========================================================================
  // 7. PAGE ROUTES
  // =========================================================================

  // Regular user pages
  app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/views/auth/login.html'));
  });

  app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/views/auth/login.html'));
  });

  app.get('/signup', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/views/auth/signup.html'));
  });

  app.get('/verify-otp', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/views/auth/verify-otp.html'));
  });

  app.get('/forgot-password', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/views/auth/forgot-password.html'));
  });

  app.get('/reset-password', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/views/auth/reset-password.html'));
  });

  app.get('/dashboard', (req, res) => {
    if (!req.session.user) {
      return res.redirect('/');
    }
    res.sendFile(path.join(__dirname, '../client/views/dashboard.html'));
  });

  app.get('/facebook-login', (req, res) => {
      if (!req.session.user) {
          return res.redirect('/');
      }
      res.sendFile(path.join(__dirname, '../client/views/facebook-login.html'));
  });



  

  // Admin pages
  app.get('/admin/login', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/views/admin-login.html'));
  });

  app.get('/admin/dashboard', (req, res) => {
    if (!req.session.admin) {
      return res.redirect('/admin/login');
    }
    res.sendFile(path.join(__dirname, '../client/views/admin-dashboard.html'));
  });

  // =========================================================================
  // 8. ERROR HANDLING
  // =========================================================================

  app.use((err, req, res, next) => {
    if (err.code === 'EBADCSRFTOKEN') {
      console.log('CSRF Token Error:', err.message);
      return res.status(403).json({ 
        success: false, 
        message: 'Invalid CSRF token. Please refresh the page and try again.' 
      });
    }
    
    // Handle Facebook authentication errors
    if (err.oauthError || err.name === 'FacebookStrategyError') {
      console.log('Facebook OAuth Error:', err);
      return res.redirect('/login?error=facebook_auth_failed');
    }
    
    console.error('Server Error:', err.stack);
    res.status(500).json({ 
      success: false, 
      message: 'Something went wrong!' 
    });
  });

  // =========================================================================
  // 9. START SERVER
  // =========================================================================

  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`🔐 Facebook OAuth configured with scopes: ${process.env.FACEBOOK_SCOPES}`);
  });

}).catch((err) => {
  console.error('❌ Fatal: Database connection failed:', err);
  process.exit(1);
});

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down server gracefully...');
  try {
    await userDB.close();
    await adminDB.close();
    console.log('✅ Databases disconnected');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error during shutdown:', err);
    process.exit(1);
  }
});
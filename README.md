# ServiceHub

**Tagline:** Find. Connect. Book.  
Local services discovery and booking marketplace for **Nagpur, Maharashtra, India**.

ServiceHub is a full-stack MVC web app where customers can discover local professionals, compare services, and submit booking requests. Providers manage profiles/services/bookings, and admins manage approvals, categories, users, and platform monitoring.

## Tech Stack
- **Frontend:** EJS, HTML5, CSS3, Vanilla JavaScript
- **Backend:** Node.js, Express.js (MVC)
- **Database:** MongoDB Atlas (or local MongoDB) + Mongoose
- **Auth/Security:** express-session, connect-mongo, bcryptjs, helmet, express-rate-limit, CSRF protection, express-validator
- **Other:** dotenv, express-flash, express-ejs-layouts, method-override, morgan

## Project Structure
- server.js - app entry (loads env, connects DB, starts server)
- src/app.js - Express app setup (middleware, routes, errors)
- src/config/ - DB/session/seed config
- src/models/ - Mongoose schemas (User, ProviderProfile, Category, Service, Booking, Review)
- src/controllers/ - route handlers
- src/routes/ - Express routers
- src/middleware/ - auth/role, csrf, validation, error handling
- src/services/ - booking overlap/transition rules, dashboard stats
- src/utils/ - helpers/constants
- iews/ - EJS views (layouts/partials/pages)
- public/ - CSS/JS/static assets

## Setup
1. Install dependencies:
   `ash
   npm install
   `
2. Create env file:
   `ash
   copy .env.example .env
   `
   (or create .env manually on non-Windows shells)

3. Configure .env:
   - Set MONGODB_URI to your MongoDB Atlas connection string (or local MongoDB URI)
   - Set a strong SESSION_SECRET
   - Optionally set admin seed credentials

   Atlas format:
   `env
   MONGODB_URI=mongodb+srv://<db_username>:<db_password>@<cluster>.mongodb.net/servicehub?retryWrites=true&w=majority
   `

4. Seed demo data (recommended for demo/testing):
   `ash
   npm run seed
   `

5. Start the app:
   `ash
   npm run dev
   `

6. Open:
   - http://localhost:5000

## Demo Accounts (after 
pm run seed)
- **Admin:** dmin@servicehub.local / Admin@12345 (or values from .env)
- **Customer:** arav.mehta@demo.servicehub.local / Demo@12345
- **Provider:** ajesh.sharma@demo.servicehub.local / Demo@12345

## Demo Data (Clearly Labeled)
The seed script creates **sample/demo records for Nagpur**:
- 10 service categories
- 10 demo providers (approved, marked isDemo)
- multiple services with INR pricing
- demo customers
- sample bookings across statuses (Pending/Accepted/Rejected/In Progress/Completed/Cancelled)
- sample reviews (only for completed bookings)

Demo provider records are for demonstration only and are **not real verified professionals**.

## MVP Features
### Customer
- Register/login/logout
- Browse/search/filter services and providers (category/locality)
- View provider/service details
- Submit booking requests
- View booking history/details
- Cancel eligible bookings (Pending/Accepted)
- Submit review for own completed booking (one per booking)

### Provider
- Register/login
- Create/update provider profile
- Create/edit/pause/delete (or pause when in-use) services
- Set pricing/duration/category
- View booking requests
- Accept/reject/update booking status (own bookings only)

### Admin
- Admin login/dashboard stats
- View users and activate/deactivate users
- View providers and approve/reject providers
- Manage service categories (add/edit/hide/delete unused)
- Monitor bookings

## Booking Rules Implemented
- Statuses: Pending, Accepted, Rejected, In Progress, Completed, Cancelled
- Server-side role authorization for booking actions
- Customers can book only active services from approved providers
- Providers manage only their own bookings
- Overlap prevention for same provider/time slot on blocking statuses (Pending, Accepted, In Progress)
- Reviews allowed only for the customer's own completed bookings

## Notes
- Run 
pm run seed whenever you want to reset/recreate demo records.
- If using the provided Atlas cluster, ensure your Atlas IP access/network rules allow your machine.
- Never commit .env or real credentials.

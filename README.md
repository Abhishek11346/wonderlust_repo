# 🌍 Wonderlust

**Full-Stack Vacation Rental & Booking Platform**

Wonderlust is a server-side rendered vacation rental web application where users can explore stays, filter by category/location/price/amenities, view interactive maps, leave star-rated reviews, save wishlists, book properties, and complete payments using **Razorpay Test Mode (INR)** with printable receipts.

---

## 🌟 Key Features

- **🔍 Search, Filters & Sorting**: Search across titles, locations, and countries (`?q=`), filter by category, country dropdown, min/max price, minimum guests, and amenities (`$all`), sort by newest, price low-to-high, price high-to-low, or top rated, with pagination (`9` per page).
- **🏷️ Category Icon Bar**: Quick browsing across `Trending`, `Rooms`, `Iconic Cities`, `Mountains`, `Castles`, `Amazing Pools`, `Arctic`, `Farms`, and `Camping`.
- **🧾 Live GST Toggle**: Switch displayed nightly prices between base price and tax-inclusive total (`+18% GST`).
- **🏠 Listings Management (CRUD)**: Create, edit, and delete listings with owner authorization, property details (`maxGuests`, `bedrooms`, `bathrooms`, `amenities`), and Joi request validation.
- **🖼️ Multi-Image Uploads & Carousel**: Upload up to 5 images per listing to **Cloudinary**, view them in a Bootstrap carousel, remove selected images on edit, and automatically clean up deleted assets from Cloudinary.
- **🗺️ Interactive Maps & Geocoding**: Displays property locations with **Leaflet + OpenStreetMap** using coordinates geocoded via the free **Nominatim** API (with non-blocking fallback).
- **📅 Bookings & Reservations**: Reserve dates with a **15-minute checkout hold**, server-side and client-side overlap detection, live subtotal + 18% GST breakdown, **My Trips** & **Host Bookings** dashboards, status filters, host earnings summary, and cancellation.
- **💳 Razorpay Test Mode Payments (INR)**: Creates real Razorpay Orders server-side, opens Razorpay Checkout, verifies payment signatures with **HMAC-SHA256** (`crypto.timingSafeEqual`), generates printable receipts, and tracks refunded status on cancelled paid bookings.
- **❤️ Wishlist / Favorites**: Save and remove favorite listings from cards or detail pages and manage them at `/wishlist`.
- **⭐ Reviews & Ratings**: Post, edit, and delete star-rated reviews (author-only edit/delete controls) with timestamps, average ratings, and review counts.
- **🔐 Email-Based Authentication & Profile**: Sign up, log in with **email and password** (`passport-local-mongoose` + persistent `connect-mongo` sessions), log out, view account stats and listings at `/profile`, and change password securely.

---

## 🛠️ Tech Stack

### Backend & Rendering (SSR)
- **Runtime & Framework**: Node.js + Express 5 (`express`)
- **Templating**: EJS + `ejs-mate` *(backend and UI are served together from one server — no separate React/Vite client)*
- **Database & Sessions**: MongoDB + Mongoose 8 (`mongoose`), `express-session`, `connect-mongo`
- **Authentication**: Passport (`passport`, `passport-local`, `passport-local-mongoose`) with email as login identifier
- **Validation & Security**: Joi (`joi`), `method-override`, `connect-flash`, `dotenv`, built-in `crypto` (HMAC-SHA256)
- **File Uploads**: Multer + Cloudinary (`multer`, `multer-storage-cloudinary`, `cloudinary`)
- **Payments**: Razorpay Orders REST API (via built-in `fetch`) + Razorpay Checkout

### UI & Browser Libraries (CDN)
- **Styling & Icons**: Bootstrap 5.3, Font Awesome 7, Google Fonts (`Plus Jakarta Sans`)
- **Maps**: Leaflet 1.9 + OpenStreetMap tiles
- **Ratings**: Starability CSS (`public/css/rating.css`)

---

## 📁 Project Structure

```text
41_WONDERLUST/
├── controllers/              # Route handlers (business logic)
│   ├── bookings.js           # Bookings, holds, Razorpay orders/verification, receipts
│   ├── listings.js           # Search, filters, pagination, CRUD, geocoding
│   ├── reviews.js            # Create, edit, delete reviews
│   └── users.js              # Auth, wishlist, profile, password change
│
├── models/                   # Mongoose schemas
│   ├── booking.js            # Booking, payment status, holds, tax breakdown
│   ├── listing.js            # Listing details, images, category, amenities, GeoJSON
│   ├── review.js             # Rating, comment, author, timestamps
│   └── user.js               # Username, unique email, savedListings, Passport plugin
│
├── routes/                   # Express route definitions
│   ├── booking.js            # Booking, payment, receipt & cancel routes
│   ├── listing.js            # Listing CRUD & image upload routes
│   ├── review.js             # Nested review routes
│   └── user.js               # Signup, login, logout, wishlist & profile routes
│
├── views/                    # Server-side EJS templates
│   ├── includes/             # navbar.ejs, footer.ejs, flash.ejs
│   ├── layouts/              # boilerplate.ejs
│   ├── listings/             # index, show, new, edit, editReview
│   ├── users/                # login, signup, bookings, pay, receipt, wishlist, profile
│   └── error.ejs             # Error display page
│
├── public/                   # Static browser assets
│   ├── css/                  # style.css, rating.css
│   └── js/                   # script.js (Bootstrap form validation)
│
├── utils/                    # Shared helpers
│   ├── cloudinaryHelper.js   # Safe Cloudinary image deletion
│   ├── constants.js          # Categories, icons & amenities list
│   ├── ExpressError.js       # Custom error class
│   ├── geocode.js            # Nominatim geocoding helper
│   ├── payment.js            # Razorpay order creation & HMAC verification
│   └── wrapAsync.js          # Async error wrapper
│
├── init/                     # Database seed scripts
│   ├── data.js               # 29 tagged sample listings with coordinates
│   └── index.js              # Seed runner (npm run seed)
│
├── app.js                    # Express app entrypoint & session/Passport setup
├── cloudConfig.js            # Cloudinary & Multer storage config
├── middleware.js             # Auth, ownership & Joi validation middleware
├── schema.js                 # Joi validation schemas
├── .env.example              # Environment variable template
├── .gitignore
├── package.json
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** (v18 or higher — required for built-in `fetch` and `AbortSignal.timeout`)
- **npm** (v9 or higher)
- **MongoDB** (local instance or MongoDB Atlas cluster)
- **Cloudinary** account *(for listing image uploads)*
- **Razorpay** account in **Test Mode** *(for INR test checkout)*

### Installation & Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/Abhishek11346/wonderlust_repo.git
   cd wonderlust_repo
   ```

2. **Install dependencies**
   ```bash
   npm install --legacy-peer-deps
   ```
   > **Note:** `--legacy-peer-deps` is required because `multer-storage-cloudinary@4.0.0` specifies a peer dependency on `cloudinary@1.x`, while this project uses `cloudinary@2.7.0`.

3. **Configure environment variables**
   Copy `.env.example` to `.env` and fill in your values:
   ```bash
   cp .env.example .env
   ```
   *(On Windows PowerShell: `Copy-Item .env.example .env`)*

   | Variable | Description | Default / Example |
   |---|---|---|
   | `CLOUD_NAME` | Cloudinary cloud name | *(from Cloudinary Dashboard)* |
   | `CLOUD_API_KEY` | Cloudinary API key | *(from Cloudinary Dashboard)* |
   | `CLOUD_API_SECRET` | Cloudinary API secret | *(from Cloudinary Dashboard)* |
   | `MONGO_URL` | MongoDB connection string | `mongodb://localhost:27017/wonderlust` |
   | `SESSION_SECRET` | Express session signing secret | Strong random string |
   | `PORT` | Server port | `3000` |
   | `RAZORPAY_KEY_ID` | Razorpay **Test Mode** Key ID | `rzp_test_...` |
   | `RAZORPAY_KEY_SECRET` | Razorpay **Test Mode** Key Secret | *(from Razorpay Dashboard)* |

4. **Seed sample listings *(optional — clears existing listings)***
   ```bash
   npm run seed
   ```

5. **Start the server**
   ```bash
   npm start
   ```
   Open **http://localhost:3000/listings** in your browser *(visiting `/` redirects to `/listings`)*.

---

## 🔌 Route Reference

### Auth, Wishlist & Profile
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/signup` | Render signup form |
| `POST` | `/signup` | Register user (username, unique email, password) & auto-login |
| `GET` | `/login` | Render email/password login form |
| `POST` | `/login` | Authenticate user with email & password |
| `GET` | `/logout` | End session & log out |
| `GET` | `/wishlist` | View saved favorite listings *(auth required)* |
| `POST` | `/listings/:id/favorite` | Toggle listing in user's wishlist *(auth required)* |
| `GET` | `/profile` | View account stats, own listings & password form *(auth required)* |
| `POST` | `/profile/password` | Change current user's password *(auth required)* |

### Listings
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/listings` | Browse listings with `?q=`, `category`, `country`, `minPrice`, `maxPrice`, `guests`, `amenities`, `sort`, `page` |
| `GET` | `/listings/new` | Render create listing form *(auth required)* |
| `POST` | `/listings` | Create listing with up to 5 images & geocoding *(auth required)* |
| `GET` | `/listings/:id` | Show listing details, carousel, map, booking widget & reviews |
| `GET` | `/listings/:id/edit` | Render edit listing form *(owner only)* |
| `PATCH` | `/listings/:id` | Update listing, add/remove images & re-geocode if needed *(owner only)* |
| `DELETE` | `/listings/:id` | Delete listing, associated reviews/bookings & Cloudinary images *(owner only)* |

### Reviews
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/listings/:id/reviews` | Add a star-rated review *(auth required)* |
| `GET` | `/listings/:id/reviews/:reviewId/edit` | Render edit review form *(author only)* |
| `PATCH` | `/listings/:id/reviews/:reviewId` | Update review *(author only)* |
| `DELETE` | `/listings/:id/reviews/:reviewId` | Delete review *(author only)* |

### Bookings & Razorpay Payments
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/bookings` | View **My Trips** & **Host Bookings** (`?tab=trips\|host&status=all\|pending_payment\|confirmed\|cancelled`) |
| `POST` | `/listings/:id/bookings` | Create a 15-minute `pending_payment` booking hold & redirect to checkout |
| `GET` | `/bookings/:bookingId/pay` | Render Razorpay checkout page *(guest only)* |
| `POST` | `/bookings/:bookingId/pay/razorpay/order` | Create Razorpay order (INR, paise) *(guest only)* |
| `POST` | `/bookings/:bookingId/pay/razorpay/verify` | Verify HMAC-SHA256 signature & confirm booking *(guest only)* |
| `GET` | `/bookings/:bookingId/receipt` | View printable payment receipt *(guest or host)* |
| `PATCH` | `/bookings/:bookingId/cancel` | Cancel booking (marks paid bookings as `refunded`) *(guest or host)* |

---

## 💻 Usage Example

1. Open **http://localhost:3000/listings**.
2. Create an account at **`/signup`** (or log in at **`/login`** using your **email** and password).
3. Browse by category icon (e.g., **Mountains**, **Amazing Pools**, **Castles**), or open **Filters** to combine price range, country, guests, amenities, and sorting. Toggle **Display total after taxes** to see 18% GST totals.
4. Open a listing owned by another user, pick **Check-in / Check-out / Guests**, inspect the live price breakdown, and click **Reserve**.
5. On `/bookings/:bookingId/pay`, click **Pay with Razorpay** *(with `rzp_test_...` keys in `.env`, select **Netbanking** or **Wallet** → **Success** for quick test completion without a card or phone)*.
6. View and print your booking receipt at `/bookings/:bookingId/receipt`, and manage reservations from **`/bookings`**.

---

## 📄 License

Distributed under the **ISC License**.

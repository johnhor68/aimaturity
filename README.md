# Neo-Brutalism Sign In Form with Supabase

A modern authentication interface with Neo-Brutalism design, powered by Supabase for user management.

## Features

- ✅ Email/Password Authentication
- ✅ Google OAuth Sign-In
- ✅ Role-Based Access Control (Admin/User)
- ✅ Supabase Backend Integration
- ✅ Persistent Sessions
- ✅ Neo-Brutalism Design Theme

## Setup Instructions

### 1. Supabase Configuration

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to Project Settings > API
3. Copy your project URL and anon key
4. Create a `.env` file in the root directory:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_GOOGLE_CLIENT_ID=your_google_client_id_here
```

### 2. Database Setup

Run the migration file in your Supabase SQL Editor:

1. Go to your Supabase Dashboard
2. Navigate to SQL Editor
3. Copy the contents of `supabase/migrations/create_user_profiles.sql`
4. Paste and run the SQL

This will create:
- `user_profiles` table with role management
- Row Level Security (RLS) policies
- Indexes for performance

### 3. Google OAuth Setup (Optional)

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project or select existing
3. Enable Google+ API
4. Create OAuth 2.0 credentials
5. Add authorized JavaScript origins:
   - `http://localhost:5173` (for development)
   - Your production domain
6. Add authorized redirect URIs:
   - `http://localhost:5173`
   - Your production domain
7. Copy the Client ID and add to `.env`

### 4. Install Dependencies

```bash
npm install
```

### 5. Run Development Server

```bash
npm run dev
```

## Project Structure

```
├── src/
│   ├── lib/
│   │   └── supabase.ts          # Supabase client configuration
│   ├── App.tsx                   # Main application component
│   └── main.tsx                  # Application entry point
├── supabase/
│   └── migrations/
│       └── create_user_profiles.sql  # Database schema
├── .env                          # Environment variables
└── README.md
```

## Database Schema

### user_profiles Table

| Column     | Type      | Description                    |
|------------|-----------|--------------------------------|
| id         | uuid      | Primary key (links to auth.users) |
| email      | text      | User email (unique)            |
| name       | text      | Full name                      |
| role       | text      | 'admin' or 'user'              |
| picture    | text      | Profile picture URL (optional) |
| created_at | timestamp | Account creation time          |
| updated_at | timestamp | Last update time               |

## Security

- Row Level Security (RLS) enabled on all tables
- Users can only read/update their own profiles
- Admins can read all profiles
- Passwords are securely hashed by Supabase Auth

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **Styling**: Tailwind CSS (Neo-Brutalism theme)
- **Backend**: Supabase (Auth + Database)
- **OAuth**: Google OAuth via @react-oauth/google
- **Icons**: Lucide React

## Design Philosophy

This project follows Neo-Brutalism design principles:
- Flat colors with no gradients
- Thick borders (4px)
- Hard shadows (no blur)
- Monospaced fonts
- Asymmetrical layouts
- Raw, unfinished aesthetic

## License

MIT

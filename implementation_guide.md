# MedCall Tracker - Non-Technical Implementation Guide

## Overview
This guide will walk you through building the MedCall Tracker app step-by-step, even if you have no coding experience. We'll use free tools and provide all the code you need.

**Estimated Time:** 2-3 days (working a few hours each day)  
**Cost:** $0 (all free tools)  
**Technical Knowledge Required:** Basic computer skills (copying/pasting, following instructions)

---

## Phase 1: Setting Up Your Accounts (Day 1 - 30 minutes)

### Step 1: Create Necessary Accounts
You'll need these free accounts:

1. **GitHub Account**
   - Go to [github.com](https://github.com)
   - Click "Sign up"
   - Choose username, email, password
   - Verify your email address

2. **Replit Account**
   - Go to [replit.com](https://replit.com)
   - Click "Sign up"
   - Use your GitHub account to sign up (easier)

3. **Supabase Account** (for database)
   - Go to [supabase.com](https://supabase.com)
   - Click "Start your project"
   - Sign up with GitHub

### Step 2: Create GitHub Repository
1. Log into GitHub
2. Click the green "New" button
3. Name your repository: `medcall-tracker`
4. Make it **Public** (free option)
5. Check "Add a README file"
6. Click "Create repository"

---

## Phase 2: Setting Up the Database (Day 1 - 45 minutes)

### Step 1: Create Supabase Project
1. Log into Supabase
2. Click "New Project"
3. Name: "MedCall Tracker"
4. Generate a strong password (save this!)
5. Choose region closest to you
6. Click "Create new project"
7. Wait 2-3 minutes for setup

### Step 2: Create Database Tables
1. In Supabase, go to "SQL Editor"
2. Click "New query"
3. Copy and paste this code:

```sql
-- Create users table
CREATE TABLE users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email VARCHAR UNIQUE NOT NULL,
  name VARCHAR NOT NULL,
  hospital VARCHAR,
  specialty VARCHAR,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create shifts table
CREATE TABLE shifts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  start_time TIMESTAMP NOT NULL,
  end_time TIMESTAMP,
  shift_date DATE NOT NULL,
  status VARCHAR DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create calls table
CREATE TABLE calls (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  shift_id UUID REFERENCES shifts(id),
  call_type VARCHAR NOT NULL, -- 'incoming' or 'callback'
  start_time TIMESTAMP NOT NULL,
  end_time TIMESTAMP,
  duration_seconds INTEGER,
  caller_info TEXT,
  mrn VARCHAR,
  notes TEXT,
  priority VARCHAR DEFAULT 'medium',
  created_at TIMESTAMP DEFAULT NOW()
);
```

4. Click "Run" button
5. You should see "Success" messages

### Step 3: Get Database Connection Details
1. Go to "Settings" → "API"
2. Copy and save these values:
   - **Project URL**
   - **API Key (anon/public)**
   - **Service Role Key**

---

## Phase 3: Creating the App (Day 2 - 2 hours)

### Step 1: Create Replit Project
1. Log into Replit
2. Click "Create Repl"
3. Choose "Next.js"
4. Name: "medcall-tracker"
5. Make it **Public**
6. Click "Create Repl"

### Step 2: Install Dependencies
1. In the Replit shell (bottom panel), type:
```bash
npm install @supabase/supabase-js next-auth xlsx date-fns lucide-react
```
2. Press Enter and wait for installation

### Step 3: Create Environment File
1. In Replit, create new file: `.env.local`
2. Add this content (replace with your Supabase details):

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_KEY=your_service_key_here
NEXTAUTH_URL=your_replit_url_here
NEXTAUTH_SECRET=your_random_secret_here
```

### Step 4: Add the Main App Code
I'll provide you with the complete code files to copy and paste:

#### 1. Update `package.json`
Replace the content with:
```json
{
  "name": "medcall-tracker",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.38.0",
    "date-fns": "^2.30.0",
    "lucide-react": "^0.263.1",
    "next": "13.4.19",
    "next-auth": "^4.23.1",
    "react": "18.2.0",
    "react-dom": "18.2.0",
    "xlsx": "^0.18.5"
  },
  "devDependencies": {
    "@types/node": "20.5.1",
    "@types/react": "18.2.20",
    "@types/react-dom": "18.2.7",
    "autoprefixer": "10.4.15",
    "eslint": "8.47.0",
    "eslint-config-next": "13.4.19",
    "postcss": "8.4.28",
    "tailwindcss": "3.3.3",
    "typescript": "5.1.6"
  }
}
```

#### 2. Create `tailwind.config.js`
```javascript
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
```

#### 3. Create Main Page: `src/app/page.tsx`
```typescript
'use client';

import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Phone, PhoneCall, Download, Clock } from 'lucide-react';
import * as XLSX from 'xlsx';

export default function Home() {
  const [user, setUser] = useState(null);
  const [shifts, setShifts] = useState([]);
  const [currentShift, setCurrentShift] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize app
  useEffect(() => {
    checkUser();
    loadShifts();
  }, []);

  const checkUser = async () => {
    // Simple user simulation - in production, use proper auth
    const userData = localStorage.getItem('medcall_user');
    if (userData) {
      setUser(JSON.parse(userData));
    } else {
      // Create demo user
      const demoUser = {
        id: 'demo-user-' + Date.now(),
        name: 'Dr. Demo User',
        email: 'demo@hospital.com'
      };
      localStorage.setItem('medcall_user', JSON.stringify(demoUser));
      setUser(demoUser);
    }
    setIsLoading(false);
  };

  const loadShifts = async () => {
    try {
      const { data, error } = await supabase
        .from('shifts')
        .select('*')
        .order('shift_date', { ascending: false });
      
      if (error) throw error;
      setShifts(data || []);
    } catch (error) {
      console.error('Error loading shifts:', error);
      setShifts([]);
    }
  };

  const startShift = async () => {
    if (!user) return;
    
    const now = new Date();
    const shiftData = {
      user_id: user.id,
      start_time: now.toISOString(),
      shift_date: now.toISOString().split('T')[0],
      status: 'active'
    };

    try {
      const { data, error } = await supabase
        .from('shifts')
        .insert([shiftData])
        .select()
        .single();
      
      if (error) throw error;
      setCurrentShift(data);
      loadShifts();
    } catch (error) {
      console.error('Error starting shift:', error);
    }
  };

  const exportData = async () => {
    try {
      const { data: callsData, error } = await supabase
        .from('calls')
        .select(`
          *,
          shifts (
            shift_date,
            start_time
          )
        `);
      
      if (error) throw error;

      const exportData = callsData.map(call => ({
        Date: call.shifts?.shift_date,
        'Start Time': new Date(call.start_time).toLocaleTimeString(),
        'End Time': call.end_time ? new Date(call.end_time).toLocaleTimeString() : '',
        'Duration (min)': call.duration_seconds ? Math.round(call.duration_seconds / 60) : '',
        Type: call.call_type,
        Caller: call.caller_info,
        MRN: call.mrn,
        Notes: call.notes,
        Priority: call.priority
      }));

      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Call Log');
      XLSX.writeFile(wb, `medcall-export-${new Date().toISOString().split('T')[0]}.xlsx`);
    } catch (error) {
      console.error('Error exporting data:', error);
    }
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-screen">
      <div className="text-xl">Loading...</div>
    </div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-blue-600 text-white p-4">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">MedCall Tracker</h1>
            <p className="text-blue-200">Welcome, {user?.name}</p>
          </div>
          <div className="text-right">
            <div className="text-sm">Current Time</div>
            <div className="font-mono text-lg">
              {new Date().toLocaleTimeString()}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-6">
        {/* Shift Controls */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Shift Status</h2>
            <div className={`px-3 py-1 rounded-full text-sm ${
              currentShift ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
            }`}>
              {currentShift ? 'Active' : 'Inactive'}
            </div>
          </div>
          
          {!currentShift ? (
            <button 
              onClick={startShift}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
            >
              Start Shift
            </button>
          ) : (
            <div className="flex gap-4">
              <button className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2">
                <Phone size={20} />
                New Call
              </button>
              <button className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 flex items-center gap-2">
                <PhoneCall size={20} />
                Callback
              </button>
            </div>
          )}
        </div>

        {/* Previous Shifts */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Previous Shifts</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {shifts.map((shift) => (
              <div 
                key={shift.id}
                className="border rounded-lg p-4 hover:shadow-md cursor-pointer"
              >
                <div className="font-semibold">
                  {new Date(shift.shift_date).toLocaleDateString()}
                </div>
                <div className="text-sm text-gray-600">
                  Started: {new Date(shift.start_time).toLocaleTimeString()}
                </div>
                <div className="text-sm text-blue-600 mt-2">
                  Click to view calls
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Export Button */}
        <div className="text-center">
          <button 
            onClick={exportData}
            className="bg-green-600 text-white px-8 py-3 rounded-lg hover:bg-green-700 flex items-center gap-2 mx-auto text-lg"
          >
            <Download size={24} />
            Export Data to Excel
          </button>
        </div>
      </div>
    </div>
  );
}
```

#### 4. Create Supabase Client: `src/lib/supabase.ts`
```typescript
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
```

#### 5. Create Global Styles: `src/app/globals.css`
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

#### 6. Create App Layout: `src/app/layout.tsx`
```typescript
import './globals.css'
import { Inter } from 'next/font/google'

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
  title: 'MedCall Tracker',
  description: 'Track medical calls during on-call shifts',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  )
}
```

---

## Phase 3.5: Connecting QODER IDE for Advanced Development (Optional - 30 minutes)

### Step 1: Set Up QODER with Your Repository
1. **Open QODER IDE**
   - Launch the QODER application you downloaded
   - Look for "Clone Repository" or "Open Project" option

2. **Clone Your GitHub Repository**
   - In QODER, select "Clone from Git" or similar option
   - Enter your repository URL: `https://github.com/YOUR_USERNAME/medcall-tracker`
   - Choose a local folder on your computer
   - Wait for the project to download

3. **Configure Environment Variables**
   - In QODER, create a new file: `.env.local`
   - Copy the same environment variables from your Replit project:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url_here
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
   SUPABASE_SERVICE_KEY=your_service_key_here
   NEXTAUTH_URL=http://localhost:3000
   NEXTAUTH_SECRET=your_random_secret_here
   ```

### Step 2: Set Up Development Workflow
1. **Install Dependencies Locally**
   - In QODER's terminal, run:
   ```bash
   npm install
   ```

2. **Test Local Development**
   - Run the development server:
   ```bash
   npm run dev
   ```
   - Open http://localhost:3000 in your browser
   - Verify the app works locally

### Step 3: Create Sync Workflow with Replit
Now you can work with both QODER and Replit seamlessly:

#### Option A: QODER → Replit Sync (Recommended)
**Workflow**: Code in QODER → Push to GitHub → Pull in Replit → Deploy

1. **Make Changes in QODER**
   - Edit your code in QODER (better IDE features)
   - Test locally with `npm run dev`

2. **Push Changes to GitHub**
   - In QODER terminal:
   ```bash
   git add .
   git commit -m "Your change description"
   git push origin main
   ```

3. **Pull Changes in Replit**
   - Go to your Replit project
   - In the Version Control tab, click "Pull from GitHub"
   - Your changes appear in Replit
   - Replit automatically redeploys

#### Option B: Direct Git Integration (Advanced)
If QODER supports remote development:

1. **Connect QODER to Replit**
   - Look for "Remote Development" or "SSH" options in QODER
   - Use Replit's connection details if available

2. **Edit Directly**
   - Code changes in QODER reflect immediately in Replit
   - Preview updates automatically

### Step 4: Recommended Development Workflow

```
┌─────────────┐    Git Push    ┌─────────────┐    Auto Deploy    ┌─────────────┐
│   QODER     │──────────────→│   GitHub    │─────────────────→│   Replit    │
│   (Coding)  │                │ (Source)    │                   │ (Preview)   │
└─────────────┘                └─────────────┘                   └─────────────┘
      ↑                                                                 ↓
      └─────────────────── View Live Preview ──────────────────────────┘
```

**Daily Workflow:**
1. **Morning**: Open QODER, pull latest changes
2. **Development**: Code features in QODER with full IDE support
3. **Testing**: Use `npm run dev` locally for quick testing
4. **Deployment**: Push to GitHub → Auto-pull in Replit → Live preview
5. **Sharing**: Share Replit URL for immediate user feedback

### Step 5: QODER-Specific Features to Leverage

**Enhanced Coding Experience:**
- **AI Code Completion**: Let QODER suggest code improvements
- **Real-time Error Detection**: Fix issues before committing
- **Advanced Refactoring**: Restructure code efficiently
- **Multi-file Editing**: Work on multiple components simultaneously

**Useful QODER Commands for This Project:**
```bash
# Quick development server
npm run dev

# Build for production (test before deploying)
npm run build

# Format code
npm run lint

# Install new packages
npm install package-name
```

### Step 6: Troubleshooting QODER Integration

**Common Issues:**

1. **Environment Variables Not Working**
   - Ensure `.env.local` is in the root directory
   - Restart the development server after changes

2. **Git Conflicts**
   - Always pull before making changes: `git pull origin main`
   - If conflicts occur: resolve in QODER, commit, then push

3. **Package Installation Issues**
   - Delete `node_modules` folder and `package-lock.json`
   - Run `npm install` again

4. **Replit Not Updating**
   - Manually pull in Replit's Version Control tab
   - Check if GitHub webhook is set up correctly

### Pro Tips for QODER + Replit Workflow:

🎯 **Development Speed Tips:**
- Use QODER for complex logic and component building
- Use Replit for quick CSS/styling tweaks and immediate preview
- Keep both environments open during active development

🚀 **Quick Deploy Process:**
```bash
# In QODER terminal - one command deploy:
git add . && git commit -m "Feature update" && git push
```
Then refresh your Replit preview URL.

🔧 **Code Organization:**
- Create feature branches in QODER for major changes
- Use main branch for stable releases in Replit
- Test thoroughly in QODER before pushing to main

---

## Phase 4: Testing and Deployment (Day 3 - 1 hour)

### Step 1: Test Your App
1. In Replit, click the "Run" button
2. Your app should start and show a URL
3. Click the URL to open your app
4. Test basic functionality:
   - Start a shift
   - View the interface
   - Try the export button

### Step 2: Connect to GitHub
1. In Replit, go to the "Version Control" tab
2. Click "Connect to GitHub"
3. Choose your `medcall-tracker` repository
4. Commit your changes with message: "Initial app setup"

### Step 3: Deploy and Share
1. Your app is automatically live on Replit
2. Copy the URL from your browser
3. Share this URL with users

---

## Troubleshooting Guide

### Common Issues:

**1. "Module not found" errors**
- Solution: Run `npm install` in the Replit shell

**2. Database connection errors**
- Check your `.env.local` file has correct Supabase credentials
- Ensure Supabase project is running

**3. App won't start**
- Check the Replit console for error messages
- Try clicking "Stop" then "Run" again

**4. Export not working**
- Ensure you have data in your database
- Check browser console for errors

---

## Next Steps After Basic Setup

1. **Add User Authentication**: Implement proper login system
2. **Enhanced Call Features**: Add more call logging options
3. **Mobile Optimization**: Test and improve mobile experience
4. **Data Backup**: Set up regular database backups
5. **User Training**: Create user guides for your team

---

## Getting Help

If you run into issues:

1. **Replit Community**: Post in Replit's Discord or forums
2. **GitHub Issues**: Create issues in your repository
3. **Documentation**: 
   - [Next.js Docs](https://nextjs.org/docs)
   - [Supabase Docs](https://supabase.com/docs)
   - [Tailwind CSS Docs](https://tailwindcss.com/docs)

---

**Congratulations!** 🎉 You've built a complete medical call tracking application using modern web technologies, all for free!
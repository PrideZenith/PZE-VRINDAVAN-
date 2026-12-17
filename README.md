# PZE ERP — Business, Payroll, GST Invoicing & Multi-Party Site/Media ERP

PZE ERP is a complete business operations suite designed to run locally on a **Windows 10 / Windows 11** workstation while storing all company records securely in your private **Supabase (PostgreSQL)** database.

### Core Modules
1. **Attendance & Payroll with Statutory Professional Tax (PT)**:
   - Daily attendance register (`Present`, `Half Day`, `Absent`, `Paid Leave`, `Week Off`, plus Overtime hours).
   - Automatic prorated salary calculation and Indian Professional Tax deduction:
     - **Standard Months (Jan, Mar–Dec)**: Gross `> ₹7,500` ➔ `₹175` PT | Gross `> ₹10,000` ➔ `₹200` PT
     - **February Month**: Gross `> ₹7,500` ➔ `₹175` PT | Gross `> ₹10,000` ➔ `₹300` PT
   - Printable company-letterhead Salary Slips (`Ctrl+P` / Save as PDF).
2. **GST Tax Invoice Generator (Letterhead PDF Ready)**:
   - Intrastate (`CGST + SGST`) and Interstate (`IGST`) automatic calculation based on Place of Supply.
   - Amount in Indian Rupees words, HSN/SAC codes, bank remittance details, and print-ready A4 letterhead modal.
3. **Party ➔ Site ➔ Media Multi-Party Inventory & Billing Hierarchy**:
   - Manage Main Parties ➔ Physical Sites ➔ Media Units (Unipoles, Hoardings, Digital LEDs, Kiosks).
   - Assign multiple parties/advertisers per media unit with individual **Opening Quantity**, Inward/Outward stock ledger, and segregated party billing ledgers.
   - Centralized live Stock & Billing Matrix across all sites.

---

## Architecture & Security Principles

- **Code vs. Business Data Separation**: This repository contains **only application source code and SQL schema migrations**. Zero financial records, company GSTINs, bank accounts, employee records, or invoices are stored in GitHub.
- **Credentials Protection**:
  - `.env` and `.env.local` are strictly ignored by `.gitignore`.
  - **Never** use or commit a Supabase `service_role` secret key in this frontend app.
  - Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (public/anon key protected by Supabase Auth + Row Level Security) are used in `.env.local`.

---

## 1. Windows 10 / 11 Prerequisites (Node.js, npm & Git)

Install these tools once on your Windows PC:

1. **Node.js (LTS v20.x or newer) & npm (v10.x or newer)**
   - Download the **Windows Installer (.msi)** for **LTS** from [https://nodejs.org/](https://nodejs.org/).
   - Run the installer and keep **"Add to PATH"** checked.
   - Requirement check (`package.json` `engines`):
     - `node >= 20.0.0`
     - `npm >= 10.0.0`
2. **Git for Windows**
   - Download from [https://git-scm.com/download/win](https://git-scm.com/download/win) and install with default options.
3. **Verify Installation** (open **Command Prompt** or **PowerShell**):
   ```powershell
   node -v
   npm -v
   git --version
   ```

---

## 2. Setting Up Your Private GitHub Repository

If you are uploading this source code to your own **Private** GitHub repository for the first time:

1. Log into GitHub and create a **New Repository** set to **Private** (e.g., `pze-erp`). Do **not** initialize with a conflicting license or README if pushing existing code.
2. Verify `.gitignore` is intact before staging files (`node_modules/`, `dist/`, `.env`, `.env.local`, and `*.backup.json` must never be committed):
   ```powershell
   git status
   ```
   Confirm that **no** `.env`, `.env.local`, or backup JSON files appear in `git status`.
3. Push to your private repository:
   ```powershell
   git init
   git add .
   git commit -m "Initial PZE ERP release"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/pze-erp.git
   git push -u origin main
   ```

---

## 3. Downloading / Cloning on Your Windows Computer

Open **PowerShell** or **Command Prompt** in your target folder (e.g., `C:\Apps`):

### Option A: Clone with HTTPS (Personal Access Token / Git Credential Manager)
```powershell
cd C:\Apps
git clone https://github.com/YOUR_USERNAME/pze-erp.git
cd pze-erp
```
When prompted for credentials by Git Credential Manager, sign in via your browser or paste your GitHub **Fine-Grained Personal Access Token (PAT)** with **Contents: Read & Write** permission on the private repo.

### Option B: Clone with SSH
```powershell
cd C:\Apps
git clone git@github.com:YOUR_USERNAME/pze-erp.git
cd pze-erp
```

### Option C: Download ZIP from Private GitHub
1. Open your private repository on GitHub in a browser.
2. Click **`<> Code`** ➔ **`Download ZIP`**.
3. Extract the archive to `C:\Apps\pze-erp`.

### Updating to Latest Code Later
```powershell
cd C:\Apps\pze-erp
git pull origin main
npm install
npm run build
```

---

## 4. Supabase Database Setup & Migration

All business records persist in **Supabase PostgreSQL**, protected by Supabase Authentication and Row Level Security (`RLS`).

### Step 4.1: Create Supabase Project & Copy Keys
1. Sign in at [https://supabase.com/dashboard](https://supabase.com/dashboard) and click **New Project**.
2. Choose a region near India (e.g., **Mumbai `ap-south-1`** or **Singapore `ap-southeast-1`**) and set a strong database password (store it safely in a password manager, never in Git).
3. Wait ~1–2 minutes for provisioning, then go to **Project Settings ➔ API** (or **Data API / API Keys**):
   - Copy **Project URL** (`https://xxxxxxxxxxxx.supabase.co`).
   - Copy **Publishable key** (or legacy **`anon` `public`** key).
   - **Do NOT copy or use the `service_role` secret key.**

### Step 4.2: Run the Database Migration (`001_initial_schema.sql`)
Choose **Method 1 (Recommended — Browser SQL Editor)** or **Method 2 (Supabase CLI)**:

#### Method 1: Supabase SQL Editor (No CLI Required)
1. In your Supabase Dashboard, click **SQL Editor** in the left sidebar ➔ **New Query**.
2. Open the file `supabase/migrations/001_initial_schema.sql` from your Windows project folder (`C:\Apps\pze-erp\supabase\migrations\001_initial_schema.sql`) in Notepad/VS Code.
3. Copy the entire SQL script, paste it into the Supabase SQL Editor, and click **Run**.
4. Verify `Success. No rows returned` (or check **Table Editor** to see `company_profiles`, `employees`, `attendance_records`, `salary_slip_records`, `parties`, `sites`, `media_units`, `media_party_assignments`, `stock_transactions`, `billing_transactions`, and `invoices`).

#### Method 2: Supabase CLI (Optional)
```powershell
npm install -g supabase
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

### Step 4.3: Create Your Operator Login User
Because Row Level Security (`RLS`) restricts database access strictly to authenticated users:
1. In Supabase Dashboard, open **Authentication ➔ Users**.
2. Click **Add user ➔ Create new user**.
3. Enter your operator **Email** and **Password**, check **Auto Confirm User**, and click **Create user**.
4. *(Optional Security Hardening for Single-Company Private Hosting)*: Under **Authentication ➔ Sign In / Providers ➔ Email**, you may turn **OFF** public sign-ups (`Allow new users to sign up`) once your operator account(s) are created so no external user can register on your Supabase project.

---

## 5. Environment Configuration on Windows

1. In `C:\Apps\pze-erp`, copy `.env.example` to `.env.local`:
   - **PowerShell:**
     ```powershell
     Copy-Item .env.example .env.local
     ```
   - **Command Prompt (`cmd`):**
     ```cmd
     copy .env.example .env.local
     ```
2. Open `.env.local` in Notepad or VS Code and fill in your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=https://your-actual-project-ref.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-actual-publishable-or-anon-key
   ```
3. Save `.env.local`. Never commit `.env.local` to GitHub.

---

## 6. Installing Dependencies & Running Locally on Windows

### Step 6.1: Install npm Packages
```powershell
cd C:\Apps\pze-erp
npm install
```

### Step 6.2: Development Mode (Testing / Making Code Changes)
```powershell
npm run dev
```
Open your browser to: `http://localhost:3000`

### Step 6.3: Production Build & Local Production Hosting (Recommended for Daily Use)
1. Type-check and compile the optimized production bundle (`dist/`):
   ```powershell
   npm run lint
   npm run build
   ```
2. Start the local production server on port `3000`:
   ```powershell
   npm run start
   ```
   Open `http://127.0.0.1:3000` (or `http://localhost:3000`). If you want the Windows server bound strictly to loopback (`127.0.0.1` only, blocking LAN access), run `npm run start:local`.

3. Sign in with your Supabase operator email and password, then open **Settings** in the top navigation bar to fill in your **Company Name, GSTIN, PAN, Address, Bank Details, and Authorized Signatory** for letterheads.

### Optional: One-Click Windows Desktop Launcher (`start-pze-erp.bat`)
To start PZE ERP with one double-click on your Windows desktop (keep this `.bat` outside the Git repo or on your Desktop):
```bat
@echo off
title PZE ERP Local Server
cd /d C:\Apps\pze-erp
start http://127.0.0.1:3000
npm run start
pause
```

---

## 7. Backup & Restore Instructions

### Method A: In-App Full JSON Backup & Restore (Fastest)
1. **Create Backup**:
   - Open PZE ERP ➔ click **Settings** in the top navigation bar.
   - Click **Export Full JSON Backup**.
   - Save the downloaded file (e.g., `pze-erp-backup-2026-12-16.json`) into a secure local folder such as `D:\Backups\PZE-ERP\` or encrypted cloud storage (outside your Git repository).
   - This includes company settings, PT rules, employees, attendance records, salary slip payment statuses, GST invoices, and the complete Party ➔ Site ➔ Media stock & billing hierarchy.
2. **Restore Backup**:
   - Sign into PZE ERP on the target Windows installation (connected to your Supabase database).
   - Go to **Settings ➔ Restore JSON Backup** and select your `.json` backup file.
   - The app upserts all tables cleanly into Supabase and refreshes live state.

### Method B: PostgreSQL / Supabase Level Backups
- **Supabase Dashboard**: Go to **Database ➔ Backups** (daily automated backups are available on Pro plans; Free plans can export tables via SQL Editor or `pg_dump`).
- **Manual `pg_dump` from Windows** (requires PostgreSQL client tools):
  ```powershell
  pg_dump "postgresql://postgres:YOUR_DB_PASSWORD@db.YOUR_PROJECT_REF.supabase.co:5432/postgres" --data-only --schema=public -F c -f "D:\Backups\PZE-ERP\pze_erp_data_%DATE:~-4,4%%DATE:~-10,2%%DATE:~-7,2%.dump"
  ```

---

## 8. Troubleshooting Guide (Windows 10/11)

| Issue | Cause | Solution |
| --- | --- | --- |
| **PowerShell error: `npm.ps1 cannot be loaded because running scripts is disabled`** | Windows default PowerShell ExecutionPolicy blocks `.ps1` wrappers. | Run in **Command Prompt (`cmd`)** instead, or run once in PowerShell: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| **`Port 3000 is already in use`** | Another Node process or previous ERP window is still running on port 3000. | Find PID with `netstat -ano \| findstr :3000` and stop it via `taskkill /PID <PID> /F`. |
| **App shows "Local Mode / Supabase Credentials Not Detected"** | `.env.local` is missing, misnamed (`.env.local.txt` from Notepad), or still holds placeholder strings. | Ensure file is named exactly `.env.local` (enable *File name extensions* in Windows File Explorer), paste real `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, and restart `npm run start` (or rebuild `npm run build` before `npm run start`). |
| **Changes to `.env.local` didn't take effect in `npm run start`** | Vite embeds `VITE_*` variables at build time for `npm run build` / `npm run start`. | Re-run `npm run build` after editing `.env.local`, then run `npm run start`. |
| **Sign-in fails with "Email not confirmed"** | New account created without confirming email address. | In Supabase Dashboard ➔ **Authentication ➔ Users**, click the user and confirm email, or recreate with **Auto Confirm User** enabled. |
| **"Permission denied" / RLS error on save** | Migration SQL was partially applied or user is not signed in. | Re-run `supabase/migrations/001_initial_schema.sql` in Supabase SQL Editor and sign out / sign back in. |
| **Letterhead PDF cuts off margins or hides dark headers when printing** | Browser print defaults disable background graphics or use wide margins. | In Chrome/Edge Print dialog (`Ctrl+P`): set **Paper size** = `A4`, **Margins** = `None` or `Minimum`, and check **Background graphics**. |
| **`npm install` fails with `EBUSY` or `EPERM` on Windows** | Antivirus lock or open Vite process locking `node_modules`. | Close running terminals/VS Code, temporarily exclude `C:\Apps\pze-erp` in Windows Defender if needed, delete `node_modules`, and run `npm install`. |

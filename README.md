# PayNest Pro

![Node.js](https://img.shields.io/badge/Node.js-24.x-green)
![MySQL](https://img.shields.io/badge/MySQL-Database-orange)
![License](https://img.shields.io/badge/License-MIT-green)
[![Status: Deployed](https://img.shields.io/badge/Status-Deployed-success)](https://paynest.techdwar.com)

A college payroll management system built with Express and MySQL. It supports staff payroll, attendance-based salary calculations, Excel imports and exports, dashboard analytics, and PDF salary slips.

## Live Deployment

PayNest Pro is now deployed and available at **[paynest.techdwar.com](https://paynest.techdwar.com)**.
 
---
   
# 🚀 Overview

**PayNest Pro** is a professional payroll automation platform designed for colleges and educational institutions. The system simplifies payroll operations by handling employee salary calculations, leave deductions, Excel-based payroll imports, and salary slip generation through a centralized admin dashboard.

The platform supports real-time payroll tracking, monthly payroll cycles, and secure staff management with a clean and modern UI.

---

# ✨ Features

✅ Staff Management
✅ Excel Import & Export
✅ Monthly Payroll Cycle
✅ Attendance-Based Salary Calculation
✅ CL & Medical Leave Quota System
✅ Payroll Payment Tracking
✅ PDF Salary Slip Generation
✅ Dashboard Analytics
✅ Secure Admin Authentication
✅ Real-Time Salary Calculation
✅ Search & Filter System
✅ Payroll Status Tracking
✅ Salary Deduction Management
✅ Responsive Admin Dashboard

---

# 📸 Screenshots

## Dashboard

<img width="1895" height="892" alt="image" src="https://github.com/user-attachments/assets/39916cca-eebc-4ba5-9160-1e45da8f64b6" />


## Staff Management

<img width="1875" height="916" alt="image" src="https://github.com/user-attachments/assets/2d5f54fe-fafa-4919-9fdc-8952a39707fd" />


## Salary Slip

<img width="596" height="846" alt="image" src="https://github.com/user-attachments/assets/78008af4-4973-47c6-8e7d-520f6b8e6ee4" />


## Import & Export

<img width="1901" height="906" alt="image" src="https://github.com/user-attachments/assets/5effbca3-3a20-487c-bbc8-e99f099b255b" />


---

## Folder structure

| Path | Purpose |
| --- | --- |
| `src/app.js` | Express entry point for local runs and Vercel |
| `src/config/` | MySQL connection and schema initialization |
| `src/routes/`, `src/controllers/`, `src/models/`, `src/middleware/` | API and application logic |
| `public/` | HTML pages, CSS and the sample Excel template |
| `scripts/` | Local utilities such as `npm run template` |
| `storage/` | Local database exports and generated salary slips, excluded from Git |
| `vercel.json` | Vercel framework and dependency install settings |

## Run locally

1. Install Node.js 24 and start your MySQL or MariaDB server. With XAMPP, start MySQL from its Control Panel.
2. From the repository root, copy the environment template and install dependencies.

   ```powershell
   if (!(Test-Path .env)) { Copy-Item .env.example .env }
   npm ci
   ```

3. Set the database credentials and a strong `JWT_SECRET` in `.env`. Generate a secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Set `GEMINI_API_KEY` if you use the AI assistant.
4. Run `npm start` and open [http://localhost:5000](http://localhost:5000). Use `npm run dev` for automatic restarts during development. Windows users can also run `start.bat` after configuring `.env`.

The app creates missing tables on startup. Create the database first if your MySQL user lacks permission to create databases.

## Deploy to Vercel

1. Create a MySQL database that Vercel can reach. For Hostinger, enable remote access in hPanel and use the remote MySQL hostname with the full database and username shown there. [Hostinger remote MySQL setup](https://www.hostinger.com/support/1583546-how-to-set-up-remote-mysql-access-in-hostinger/)
2. Import this GitHub repository in Vercel. Use the repository root (`.`) as the **Root Directory**. The project uses the **Express** preset and `npm ci`. Leave custom Build Command and Output Directory overrides disabled. [Vercel Express deployment](https://vercel.com/docs/frameworks/backend/express)
3. In **Settings → Environment Variables**, add `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` and `JWT_SECRET` for the deployment environment. Set `BASE_URL` to the public site URL for salary slip QR codes, and add `GEMINI_API_KEY` if you use the AI assistant.
4. Deploy and open `/login.html` and `/api/test`. The health endpoint checks the Express runtime. Register or sign in through the login page to verify the database connection. The first database-backed request creates missing tables, so the database user needs schema permissions. Create an account through the app for a fresh hosted database.

Vercel serves the pages in `public/` from the same domain as the API. Salary slip downloads can be rebuilt from MySQL when the function's temporary copy is unavailable. The default request and response limit for Vercel Functions is 4.5 MB, including multipart overhead on Excel uploads. [Vercel Functions limits](https://vercel.com/docs/functions/limitations)

---

# 📊 Excel Import Format

| ID | Name | Role | Department | Section | Month | Basic | HRA | DA | Allowance | PF | Tax | WorkingDays | CL_used | Medical_used | Personal_leave |
| -- | ---- | ---- | ---------- | ------- | ----- | ----- | --- | -- | --------- | -- | --- | ----------- | ------- | ------------ | -------------- |

---

# 🧮 Payroll Calculation Logic

## Gross Salary

```text
Gross Salary = Basic + HRA + DA + Allowance
```

## Deduction

```text
Deduction = Per Day Salary × Unpaid Leaves
```

## Final Salary

```text
Final Salary = Gross - Deduction - PF - Tax
```

---

# 📄 Salary Slip System

The system automatically generates professional salary slips in PDF format with:

* Employee Details
* Salary Breakdown
* Leave Deduction
* Payroll Status
* Net Salary
* Payment Date & Time

Powered using:

* PDFKit

---

# 📈 Dashboard Analytics

Dashboard includes:

* Total Staff
* Total Salary Payout
* Attendance Rate
* Pending Payroll
* Monthly Salary Trend
* Payroll Status Analytics

All analytics are generated using live database data.

---

# 🔐 Security Features

✅ Secure Admin Login
✅ Session Protection
✅ Password Hashing
✅ SQL Injection Prevention
✅ Prepared Statements
✅ Protected Admin Routes
✅ Payroll Action Tracking

---

# 🔄 Monthly Payroll Workflow

1. Import Excel payroll data
2. Staff records verified
3. Payroll generated month-wise
4. Salary calculated automatically
5. Leave deductions applied
6. Admin processes payroll
7. Salary slip generated

---

# 🧠 Future Improvements

* Biometric Attendance Integration
* Multi-Admin Support
* Cloud Backup
* Email Salary Slips
* Payroll Reports Export
* SMS Notifications
* Mobile Responsive App
* Desktop EXE Version

---

# 🤝 Contribution

Contributions are welcome.

To contribute:

1. Fork repository
2. Create feature branch
3. Commit changes
4. Push branch
5. Create Pull Request

---

# 📜 License

This project is licensed under the MIT License. 

---

# 👨‍💻 Developer

Developed by **Divyanshu**

Project:
**PayNest Pro — College Payroll Management System**

---

# ⭐ Support

If you like this project:

⭐ Star the repository
🍴 Fork the project
📢 Share feedback

---

Made with Node.js, Express and MySQL.

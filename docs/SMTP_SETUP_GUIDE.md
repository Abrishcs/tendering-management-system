# SMTP Email Setup Guide

## Problem

Your notification system is working correctly, but **emails are not being sent** because SMTP (email server) credentials are not configured in your `.env` file.

When you check the backend console, you'll see warnings like:
```
[email] SMTP not configured; skipping email to user@example.com
```

## Solution: Configure Gmail SMTP

### Step 1: Get Gmail App Password

> [!IMPORTANT]
> **Do NOT use your regular Gmail password!** You need to create an "App Password" for security.

1. **Go to your Google Account**: https://myaccount.google.com/
2. **Enable 2-Step Verification** (if not already enabled):
   - Go to Security → 2-Step Verification
   - Follow the setup process
3. **Create App Password**:
   - Go to Security → 2-Step Verification → App passwords
   - Or visit directly: https://myaccount.google.com/apppasswords
   - Select app: "Mail"
   - Select device: "Other (Custom name)" → Type "WSU Tendering System"
   - Click **Generate**
   - **Copy the 16-character password** (it will look like: `abcd efgh ijkl mnop`)

### Step 2: Update Your `.env` File

Open your `.env` file in the backend directory and add these lines:

```env
# Email Configuration (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-16-char-app-password
SYSTEM_FROM=WSU Tendering System <your-email@gmail.com>
```

**Replace:**
- `your-email@gmail.com` with your actual Gmail address
- `your-16-char-app-password` with the App Password you generated (remove spaces)

**Example:**
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=wsu.tendering@gmail.com
SMTP_PASS=abcdefghijklmnop
SYSTEM_FROM=WSU Tendering System <wsu.tendering@gmail.com>
```

### Step 3: Restart Your Backend Server

After updating `.env`, you **must restart** the backend server:

1. Stop the current server (Ctrl+C in the terminal)
2. Start it again: `node server.js`

### Step 4: Test Email Configuration

Run the test script to verify everything works:

```bash
cd backend
node test-email.js your-email@example.com
```

Replace `your-email@example.com` with your actual email address.

**Expected output:**
```
✅ SUCCESS! Email sent successfully!
Check your inbox at: your-email@example.com
Your notification system is now ready to send emails automatically! 🎉
```

## Alternative: Using Other Email Providers

### Outlook/Hotmail

```env
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@outlook.com
SMTP_PASS=your-password
```

### Yahoo Mail

```env
SMTP_HOST=smtp.mail.yahoo.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-email@yahoo.com
SMTP_PASS=your-app-password
```

### Custom SMTP Server

```env
SMTP_HOST=mail.yourdomain.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=noreply@yourdomain.com
SMTP_PASS=your-password
```

## Troubleshooting

### Error: "Invalid login"

**Cause:** Wrong email or password, or not using App Password

**Solution:**
1. Make sure you're using an **App Password**, not your regular Gmail password
2. Double-check the email address is correct
3. Make sure there are no spaces in the App Password
4. Verify 2-Step Verification is enabled on your Google account

### Error: "ECONNREFUSED"

**Cause:** Cannot connect to SMTP server

**Solution:**
1. Check your internet connection
2. Verify SMTP_HOST and SMTP_PORT are correct
3. Check if your firewall is blocking port 465
4. Try using port 587 with `SMTP_SECURE=false`

### Emails Still Not Sending

1. **Check backend console** for error messages
2. **Restart backend server** after changing `.env`
3. **Run test script**: `node test-email.js your-email@example.com`
4. **Check spam folder** - emails might be marked as spam initially
5. **Verify .env file** is in the correct location (`backend/.env`)

## Verification Checklist

After configuration, test these scenarios:

- [ ] Run `node test-email.js your-email@example.com` - should receive test email
- [ ] Register a new bidder - admin should receive notification
- [ ] Approve a bidder - bidder should receive approval email
- [ ] Publish a tender - all approved bidders should receive notification
- [ ] Submit a bid - bidder should receive confirmation email
- [ ] Award a bid - bidder should receive award notification

## Security Notes

> [!WARNING]
> **Never commit your `.env` file to version control!**
> 
> The `.env` file contains sensitive credentials. Make sure it's listed in `.gitignore`.

> [!TIP]
> **Use a dedicated email account** for your tendering system rather than your personal email. This makes it easier to manage and more professional.

## Need Help?

If you're still having issues:
1. Run the test script and share the error message
2. Check the backend console logs when performing actions
3. Verify your `.env` file has the correct format (no extra spaces, quotes, etc.)

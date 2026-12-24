# Quick Setup Guide

Follow these steps to get your Kurama Collectibles store up and running:

## Step 1: MongoDB Atlas Setup

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Sign up or log in
3. Create a new cluster (free tier is fine)
4. Click "Connect" on your cluster
5. Choose "Connect your application"
6. Copy the connection string (looks like: `mongodb+srv://username:password@cluster.mongodb.net/`)
7. Replace `<password>` with your database password
8. Add `/kurama` after `.net/` and before the `?`

Example: `mongodb+srv://user:pass123@cluster0.xxxxx.mongodb.net/kurama?retryWrites=true&w=majority`

## Step 2: ImgBB API Key

1. Go to [ImgBB](https://imgbb.com/)
2. Sign up or log in
3. Visit [API page](https://api.imgbb.com/)
4. Copy your API key

## Step 3: Environment Variables

Open `.env.local` and update:

```env
MONGODB_URI=your_mongodb_connection_string_from_step_1
IMGBB_API_KEY=your_api_key_from_step_2
SMTP_HOST=smtp.resend.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=resend
SMTP_PASS=your_resend_api_key
CONTACT_FROM_EMAIL=orders@your-domain.com
CONTACT_RECEIVER_EMAIL=the_inbox_for_shop_alerts@gmail.com
ADMIN_USERNAME=admin
ADMIN_PASSWORD=choose_a_long_password
BONUS_SECRET=a_long_random_string
IP_HEADER=
CRON_SECRET=another_long_random_string
RESEND_API_KEY=your_resend_api_key
OFFERS_FROM_EMAIL=offers@your-domain.com
SITE_URL=https://your-domain.com
```

`ADMIN_USERNAME` and `ADMIN_PASSWORD` are required: without them nobody can sign in to `/admin`.

The 10% signup bonus needs `BONUS_SECRET` (any long random string, never change it) and the SMTP settings. It also needs the visitor's IP from a header your host sets itself: leave `IP_HEADER` empty on Vercel; behind your own nginx set `IP_HEADER=x-real-ip`. Without these, signup says it is not available.

## Step 4: Resend (all emails: codes, orders, contact form)

1. Sign up at [Resend](https://resend.com) and add your own domain under Domains
2. Add the DNS records it shows where you bought the domain, and wait until it says verified
3. Create an API key and use it as `SMTP_PASS`. `SMTP_USER` is the word `resend`
4. `CONTACT_FROM_EMAIL` must be an address on that domain
5. `CONTACT_RECEIVER_EMAIL` is where new orders, print requests and messages go. Any inbox works

Before the domain is verified, use `CONTACT_FROM_EMAIL=onboarding@resend.dev`: it only reaches the email of your own Resend account.

### Offers (marketing emails)

They only go to people who ticked "Send me offers". Vercel runs `/api/cron/offers` once a day around 7 pm Nepal time (`vercel.json`), at most 40 emails a day.

- `CRON_SECRET`: a long random string. Without it no offers are sent. Redeploy after changing it
- `RESEND_API_KEY`: a key with **full access**, not "sending only". It keeps Resend's contact list the same as the tick box
- `OFFERS_FROM_EMAIL`: optional, a separate sender address on your domain

For a festival or new design, write a **Broadcast** in Resend. Its contacts are the people who said yes, and it adds its own unsubscribe link.

## Step 5: Install and Run

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

## Step 6: Access Your Site

- **Homepage**: http://localhost:3000
- **Admin Panel**: http://localhost:3000/admin
  - Sign in with your `ADMIN_USERNAME` and `ADMIN_PASSWORD`

## First Steps

1. Log into admin panel
2. Add some products
3. Mark some as "featured" to show on homepage
4. Test the shopping cart and checkout

## Common Issues

**"MongoDB connection failed"**

- Check if your IP is whitelisted in MongoDB Atlas Network Access
- Verify the connection string is correct

**"Image upload failed"**

- Verify ImgBB API key is correct
- Check image file size (max 32MB for free tier)

**Port 3000 already in use**

```bash
# Use a different port
npm run dev -- -p 3001
```

## Need Help?

Check the full README.md for detailed documentation and troubleshooting.

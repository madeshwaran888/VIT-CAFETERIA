# VIT Cafeteria - Food Ordering System

A modern food ordering platform for VIT campus with real-time SMS notifications and professional design.

## Features

### For Customers
- Browse restaurants and menus
- Place orders with pickup location
- Real-time order tracking
- SMS notifications for order updates
- Multiple payment methods (Cash on Delivery, Bank Transfer)
- Professional, mobile-friendly interface

### For Restaurant Owners
- Restaurant registration and management
- Menu item management
- Real-time order dashboard
- SMS notifications for new orders
- Payment method configuration (UPI/Bank)
- Order status management

## Tech Stack

- **Frontend:** Next.js 15, React, TypeScript, Tailwind CSS
- **Backend:** Firebase Firestore, Supabase
- **Authentication:** Firebase Auth
- **SMS:** Twilio API
- **Maps:** OpenStreetMap integration
- **Deployment:** Vercel/Firebase Hosting

## Key Components

### SMS Notification System
- Real-time SMS alerts for customers and restaurants
- Twilio integration with geographic permissions for India
- Development mode with verified number fallback
- Professional message formatting

### Order Management
- Real-time order tracking with Firebase
- Status updates (Placed → Confirmed → Preparing → Ready → Delivered)
- Customer and restaurant dashboards
- Payment verification system

### Location Services
- Interactive map for pickup location selection
- Current location detection
- Address geocoding and reverse geocoding

## Setup Instructions

### Prerequisites
- Node.js 18+
- Firebase account
- Twilio account (for SMS)
- Supabase account (for user data)

### Installation

1. Clone the repository:
```bash
git clone https://github.com/YOUR_USERNAME/vit-cafeteria.git
cd vit-cafeteria
```

2. Install dependencies:
```bash
npm install
cd apps/frontend && npm install
cd ../functions && npm install
```

3. Configure environment variables:
```bash
cp apps/frontend/.env.example apps/frontend/.env.local
```

4. Update `.env.local` with your credentials:
- Firebase configuration
- Twilio API keys
- Supabase configuration

5. Run the development server:
```bash
cd apps/frontend
npm run dev
```

## Environment Variables

### Firebase
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

### Twilio SMS
- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_PHONE_NUMBER`

### Supabase
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## Deployment

### Vercel (Recommended)
1. Push to GitHub
2. Connect repository to Vercel
3. Add environment variables
4. Deploy

### Firebase Hosting
```bash
npm run build
firebase deploy
```

## SMS Configuration

For SMS notifications to work in production:
1. Enable India in Twilio Geographic Permissions
2. Verify phone numbers for trial accounts
3. Consider upgrading to paid Twilio account for production

See `TWILIO_SMS_SETUP.md` for detailed instructions.

## Project Structure

```
├── apps/
│   ├── frontend/          # Next.js frontend application
│   │   ├── app/          # App router pages
│   │   ├── components/   # React components
│   │   ├── lib/          # Utility libraries
│   │   └── hooks/        # Custom React hooks
│   └── functions/        # Firebase Cloud Functions
├── dataconnect/          # Firebase Data Connect
└── docs/                 # Documentation files
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Support

For issues and questions:
- Check the documentation files in the root directory
- Review Firebase and Twilio setup guides
- Open an issue on GitHub

---

Built with ❤️ for VIT Campus
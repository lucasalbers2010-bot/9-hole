# Apple App Store Monetization Guide

## ✅ Apple-Compliant Implementation

Your Nine Hole game now includes an App Store-compliant monetization strategy that follows Apple's guidelines.

## 📊 Monetization Structure

### 1. **Tip the Caddy** (Voluntary Support)
- **Status**: ✅ Apple Compliant
- **Type**: Voluntary donations via Venmo/Cash App
- **Important**: NO premium features or ad removal tied to tips
- **Why it's allowed**: Apple permits voluntary support/donations as long as they don't unlock any digital content or features

### 2. **In-App Purchase (Premium Subscription)**
- **Price**: $9.99/month
- **Trial**: 3-day free trial
- **Platform**: Apple In-App Purchase (StoreKit)
- **Features**:
  - ✅ Ad-free gaming
  - ✅ Exclusive premium features
  - ✅ Priority support
  - ✅ Support development

### 3. **Advertisement Integration**
- **For**: Free tier users only
- **Type**: Interstitial ads between rounds
- **Networks**: Compatible with Google AdMob, Unity Ads, Apple Search Ads
- **Premium users**: No ads shown

## 🔐 Authentication Methods

### Implemented (Apple Required)
1. **Sign in with Apple** (REQUIRED if offering any third-party auth)
2. **Google Sign-in**
3. **Email/Password** (traditional)

**Important**: Sign in with Apple must be offered if you have any other third-party authentication option (like Google).

## 🛠 Technical Implementation

### Database Schema
```sql
-- Subscription tiers and status tracking
CREATE TABLE user_subscriptions (
  user_id UUID REFERENCES auth.users,
  tier subscription_tier ('free', 'premium'),
  platform TEXT ('apple', 'google'),
  status TEXT ('active', 'trial', 'canceled', 'expired'),
  trial_end_at TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ
);
```

### React Hooks
- `useSubscription()`: Manages subscription state and checks
- Premium detection automatically hides ads for subscribed users

### Components
- `<SubscriptionModal />`: Subscription purchase flow
- `<AdInterstitial />`: Ad display between rounds
- Social auth buttons in Auth page

## 📱 Next Steps for Production

### 1. **Configure Apple In-App Purchases**
In App Store Connect:
1. Go to your app → Features → In-App Purchases
2. Create new **Auto-Renewable Subscription**
3. Set Product ID: `premium_monthly_subscription`
4. Set price: $9.99/month
5. Add 3-day free trial
6. Submit for review with app

### 2. **Integrate Revenue Cat (Recommended)**
```bash
npm install @revenuecat/purchases-capacitor
```

Update `src/components/SubscriptionModal.tsx`:
```typescript
import { Purchases } from '@revenuecat/purchases-capacitor';

// Replace mock implementation with:
const purchaseResult = await Purchases.purchasePackage({ 
  aPackage: offering.monthly 
});
```

### 3. **Configure Sign in with Apple**
In Apple Developer Portal:
1. Enable "Sign in with Apple" capability
2. Configure Service IDs
3. Add redirect URLs in Lovable Cloud dashboard

<lov-actions>
  <lov-open-backend>Configure Auth Settings</lov-open-backend>
</lov-actions>

### 4. **Configure Google Sign-In**
1. Create OAuth 2.0 Client ID in Google Cloud Console
2. Add credentials to Lovable Cloud:

<lov-actions>
  <lov-open-backend>Add Google Auth</lov-open-backend>
</lov-actions>

### 5. **Integrate Ad Network**
Choose one:
- **Google AdMob** (recommended for beginners)
- **Unity Ads** (good for gaming)
- **Apple Search Ads** (Apple-native)

Install ad plugin:
```bash
npm install @capacitor-community/admob
```

Update `src/components/AdInterstitial.tsx` to use real ad SDK instead of placeholder.

## 🚨 Apple Review Guidelines

### ✅ Compliant Practices
- Separate "Tip the Caddy" (voluntary) from Premium features
- Use Apple IAP for all digital goods (ad removal, features)
- Offer Sign in with Apple alongside other auth methods
- Clear pricing and auto-renewal disclosure

### ❌ Violations to Avoid
- Don't tie tips to feature unlocks
- Don't bypass IAP with external payment links for digital goods
- Don't hide subscription terms
- Don't forget "Sign in with Apple" if offering Google/social auth

## 💰 Revenue Expectations

### Commission Rates
- **Apple**: 30% first year, 15% after 1 year of subscription
- **Google**: 15% for subscriptions
- **Ads**: $2-5 RPM (revenue per thousand impressions)

### Projected Revenue Example
- 1,000 active users
- 10% conversion to Premium = 100 subscribers × $9.99 = $999/month
- After Apple's cut (30%): ~$700/month
- Free users with ads: 900 users × 10 ad views/user = 9,000 impressions
- Ad revenue: ~$18-45/month

## 📊 Analytics & Tracking

The app tracks:
- Ad impressions (for optimization)
- Subscription status per user
- Trial conversion rates

Access backend to view:
<lov-actions>
  <lov-open-backend>View Analytics</lov-open-backend>
</lov-actions>

## 🎯 Optimization Tips

1. **Increase conversion**:
   - Show subscription modal after 3 rounds
   - Offer trial prominently
   - Highlight most popular features

2. **Reduce churn**:
   - Send reminder before trial ends
   - Offer annual plan (usually 20% discount)
   - Add exclusive monthly features

3. **Ad optimization**:
   - Show ads only between rounds (not during gameplay)
   - Limit to 1 ad per 2 rounds
   - Use rewarded ads for bonus features

## 🔗 Resources

- [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [In-App Purchase Guidelines](https://developer.apple.com/app-store/subscriptions/)
- [Sign in with Apple](https://developer.apple.com/sign-in-with-apple/)
- [Revenue Cat Documentation](https://docs.revenuecat.com/)

---

**Note**: Test all payment flows in sandbox mode before submitting to App Store!

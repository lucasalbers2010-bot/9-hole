# Safari White Screen Troubleshooting Guide

**Issue**: White screen in Safari but working in Chrome
**Date**: October 22, 2025

---

## Quick Diagnosis Steps

### Step 1: Check Safari Console for Errors

1. Open Safari
2. Go to http://localhost:8080/
3. Open **Web Inspector**:
   - Menu: **Develop** → **Show Web Inspector**
   - Or press `Cmd+Option+I`
4. Click **Console** tab
5. **Look for errors** (they'll be red)

**Common errors you might see**:
- CSP violations (Content Security Policy)
- JavaScript syntax errors
- Module loading errors
- Network errors

📸 **Take a screenshot of any errors and we can fix them**

---

### Step 2: Check Network Tab

1. In Web Inspector, click **Network** tab
2. Refresh the page (`Cmd+R`)
3. Look for:
   - ❌ **Red/failed requests** (404, 500 errors)
   - ✅ **Green successful requests** (200, 304)

**Check specifically**:
- `main.tsx` - Should load successfully
- `index.css` - Should load successfully
- Any `.js` or `.jsx` files

---

### Step 3: Verify JavaScript is Enabled

1. Safari menu → **Preferences**
2. Click **Security** tab
3. Ensure **"Enable JavaScript"** is checked ✅

---

## Common Safari Issues & Fixes

### Issue 1: Content Security Policy (CSP) Blocking Scripts

**Symptoms**: Console shows CSP violation errors

**Cause**: The `index.html` has strict CSP that might block certain scripts in Safari

**Fix Options**:

#### Option A: Disable CSP in Development (Temporary)
We can comment out the CSP line in `index.html` for local development:

```html
<!-- Temporarily disabled for Safari testing -->
<!-- <meta http-equiv="Content-Security-Policy" content="..." /> -->
```

#### Option B: Relax CSP for Localhost
Modify CSP to allow localhost:

```html
<meta http-equiv="Content-Security-Policy" content="default-src 'self' http://localhost:8080; script-src 'self' 'unsafe-inline' 'unsafe-eval' http://localhost:8080; ..." />
```

---

### Issue 2: ES Module Import Issues

**Symptoms**:
- Console shows: `SyntaxError: Unexpected token` or `Cannot use import statement outside a module`
- Blank white screen

**Cause**: Safari might have stricter ES module handling

**Fix**: Ensure `type="module"` is in script tag (already present in `index.html` line 52)

---

### Issue 3: Optional Chaining/Nullish Coalescing Not Supported

**Symptoms**:
- Console shows syntax errors
- Code uses `?.` or `??` operators

**Cause**: Older Safari versions don't support these operators

**Check Safari Version**:
1. Safari menu → **About Safari**
2. Version should be **14.1+** for full support

**Fix**: Update Safari or add polyfills

---

### Issue 4: Top-Level Await Issues

**Symptoms**: Console shows errors about `await` outside async function

**Cause**: Safari might not support top-level await in all contexts

**Fix**: Will need to identify and wrap in async IIFE

---

### Issue 5: Private Class Fields

**Symptoms**: Syntax errors about `#` in class definitions

**Cause**: Safari < 14.5 doesn't support private fields (`#field`)

**Check**: Look for `class Foo { #privateField = ... }` in code

---

## Safari-Specific Vite Configuration

If the issue persists, we can add Safari-specific build options to `vite.config.ts`:

```typescript
export default defineConfig({
  build: {
    target: 'es2015', // More conservative target for better Safari support
    // OR
    target: ['es2020', 'safari13'], // Explicit Safari support
  },
  optimizeDeps: {
    esbuildOptions: {
      target: 'es2015',
    },
  },
})
```

---

## Testing Safari Compatibility

### Enable Develop Menu (if not visible)
1. Safari → **Preferences** → **Advanced**
2. Check **"Show Develop menu in menu bar"** ✅

### Test in Different Safari Modes

#### Private Browsing
1. **File** → **New Private Window** (`Cmd+Shift+N`)
2. Go to http://localhost:8080/
3. Check if issue persists

#### Disable Extensions
1. **Develop** → **Disable Extensions**
2. Refresh page
3. Check if extensions were causing the issue

#### Clear Cache
1. **Develop** → **Empty Caches**
2. Or `Cmd+Option+E`
3. Refresh page

---

## Comparison Test: Chrome vs Safari

### In Chrome (Working)
1. Open DevTools (`Cmd+Option+I`)
2. Go to **Console** tab
3. Look for any warnings (even if page works)
4. Note the React version, any polyfills loaded

### In Safari (Not Working)
1. Open Web Inspector (`Cmd+Option+I`)
2. Compare console output
3. Look for differences in:
   - Error messages
   - Loaded modules
   - Network requests

---

## Quick Fixes to Try First

### 1. Hard Refresh Safari
```
Cmd+Shift+R
```
Or:
1. **Develop** → **Empty Caches**
2. Reload page

### 2. Check if Localhost is Accessible
Open Safari and try:
- http://localhost:8080/
- http://127.0.0.1:8080/ (alternative)

### 3. Try Network URL
From dev server output, try the network URL:
- http://192.168.0.161:8080/

### 4. Disable Safari Features Temporarily
**Develop** menu:
- [ ] Disable Cross-Origin Restrictions
- [ ] Disable Local File Restrictions

---

## What to Report Back

If the issue persists, please provide:

1. **Safari Version**:
   - Safari → About Safari → Version number

2. **Console Errors** (screenshot or copy/paste):
   - Any red errors in Console tab
   - Any CSP violations

3. **Network Tab**:
   - Any failed requests (red/yellow)
   - Status codes of failed requests

4. **macOS Version**:
   - Apple menu → About This Mac

5. **Does it work in Safari Private Mode?**:
   - Yes/No

---

## Temporary Workaround: Use Chrome for Development

While we diagnose the Safari issue:

**For Multiplayer Testing**:
- Use **Chrome regular window** + **Chrome incognito**
- OR use **Chrome Profile 1** + **Chrome Profile 2**

**For Production**: We'll fix Safari compatibility before deployment

---

## Next Steps

1. **Follow "Quick Diagnosis Steps"** above
2. **Take screenshots** of any console errors
3. **Report back** with the information from "What to Report Back"
4. I'll provide a targeted fix based on the specific error

---

## Known Safari Compatibility in This Codebase

Based on the code review:

### ✅ Should Work in Safari 14+
- React 18
- ES2020 syntax
- CSS Grid/Flexbox
- Fetch API
- Promises/Async-Await
- Optional chaining (`?.`)
- Nullish coalescing (`??`)

### ⚠️ Potential Issues
- `@ts-nocheck` comments (TypeScript-only, should be fine)
- Top-level await (if used anywhere)
- Very strict CSP in `index.html`

### 🔍 Need to Check
- Safari version (should be 14.1+)
- Whether Safari is blocking CSP
- Specific error in console

---

## Expected Safari Version Support

**Minimum Recommended**: Safari 14.1+ (macOS Big Sur 11.3+)

**Features Used**:
| Feature | Safari Version |
|---------|----------------|
| ES2020 | 14.0+ |
| Optional Chaining `?.` | 13.1+ |
| Nullish Coalescing `??` | 13.1+ |
| ES Modules | 10.1+ |
| Async/Await | 10.1+ |
| CSS Grid | 10.1+ |

If you're on an older Safari version, that could be the issue.

---

## Quick Fix Script (If CSP is the Issue)

If console shows CSP violations, run this in Safari Console:

```javascript
// Check if CSP is blocking
console.log('CSP:', document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content);

// Test if JavaScript is working
console.log('JavaScript is working!');

// Check React root
console.log('Root div:', document.getElementById('root'));
```

---

**Once you check the console and report back, I can provide a specific fix!** 🔧

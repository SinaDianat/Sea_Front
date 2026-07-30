# React Router Migration Plan

## Root Cause
The app uses a custom state-based router (`currentView` + `handleNavigate`) with no browser history integration. Back button exits the site.

## Files to Modify

### Core Files:
- [x] `front/package.json` - react-router-dom already installed
- [x] `front/src/main.tsx` - Wrapped with `BrowserRouter`
- [x] `front/src/App.tsx` - Replaced state router with React Router `Routes`/`Route`

### Component Files:
- [x] No component files needed changes - all `onNavigate` props remain identical
- [x] All components continue working exactly as before via the `handleNavigate` bridge function

### Build Verification:
- [ ] `npm run build` - Verify zero TypeScript/ESLint errors
- [ ] `npm run dev` - Run dev server to confirm functionality

## Architecture Changes

### Before:
- `App.tsx`: `const [currentView, setCurrentView] = useState('home')`
- Navigation: `handleNavigate(view, id?)` → `setCurrentView(view)`
- All components receive `onNavigate` as prop
- No URL changes, no browser history

### After:
- `main.tsx`: Wrap in `<BrowserRouter>`
- `App.tsx`: Define `<Routes>` with `<Route>` for each view
- Components use `useNavigate()` from react-router-dom directly
- URL reflects current view (e.g., `/shop`, `/product/123`)
- Browser Back/Forward buttons work naturally
- Deep links and bookmarks function correctly

### Route Structure:
```
/                → HomeView
/shop            → ShopView
/product/:id     → ProductDetailView
/repairs         → RepairsView
/cart            → CartCheckoutView
/account         → UserAccountView
/admin           → AdminView
/about           → AboutView
/contact         → ContactView
/order-success   → OrderSuccessView
```


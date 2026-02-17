# Scanova - QR & Barcode Scanner

## Overview
Premium QR & barcode scanner mobile app built with Expo React Native + Express backend. Features camera/gallery scanning, scan history, QR code generation, product insights, and customizable settings.

## Architecture
- **Frontend**: Expo React Native with file-based routing (expo-router)
- **Backend**: Express + TypeScript on port 5000
- **State**: React Context (ScanContext, ThemeContext) + AsyncStorage for persistence
- **API**: RESTful endpoints for image scanning and product lookup

## Key Features
- Camera scanning (QR + barcode types)
- Gallery image scanning (server-side decode with sharp + jsqr)
- Smart Product Insights: auto-detects product barcodes, fetches from UPCitemDB API
- Scan history with search, favorites, pinning
- QR code generator (URL, text, phone, email, WiFi, SMS)
- Theme switching (system/light/dark)
- Product lookup toggle in settings

## Project Structure
```
app/
  (tabs)/index.tsx        - Scanner tab
  (tabs)/history.tsx      - History tab
  (tabs)/generate.tsx     - QR Generator tab
  (tabs)/settings.tsx     - Settings tab
  (tabs)/_layout.tsx      - Tab layout
  scan-result.tsx         - Scan result modal
  product-detail.tsx      - Product detail modal (Smart Product Insights)
  _layout.tsx             - Root layout with providers
lib/
  scan-context.tsx        - Scan state management
  theme-context.tsx       - Theme state management
  storage.ts              - Types, AsyncStorage helpers
  query-client.ts         - API client + React Query setup
constants/colors.ts       - Theme colors (light/dark)
server/routes.ts          - API endpoints (/api/scan-image, /api/product/:barcode)
```

## Design
- Navy blue (#0A1628) dark background, electric cyan (#00B4D8) accent
- Inter font family
- Card-based layout with rounded corners
- Dark mode support throughout

## Recent Changes
- Added Smart Product Insights feature (Feb 2026)
  - Server endpoint /api/product/:barcode using UPCitemDB
  - Product detail screen with image, brand, category, description, store prices
  - Auto-navigation to product details on barcode scan
  - Product lookup toggle in settings
  - History items navigate to product detail for product-type scans

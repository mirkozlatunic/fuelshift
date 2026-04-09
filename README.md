# FuelShift

An interactive cost comparison calculator for gas vs. electric vehicles. Adjust driving habits, fuel prices, and charging costs to see cumulative savings over time — personalized by US state.

> Live demo → **[fuelshift.vercel.app](https://fuelshift.vercel.app)**

## Screenshots

<!-- Add screenshots here -->

## Features

- **Side-by-side cost breakdown** — compare monthly fuel, maintenance, and car payment costs for gas and EV
- **Cumulative savings chart** — visualize total cost over 1, 3, 5, or 10 years with crossover point detection
- **State-aware pricing** — select any US state to auto-fill local gas prices and electricity rates (2024 averages from AAA & EIA)
- **Vehicle presets** — quickly load real-world matchups (Camry vs Model 3, CR-V vs Model Y, F-150 vs Lightning)
- **Adjustable parameters** — sliders for weekly miles, MPG, $/gal, $/kWh, home vs. supercharger split, and more
- **Optional maintenance costs** — toggle maintenance into the comparison
- **Dark / light mode**

## Tech Stack

- React 19 + Vite
- Tailwind CSS v4
- Radix UI (dropdown, select, slider)
- Recharts (area chart)
- Framer Motion
- Lucide icons

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:5175]([http://localhost:5175/]) in your browser.

## Build

```bash
npm run build
npm run preview
```

## What I Learned

- React state management with multiple interdependent inputs (synced sliders, derived calculations, preset overrides)
- Client-side URL parameter encoding for shareable application state without a backend
- Building accessible, mobile-friendly data entry with stepper controls and numeric keyboards
- Working with Recharts to render dynamic cumulative area charts with custom tooltips and crossover annotations

## Roadmap

- [ ] Side-by-side comparison of specific EV models using real EPA efficiency data
- [ ] Export results as a PDF or image for sharing offline
- [ ] Add insurance and depreciation estimates to the total cost of ownership

## License

MIT

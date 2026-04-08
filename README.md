# FuelShift

An interactive cost comparison calculator for gas vs. electric vehicles. Adjust driving habits, fuel prices, and charging costs to see cumulative savings over time — personalized by US state.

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

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Build

```bash
npm run build
npm run preview
```

## License

MIT

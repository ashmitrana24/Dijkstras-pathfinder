# Dijkstra's Algorithm Visualizer

An interactive, animated visualization of Dijkstra's pathfinding algorithm built with Next.js, React, and TypeScript.

## Features

- **Interactive Grid**: Click and drag to create walls, set start and end points
- **Real-time Animation**: Watch the algorithm explore nodes step-by-step
- **Performance Stats**: Track nodes explored, path length, and execution time
- **Modern UI**: Dark theme with glowing effects and smooth animations
- **Responsive Design**: Optimized layout that fits without scrolling

## How to Use

1. **Set Start Point**: Click "START" button, then click on the grid
2. **Set Target Point**: Click "TARGET" button, then click on the grid  
3. **Draw Walls**: Click "WALLS" button, then click/drag on the grid to create obstacles
4. **Run Algorithm**: Click "RUN ALGORITHM" to visualize Dijkstra's pathfinding
5. **Utilities**:
   - **CLEAR**: Remove the current path visualization
   - **MAZE**: Generate random obstacles
   - **DEMO**: Quick setup with sample start/end points
   - **RESET**: Clear the entire grid

## Algorithm Details

Dijkstra's algorithm guarantees finding the shortest path by:
- Exploring nodes in order of distance from start
- Maintaining a priority queue of unvisited nodes
- Updating distances to neighbors when shorter paths are found
- Terminating when the target is reached or all reachable nodes are explored

## Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build
```

Open [http://localhost:3000](http://localhost:3000) to view the visualizer.

## Tech Stack

- **Next.js 15** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling and animations
- **React Hooks** - State management

## Project Structure

```
pathfinder/
├── src/
│   ├── app/
│   │   ├── globals.css      # Global styles and animations
│   │   ├── layout.tsx       # Root layout
│   │   └── page.tsx         # Main page
│   └── components/
│       └── DijkstraVisualizer.tsx  # Main visualizer component
├── package.json
└── README.md
```
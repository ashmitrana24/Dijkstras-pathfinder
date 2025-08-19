'use client';

import React, { useState, useCallback, useEffect } from 'react';

// Types
interface Cell {
    row: number;
    col: number;
    isWall: boolean;
    isStart: boolean;
    isEnd: boolean;
    distance: number;
    isVisited: boolean;
    previousNode: Cell | null;
    isPath: boolean;
}

interface VisualizerState {
    grid: Cell[][];
    isRunning: boolean;
    isComplete: boolean;
    startNode: { row: number; col: number } | null;
    endNode: { row: number; col: number } | null;
    mode: 'wall' | 'start' | 'end';
    stats: {
        nodesVisited: number;
        pathLength: number;
        executionTime: number;
    };
}

const ROWS = 20;
const COLS = 40;
const ANIMATION_SPEED = 15; // milliseconds

export default function DijkstraVisualizer() {
    const [state, setState] = useState<VisualizerState>({
        grid: [],
        isRunning: false,
        isComplete: false,
        startNode: null,
        endNode: null,
        mode: 'wall',
        stats: {
            nodesVisited: 0,
            pathLength: 0,
            executionTime: 0
        }
    });

    // Mouse interaction state
    const [mouseIsPressed, setMouseIsPressed] = useState(false);
    const [isDrawingWalls, setIsDrawingWalls] = useState(false);

    // Initialize grid
    const initializeGrid = useCallback(() => {
        const grid: Cell[][] = [];
        for (let row = 0; row < ROWS; row++) {
            const currentRow: Cell[] = [];
            for (let col = 0; col < COLS; col++) {
                currentRow.push({
                    row,
                    col,
                    isWall: false,
                    isStart: false,
                    isEnd: false,
                    distance: Infinity,
                    isVisited: false,
                    previousNode: null,
                    isPath: false
                });
            }
            grid.push(currentRow);
        }
        return grid;
    }, []);

    // Initialize grid on component mount
    useEffect(() => {
        setState(prev => ({
            ...prev,
            grid: initializeGrid()
        }));
    }, [initializeGrid]);

    // Handle mouse down
    const handleMouseDown = useCallback((row: number, col: number) => {
        if (state.isRunning) return;

        setMouseIsPressed(true);

        const currentMode = state.mode;
        const currentGrid = state.grid;
        const cell = currentGrid[row][col];

        if (currentMode === 'wall' && !cell.isStart && !cell.isEnd) {
            const newWallState = !cell.isWall;
            setIsDrawingWalls(newWallState);
        }

        setState(prev => {
            const newGrid = prev.grid.map(gridRow => [...gridRow]);
            const targetCell = newGrid[row][col];

            if (prev.mode === 'start') {
                // Clear previous start
                if (prev.startNode) {
                    newGrid[prev.startNode.row][prev.startNode.col].isStart = false;
                }
                targetCell.isStart = true;
                targetCell.isWall = false;
                return {
                    ...prev,
                    grid: newGrid,
                    startNode: { row, col },
                    isComplete: false
                };
            } else if (prev.mode === 'end') {
                // Clear previous end
                if (prev.endNode) {
                    newGrid[prev.endNode.row][prev.endNode.col].isEnd = false;
                }
                targetCell.isEnd = true;
                targetCell.isWall = false;
                return {
                    ...prev,
                    grid: newGrid,
                    endNode: { row, col },
                    isComplete: false
                };
            } else if (prev.mode === 'wall') {
                if (!targetCell.isStart && !targetCell.isEnd) {
                    targetCell.isWall = !targetCell.isWall;
                }
                return {
                    ...prev,
                    grid: newGrid,
                    isComplete: false
                };
            }

            return prev;
        });
    }, [state.isRunning, state.mode, state.grid]);

    // Handle mouse enter (for dragging)
    const handleMouseEnter = useCallback((row: number, col: number) => {
        if (!mouseIsPressed || state.isRunning || state.mode !== 'wall') return;

        setState(prev => {
            const newGrid = prev.grid.map(gridRow => [...gridRow]);
            const cell = newGrid[row][col];

            if (!cell.isStart && !cell.isEnd) {
                cell.isWall = isDrawingWalls;
            }

            return {
                ...prev,
                grid: newGrid,
                isComplete: false
            };
        });
    }, [mouseIsPressed, isDrawingWalls, state.isRunning, state.mode]);

    // Handle mouse up
    const handleMouseUp = useCallback(() => {
        setMouseIsPressed(false);
        setIsDrawingWalls(false);
    }, []);

    // Get neighbors of a cell
    const getNeighbors = useCallback((node: Cell, grid: Cell[][]) => {
        const neighbors: Cell[] = [];
        const { row, col } = node;

        if (row > 0) neighbors.push(grid[row - 1][col]);
        if (row < ROWS - 1) neighbors.push(grid[row + 1][col]);
        if (col > 0) neighbors.push(grid[row][col - 1]);
        if (col < COLS - 1) neighbors.push(grid[row][col + 1]);

        return neighbors.filter(neighbor => !neighbor.isWall);
    }, []);

    // Get shortest path
    const getShortestPath = useCallback((endNode: Cell) => {
        const path: Cell[] = [];
        let currentNode: Cell | null = endNode;

        while (currentNode !== null) {
            path.unshift(currentNode);
            currentNode = currentNode.previousNode;
        }

        return path;
    }, []);

    // Dijkstra's algorithm with animation
    const visualizeDijkstra = useCallback(async () => {
        if (!state.startNode || !state.endNode) {
            alert('Please set both start and end points!');
            return;
        }

        const startTime = performance.now();
        setState(prev => ({
            ...prev,
            isRunning: true,
            isComplete: false,
            stats: { nodesVisited: 0, pathLength: 0, executionTime: 0 }
        }));

        // Reset grid
        const grid = state.grid.map(row =>
            row.map(cell => ({
                ...cell,
                distance: Infinity,
                isVisited: false,
                previousNode: null,
                isPath: false
            }))
        );

        const startNode = grid[state.startNode.row][state.startNode.col];
        const endNode = grid[state.endNode.row][state.endNode.col];

        startNode.distance = 0;
        const unvisitedNodes: Cell[] = [];

        // Add all nodes to unvisited list
        for (let row = 0; row < ROWS; row++) {
            for (let col = 0; col < COLS; col++) {
                unvisitedNodes.push(grid[row][col]);
            }
        }

        const visitedNodesInOrder: Cell[] = [];

        while (unvisitedNodes.length > 0) {
            // Sort by distance
            unvisitedNodes.sort((a, b) => a.distance - b.distance);
            const closestNode = unvisitedNodes.shift()!;

            // If we hit a wall, skip
            if (closestNode.isWall) continue;

            // If distance is infinity, we're trapped
            if (closestNode.distance === Infinity) break;

            closestNode.isVisited = true;
            visitedNodesInOrder.push(closestNode);

            // If we reached the end, break
            if (closestNode === endNode) break;

            // Update neighbors
            const neighbors = getNeighbors(closestNode, grid);
            for (const neighbor of neighbors) {
                const distance = closestNode.distance + 1;
                if (distance < neighbor.distance) {
                    neighbor.distance = distance;
                    neighbor.previousNode = closestNode;
                }
            }
        }

        // Animate visited nodes
        for (let i = 0; i < visitedNodesInOrder.length; i++) {
            await new Promise(resolve => setTimeout(resolve, ANIMATION_SPEED));

            setState(prev => {
                const newGrid = prev.grid.map(row => [...row]);
                const node = visitedNodesInOrder[i];
                newGrid[node.row][node.col].isVisited = true;
                return { ...prev, grid: newGrid };
            });
        }

        // Brief pause before showing path
        await new Promise(resolve => setTimeout(resolve, 200));

        // Animate shortest path
        const shortestPath = getShortestPath(endNode);
        if (shortestPath.length > 1) {
            for (let i = 0; i < shortestPath.length; i++) {
                await new Promise(resolve => setTimeout(resolve, ANIMATION_SPEED * 2));

                setState(prev => {
                    const newGrid = prev.grid.map(row => [...row]);
                    const node = shortestPath[i];
                    newGrid[node.row][node.col].isPath = true;
                    return { ...prev, grid: newGrid };
                });
            }
        }

        const endTime = performance.now();
        const executionTime = Math.round(endTime - startTime);

        setState(prev => ({
            ...prev,
            isRunning: false,
            isComplete: true,
            stats: {
                nodesVisited: visitedNodesInOrder.length,
                pathLength: shortestPath.length > 0 ? shortestPath.length - 1 : 0,
                executionTime
            }
        }));
    }, [state.startNode, state.endNode, state.grid, getNeighbors, getShortestPath]);

    // Clear grid
    const clearGrid = useCallback(() => {
        if (state.isRunning) return;

        setState(prev => ({
            ...prev,
            grid: initializeGrid(),
            startNode: null,
            endNode: null,
            isComplete: false
        }));
    }, [state.isRunning, initializeGrid]);

    // Clear path only
    const clearPath = useCallback(() => {
        if (state.isRunning) return;

        setState(prev => {
            const newGrid = prev.grid.map(row =>
                row.map(cell => ({
                    ...cell,
                    isVisited: false,
                    isPath: false,
                    distance: Infinity,
                    previousNode: null
                }))
            );
            return { ...prev, grid: newGrid, isComplete: false };
        });
    }, [state.isRunning]);

    // Generate random maze
    const generateMaze = useCallback(() => {
        if (state.isRunning) return;

        setState(prev => {
            const newGrid = prev.grid.map(row =>
                row.map(cell => ({
                    ...cell,
                    isWall: Math.random() < 0.3 && !cell.isStart && !cell.isEnd,
                    isVisited: false,
                    isPath: false,
                    distance: Infinity,
                    previousNode: null
                }))
            );
            return { ...prev, grid: newGrid, isComplete: false };
        });
    }, [state.isRunning]);

    // Add sample start and end points
    const addSamplePoints = useCallback(() => {
        if (state.isRunning) return;

        setState(prev => {
            const newGrid = prev.grid.map(row => [...row]);

            // Clear existing start/end
            if (prev.startNode) {
                newGrid[prev.startNode.row][prev.startNode.col].isStart = false;
            }
            if (prev.endNode) {
                newGrid[prev.endNode.row][prev.endNode.col].isEnd = false;
            }

            // Set new start and end
            const startRow = Math.floor(ROWS / 4);
            const startCol = Math.floor(COLS / 4);
            const endRow = Math.floor((3 * ROWS) / 4);
            const endCol = Math.floor((3 * COLS) / 4);

            newGrid[startRow][startCol].isStart = true;
            newGrid[startRow][startCol].isWall = false;
            newGrid[endRow][endCol].isEnd = true;
            newGrid[endRow][endCol].isWall = false;

            return {
                ...prev,
                grid: newGrid,
                startNode: { row: startRow, col: startCol },
                endNode: { row: endRow, col: endCol },
                isComplete: false
            };
        });
    }, [state.isRunning]);

    // Get cell class name
    const getCellClassName = useCallback((cell: Cell) => {
        let className = 'w-4 h-4 border cursor-pointer transition-all duration-300 relative rounded-sm ';

        if (cell.isStart) {
            className += 'bg-green-500 shadow-lg shadow-green-500/50 border-green-400 start-end-pulse ';
        } else if (cell.isEnd) {
            className += 'bg-red-500 shadow-lg shadow-red-500/50 border-red-400 start-end-pulse ';
        } else if (cell.isPath) {
            className += 'bg-yellow-400 shadow-lg shadow-yellow-400/50 border-yellow-300 path-pulse ';
        } else if (cell.isVisited) {
            className += 'bg-cyan-400/80 shadow-sm shadow-cyan-400/30 border-cyan-300/50 visited-wave ';
        } else if (cell.isWall) {
            className += 'bg-gray-300 shadow-inner border-gray-400 ';
        } else {
            className += 'bg-gray-900 hover:bg-gray-800 border-gray-700 hover:border-gray-600 hover:shadow-sm hover:shadow-cyan-400/20 ';
        }

        return className;
    }, []);

    return (
        <div className="bg-black min-h-screen font-mono relative overflow-hidden">
            {/* Background pattern */}
            <div className="absolute inset-0 opacity-5">
                <div className="absolute inset-0" style={{
                    backgroundImage: `radial-gradient(circle at 1px 1px, rgba(34, 211, 238, 0.3) 1px, transparent 0)`,
                    backgroundSize: '20px 20px'
                }}></div>
            </div>

            <div className="relative z-10 h-screen flex flex-col">
                {/* Top Navigation Bar */}
                <div className="flex items-center justify-between px-6 py-4 bg-gray-900/80 backdrop-blur-sm border-b border-gray-700">
                    {/* Left: Title */}
                    <div className="flex items-center gap-4">
                        <div>
                            <h1 className="text-2xl font-bold text-cyan-400 tracking-wider">
                                DIJKSTRA
                            </h1>
                            <div className="text-gray-500 text-xs tracking-wide mt-1">
                                Made By Ashmit Rana
                            </div>
                        </div>
                        <div className="text-gray-400 text-xs tracking-widest">
                            PATHFINDING VISUALIZER
                        </div>
                    </div>

                    {/* Center: Controls */}
                    <div className="flex items-center gap-4">
                        {/* Mode Selection */}
                        <div className="flex gap-1 bg-gray-800 p-1 rounded-lg border border-gray-600">
                            <button
                                onClick={() => setState(prev => ({ ...prev, mode: 'start' }))}
                                className={`px-3 py-1.5 text-xs font-medium transition-all duration-200 rounded ${state.mode === 'start'
                                    ? 'bg-green-500 text-black shadow-md'
                                    : 'text-green-400 hover:bg-green-500/20'
                                    }`}
                                disabled={state.isRunning}
                            >
                                START
                            </button>
                            <button
                                onClick={() => setState(prev => ({ ...prev, mode: 'end' }))}
                                className={`px-3 py-1.5 text-xs font-medium transition-all duration-200 rounded ${state.mode === 'end'
                                    ? 'bg-red-500 text-black shadow-md'
                                    : 'text-red-400 hover:bg-red-500/20'
                                    }`}
                                disabled={state.isRunning}
                            >
                                TARGET
                            </button>
                            <button
                                onClick={() => setState(prev => ({ ...prev, mode: 'wall' }))}
                                className={`px-3 py-1.5 text-xs font-medium transition-all duration-200 rounded ${state.mode === 'wall'
                                    ? 'bg-gray-300 text-black shadow-md'
                                    : 'text-gray-300 hover:bg-gray-300/20'
                                    }`}
                                disabled={state.isRunning}
                            >
                                WALLS
                            </button>
                        </div>

                        {/* Main Action */}
                        <button
                            onClick={visualizeDijkstra}
                            className={`px-6 py-2 text-sm font-medium transition-all duration-200 rounded border ${state.isRunning
                                ? 'bg-cyan-500 text-black animate-pulse shadow-lg'
                                : 'text-cyan-400 border-cyan-500/50 hover:bg-cyan-500/10 hover:border-cyan-400'
                                } disabled:opacity-30 disabled:cursor-not-allowed`}
                            disabled={state.isRunning || !state.startNode || !state.endNode}
                        >
                            {state.isRunning ? 'EXECUTING...' : 'RUN ALGORITHM'}
                        </button>

                        {/* Utility Actions */}
                        <div className="flex gap-1 bg-gray-800 p-1 rounded-lg border border-gray-600">
                            <button
                                onClick={clearPath}
                                className="px-2 py-1.5 text-xs font-medium text-yellow-400 hover:bg-yellow-500/20 transition-all duration-200 rounded disabled:opacity-30"
                                disabled={state.isRunning}
                            >
                                CLEAR
                            </button>
                            <button
                                onClick={generateMaze}
                                className="px-2 py-1.5 text-xs font-medium text-purple-400 hover:bg-purple-500/20 transition-all duration-200 rounded disabled:opacity-30"
                                disabled={state.isRunning}
                            >
                                MAZE
                            </button>
                            <button
                                onClick={addSamplePoints}
                                className="px-2 py-1.5 text-xs font-medium text-blue-400 hover:bg-blue-500/20 transition-all duration-200 rounded disabled:opacity-30"
                                disabled={state.isRunning}
                            >
                                DEMO
                            </button>
                            <button
                                onClick={clearGrid}
                                className="px-2 py-1.5 text-xs font-medium text-gray-400 hover:bg-gray-500/20 transition-all duration-200 rounded disabled:opacity-30"
                                disabled={state.isRunning}
                            >
                                RESET
                            </button>
                        </div>
                    </div>

                    {/* Right: Stats Dashboard */}
                    <div className="bg-gray-800/80 backdrop-blur-sm border border-gray-600 rounded-lg p-3 min-w-[240px]">
                        <div className="text-cyan-400 text-xs font-medium tracking-wider mb-2 text-center">
                            STATS
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="text-center">
                                <div className="text-gray-400">STATUS</div>
                                <div className={`font-medium ${state.isRunning ? 'text-cyan-400 animate-pulse' :
                                    state.isComplete ? 'text-green-400' :
                                        !state.startNode ? 'text-yellow-400' :
                                            !state.endNode ? 'text-orange-400' :
                                                'text-blue-400'
                                    }`}>
                                    {state.isRunning ? 'EXEC' :
                                        state.isComplete ? 'DONE' :
                                            !state.startNode ? 'START' :
                                                !state.endNode ? 'TARGET' :
                                                    'READY'}
                                </div>
                            </div>
                            <div className="text-center">
                                <div className="text-gray-400">NODES</div>
                                <div className="text-cyan-400 font-medium">{state.stats.nodesVisited}</div>
                            </div>
                            <div className="text-center">
                                <div className="text-gray-400">PATH</div>
                                <div className="text-yellow-400 font-medium">{state.stats.pathLength}</div>
                            </div>
                            <div className="text-center">
                                <div className="text-gray-400">TIME</div>
                                <div className="text-green-400 font-medium">{state.stats.executionTime}ms</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="flex-1 flex items-center justify-center p-4">
                    {/* Grid Container */}
                    <div className="flex flex-col items-center gap-3">
                        {/* Legend */}
                        <div className="flex gap-6 text-xs text-gray-400">
                            <div className="flex items-center gap-2">
                                <div className="w-3 h-3 bg-green-500 rounded shadow-sm shadow-green-500/50"></div>
                                <span>START</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-3 h-3 bg-red-500 rounded shadow-sm shadow-red-500/50"></div>
                                <span>TARGET</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-3 h-3 bg-gray-300 rounded"></div>
                                <span>WALL</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-3 h-3 bg-cyan-400 rounded shadow-sm shadow-cyan-400/50"></div>
                                <span>EXPLORED</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-3 h-3 bg-yellow-400 rounded shadow-sm shadow-yellow-400/50"></div>
                                <span>PATH</span>
                            </div>
                        </div>

                        {/* Grid */}
                        <div className="relative">
                            <div
                                className="grid gap-px bg-gray-800 p-2 rounded-lg shadow-2xl select-none border border-gray-700"
                                style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}
                                onMouseUp={handleMouseUp}
                                onMouseLeave={handleMouseUp}
                            >
                                {state.grid.map((row, rowIndex) =>
                                    row.map((cell, colIndex) => (
                                        <div
                                            key={`${rowIndex}-${colIndex}`}
                                            className={getCellClassName(cell)}
                                            onMouseDown={() => handleMouseDown(rowIndex, colIndex)}
                                            onMouseEnter={() => handleMouseEnter(rowIndex, colIndex)}
                                            onDragStart={(e) => e.preventDefault()}
                                        />
                                    ))
                                )}
                            </div>

                            {/* Grid glow effect */}
                            <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-cyan-500/10 via-transparent to-purple-500/10 pointer-events-none"></div>
                        </div>

                        {/* Status Message */}
                        <div className="text-center mt-2">
                            {state.isRunning && (
                                <div className="text-cyan-400 font-medium animate-pulse text-sm">
                                    <span className="inline-block animate-spin mr-2">⟳</span>
                                    EXECUTING ALGORITHM...
                                </div>
                            )}
                            {state.isComplete && !state.isRunning && (
                                <div className="text-green-400 font-medium text-sm">
                                    <span className="mr-2">✓</span>
                                    OPTIMAL PATH FOUND
                                </div>
                            )}
                            {!state.startNode && !state.isRunning && (
                                <div className="text-yellow-400 font-medium text-sm">
                                    <span className="mr-2">▶</span>
                                    SELECT START MODE AND CLICK GRID
                                </div>
                            )}
                            {state.startNode && !state.endNode && !state.isRunning && (
                                <div className="text-yellow-400 font-medium text-sm">
                                    <span className="mr-2">◉</span>
                                    SELECT TARGET MODE AND CLICK GRID
                                </div>
                            )}
                            {state.startNode && state.endNode && !state.isRunning && !state.isComplete && (
                                <div className="text-cyan-400 font-medium text-sm">
                                    <span className="mr-2">⚡</span>
                                    READY TO RUN ALGORITHM
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
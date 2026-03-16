(function attachSnakeLogic(globalScope) {
  const DIRECTIONS = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  };

  function sameCell(a, b) {
    return a.x === b.x && a.y === b.y;
  }

  function isOpposite(current, next) {
    return (
      (current === "up" && next === "down") ||
      (current === "down" && next === "up") ||
      (current === "left" && next === "right") ||
      (current === "right" && next === "left")
    );
  }

  function placeFood(rows, cols, snake, rng = Math.random, blockedCells = []) {
    const occupied = new Set(snake.map((cell) => `${cell.x},${cell.y}`));

    blockedCells.forEach((cell) => {
      occupied.add(`${cell.x},${cell.y}`);
    });

    const free = [];

    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const key = `${x},${y}`;
        if (!occupied.has(key)) {
          free.push({ x, y });
        }
      }
    }

    if (free.length === 0) {
      return null;
    }

    const index = Math.floor(rng() * free.length);
    return free[index];
  }

  function createInitialState(config, rng = Math.random, options = {}) {
    const { rows, cols } = config;
    const blockedCells = options.blockedCells || [];
    const startX = Math.floor(cols / 2);
    const startY = Math.floor(rows / 2);
    const snake = [
      { x: startX, y: startY },
      { x: startX - 1, y: startY },
      { x: startX - 2, y: startY },
    ];

    return {
      rows,
      cols,
      snake,
      direction: "right",
      pendingDirection: "right",
      food: placeFood(rows, cols, snake, rng, blockedCells),
      score: 0,
      status: "ready",
    };
  }

  function setDirection(state, nextDirection) {
    if (!(nextDirection in DIRECTIONS)) {
      return state;
    }

    if (isOpposite(state.direction, nextDirection)) {
      return state;
    }

    if (state.pendingDirection === nextDirection) {
      return state;
    }

    return {
      ...state,
      pendingDirection: nextDirection,
    };
  }

  function togglePause(state) {
    if (state.status === "running") {
      return { ...state, status: "paused" };
    }

    if (state.status === "paused") {
      return { ...state, status: "running" };
    }

    return state;
  }

  function startOrRestart(config, rng = Math.random, options = {}) {
    return {
      ...createInitialState(config, rng, options),
      status: "running",
    };
  }

  function step(state, rng = Math.random, options = {}) {
    if (state.status !== "running") {
      return state;
    }

    const direction = state.pendingDirection;
    const move = DIRECTIONS[direction];
    const head = state.snake[0];
    const nextHead = { x: head.x + move.x, y: head.y + move.y };
    const wrapAround = Boolean(options.wrapAround);
    const blockedCells = options.blockedCells || [];

    if (wrapAround) {
      if (nextHead.x < 0) nextHead.x = state.cols - 1;
      if (nextHead.x >= state.cols) nextHead.x = 0;
      if (nextHead.y < 0) nextHead.y = state.rows - 1;
      if (nextHead.y >= state.rows) nextHead.y = 0;
    }

    const hitWall =
      nextHead.x < 0 ||
      nextHead.y < 0 ||
      nextHead.x >= state.cols ||
      nextHead.y >= state.rows;

    if (!wrapAround && hitWall) {
      return { ...state, direction, status: "gameover" };
    }

    const hitObstacle = blockedCells.some((cell) => sameCell(cell, nextHead));
    if (hitObstacle) {
      return { ...state, direction, status: "gameover" };
    }

    const willEat = state.food && sameCell(nextHead, state.food);
    const bodyToCheck = willEat ? state.snake : state.snake.slice(0, -1);
    const hitBody = bodyToCheck.some((segment) => sameCell(segment, nextHead));

    if (hitBody) {
      return { ...state, direction, status: "gameover" };
    }

    const nextSnake = [nextHead, ...state.snake];
    if (!willEat) {
      nextSnake.pop();
    }

    const nextFood = willEat
      ? placeFood(state.rows, state.cols, nextSnake, rng, blockedCells)
      : state.food;

    const nextStatus = nextFood === null ? "gameover" : "running";

    return {
      ...state,
      direction,
      snake: nextSnake,
      food: nextFood,
      score: willEat ? state.score + 1 : state.score,
      status: nextStatus,
    };
  }

  globalScope.SnakeLogic = {
    DIRECTIONS,
    createInitialState,
    setDirection,
    startOrRestart,
    step,
    togglePause,
    placeFood,
  };
})(window);

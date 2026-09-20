const stage = document.getElementById("stage");
const viewport = document.getElementById("canvasViewport");
const layersList = document.getElementById("layersList");
const zoomInBtn = document.getElementById("zoomInBtn");
const zoomOutBtn = document.getElementById("zoomOutBtn");
const zoomResetBtn = document.getElementById("zoomResetBtn");
const themeToggleBtn = document.getElementById("themeToggleBtn");

const propFill = document.getElementById("propFill");
const propStroke = document.getElementById("propStroke");
const propStrokeWidth = document.getElementById("propStrokeWidth");
const propLineWeight = document.getElementById("propLineWeight");
const propOpacity = document.getElementById("propOpacity");
const propX = document.getElementById("propX");
const propY = document.getElementById("propY");
const propWidth = document.getElementById("propWidth");
const propHeight = document.getElementById("propHeight");
const propFontSize = document.getElementById("propFontSize");
const propTextAlign = document.getElementById("propTextAlign");
const propTextColor = document.getElementById("propTextColor");
const deleteSelectedBtn = document.getElementById("deleteSelectedBtn");

const propertiesPanel = document.getElementById("propertiesPanel");

const toolButtons = [...document.querySelectorAll(".tool-btn")];
const textToolButton = document.querySelector(".text-tool");

let elements = [];
let selectedId = null;
let currentTool = "select";
let zoom = 1;
let panX = 0;
let panY = 0;
let isDragging = false;
let dragState = null;
let resizeState = null;
let draftShape = null;
let history = [];

const defaultState = {
  fill: "#4f8cff",
  stroke: "#111827",
  strokeWidth: 2,
  opacity: 1,
  fontSize: 24,
  textColor: "#e4e6e9",
  textAlign: "left",
};

function getThemeForeground() {
  return document.body.classList.contains("dark-mode") ? "#ffffff" : "#111827";
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function uid(prefix = "el") {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

function pushHistory() {
  const snapshot = JSON.stringify(elements);
  if (history.length === 0 || history[history.length - 1] !== snapshot) {
    history.push(snapshot);
    if (history.length > 40) history.shift();
  }
}

function undo() {
  if (history.length <= 1) return;
  history.pop();
  elements = JSON.parse(history[history.length - 1] || "[]");
  render();
}

function getSelectedElement() {
  return elements.find((el) => el.id === selectedId) || null;
}

function setTool(nextTool) {
  currentTool = nextTool;
  toolButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.tool === nextTool);
  });

  if (nextTool !== "select") {
    document.body.style.cursor = "crosshair";
  } else {
    document.body.style.cursor = "default";
  }
}

function updateStageTransform() {
  stage.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`;
}

function getCanvasPoint(event) {
  const rect = viewport.getBoundingClientRect();
  const x = (event.clientX - rect.left - panX) / zoom;
  const y = (event.clientY - rect.top - panY) / zoom;
  return { x, y };
}

function addResizeHandles(node, element) {
  const handles = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];

  handles.forEach((direction) => {
    const handle = document.createElement("span");
    handle.className = `resize-handle resize-${direction}`;
    handle.dataset.resize = direction;
    handle.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      event.stopPropagation();

      const point = getCanvasPoint(event);
      resizeState = {
        id: element.id,
        direction,
        startX: point.x,
        startY: point.y,
        x: element.x,
        y: element.y,
        w: element.w,
        h: element.h,
      };
      selectedId = element.id;
    });
    node.appendChild(handle);
  });
}

function createShapeNode(element) {
  const node = document.createElement("div");
  node.className = `item shape-${element.type}`;
  node.dataset.id = element.id;
  node.style.left = `${element.x}px`;
  node.style.top = `${element.y}px`;
  node.style.width = `${element.w}px`;
  node.style.height = `${element.h}px`;
  node.style.opacity = element.opacity;
  node.style.background = element.fill;
  node.style.borderColor = element.stroke;
  node.style.borderWidth = `${element.strokeWidth}px`;
  node.style.transform = `rotate(${element.rotation || 0}deg)`;
  node.style.zIndex = element.zIndex || 1;

  if (element.type === "line" || element.type === "arrow") {
    node.style.background = element.type === "line" ? element.stroke : "transparent";
    node.style.color = element.stroke;
    node.style.border = "none";
    node.style.height = `${Math.max(1, element.strokeWidth)}px`;
    node.style.transform = `rotate(${element.rotation || 0}rad)`;
    node.style.transformOrigin = "left center";
    node.style.borderWidth = "0";
    node.style.overflow = "visible";
  }

  if (element.type === "arrow") {
    node.style.background = "transparent";
    node.style.height = "24px";
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const arrowHeight = 24;
    const arrowHeadLength = 20;
    const arrowHeadHalfHeight = 10;
    svg.setAttribute(
      "viewBox",
      `0 0 ${Math.max(24, element.w)} ${arrowHeight}`,
    );
    svg.setAttribute("preserveAspectRatio", "none");

    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", "0");
    line.setAttribute("y1", `${arrowHeight / 2}`);
    line.setAttribute("x2", `${Math.max(10, element.w - arrowHeadLength)}`);
    line.setAttribute("y2", `${arrowHeight / 2}`);
    line.setAttribute("stroke", element.stroke);
    line.setAttribute("stroke-width", String(Math.max(2, element.strokeWidth)));
    line.setAttribute("stroke-linecap", "round");

    const triangle = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "polygon",
    );
    triangle.setAttribute(
      "points",
      `${element.w},${arrowHeight / 2} ${Math.max(0, element.w - arrowHeadLength)},${arrowHeight / 2 - arrowHeadHalfHeight} ${Math.max(0, element.w - arrowHeadLength)},${arrowHeight / 2 + arrowHeadHalfHeight}`,
    );
    triangle.setAttribute("fill", element.stroke);

    svg.appendChild(line);
    svg.appendChild(triangle);
    node.appendChild(svg);
  }

  if (element.type === "line") {
    node.style.height = `${Math.max(1, element.strokeWidth)}px`;
    node.style.width = `${Math.max(1, element.w)}px`;
    node.style.background = element.stroke;
  }

  if (selectedId === element.id) {
    node.classList.add("selected");
    if (element.type !== "line" && element.type !== "arrow") {
      addResizeHandles(node, element);
    }
  }

  node.addEventListener("pointerdown", (event) => {
    if (currentTool !== "select") return;
    event.stopPropagation();

    const selected = getSelectedElement();
    if (event.shiftKey) {
      selectedId = selectedId === element.id ? null : element.id;
      render();
      return;
    }

    selectedId = element.id;
    render();

    const point = getCanvasPoint(event);
    const target = elements.find((item) => item.id === element.id);
    if (!target) return;

    dragState = {
      id: target.id,
      offsetX: point.x - target.x,
      offsetY: point.y - target.y,
    };
    isDragging = true;
  });

  return node;
}

function createTextNode(element) {
  const node = document.createElement("div");
  node.className = "item text-item";
  node.dataset.id = element.id;
  node.style.left = `${element.x}px`;
  node.style.top = `${element.y}px`;
  node.style.width = `${Math.max(80, element.w)}px`;
  node.style.height = `${Math.max(24, element.h)}px`;
  node.style.fontSize = `${element.fontSize}px`;
  node.style.color = element.textColor || "#111827";
  node.style.textAlign = element.textAlign || "left";
  node.style.justifyContent =
    element.textAlign === "center"
      ? "center"
      : element.textAlign === "right"
        ? "flex-end"
        : "flex-start";
  node.style.opacity = element.opacity;
  node.style.transform = `rotate(${element.rotation || 0}deg)`;
  node.style.zIndex = element.zIndex || 1;
  node.contentEditable = selectedId === element.id;
  node.innerText = element.text || "Text";

  if (selectedId === element.id) {
    node.classList.add("selected");
    addResizeHandles(node, element);
  }

  node.addEventListener("pointerdown", (event) => {
    if (currentTool !== "select") return;

    event.stopPropagation();

    // If already editing, don't start dragging
    if (node.isContentEditable) return;

    selectedId = element.id;

    const point = getCanvasPoint(event);
    const target = elements.find((item) => item.id === element.id);

    if (!target) return;

    dragState = {
      id: target.id,
      offsetX: point.x - target.x,
      offsetY: point.y - target.y,
    };

    isDragging = true;
  });

  node.addEventListener("dblclick", () => {
    if (currentTool !== "select") return;

    event.stopPropagation();

    selectedId = element.id;

    // Don't call render() here
    node.contentEditable = "plaintext-only";
    node.focus();

    placeCaretAtEnd(node);
  });
  node.addEventListener("input", () => {
    const target = elements.find((item) => item.id === element.id);

    if (!target) return;

    target.text = node.innerText.replace(/\n+/g, " ").trim() || "Text";
  });

  node.addEventListener("blur", () => {
    if (!element) return;
    const target = elements.find((item) => item.id === element.id);
    if (!target) return;
    target.text = node.innerText.replace(/\n+/g, " ").trim() || "Text";
    node.contentEditable = false;
    pushHistory();
    render();
  });

  node.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      document.execCommand("insertLineBreak");
    }
  });

  return node;
}

function placeCaretAtEnd(element) {
  const range = document.createRange();
  const sel = window.getSelection();
  range.selectNodeContents(element);
  range.collapse(false);
  sel.removeAllRanges();
  sel.addRange(range);
}

function renderLayers() {
  layersList.innerHTML = "";
  elements.forEach((element) => {
    const item = document.createElement("li");
    item.textContent = element.type.toUpperCase();
    item.classList.toggle("active", element.id === selectedId);
    item.addEventListener("click", () => {
      selectedId = element.id;
      render();
    });
    layersList.appendChild(item);
  });
}

function updatePropertiesPanel() {
  const selected = getSelectedElement();
  const inputs = [
    propFill,
    propStroke,
    propStrokeWidth,
    propLineWeight,
    propOpacity,
    propX,
    propY,
    propWidth,
    propHeight,
    propFontSize,
    propTextAlign,
    propTextColor,
  ];

  inputs.forEach((input) => {
    input.disabled = !selected;
  });

  if (deleteSelectedBtn) {
    deleteSelectedBtn.disabled = !selected;
  }

  if (propLineWeight) {
    propLineWeight.disabled =
      !selected || (selected.type !== "line" && selected.type !== "arrow");
  }

  if (!selected) {
    return;
  }

  propFill.value = selected.fill || "#4f8cff";
  propStroke.value = selected.stroke || "#111827";
  propStrokeWidth.value = selected.strokeWidth || 2;
  propLineWeight.value = ["1", "2", "4"].includes(String(selected.strokeWidth))
    ? String(selected.strokeWidth)
    : "2";
  propOpacity.value = selected.opacity ?? 1;
  propX.value = Math.round(selected.x);
  propY.value = Math.round(selected.y);
  propWidth.value = Math.round(selected.w);
  propHeight.value = Math.round(selected.h);
  propFontSize.value = selected.fontSize || 24;
  propTextAlign.value = selected.textAlign || "left";
  propTextColor.value = selected.textColor || "#111827";
}

function render() {
  stage.innerHTML = "";

  elements.forEach((element) => {
    const node =
      element.type === "text"
        ? createTextNode(element)
        : createShapeNode(element);
    stage.appendChild(node);
  });

  renderLayers();
  updatePropertiesPanel();
  updateStageTransform();
}

function addElement(type, x, y, config = {}) {
  const base = {
    id: uid(type),
    type,
    x,
    y,
    w: config.w ?? 160,
    h: config.h ?? 100,
    fill: config.fill ?? defaultState.fill,
    stroke: config.stroke ?? defaultState.stroke,
    strokeWidth: config.strokeWidth ?? defaultState.strokeWidth,
    opacity: config.opacity ?? defaultState.opacity,
    rotation: config.rotation ?? 0,
    fontSize: config.fontSize ?? defaultState.fontSize,
    textColor: config.textColor ?? defaultState.textColor,
    textAlign: config.textAlign ?? defaultState.textAlign,
    text: config.text ?? "Text",
    zIndex: elements.length + 1,
  };

  elements.push(base);
  selectedId = base.id;
  pushHistory();
  render();
  return base;
}

function createDraftShape(tool, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const w = Math.abs(dx);
  const h = Math.abs(dy);
  const isLine = tool === "line" || tool === "arrow";
  const length = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);

  if (w < 4 && h < 4) return null;

  const x = dx >= 0 ? start.x : end.x;
  const y = dy >= 0 ? start.y : end.y;

  const draft = {
    id: uid("draft"),
    type: tool,
    x: isLine ? start.x : x,
    y: isLine ? start.y : y,
    w: isLine ? length : w,
    h: isLine ? Math.max(2, defaultState.strokeWidth) : h,
    fill: defaultState.fill,
    stroke: getThemeForeground(),
    strokeWidth: defaultState.strokeWidth,
    opacity: defaultState.opacity,
    rotation: isLine ? angle : 0,
    zIndex: elements.length + 1,
    text: "Text",
    fontSize: defaultState.fontSize,
    textColor: defaultState.textColor,
    textAlign: defaultState.textAlign,
  };

  const el = document.createElement("div");
  el.className = `item shape-${tool}`;
  el.style.left = `${draft.x}px`;
  el.style.top = `${draft.y}px`;
  el.style.width = `${draft.w}px`;
  el.style.height = `${draft.h}px`;
  el.style.opacity = draft.opacity;
  el.style.background = draft.fill;
  el.style.borderColor = draft.stroke;
  el.style.borderWidth = `${draft.strokeWidth}px`;
  el.style.position = "absolute";
  el.style.pointerEvents = "none";
  if (isLine) {
    el.style.background = draft.stroke;
    el.style.width = `${length}px`;
    el.style.height = `${Math.max(2, defaultState.strokeWidth)}px`;
    el.style.transformOrigin = "left center";
    el.style.transform = `rotate(${angle}rad)`;
  }
  stage.appendChild(el);

  return { draft, el };
}

function beginDrawing(event) {
  const point = getCanvasPoint(event);
  const tool = currentTool;

  if (tool === "text") {
    addElement("text", point.x, point.y, {
      w: 150,
      h: 32,
      text: "Text",
      fill: "#ffffff",
      stroke: getThemeForeground(),
      textColor: getThemeForeground(),
      fontSize: defaultState.fontSize,
      textAlign: defaultState.textAlign,
      opacity: 1,
    });
    const created = getSelectedElement();
    const node = stage.querySelector(`[data-id="${created.id}"]`);
    if (node) {
      node.contentEditable = true;
      node.focus();
      placeCaretAtEnd(node);
    }
    return;
  }

  if (tool === "select") return;

  draftShape = {
    start: point,
    temp: null,
  };
}

function updateDraft(event) {
  if (!draftShape) return;
  const point = getCanvasPoint(event);
  const { start } = draftShape;
  const dx = point.x - start.x;
  const dy = point.y - start.y;

  if (!draftShape.temp) {
    draftShape.temp = createDraftShape(currentTool, start, point);
  }

  const current = draftShape.temp;
  const tool = currentTool;

  if (!current) return;
  const { draft, el } = current;

  if (tool === "line" || tool === "arrow") {
    draft.w = Math.max(1, Math.hypot(dx, dy));
    draft.h = Math.max(2, defaultState.strokeWidth);
    draft.x = start.x;
    draft.y = start.y;
    draft.rotation = Math.atan2(dy, dx);
  } else {
    draft.w = Math.abs(dx);
    draft.h = Math.abs(dy);
    draft.x = dx >= 0 ? start.x : point.x;
    draft.y = dy >= 0 ? start.y : point.y;
  }

  el.style.left = `${draft.x}px`;
  el.style.top = `${draft.y}px`;
  el.style.width = `${draft.w}px`;
  el.style.height = `${draft.h}px`;

  if (tool === "line" || tool === "arrow") {
    const length = Math.hypot(dx, dy) || 1;
    el.style.width = `${length}px`;
    el.style.height = `${Math.max(2, defaultState.strokeWidth)}px`;
    el.style.transformOrigin = "left center";
    el.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
  }
}

function finishDraft() {
  if (!draftShape || !draftShape.temp) {
    draftShape = null;
    return;
  }

  const { draft } = draftShape.temp;
  if (draft.w > 4 || draft.h > 4) {
    elements.push({
      ...draft,
      fill: draft.type === "line" ? "#000000" : defaultState.fill,
      stroke: getThemeForeground(),
      strokeWidth: defaultState.strokeWidth,
      opacity: defaultState.opacity,
      text: "Text",
      fontSize: defaultState.fontSize,
      textColor: defaultState.textColor,
      textAlign: defaultState.textAlign,
      zIndex: elements.length + 1,
    });
    selectedId = draft.id;
    pushHistory();
  }

  draftShape = null;
  render();
}

stage.addEventListener("pointerdown", (event) => {
  if (currentTool === "select") {
    const clicked = event.target.closest(".item");
    if (!clicked) {
      selectedId = null;
      render();
      return;
    }
    const itemId = clicked.dataset.id;
    const element = elements.find((el) => el.id === itemId);
    if (!element) return;
    selectedId = itemId;
    render();

    const point = getCanvasPoint(event);
    dragState = {
      id: itemId,
      offsetX: point.x - element.x,
      offsetY: point.y - element.y,
    };
    isDragging = true;
    return;
  }

  beginDrawing(event);
});

window.addEventListener("pointermove", (event) => {
  if (resizeState) {
    const element = elements.find((item) => item.id === resizeState.id);
    if (!element) return;

    const point = getCanvasPoint(event);
    const deltaX = point.x - resizeState.startX;
    const deltaY = point.y - resizeState.startY;
    const direction = resizeState.direction;
    const minWidth = element.type === "line" || element.type === "arrow" ? 8 : 20;
    const minHeight = element.type === "line" || element.type === "arrow" ? 2 : 20;
    const changesLeft = direction.includes("w");
    const changesTop = direction.includes("n");
    const changesRight = direction.includes("e");
    const changesBottom = direction.includes("s");

    let nextWidth = resizeState.w;
    let nextHeight = resizeState.h;
    let nextX = resizeState.x;
    let nextY = resizeState.y;

    if (changesRight) nextWidth = resizeState.w + deltaX;
    if (changesLeft) nextWidth = resizeState.w - deltaX;
    if (changesBottom) nextHeight = resizeState.h + deltaY;
    if (changesTop) nextHeight = resizeState.h - deltaY;

    if (nextWidth < minWidth) {
      nextWidth = minWidth;
      if (changesLeft) nextX = resizeState.x + resizeState.w - minWidth;
    } else if (changesLeft) {
      nextX = resizeState.x + deltaX;
    }

    if (nextHeight < minHeight) {
      nextHeight = minHeight;
      if (changesTop) nextY = resizeState.y + resizeState.h - minHeight;
    } else if (changesTop) {
      nextY = resizeState.y + deltaY;
    }

    element.x = clamp(nextX, 0, 1600 - nextWidth);
    element.y = clamp(nextY, 0, 900 - nextHeight);
    element.w = nextWidth;
    element.h = nextHeight;
    render();
    return;
  }

  if (isDragging && dragState) {
    const element = elements.find((item) => item.id === dragState.id);
    if (!element) return;

    const point = getCanvasPoint(event);
    element.x = clamp(point.x - dragState.offsetX, 0, 1600);
    element.y = clamp(point.y - dragState.offsetY, 0, 900);
    render();
    return;
  }

  if (draftShape) {
    updateDraft(event);
  }
});

window.addEventListener("pointerup", () => {
  if (resizeState) {
    resizeState = null;
    pushHistory();
  }

  if (dragState) {
    dragState = null;
    isDragging = false;
    pushHistory();
  }

  finishDraft();
});

function deleteSelectedElement() {
  if (!selectedId) return;

  elements = elements.filter((item) => item.id !== selectedId);
  selectedId = null;
  pushHistory();
  render();
}

if (deleteSelectedBtn) {
  deleteSelectedBtn.addEventListener("click", deleteSelectedElement);
}

window.addEventListener("keydown", (event) => {
  if (event.key === "Delete" && selectedId) {
    deleteSelectedElement();
  }

  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
    event.preventDefault();
    undo();
  }

  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "d") {
    event.preventDefault();
    if (selectedId) {
      const target = getSelectedElement();
      if (!target) return;
      const duplicate = JSON.parse(JSON.stringify(target));
      duplicate.id = uid(target.type);
      duplicate.x += 20;
      duplicate.y += 20;
      elements.push(duplicate);
      selectedId = duplicate.id;
      pushHistory();
      render();
    }
  }

  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "c") {
    const selected = getSelectedElement();
    if (selected) {
      navigator.clipboard?.writeText(JSON.stringify(selected));
    }
  }

  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "v") {
    navigator.clipboard?.readText().then((text) => {
      try {
        const copied = JSON.parse(text);
        if (!copied || !copied.id) return;
        const duplicate = {
          ...copied,
          id: uid(copied.type),
          x: copied.x + 20,
          y: copied.y + 20,
        };
        elements.push(duplicate);
        selectedId = duplicate.id;
        pushHistory();
        render();
      } catch (error) {
        console.warn("Clipboard paste failed", error);
      }
    });
  }

  if (event.key === " ") {
    event.preventDefault();
    document.body.style.cursor = "grabbing";
  }

  if (
    ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key) &&
    selectedId
  ) {
    const target = getSelectedElement();
    if (!target) return;
    const step = event.shiftKey ? 10 : 5;
    if (event.key === "ArrowLeft") target.x -= step;
    if (event.key === "ArrowRight") target.x += step;
    if (event.key === "ArrowUp") target.y -= step;
    if (event.key === "ArrowDown") target.y += step;
    pushHistory();
    render();
  }
});

window.addEventListener("keyup", () => {
  document.body.style.cursor =
    currentTool === "select" ? "default" : "crosshair";
});

zoomInBtn.addEventListener("click", () => {
  zoom = Number((zoom + 0.1).toFixed(2));
  updateStageTransform();
});

zoomOutBtn.addEventListener("click", () => {
  zoom = Number((zoom - 0.1).toFixed(2));
  zoom = clamp(zoom, 0.4, 2.5);
  updateStageTransform();
});

zoomResetBtn.addEventListener("click", () => {
  zoom = 1;
  panX = 0;
  panY = 0;
  updateStageTransform();
});

function updateThemeButton() {
  const isDark = document.body.classList.contains("dark-mode");
  themeToggleBtn.innerHTML = `<i class="ri-${isDark ? "sun" : "moon"}-line"></i>`;
  themeToggleBtn.title = isDark ? "Switch to light theme" : "Switch to dark theme";
  themeToggleBtn.setAttribute("aria-label", themeToggleBtn.title);
}

themeToggleBtn.addEventListener("click", () => {
  document.body.classList.toggle("dark-mode");
  updateThemeButton();
});

viewport.addEventListener(
  "wheel",
  (event) => {
    event.preventDefault();
    const delta = event.deltaY > 0 ? -0.1 : 0.1;
    zoom = clamp(Number((zoom + delta).toFixed(2)), 0.4, 2.5);
    updateStageTransform();
  },
  { passive: false },
);

viewport.addEventListener("pointerdown", (event) => {
  if (currentTool !== "select" || event.button !== 0) return;
  if (event.target !== viewport && !event.target.closest(".item")) {
    selectedId = null;
    render();
  }
});

propFill.addEventListener("input", (event) => {
  const selected = getSelectedElement();
  if (!selected) return;
  selected.fill = event.target.value;
  render();
});

propStroke.addEventListener("input", (event) => {
  const selected = getSelectedElement();
  if (!selected) return;
  selected.stroke = event.target.value;
  render();
});

propStrokeWidth.addEventListener("input", (event) => {
  const selected = getSelectedElement();
  if (!selected) return;
  selected.strokeWidth = Number(event.target.value) || 0;
  if (selected.type === "line" || selected.type === "arrow") {
    selected.h = Math.max(1, selected.strokeWidth);
  }
  render();
});

propLineWeight.addEventListener("change", (event) => {
  const selected = getSelectedElement();
  if (!selected || (selected.type !== "line" && selected.type !== "arrow")) {
    return;
  }
  selected.strokeWidth = Number(event.target.value);
  selected.h = selected.strokeWidth;
  pushHistory();
  render();
});

propOpacity.addEventListener("input", (event) => {
  const selected = getSelectedElement();
  if (!selected) return;
  selected.opacity = Number(event.target.value);
  render();
});

propX.addEventListener("input", (event) => {
  const selected = getSelectedElement();
  if (!selected) return;
  selected.x = Number(event.target.value);
  render();
});

propY.addEventListener("input", (event) => {
  const selected = getSelectedElement();
  if (!selected) return;
  selected.y = Number(event.target.value);
  render();
});

propWidth.addEventListener("input", (event) => {
  const selected = getSelectedElement();
  if (!selected) return;
  selected.w = Math.max(10, Number(event.target.value));
  render();
});

propHeight.addEventListener("input", (event) => {
  const selected = getSelectedElement();
  if (!selected) return;
  selected.h = Math.max(10, Number(event.target.value));
  render();
});

propFontSize.addEventListener("input", (event) => {
  const selected = getSelectedElement();
  if (!selected || selected.type !== "text") return;
  const nextFontSize = Math.max(8, Number(event.target.value) || 8);
  const previousFontSize = selected.fontSize || 24;
  const scale = nextFontSize / previousFontSize;
  selected.fontSize = nextFontSize;
  selected.w = Math.max(80, Math.round(selected.w * scale));
  selected.h = Math.max(24, Math.round(selected.h * scale));
  render();
});

propTextAlign.addEventListener("change", (event) => {
  const selected = getSelectedElement();
  if (!selected || selected.type !== "text") return;
  selected.textAlign = event.target.value;
  render();
});

propTextColor.addEventListener("input", (event) => {
  const selected = getSelectedElement();
  if (!selected || selected.type !== "text") return;
  selected.textColor = event.target.value;
  render();
});

toolButtons.forEach((button) => {
  button.addEventListener("click", () => setTool(button.dataset.tool));
});

textToolButton.addEventListener("click", (e) => {});

history.push(JSON.stringify(elements));
render();
setTool("select");
updateThemeButton();

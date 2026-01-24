const canvas = document.querySelector("#canvas")
const rBtn = document.querySelector("#rectangleBtn")
const tBtn = document.querySelector("#textBtn")
let rCounter = 1
let tCounter = 1


const elements = [] //id,size,position,type
let activeElementId = null
let isDragging = false
let offsetX = 0
let offsetY = 0
let isResizing = false;
let resizeStartX = 0;
let resizeStartY = 0;
let isRotating = false;
let rotateStartAngle = 0;
let elementStartRotation = 0;



function renderLayers(){
    const list = document.getElementById("layersList");
    list.innerHTML = "";

    elements.forEach(el => {
        const li = document.createElement("li");
        li.textContent = el.id;
        li.dataset.id = el.id;

        if (el.id === activeElementId) {
            li.classList.add("active");
        }

        li.addEventListener("click", () => {
            selectElement(el.id);
        });

        list.appendChild(li);
    });
}

function updatePropertiesPanel() {
    if (!activeElementId) return;

    const data = elements.find(el => el.id === activeElementId);
    if (!data) return;

    document.getElementById("prop-x").value = data.x;
    document.getElementById("prop-y").value = data.y;
    document.getElementById("prop-width").value = data.width;
    document.getElementById("prop-height").value = data.height;
    document.getElementById("prop-rotate").value = data.rotation || 0;
}
function selectElement(id){
    if (activeElementId) {
        const prev = document.getElementById(activeElementId);
        if (prev) prev.classList.remove("selected");
    }

    activeElementId = id;

    const current = document.getElementById(id);
    if (current) current.classList.add("selected");

    renderLayers();
    updatePropertiesPanel();
}

function applyStyles(data) {
    const el = document.getElementById(data.id);
    if (!el) return;

    el.style.left = data.x + "px";
    el.style.top = data.y + "px";
    el.style.width = data.width + "px";
    el.style.height = data.height + "px";
    el.style.transform = `rotate(${data.rotation || 0}deg)`;
}


class Element{
    constructor(id,type){
        this.id=id,
        this.height=100;
        this.width=150;
        this.x= 255;
        this.y= 255;
        this.type=type;
        this.rotation = 0;
        this.text = "Double click";
    }
}


rBtn.addEventListener("click",(e)=>{

    const id = "rect" + rCounter
    const data = new Element(id,"rectangle")
    elements.push(data)

    const rect = document.createElement("div")
    rect.id = data.id
    rect.className = "rect"
    canvas.appendChild(rect)

    const handle = document.createElement("div");
    handle.className = "resize-handle";
    rect.appendChild(handle);

    const rotateHandle = document.createElement("div");
    rotateHandle.className = "rotate-handle";
    rect.appendChild(rotateHandle);

    rect.style.left = data.x + "px";    
    rect.style.top = data.y + "px";
    rect.style.height = data.height + "px";
    rect.style.width = data.width + "px";
    
    rect.addEventListener("click",(e)=>{
        e.stopPropagation()
        selectElement(data.id)
    })
    rect.addEventListener("mousedown",(e)=>{
        if (isResizing) return; 
        if(activeElementId!==data.id)return;
        isDragging = true
        
        offsetX = e.clientX - data.x
        offsetY = e.clientY - data.y
    })

    handle.addEventListener("mousedown", (e) => {
    e.stopPropagation();   
    isResizing = true;
    resizeStartX = e.clientX;
    resizeStartY = e.clientY;
    });

    rotateHandle.addEventListener("mousedown",(e)=>{
    e.stopPropagation();
    isRotating = true;

    const data = elements.find(el => el.id === activeElementId);
    if (!data) return;

    elementStartRotation = data.rotation;

    const rectBox = rect.getBoundingClientRect();
    const centerX = rectBox.left + rectBox.width / 2;
    const centerY = rectBox.top + rectBox.height / 2;

    rotateStartAngle =
        Math.atan2(e.clientY - centerY, e.clientX - centerX);
    });

    rCounter++;
    renderLayers();
})
tBtn.addEventListener("click",(e)=>{

    const id = "text" + tCounter
    const data = new Element(id,"text")
    elements.push(data)

    const text = document.createElement("div")
    text.id = data.id
    text.className = "text"
    text.textContent = data.text;
    canvas.appendChild(text)

    const handle = document.createElement("div");
    handle.className = "resize-handle";
    text.appendChild(handle);  

    const rotateHandle = document.createElement("div");
    rotateHandle.className = "rotate-handle";
    text.appendChild(rotateHandle);

    text.style.left = data.x + "px"
    text.style.top = data.y + "px"
    text.style.height = data.height + "px"
    text.style.width = data.width + "px"
    
    text.addEventListener("click",(e)=>{
        e.stopPropagation()
        selectElement(data.id)
    })

    text.addEventListener("dblclick", (e) => {
    e.stopPropagation();

    text.contentEditable = true;
    text.focus();

    isDragging = false;
    });

    text.addEventListener("blur", () => {
    text.contentEditable = false;

    const dataObj = elements.find(el => el.id === text.id);
    if (dataObj) {
        dataObj.text = text.textContent;
    }
    });


    handle.addEventListener("mousedown", (e) => {
    e.stopPropagation();   
    isResizing = true;
    resizeStartX = e.clientX;
    resizeStartY = e.clientY;
    });

    text.addEventListener("mousedown",(e)=>{
        if (text.contentEditable === "true") return;
        if (isResizing) return; 
        if(activeElementId!==data.id)return;

        isDragging = true

        offsetX = e.clientX - data.x
        offsetY = e.clientY - data.y
    })

    

    tCounter++;
    renderLayers();
})

canvas.addEventListener("click",()=>{
    if(activeElementId){
        const prev = document.getElementById(activeElementId)
        if(prev) prev.classList.remove("selected")
        activeElementId = null
    }

})

document.addEventListener("mousemove",(e)=>{
    if(isDragging && activeElementId){
    const data = elements.find(el => el.id === activeElementId);
    if (!data) return;

    const canvasRect = canvas.getBoundingClientRect();

    let newX = e.clientX - offsetX;
    let newY = e.clientY - offsetY;

    if (newX < 0) newX = 0;
    if (newY < 0) newY = 0;

    if (newX + data.width > canvasRect.width) {
        newX = canvasRect.width - data.width;
    }
    if (newY + data.height > canvasRect.height) {
        newY = canvasRect.height - data.height;
    }

    data.x = newX;
    data.y = newY;

    const el = document.getElementById(data.id);
    if (el) {
        el.style.left = data.x + "px";
        el.style.top = data.y + "px";
    }
    }else if (isResizing && activeElementId) {

    const data = elements.find(el => el.id === activeElementId);
    if (!data) return;

    const dx = e.clientX - resizeStartX;
    const dy = e.clientY - resizeStartY;

    data.width += dx;
    data.height += dy;

    resizeStartX = e.clientX;
    resizeStartY = e.clientY;

    const dom = document.getElementById(data.id);
    dom.style.width = data.width + "px";
    dom.style.height = data.height + "px";
    }else if (isRotating && activeElementId) {

    const data = elements.find(el => el.id === activeElementId);
    if (!data) return;

    const el = document.getElementById(data.id);
    const box = el.getBoundingClientRect();

    const centerX = box.left + box.width / 2;
    const centerY = box.top + box.height / 2;

    const currentAngle =
        Math.atan2(e.clientY - centerY, e.clientX - centerX);

    const angleDiff = currentAngle - rotateStartAngle;

    data.rotation = elementStartRotation + angleDiff * (180 / Math.PI);

    el.style.transform = `rotate(${data.rotation}deg)`;
    }
})


document.addEventListener("mouseup", () => {
    isDragging = false;
    
});
document.addEventListener("mouseup", () => {
    isResizing = false;
});
document.addEventListener("mouseup",()=>{
    isRotating = false;
});

document.addEventListener("keydown", (e) => {
    if (!activeElementId) return;
    if (e.key === "Delete") {
    const index = elements.findIndex(el => el.id === activeElementId);
    if (index === -1) return;

    const dom = document.getElementById(activeElementId);
    if (dom) dom.remove();

    elements.splice(index, 1);
    activeElementId = null;

    renderLayers()
    return
}
    const data = elements.find(el => el.id === activeElementId);
    if (!data) return;

    const step = 5;

    if (e.key === "ArrowLeft") data.x -= step;
    if (e.key === "ArrowRight") data.x += step;
    if (e.key === "ArrowUp") data.y -= step;
    if (e.key === "ArrowDown") data.y += step;

    const el = document.getElementById(data.id);
    el.style.left = data.x + "px";
    el.style.top = data.y + "px";
});//keyboard interaction

["x", "y", "width", "height", "rotate"].forEach(prop => {
    document.getElementById("prop-" + prop).addEventListener("input", (e) => {
        if (!activeElementId) return;

        const data = elements.find(el => el.id === activeElementId);
        if (!data) return;

        data[prop === "rotate" ? "rotation" : prop] = Number(e.target.value);
        applyStyles(data);
    });
});
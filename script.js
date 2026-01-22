const canvas = document.querySelector("#canvas")
const rBtn = document.querySelector("#rectangleBtn")
const tBtn = document.querySelector("#textBtn")
let rCounter = 1
let tCounter = 1


const elements = [] //id,size,position,type

class Element{
    constructor(id,type){
        this.id=id,
        this.height=100,
        this.width=150,
        this.x= 255,
        this.y= 255,
        this.type=type
    }
}


rBtn.addEventListener("click",()=>{

    const id = "rect" + rCounter
    const data = new Element(id,"rectangle")
    elements.push(data)

    const rect = document.createElement("div")
    rect.id = data.id
    rect.className = "rect"
    canvas.appendChild(rect)


    rect.style.left = data.x + "px";
    rect.style.top = data.y + "px";
    rect.style.height = data.height + "px";
    rect.style.width = data.width + "px";
    rCounter++;

    rect.addEventListener("click",()=>{

        rect.style.outline = "blue 2px solid"
        rect.style.border =
    })
})
tBtn.addEventListener("click",()=>{

    const id = "text" + tCounter
    const data = new Element(id,"text")
    elements.push(data)

    const text = document.createElement("div")
    text.id = data.id
    text.className = "text"
    canvas.appendChild(text)


    text.style.left = data.x + "px"
    text.style.top = data.y + "px"
    text.style.height = data.height + "px"
    text.style.width = data.width + "px"
    tCounter++;
})


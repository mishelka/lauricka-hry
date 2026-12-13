// Approved 7 x 10 reference board; shutters reveal their child blocks.
export default {
  id: 24, name: "Level 24", revision: 2, width: 7, height: 10,
  // Reference layout, with contents of the four shutters transcribed separately.
  walls: [],
  doors: [
    {"side":"top","index":0,"span":3,"color":"green","locked":6},
    {"side":"right","index":0,"span":3,"color":"purple","locked":14},
    {"side":"left","index":3,"span":2,"color":"yellow","locked":0},
    {"side":"left","index":5,"span":2,"color":"blue","locked":3},
    {"side":"right","index":7,"span":3,"color":"cyan","locked":22},
    {"side":"bottom","index":1,"span":3,"color":"red","locked":10}
  ],
  blocks: [
    {"id":"24-shutter5","r":0,"c":0,"color":"purple","shape":"3x4","frozen":5, "children": [
      {"id":"24-5-yellow","r":0,"c":0,"color":"yellow","shape":"1x2"},
      {"id":"24-5-green","r":1,"c":0,"color":"green","shape":"2x2"},
      {"id":"24-5-cyan","r":0,"c":2,"color":"cyan","shape":"3x1"},
      {"id":"24-5-purple","r":0,"c":3,"color":"purple","shape":"3x1"}
    ]},
    {"id":"24-shutter8","r":7,"c":0,"color":"purple","shape":"3x4","frozen":8, "children": [
      {"id":"24-8-yellow","r":0,"c":0,"color":"yellow","shape":"1x2","frozen":2},
      {"id":"24-8-blue","r":1,"c":0,"color":"blue","shape":"2x2","innerColor":"cyan"},
      {"id":"24-8-green","r":0,"c":2,"color":"green","shape":"3x1"},
      {"id":"24-8-purple","r":0,"c":3,"color":"purple","shape":"3x1","innerColor":"cyan"}
    ]},
    {"id":"24-shutter13","r":0,"c":4,"color":"purple","shape":"7x3","frozen":13, "children": [
      {"id":"24-13-purple","r":0,"c":0,"color":"purple","cells":[[0,0],[1,0],[1,1]]},
      {"id":"24-13-yellow","r":0,"c":1,"color":"yellow","cells":[[0,0],[0,1],[1,1]],"innerColor":"cyan"},
      {"id":"24-13-cyan4","r":2,"c":0,"color":"cyan","cells":[[0,0],[0,1],[1,0]],"frozen":4},
      {"id":"24-13-green4","r":2,"c":1,"color":"green","cells":[[0,1],[1,0],[1,1]],"frozen":4,"innerColor":"cyan"},
      {"id":"24-13-purple-row","r":4,"c":0,"color":"purple","shape":"1x3","innerColor":"cyan"},
      {"id":"24-13-red9","r":5,"c":0,"color":"red","shape":"1x1","frozen":9},
      {"id":"24-13-blue7","r":5,"c":0,"color":"blue","cells":[[0,1],[1,0],[1,1]],"frozen":7,"direction":"horizontal","arrowRow":1},
      {"id":"24-13-red7","r":5,"c":2,"color":"red","shape":"2x1","frozen":7}
    ]},
    {"id":"24-shutter21","r":7,"c":4,"color":"purple","shape":"3x3","frozen":21, "children": [
      {"id":"24-21-cross","r":0,"c":0,"color":"green","cells":[[0,1],[1,0],[1,1],[1,2],[2,1]]}
    ]},
    {"id":"24-center-yellowL","r":3,"c":0,"color":"yellow","cells":[[0,0],[0,1],[1,0]]},
    {"id":"24-center-green","r":3,"c":2,"color":"green","shape":"1x2"},
    {"id":"24-center-red","r":4,"c":1,"color":"red","shape":"1x2"},
    {"id":"24-center-yellow","r":4,"c":3,"color":"yellow","shape":"1x1"},
    {"id":"24-center-red3","r":5,"c":0,"color":"red","shape":"2x1","frozen":3},
    {"id":"24-center-blue2","r":5,"c":1,"color":"blue","shape":"2x1","frozen":2},
    {"id":"24-center-purple","r":5,"c":2,"color":"purple","shape":"1x2"},
    {"id":"24-center-yellow-low","r":6,"c":2,"color":"yellow","shape":"1x1"},
    {"id":"24-center-blue-low","r":6,"c":3,"color":"blue","shape":"1x1"}
  ]
};

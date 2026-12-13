// The approved 7 x 8 board, including all five frozen sections.
export default {
  id: 25, name: "Level 25", revision: 2, width: 7, height: 8,
  walls: [],
  doors: [
    {"side":"top","index":0,"span":3,"color":"purple","locked":8},
    {"side":"right","index":0,"span":2,"color":"red","locked":0},
    {"side":"left","index":4,"span":1,"color":"blue","locked":2},
    {"side":"right","index":5,"span":3,"color":"green","locked":0},
    {"side":"left","index":6,"span":2,"color":"pink","locked":8},
    {"side":"bottom","index":0,"span":3,"color":"cyan","locked":8},
    {"side":"bottom","index":3,"span":3,"color":"yellow","locked":8}
  ],
  blocks: [
    {"id":"25-top-red","r":0,"c":0,"shape":"1x3","color":"red","direction":"horizontal"},
    {"id":"25-top-blue","r":1,"c":0,"shape":"1x3","color":"blue"},
    {"id":"25-top-cyan","r":2,"c":0,"shape":"1x3","color":"cyan","direction":"vertical"},
    {"id":"25-ice-yellow-left","r":0,"c":3,"shape":"3x1","color":"yellow","frozen":5,"direction":"vertical"},
    {"id":"25-ice-green","r":0,"c":4,"shape":"3x1","color":"green","frozen":5},
    {"id":"25-ice-yellow-right","r":0,"c":5,"shape":"3x1","color":"yellow","frozen":5,"direction":"vertical"},
    {"id":"25-ice-purple","r":0,"c":6,"shape":"3x1","color":"purple","frozen":5},
    {"id":"25-mid-red","r":3,"c":0,"shape":"1x2","color":"red"},
    {"id":"25-mid-purple","r":3,"c":2,"shape":"1x2","color":"purple"},
    {"id":"25-mid-cyan","r":3,"c":4,"shape":"1x3","color":"cyan"},
    {"id":"25-mid-green","r":4,"c":0,"shape":"1x3","color":"green"},
    {"id":"25-small-red","r":4,"c":3,"shape":"1x1","color":"red"},
    {"id":"25-arrow-blue","r":4,"c":4,"shape":"1x3","color":"blue","direction":"horizontal"},
    {"id":"25-lower-yellow","r":5,"c":0,"shape":"1x2","color":"yellow"},
    {"id":"25-lower-blue","r":5,"c":2,"shape":"1x2","color":"blue"},
    {"id":"25-lower-green","r":5,"c":4,"shape":"1x3","color":"green"},
    {"id":"25-shutter8","r":6,"c":0,"shape":"2x7","color":"purple","frozen":8, "children": [
      {"id":"25-inside-green","r":0,"c":0,"shape":"2x2","color":"green"},
      {"id":"25-inside-purple","r":0,"c":2,"shape":"1x3","color":"purple"},
      {"id":"25-inside-blue","r":1,"c":2,"shape":"1x3","color":"blue"},
      {"id":"25-inside-pink","r":0,"c":5,"shape":"2x2","color":"pink","direction":"horizontal"}
    ]}
  ]
};

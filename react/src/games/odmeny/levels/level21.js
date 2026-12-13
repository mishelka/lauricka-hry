// Recreated from Michaela's 6 x 6 reference.
export default {
  id: 21, name: "Level 21", revision: 2, width: 6, height: 6,
  walls: [],
  doors: [
    {"side":"top","index":0,"span":3,"color":"green","locked":3},
    {"side":"top","index":4,"span":1,"color":"red","locked":4},
    {"side":"left","index":0,"span":3,"color":"purple","locked":10},
    {"side":"right","index":0,"span":3,"color":"red","locked":0},
    {"side":"right","index":4,"span":1,"color":"red","locked":5},
    {"side":"bottom","index":0,"span":3,"color":"yellow","locked":8},
    {"side":"bottom","index":3,"span":3,"color":"blue","locked":6}
  ],
  blocks: [
    {"id":"21-1","r":0,"c":0,"color":"red","shape":"1x3","direction":"horizontal"},
    {"id":"21-2","r":0,"c":3,"color":"green","shape":"1x3"},
    {"id":"21-3","r":1,"c":0,"color":"yellow","shape":"1x3","innerColor":"blue"},
    {"id":"21-4","r":1,"c":3,"color":"red","shape":"1x3","direction":"horizontal"},
    {"id":"21-5","r":2,"c":0,"color":"red","shape":"1x3","direction":"horizontal"},
    {"id":"21-6","r":2,"c":3,"color":"yellow","shape":"1x3"},
    {"id":"21-7","r":3,"c":0,"color":"yellow","shape":"1x3","frozen":7},
    {"id":"21-8","r":3,"c":3,"color":"purple","shape":"3x1"},
    {"id":"21-9","r":3,"c":4,"color":"red","shape":"3x1","direction":"vertical"},
    {"id":"21-10","r":3,"c":5,"color":"blue","shape":"3x1","innerColor":"purple"},
    {"id":"21-11","r":4,"c":0,"color":"red","shape":"1x3","direction":"horizontal"},
    {"id":"21-12","r":5,"c":0,"color":"green","shape":"1x3","direction":"vertical","arrowCol":1}
  ]
};

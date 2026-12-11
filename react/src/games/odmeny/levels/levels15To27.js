// Fixed boards for the second half of M and all of P.
export const levels15To27 = [
  {
    id: 15, name: "Level 15", revision: 2, width: 6, height: 9,
    // Board and pieces follow the opening image of the supplied walkthrough.
    // Exit colors and locks are adapted to the local game and tested for solvability.
    walls: [{"r":3,"c":0},{"r":3,"c":1},{"r":3,"c":4},{"r":3,"c":5},{"r":4,"c":0},{"r":4,"c":1},{"r":4,"c":4},{"r":4,"c":5},{"r":5,"c":0},{"r":5,"c":1},{"r":5,"c":4},{"r":5,"c":5}],
    doors: [
      {"side":"top","index":1,"span":2,"color":"white","locked":4},
      {"side":"top","index":3,"span":2,"color":"black","locked":3},
      {"side":"left","index":0,"span":3,"color":"purple","locked":1},
      {"side":"right","index":0,"span":3,"color":"green"},
      {"side":"left","index":6,"span":3,"color":"red"},
      {"side":"right","index":6,"span":3,"color":"green"},
      {"side":"bottom","index":0,"span":2,"color":"pink","locked":1},
      {"side":"bottom","index":2,"span":2,"color":"blue"}
    ],
    blocks: [
      {"id":"1","r":0,"c":0,"color":"purple","cells":[[0,0],[1,0],[2,0]]},
      {"id":"2","r":0,"c":1,"color":"black","cells":[[0,0],[1,0]]},
      {"id":"3","r":2,"c":1,"color":"white","cells":[[0,0]]},
      {"id":"4","r":0,"c":2,"color":"white","cells":[[0,0],[1,0]]},
      {"id":"5","r":2,"c":2,"color":"black","cells":[[0,0],[1,0]]},
      {"id":"6","r":4,"c":2,"color":"pink","cells":[[0,0]]},
      {"id":"7","r":0,"c":3,"color":"black","cells":[[0,0],[1,0]]},
      {"id":"8","r":2,"c":3,"color":"white","cells":[[0,0],[1,0]]},
      {"id":"9","r":4,"c":3,"color":"black","cells":[[0,0]]},
      {"id":"10","r":0,"c":4,"color":"white","cells":[[0,0],[1,0]]},
      {"id":"11","r":2,"c":4,"color":"black","cells":[[0,0]]},
      {"id":"12","r":0,"c":5,"color":"green","cells":[[0,0],[1,0],[2,0]],"innerColor":"pink"},
      {"id":"13","r":5,"c":2,"color":"blue","cells":[[0,0],[1,0]]},
      {"id":"14","r":7,"c":2,"color":"pink","cells":[[0,0],[1,0]]},
      {"id":"15","r":5,"c":3,"color":"pink","cells":[[0,0],[1,0]]},
      {"id":"16","r":7,"c":3,"color":"blue","cells":[[0,0],[1,0]]},
      {"id":"17","r":6,"c":0,"color":"red","cells":[[0,0],[1,0],[2,0]],"innerColor":"green"},
      {"id":"18","r":6,"c":1,"color":"pink","cells":[[0,0]]},
      {"id":"19","r":7,"c":1,"color":"blue","cells":[[0,0],[1,0]]},
      {"id":"20","r":6,"c":4,"color":"blue","cells":[[0,0]]},
      {"id":"21","r":7,"c":4,"color":"pink","cells":[[0,0],[1,0]]},
      {"id":"22","r":6,"c":5,"color":"green","cells":[[0,0],[1,0],[2,0]]}
    ]
  },
  {
    id: 16, name: "Level 16", revision: 1, width: 6, height: 7,
    walls: [{"r":2,"c":2},{"r":3,"c":2},{"r":4,"c":2}],
    doors: [
      {"side":"top","index":1,"span":2,"color":"blue"},
      {"side":"right","index":1,"span":2,"color":"green"},
      {"side":"bottom","index":3,"span":2,"color":"purple"},
      {"side":"left","index":4,"span":2,"color":"pink"},
      {"side":"top","index":3,"span":2,"color":"yellow"},
      {"side":"bottom","index":1,"span":2,"color":"red"}
    ],
    blocks: [
      {"id":"1","color":"red","r":4,"c":4,"cells":[[0,0],[0,1]]},
      {"id":"2","color":"pink","r":6,"c":1,"cells":[[0,0]]},
      {"id":"3","color":"yellow","r":0,"c":0,"cells":[[0,0],[0,1]]},
      {"id":"4","color":"purple","r":3,"c":4,"cells":[[0,0]]},
      {"id":"5","color":"green","r":0,"c":5,"cells":[[0,0]]},
      {"id":"6","color":"green","r":1,"c":3,"cells":[[0,0],[0,1]]},
      {"id":"7","color":"pink","r":2,"c":0,"cells":[[0,0],[1,0]]},
      {"id":"8","color":"pink","r":4,"c":3,"cells":[[0,0]]}
    ]
  },
  {
    id: 17, name: "Level 17", revision: 1, width: 7, height: 7,
    walls: [{"r":2,"c":1},{"r":2,"c":5},{"r":4,"c":1},{"r":4,"c":5}],
    doors: [
      {"side":"top","index":1,"span":2,"color":"green"},
      {"side":"right","index":1,"span":2,"color":"purple"},
      {"side":"bottom","index":4,"span":2,"color":"pink","locked":3},
      {"side":"left","index":4,"span":2,"color":"yellow"},
      {"side":"top","index":4,"span":2,"color":"red"},
      {"side":"bottom","index":1,"span":2,"color":"blue"}
    ],
    blocks: [
      {"id":"1","color":"pink","r":4,"c":2,"cells":[[0,0],[1,0],[1,1]]},
      {"id":"2","color":"blue","r":5,"c":4,"cells":[[0,0],[0,1]]},
      {"id":"3","color":"blue","r":3,"c":1,"cells":[[0,0]]},
      {"id":"4","color":"yellow","r":1,"c":0,"cells":[[0,0]]},
      {"id":"5","color":"blue","r":6,"c":4,"cells":[[0,0],[0,1]]},
      {"id":"6","color":"yellow","r":6,"c":2,"cells":[[0,0]]},
      {"id":"7","color":"purple","r":4,"c":3,"cells":[[0,0],[0,1]]},
      {"id":"8","color":"purple","r":0,"c":5,"cells":[[0,0]]},
      {"id":"9","color":"purple","r":4,"c":6,"cells":[[0,0],[1,0]]}
    ]
  },
  {
    id: 18, name: "Level 18", revision: 1, width: 6, height: 8,
    walls: [{"r":3,"c":0},{"r":3,"c":1},{"r":3,"c":2},{"r":5,"c":3},{"r":5,"c":4},{"r":5,"c":5}],
    doors: [
      {"side":"top","index":1,"span":2,"color":"purple","locked":4},
      {"side":"right","index":1,"span":2,"color":"pink"},
      {"side":"bottom","index":3,"span":2,"color":"yellow"},
      {"side":"left","index":5,"span":2,"color":"red"},
      {"side":"top","index":3,"span":2,"color":"blue"},
      {"side":"bottom","index":1,"span":2,"color":"green"}
    ],
    blocks: [
      {"id":"1","color":"pink","r":2,"c":0,"cells":[[0,0]]},
      {"id":"2","color":"red","r":6,"c":2,"cells":[[0,0],[1,0],[1,1]]},
      {"id":"3","color":"pink","r":0,"c":3,"cells":[[0,0],[0,1]]},
      {"id":"4","color":"purple","r":2,"c":3,"cells":[[0,0]]},
      {"id":"5","color":"red","r":4,"c":3,"cells":[[0,0]]},
      {"id":"6","color":"red","r":7,"c":0,"cells":[[0,0],[0,1]]},
      {"id":"7","color":"pink","r":2,"c":4,"cells":[[0,0],[1,0]]},
      {"id":"8","color":"pink","r":3,"c":5,"cells":[[0,0],[1,0]]},
      {"id":"9","color":"yellow","r":6,"c":5,"cells":[[0,0]]}
    ]
  },
  {
    id: 19, name: "Level 19", revision: 1, width: 7, height: 7,
    walls: [{"r":2,"c":2},{"r":2,"c":4},{"r":4,"c":2},{"r":4,"c":4}],
    doors: [
      {"side":"top","index":1,"span":2,"color":"pink","locked":1},
      {"side":"right","index":1,"span":2,"color":"yellow"},
      {"side":"bottom","index":4,"span":2,"color":"red","locked":1},
      {"side":"left","index":4,"span":2,"color":"blue"},
      {"side":"top","index":4,"span":2,"color":"green"},
      {"side":"bottom","index":1,"span":2,"color":"purple"}
    ],
    blocks: [
      {"id":"1","color":"pink","r":3,"c":3,"cells":[[0,0]]},
      {"id":"2","color":"red","r":5,"c":2,"cells":[[0,0]]},
      {"id":"3","color":"pink","r":0,"c":4,"cells":[[0,0],[1,0],[1,1]]},
      {"id":"4","color":"purple","r":6,"c":5,"cells":[[0,0]],"frozen":5},
      {"id":"5","color":"yellow","r":4,"c":6,"cells":[[0,0],[1,0]]},
      {"id":"6","color":"blue","r":3,"c":1,"cells":[[0,0],[1,0]]},
      {"id":"7","color":"purple","r":5,"c":0,"cells":[[0,0],[0,1]]},
      {"id":"8","color":"pink","r":1,"c":0,"cells":[[0,0],[1,0],[1,1]],"frozen":2},
      {"id":"9","color":"purple","r":5,"c":3,"cells":[[0,0]]},
      {"id":"10","color":"purple","r":5,"c":4,"cells":[[0,0]]}
    ]
  },
  {
    id: 20, name: "Level 20", revision: 1, width: 7, height: 8,
    walls: [{"r":2,"c":1},{"r":3,"c":1},{"r":4,"c":1},{"r":2,"c":5},{"r":3,"c":5},{"r":4,"c":5}],
    doors: [
      {"side":"top","index":1,"span":2,"color":"yellow","locked":2},
      {"side":"right","index":1,"span":2,"color":"red"},
      {"side":"bottom","index":4,"span":2,"color":"blue"},
      {"side":"left","index":5,"span":2,"color":"green"},
      {"side":"top","index":4,"span":2,"color":"purple","locked":1},
      {"side":"bottom","index":1,"span":2,"color":"pink"}
    ],
    blocks: [
      {"id":"1","color":"pink","r":5,"c":2,"cells":[[0,0]]},
      {"id":"2","color":"blue","r":6,"c":1,"cells":[[0,0],[1,0]]},
      {"id":"3","color":"yellow","r":1,"c":4,"cells":[[0,0]]},
      {"id":"4","color":"yellow","r":3,"c":0,"cells":[[0,0]],"frozen":1},
      {"id":"5","color":"yellow","r":1,"c":0,"cells":[[0,0]]},
      {"id":"6","color":"purple","r":3,"c":3,"cells":[[0,0]]},
      {"id":"7","color":"red","r":0,"c":6,"cells":[[0,0]]},
      {"id":"8","color":"blue","r":4,"c":6,"cells":[[0,0]],"frozen":1},
      {"id":"9","color":"purple","r":2,"c":2,"cells":[[0,0],[0,1]]},
      {"id":"10","color":"blue","r":5,"c":3,"cells":[[0,0],[0,1]]}
    ]
  },
  {
    id: 21, name: "Level 21", revision: 1, width: 6, height: 8,
    walls: [{"r":1,"c":2},{"r":2,"c":2},{"r":4,"c":3},{"r":5,"c":3},{"r":6,"c":3}],
    doors: [
      {"side":"top","index":1,"span":2,"color":"red"},
      {"side":"right","index":1,"span":2,"color":"blue"},
      {"side":"bottom","index":3,"span":2,"color":"green","locked":3},
      {"side":"left","index":5,"span":2,"color":"purple"},
      {"side":"top","index":3,"span":2,"color":"pink","locked":3},
      {"side":"bottom","index":1,"span":2,"color":"yellow"}
    ],
    blocks: [
      {"id":"1","color":"green","r":3,"c":5,"cells":[[0,0]]},
      {"id":"2","color":"blue","r":2,"c":3,"cells":[[0,0],[1,0],[1,1]]},
      {"id":"3","color":"yellow","r":3,"c":0,"cells":[[0,0],[1,0]]},
      {"id":"4","color":"yellow","r":4,"c":2,"cells":[[0,0],[1,0]],"frozen":2},
      {"id":"5","color":"pink","r":1,"c":4,"cells":[[0,0],[1,0],[1,1]]},
      {"id":"6","color":"blue","r":0,"c":4,"cells":[[0,0]]},
      {"id":"7","color":"green","r":4,"c":4,"cells":[[0,0],[0,1]]},
      {"id":"8","color":"yellow","r":1,"c":1,"cells":[[0,0],[1,0]],"frozen":2},
      {"id":"9","color":"yellow","r":5,"c":0,"cells":[[0,0]]},
      {"id":"10","color":"yellow","r":3,"c":2,"cells":[[0,0]]}
    ]
  },
  {
    id: 22, name: "Level 22", revision: 1, width: 7, height: 7,
    walls: [{"r":2,"c":2},{"r":2,"c":3},{"r":2,"c":4},{"r":4,"c":2},{"r":4,"c":3},{"r":4,"c":4}],
    doors: [
      {"side":"top","index":1,"span":2,"color":"blue"},
      {"side":"right","index":1,"span":2,"color":"green"},
      {"side":"bottom","index":4,"span":2,"color":"purple","locked":3},
      {"side":"left","index":4,"span":2,"color":"pink"},
      {"side":"top","index":4,"span":2,"color":"yellow","locked":2},
      {"side":"bottom","index":1,"span":2,"color":"red"}
    ],
    blocks: [
      {"id":"1","color":"green","r":0,"c":2,"cells":[[0,0],[0,1]],"frozen":3},
      {"id":"2","color":"green","r":3,"c":1,"cells":[[0,0],[0,1]]},
      {"id":"3","color":"red","r":4,"c":0,"cells":[[0,0],[1,0]]},
      {"id":"4","color":"green","r":1,"c":0,"cells":[[0,0],[0,1]]},
      {"id":"5","color":"green","r":5,"c":3,"cells":[[0,0],[0,1]],"frozen":3},
      {"id":"6","color":"purple","r":6,"c":3,"cells":[[0,0]]},
      {"id":"7","color":"yellow","r":1,"c":2,"cells":[[0,0]]},
      {"id":"8","color":"purple","r":5,"c":5,"cells":[[0,0],[0,1]]},
      {"id":"9","color":"yellow","r":1,"c":3,"cells":[[0,0],[0,1]],"frozen":2},
      {"id":"10","color":"green","r":0,"c":4,"cells":[[0,0],[0,1]]},
      {"id":"11","color":"red","r":5,"c":2,"cells":[[0,0]]}
    ]
  },
  {
    id: 23, name: "Level 23", revision: 1, width: 7, height: 8,
    walls: [{"r":2,"c":2},{"r":2,"c":4},{"r":4,"c":2},{"r":4,"c":4},{"r":6,"c":2},{"r":6,"c":4}],
    doors: [
      {"side":"top","index":1,"span":2,"color":"green","locked":1},
      {"side":"right","index":1,"span":2,"color":"purple"},
      {"side":"bottom","index":4,"span":2,"color":"pink","locked":1},
      {"side":"left","index":5,"span":2,"color":"yellow"},
      {"side":"top","index":4,"span":2,"color":"red"},
      {"side":"bottom","index":1,"span":2,"color":"blue"}
    ],
    blocks: [
      {"id":"1","color":"green","r":0,"c":3,"cells":[[0,0],[0,1]],"frozen":4},
      {"id":"2","color":"blue","r":5,"c":0,"cells":[[0,0],[1,0]]},
      {"id":"3","color":"pink","r":6,"c":5,"cells":[[0,0],[0,1]]},
      {"id":"4","color":"pink","r":7,"c":2,"cells":[[0,0],[0,1]]},
      {"id":"5","color":"blue","r":4,"c":1,"cells":[[0,0]],"frozen":4},
      {"id":"6","color":"green","r":2,"c":0,"cells":[[0,0],[1,0],[1,1]]},
      {"id":"7","color":"blue","r":5,"c":3,"cells":[[0,0]]},
      {"id":"8","color":"purple","r":1,"c":3,"cells":[[0,0],[0,1]]},
      {"id":"9","color":"purple","r":4,"c":5,"cells":[[0,0],[1,0],[1,1]],"frozen":2},
      {"id":"10","color":"purple","r":4,"c":6,"cells":[[0,0]]},
      {"id":"11","color":"purple","r":3,"c":2,"cells":[[0,0],[0,1]]}
    ]
  },
  {
    id: 24, name: "Level 24", revision: 1, width: 8, height: 7,
    walls: [{"r":2,"c":1},{"r":2,"c":2},{"r":3,"c":2},{"r":4,"c":5},{"r":4,"c":6},{"r":3,"c":5}],
    doors: [
      {"side":"top","index":1,"span":2,"color":"purple"},
      {"side":"right","index":1,"span":2,"color":"pink"},
      {"side":"bottom","index":5,"span":2,"color":"yellow","locked":2},
      {"side":"left","index":4,"span":2,"color":"red"},
      {"side":"top","index":5,"span":2,"color":"blue","locked":2},
      {"side":"bottom","index":1,"span":2,"color":"green"}
    ],
    blocks: [
      {"id":"1","color":"red","r":5,"c":2,"cells":[[0,0],[0,1]],"frozen":5},
      {"id":"2","color":"purple","r":1,"c":3,"cells":[[0,0]]},
      {"id":"3","color":"red","r":4,"c":4,"cells":[[0,0]]},
      {"id":"4","color":"blue","r":1,"c":6,"cells":[[0,0],[1,0],[1,1]]},
      {"id":"5","color":"green","r":4,"c":0,"cells":[[0,0],[1,0],[1,1]],"frozen":5},
      {"id":"6","color":"green","r":5,"c":6,"cells":[[0,0]]},
      {"id":"7","color":"green","r":5,"c":4,"cells":[[0,0],[0,1]]},
      {"id":"8","color":"blue","r":2,"c":3,"cells":[[0,0],[0,1]]},
      {"id":"9","color":"yellow","r":3,"c":7,"cells":[[0,0]],"frozen":2},
      {"id":"10","color":"purple","r":0,"c":4,"cells":[[0,0],[0,1]]},
      {"id":"11","color":"purple","r":2,"c":0,"cells":[[0,0]]}
    ]
  },
  {
    id: 25, name: "Level 25", revision: 1, width: 7, height: 8,
    walls: [{"r":2,"c":1},{"r":2,"c":3},{"r":2,"c":5},{"r":5,"c":1},{"r":5,"c":3},{"r":5,"c":5}],
    doors: [
      {"side":"top","index":1,"span":2,"color":"pink"},
      {"side":"right","index":1,"span":2,"color":"yellow"},
      {"side":"bottom","index":4,"span":2,"color":"red","locked":3},
      {"side":"left","index":5,"span":2,"color":"blue"},
      {"side":"top","index":4,"span":2,"color":"green","locked":3},
      {"side":"bottom","index":1,"span":2,"color":"purple"}
    ],
    blocks: [
      {"id":"1","color":"red","r":6,"c":5,"cells":[[0,0],[0,1]]},
      {"id":"2","color":"purple","r":6,"c":3,"cells":[[0,0],[0,1]],"frozen":1},
      {"id":"3","color":"red","r":7,"c":1,"cells":[[0,0],[0,1]]},
      {"id":"4","color":"pink","r":0,"c":5,"cells":[[0,0],[1,0],[1,1]]},
      {"id":"5","color":"blue","r":3,"c":4,"cells":[[0,0],[1,0]]},
      {"id":"6","color":"green","r":0,"c":0,"cells":[[0,0],[1,0]],"frozen":1},
      {"id":"7","color":"red","r":7,"c":3,"cells":[[0,0]]},
      {"id":"8","color":"blue","r":3,"c":1,"cells":[[0,0],[1,0]]},
      {"id":"9","color":"pink","r":0,"c":3,"cells":[[0,0],[1,0]]},
      {"id":"10","color":"blue","r":3,"c":0,"cells":[[0,0]],"frozen":1},
      {"id":"11","color":"blue","r":4,"c":2,"cells":[[0,0]]},
      {"id":"12","color":"pink","r":2,"c":2,"cells":[[0,0],[1,0]]}
    ]
  },
  {
    id: 26, name: "Level 26", revision: 1, width: 8, height: 8,
    walls: [{"r":2,"c":2},{"r":2,"c":5},{"r":5,"c":2},{"r":5,"c":5},{"r":3,"c":3},{"r":4,"c":4}],
    doors: [
      {"side":"top","index":1,"span":2,"color":"yellow","locked":1},
      {"side":"right","index":1,"span":2,"color":"red"},
      {"side":"bottom","index":5,"span":2,"color":"blue"},
      {"side":"left","index":5,"span":2,"color":"green"},
      {"side":"top","index":5,"span":2,"color":"purple","locked":2},
      {"side":"bottom","index":1,"span":2,"color":"pink"}
    ],
    blocks: [
      {"id":"1","color":"yellow","r":0,"c":7,"cells":[[0,0],[1,0]]},
      {"id":"2","color":"pink","r":5,"c":0,"cells":[[0,0],[1,0],[1,1]],"frozen":2},
      {"id":"3","color":"yellow","r":3,"c":1,"cells":[[0,0],[1,0],[1,1]]},
      {"id":"4","color":"purple","r":1,"c":4,"cells":[[0,0],[1,0]]},
      {"id":"5","color":"red","r":6,"c":6,"cells":[[0,0],[1,0],[1,1]]},
      {"id":"6","color":"yellow","r":2,"c":0,"cells":[[0,0],[0,1]],"frozen":2},
      {"id":"7","color":"purple","r":2,"c":7,"cells":[[0,0]]},
      {"id":"8","color":"yellow","r":2,"c":3,"cells":[[0,0]]},
      {"id":"9","color":"purple","r":0,"c":3,"cells":[[0,0],[0,1]]},
      {"id":"10","color":"purple","r":3,"c":5,"cells":[[0,0]],"frozen":2},
      {"id":"11","color":"yellow","r":1,"c":3,"cells":[[0,0]]},
      {"id":"12","color":"pink","r":6,"c":5,"cells":[[0,0],[1,0]]}
    ]
  },
  {
    id: 27, name: "Level 27", revision: 1, width: 7, height: 9,
    walls: [{"r":2,"c":1},{"r":2,"c":5},{"r":3,"c":1},{"r":3,"c":5},{"r":5,"c":1},{"r":5,"c":5},{"r":6,"c":1},{"r":6,"c":5}],
    doors: [
      {"side":"top","index":1,"span":2,"color":"red","locked":1},
      {"side":"right","index":1,"span":2,"color":"blue"},
      {"side":"bottom","index":4,"span":2,"color":"green"},
      {"side":"left","index":6,"span":2,"color":"purple"},
      {"side":"top","index":4,"span":2,"color":"pink"},
      {"side":"bottom","index":1,"span":2,"color":"yellow"}
    ],
    blocks: [
      {"id":"1","color":"purple","r":4,"c":0,"cells":[[0,0],[1,0]]},
      {"id":"2","color":"green","r":7,"c":2,"cells":[[0,0]]},
      {"id":"3","color":"purple","r":8,"c":2,"cells":[[0,0]],"frozen":3},
      {"id":"4","color":"blue","r":1,"c":4,"cells":[[0,0]]},
      {"id":"5","color":"yellow","r":6,"c":0,"cells":[[0,0],[1,0]]},
      {"id":"6","color":"blue","r":5,"c":6,"cells":[[0,0]]},
      {"id":"7","color":"blue","r":0,"c":4,"cells":[[0,0],[0,1]],"frozen":3},
      {"id":"8","color":"red","r":1,"c":1,"cells":[[0,0]]},
      {"id":"9","color":"blue","r":3,"c":6,"cells":[[0,0],[1,0]]},
      {"id":"10","color":"green","r":5,"c":2,"cells":[[0,0],[1,0],[1,1]]},
      {"id":"11","color":"green","r":7,"c":3,"cells":[[0,0],[0,1]],"frozen":2},
      {"id":"12","color":"green","r":7,"c":5,"cells":[[0,0],[0,1]]},
      {"id":"13","color":"green","r":8,"c":3,"cells":[[0,0]]}
    ]
  }
];

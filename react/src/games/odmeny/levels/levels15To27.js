// Fixed boards for the second half of M and all of P.
export const levels15To27 = [
  {
    id: 15, name: "Level 15", revision: 3, width: 6, height: 9,
    // Start-state counters from the reference; colors from later unlocking frames.
    walls: [{"r":3,"c":0},{"r":3,"c":1},{"r":3,"c":4},{"r":3,"c":5},{"r":4,"c":0},{"r":4,"c":1},{"r":4,"c":4},{"r":4,"c":5},{"r":5,"c":0},{"r":5,"c":1},{"r":5,"c":4},{"r":5,"c":5}],
    doors: [
      {"side":"top","index":1,"span":2,"color":"white","locked":4},
      {"side":"top","index":3,"span":2,"color":"pink","locked":8},
      {"side":"left","index":0,"span":3,"color":"green","locked":21},
      {"side":"right","index":0,"span":3,"color":"red","locked":16},
      {"side":"left","index":6,"span":3,"color":"teal","locked":14},
      {"side":"right","index":6,"span":3,"color":"purple","locked":13},
      {"side":"bottom","index":0,"span":2,"color":"black","locked":17},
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
      {"id":"12","r":0,"c":5,"color":"teal","cells":[[0,0],[1,0],[2,0]],"innerColor":"pink"},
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
    "id":16,"name":"Level 16","revision":2,"width":7,"height":11,
    walls: [[3,0],[3,1],[3,2],[3,4],[3,5],[3,6],[4,0],[4,1],[4,2],[4,4],[4,5],[4,6],[5,0],[5,1],[5,2],[5,4],[5,5],[5,6],[6,0],[6,1],[6,2],[6,4],[6,5],[6,6]],
    doors: [
      {"side":"top","index":0,"span":1,"color":"pink","locked":0},
      {"side":"top","index":5,"span":1,"color":"green","locked":5},
      {"side":"left","index":1,"span":2,"color":"black","locked":9},
      {"side":"right","index":1,"span":2,"color":"white","locked":14},
      {"side":"right","edge":3,"index":4,"span":2,"color":"red","locked":0},
      {"side":"top","edge":7,"index":5,"span":2,"color":"purple","locked":0},
      {"side":"right","index":8,"span":1,"color":"green","locked":0},
      {"side":"right","index":9,"span":1,"color":"white","locked":0},
      {"side":"right","index":10,"span":1,"color":"black","locked":0},
      {"side":"bottom","index":0,"span":2,"color":"cyan","locked":0},
      {"side":"bottom","index":5,"span":2,"color":"red","locked":0}
    ],
    blocks: [
      {"id":"16-1","r":0,"c":0,"color":"pink","shape":"1x1"},
      {"id":"16-2","r":0,"c":1,"color":"green","shape":"1x1"},
      {"id":"16-3","r":0,"c":2,"color":"pink","shape":"1x1"},
      {"id":"16-4","r":0,"c":3,"color":"white","shape":"1x1"},
      {"id":"16-5","r":0,"c":4,"color":"black","shape":"1x1"},
      {"id":"16-6","r":0,"c":5,"color":"green","shape":"1x1"},
      {"id":"16-7","r":0,"c":6,"color":"red","shape":"2x1"},
      {"id":"16-8","r":1,"c":0,"color":"green","shape":"1x1"},
      {"id":"16-9","r":1,"c":1,"color":"pink","shape":"1x1"},
      {"id":"16-10","r":1,"c":2,"color":"white","shape":"1x1"},
      {"id":"16-11","r":1,"c":3,"color":"black","shape":"1x1"},
      {"id":"16-12","r":1,"c":4,"color":"white","shape":"1x1"},
      {"id":"16-13","r":1,"c":5,"color":"black","shape":"1x1"},
      {"id":"16-14","r":2,"c":0,"color":"pink","shape":"1x1"},
      {"id":"16-15","r":2,"c":1,"color":"green","shape":"1x1"},
      {"id":"16-16","r":2,"c":2,"color":"black","shape":"1x1"},
      {"id":"16-17","r":2,"c":3,"color":"white","shape":"1x1"},
      {"id":"16-18","r":2,"c":4,"color":"pink","shape":"1x1"},
      {"id":"16-19","r":2,"c":5,"color":"white","shape":"1x1"},
      {"id":"16-20","r":2,"c":6,"color":"black","shape":"1x1"},
      {"id":"16-21","color":"purple","r":3,"c":3,"shape":"4x1","frozen":19,"children":[{"id":"16-21-1","r":0,"c":0,"color":"pink","shape":"2x1"},{"id":"16-21-2","r":2,"c":0,"color":"black","shape":"2x1"}]},
      {"id":"16-22","color":"purple","r":7,"c":0,"shape":"4x7","frozen":22,"children":[{"id":"16-22-1","r":0,"c":0,"color":"black","shape":"2x1"},{"id":"16-22-2","r":0,"c":1,"color":"purple","shape":null,"cells":[[0,0],[0,1],[1,1]]},{"id":"16-22-3","r":0,"c":3,"color":"green","shape":"1x2"},{"id":"16-22-4","r":0,"c":5,"color":"cyan","shape":"1x2"},{"id":"16-22-5","r":1,"c":1,"color":"red","shape":null,"cells":[[0,0],[1,0],[1,1],[2,0]]},{"id":"16-22-6","r":1,"c":3,"color":"black","shape":"1x2"},{"id":"16-22-7","r":1,"c":5,"color":"green","shape":"1x2"},{"id":"16-22-8","r":2,"c":0,"color":"white","shape":"2x1"},{"id":"16-22-9","r":2,"c":3,"color":"white","shape":"1x2"},{"id":"16-22-10","r":2,"c":5,"color":"purple","shape":"1x2"},{"id":"16-22-11","r":3,"c":2,"color":"green","shape":"1x2"},{"id":"16-22-12","r":3,"c":4,"color":"black","shape":"1x1"},{"id":"16-22-13","r":3,"c":5,"color":"cyan","shape":"1x2"}]}
    ]
  },
  {
    "id":17,"name":"Level 17","revision":2,"width":6,"height":9,
    walls: [[0,3],[0,4],[0,5],[1,3],[1,4],[1,5],[2,3],[2,4],[2,5],[6,3],[6,4],[6,5],[7,3],[7,4],[7,5],[8,3],[8,4],[8,5]],
    doors: [
      {"side":"top","edge":3,"index":4,"span":1,"color":"white","locked":0},
      {"side":"right","index":4,"span":1,"color":"black","locked":0},
      {"side":"left","index":3,"span":1,"color":"green","locked":13},
      {"side":"left","index":5,"span":1,"color":"yellow","locked":13},
      {"side":"left","index":8,"span":1,"color":"red","locked":10}
    ],
    blocks: [
      {"id":"17-1","r":3,"c":3,"color":"white","shape":"1x1"},
      {"id":"17-2","r":3,"c":4,"color":"black","shape":"1x1"},
      {"id":"17-3","r":3,"c":5,"color":"white","shape":"1x1"},
      {"id":"17-4","r":4,"c":3,"color":"black","shape":"1x1"},
      {"id":"17-5","r":4,"c":4,"color":"white","shape":"1x1"},
      {"id":"17-6","r":4,"c":5,"color":"black","shape":"1x1"},
      {"id":"17-7","r":5,"c":3,"color":"white","shape":"1x1"},
      {"id":"17-8","r":5,"c":4,"color":"black","shape":"1x1"},
      {"id":"17-9","r":5,"c":5,"color":"white","shape":"1x1"},
      {"id":"17-10","color":"purple","r":0,"c":0,"shape":"9x3","frozen":9,"children":[{"id":"17-10-1","r":0,"c":0,"color":"green","shape":"1x3"},{"id":"17-10-2","r":1,"c":0,"color":"red","shape":"1x3"},{"id":"17-10-3","r":2,"c":0,"color":"green","shape":"1x3"},{"id":"17-10-4","r":3,"c":0,"color":"yellow","shape":"1x3"},{"id":"17-10-5","r":4,"c":0,"color":"red","shape":"1x3"},{"id":"17-10-6","r":5,"c":0,"color":"black","shape":"1x3"},{"id":"17-10-7","r":6,"c":0,"color":"red","shape":"1x3"},{"id":"17-10-8","r":7,"c":0,"color":"green","shape":"1x3"},{"id":"17-10-9","r":8,"c":0,"color":"yellow","shape":"1x3"}]}
    ]
  },
  {
    "id":18,"name":"Level 18","revision":2,"width":6,"height":9,
    walls: [],
    doors: [
      {"side":"left","index":0,"span":2,"color":"pink","locked":0},
      {"side":"right","index":0,"span":2,"color":"cyan","locked":0},
      {"side":"left","index":4,"span":2,"color":"yellow","locked":0},
      {"side":"right","index":4,"span":2,"color":"green","locked":0},
      {"side":"bottom","index":0,"span":3,"color":"red","locked":0},
      {"side":"bottom","index":3,"span":3,"color":"blue","locked":2}
    ],
    blocks: [
      {"id":"18-1","r":6,"c":0,"color":"cyan","shape":"1x3"},
      {"id":"18-2","r":6,"c":3,"color":"red","shape":"1x3"},
      {"id":"18-3","r":7,"c":0,"color":"blue","shape":"1x3"},
      {"id":"18-4","r":7,"c":3,"color":"yellow","shape":"1x3"},
      {"id":"18-5","r":8,"c":0,"color":"red","shape":"1x3"},
      {"id":"18-6","r":8,"c":3,"color":"pink","shape":"1x3"},
      {"id":"18-7","color":"purple","r":0,"c":0,"shape":"3x6","frozen":7,"children":[{"id":"18-7-1","r":0,"c":0,"color":"blue","shape":"3x1"},{"id":"18-7-2","r":0,"c":1,"color":"red","shape":"3x1"},{"id":"18-7-3","r":0,"c":2,"color":"green","shape":"1x2"},{"id":"18-7-4","r":1,"c":2,"color":"yellow","shape":"2x2"},{"id":"18-7-5","r":0,"c":4,"color":"red","shape":"3x1"},{"id":"18-7-6","r":0,"c":5,"color":"blue","shape":"3x1"}]},
      {"id":"18-8","color":"purple","r":3,"c":0,"shape":"3x6","frozen":3,"children":[{"id":"18-8-1","r":0,"c":0,"color":"cyan","shape":null,"cells":[[0,0],[0,1],[1,0]]},{"id":"18-8-2","r":0,"c":2,"color":"pink","shape":"1x2"},{"id":"18-8-3","r":0,"c":4,"color":"yellow","shape":null,"cells":[[0,0],[0,1],[1,0]]},{"id":"18-8-4","r":1,"c":0,"color":"pink","shape":null,"cells":[[0,1],[1,0],[1,1]]},{"id":"18-8-5","r":1,"c":2,"color":"red","shape":"1x2"},{"id":"18-8-6","r":1,"c":4,"color":"blue","shape":null,"cells":[[0,1],[1,0],[1,1]]},{"id":"18-8-7","r":2,"c":2,"color":"cyan","shape":"1x2"}]}
    ]
  },
  {
    "id":19,"name":"Level 19","revision":2,"width":7,"height":9,
    walls: [],
    doors: [
      {"side":"top","index":0,"span":2,"color":"yellow","locked":20},
      {"side":"top","index":2,"span":3,"color":"red","locked":0},
      {"side":"top","index":5,"span":2,"color":"green","locked":20},
      {"side":"bottom","index":0,"span":2,"color":"blue","locked":20},
      {"side":"bottom","index":2,"span":1,"color":"black","locked":10},
      {"side":"bottom","index":4,"span":1,"color":"white","locked":0}
    ],
    blocks: [
      {"id":"19-1","r":0,"c":2,"color":"white","shape":"1x1"},
      {"id":"19-2","r":0,"c":3,"color":"black","shape":"1x1"},
      {"id":"19-3","r":0,"c":4,"color":"white","shape":"1x1"},
      {"id":"19-4","r":1,"c":4,"color":"black","shape":"1x1"},
      {"id":"19-5","r":2,"c":3,"color":"black","shape":"1x1"},
      {"id":"19-6","r":2,"c":4,"color":"white","shape":"1x1"},
      {"id":"19-7","r":3,"c":2,"color":"black","shape":"1x1"},
      {"id":"19-8","r":3,"c":3,"color":"white","shape":"1x1"},
      {"id":"19-9","r":4,"c":2,"color":"white","shape":"1x1"},
      {"id":"19-10","r":5,"c":2,"color":"black","shape":"1x1"},
      {"id":"19-11","r":5,"c":3,"color":"white","shape":"1x1"},
      {"id":"19-12","r":6,"c":3,"color":"black","shape":"1x1"},
      {"id":"19-13","r":6,"c":4,"color":"white","shape":"1x1"},
      {"id":"19-14","r":7,"c":3,"color":"white","shape":"1x1"},
      {"id":"19-15","r":7,"c":4,"color":"black","shape":"1x1"},
      {"id":"19-16","r":8,"c":2,"color":"white","shape":"1x1"},
      {"id":"19-17","r":8,"c":3,"color":"black","shape":"1x1"},
      {"id":"19-18","r":8,"c":4,"color":"white","shape":"1x1"},
      {"id":"19-19","r":1,"c":2,"color":"red","cells":[[0,0],[0,1],[1,0]]},
      {"id":"19-20","r":3,"c":3,"color":"red","cells":[[0,1],[1,0],[1,1],[2,1]]},
      {"id":"19-21","r":6,"c":2,"color":"red","cells":[[0,0],[1,0]]},
      {"id":"19-22","color":"purple","r":0,"c":0,"shape":"9x2","frozen":20,"children":[{"id":"19-22-1","r":0,"c":0,"color":"red","shape":null,"cells":[[0,0],[1,0],[1,1],[2,1]],"innerColor":"green"},{"id":"19-22-2","r":2,"c":0,"color":"blue","shape":null,"cells":[[0,0],[1,0],[1,1],[2,1]],"innerColor":"green"},{"id":"19-22-3","r":4,"c":0,"color":"yellow","shape":null,"cells":[[0,0],[1,0],[1,1],[2,1]],"innerColor":"green"},{"id":"19-22-4","r":6,"c":0,"color":"red","shape":null,"cells":[[0,0],[1,0],[1,1],[2,1]],"innerColor":"green"},{"id":"19-22-5","r":0,"c":1,"color":"green","shape":"1x1"},{"id":"19-22-6","r":8,"c":0,"color":"green","shape":"1x1"}]},
      {"id":"19-23","color":"purple","r":0,"c":5,"shape":"9x2","frozen":25,"children":[{"id":"19-23-1","r":0,"c":0,"color":"yellow","shape":"2x2","innerColor":"green"},{"id":"19-23-2","r":2,"c":0,"color":"blue","shape":"2x2","innerColor":"green"},{"id":"19-23-3","r":4,"c":0,"color":"yellow","shape":"1x2","innerColor":"green"},{"id":"19-23-4","r":5,"c":0,"color":"red","shape":null,"cells":[[0,0],[0,1],[1,0],[2,0]],"innerColor":"green"},{"id":"19-23-5","r":6,"c":0,"color":"green","shape":null,"cells":[[0,1],[1,1],[2,0],[2,1]]}]}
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

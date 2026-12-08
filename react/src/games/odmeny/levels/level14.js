export const level14 = {
  id: 14,
  name: 'Level 14',
  revision: 1,
  width: 5,
  height: 9,
  walls: [
    { r: 0, c: 3 },
    { r: 1, c: 3 },
    { r: 2, c: 3 },
    { r: 3, c: 3 },

    { r: 5, c: 3 },
    { r: 6, c: 3 },
    { r: 7, c: 3 },
    { r: 8, c: 3 },
  ],
  doors: [
    // Horný východ: červený odomknutý
    { side: 'top', index: 2, span: 1, color: 'red' },

    // Ľavé východy:
    { side: 'left', index: 4, span: 1, color: 'black', locked: 3 },

    // Pravý východ: biely
    { side: 'right', index: 4, span: 1, color: 'white', locked: 1 },

    // Dolná strana:
    { side: 'bottom', index: 0, span: 1, color: 'blue', locked: 13 },
    { side: 'bottom', index: 2, span: 1, color: 'yellow', locked: 14 },
    { side: 'bottom', index: 4, span: 1, color: 'green', locked: 18 }
  ],
  blocks: [
    // Riadok 0:
    // zamrznuty velky blok vlavo
    {
      id: 'b_r0_c0_group42',
      color: 'purple',
      r: 0,
      c: 0,
      shape: '4x2',
      frozen: 12,
      children: [
        { id: 'b_r0_c0_blue', color: 'blue', r: 0, c: 0, shape: '2x1' },
        { id: 'b_r2_c0_red', color: 'red', r: 2, c: 0, shape: '1x1' },
        { id: 'b_r3_c0_yellow', color: 'yellow', r: 3, c: 0, shape: '1x1' },
        {
          id: 'b_r0_c1_group12',
          //inner color red, outer color green
          innerColor: 'red',
          color: 'green',
          r: 0,
          c: 1,
          shape: '2x1',
          frozen: 6,
          children: [
            { id: 'b_r0_c1_red', color: 'red', r: 0, c: 0, shape: '1x1' },
            { id: 'b_r1_c1_black', color: 'black', r: 1, c: 0, shape: '1x1' },
          ]
        },
        {
          id: 'b_r2_c1_group12',
          //inner color green, outer color red
          innerColor: 'green',
          color: 'red',
          r: 2,
          c: 1,
          shape: '2x1',
          frozen: 6,
          children: [
            { id: 'b_r2_c1_red', color: 'red', r: 0, c: 0, shape: '1x1' },
            { id: 'b_r3_c1_black', color: 'black', r: 1, c: 0, shape: '1x1' },
          ]
        }
      ]
    },

    { id: 'b_r0_c2_red', color: 'red', r: 0, c: 2, shape: '1x1' },
    { id: 'b_r0_c4_black', color: 'black', r: 0, c: 4, shape: '1x1' },

    //Riadok 1:
    { id: 'b_r1_c2_black', color: 'black', r: 1, c: 2, shape: '1x1' },
    { id: 'b_r1_c4_red', color: 'red', r: 1, c: 4, shape: '1x1' },

    //Riadok 2:
    { id: 'b_r2_c2_white', color: 'white', r: 2, c: 2, shape: '1x1' },
    { id: 'b_r2_c4_black', color: 'black', r: 2, c: 4, shape: '1x1' },

    // Riadok 3:
    { id: 'b_r3_c2_black', color: 'black', r: 3, c: 2, shape: '1x1' },
    { id: 'b_r3_c4_white', color: 'white', r: 3, c: 4, shape: '1x1' },


    // Riadok 5:
    // zamrznuty velky blok vlavo
    {
      id: 'b_r5_c0_group34',
      color: 'purple',
      r: 5,
      c: 0,
      shape: '4x3',
      frozen: 12,
      children: [
        { id: 'b_r5_c0_blue', color: 'blue', r: 0, c: 0, shape: '2x1' },
        { id: 'b_r7_c0_red', color: 'red', r: 2, c: 0, shape: '1x1' },
        { id: 'b_r8_c0_yellow', color: 'yellow', r: 3, c: 0, shape: '1x1' },
        { id: 'b_r8_c1_yellow', color: 'yellow', r: 3, c: 1, shape: '1x1', frozen: 6 },
        { id: 'b_r5_c1_group13',
          color: 'blue',
          innerColor: 'red',
          r: 0,
          c: 1,
          shape: '3x1',
          frozen: 6,
        },
        { id: 'b_r5_c2_green', color: 'green', r: 0, c: 2, shape: '1x1' },
        { id: 'b_r6_c2_yellow', color: 'yellow', r: 1, c: 2, shape: '1x1' },
        { id: 'b_r7_c2_red', color: 'red', r: 2, c: 2, shape: '1x1' },
        { id: 'b_r8_c2_blue', color: 'blue', r: 3, c: 2, shape: '1x1' },
      ]
    },

    { id: 'b_r5_c4_black', color: 'black', r: 5, c: 4, shape: '1x1' },
    { id: 'b_r6_c4_red', color: 'red', r: 6, c: 4, shape: '1x1' },
    { id: 'b_r7_c4_white', color: 'white', r: 7, c: 4, shape: '1x1' },
    { id: 'b_r8_c4_red', color: 'red', r: 8, c: 4, shape: '1x1' },
  ]
};

export default level14;

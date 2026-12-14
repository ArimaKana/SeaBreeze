// Meadow stops run from shade to sunlight. Tree colours run from the lowest
// tier to the crown, so the map and the 3D island can share the same palette.
export const seasonColors = {
  春: {
    grass: ['#4e8746', '#6aa140', '#8bba41', '#9ec94d', '#b5d863'],
    apple: ['#399a49', '#56b63a', '#87ca41'],
    orange: ['#499e44', '#68ba36', '#9dce39'],
    peach: ['#b45f77', '#ee93ac', '#ffb9c9'],
    pine: ['#318263', '#3b9a65', '#62b760'],
    bush: ['#479b48', '#6db639', '#62aa42', '#acd946', '#86cb42'],
  },
  夏: {
    grass: ['#30774f', '#45944c', '#61ae4e', '#7cc855', '#9ada66'],
    apple: ['#24764b', '#359846', '#64bb42'],
    orange: ['#338445', '#54a73c', '#84c73b'],
    peach: ['#307d58', '#42a257', '#75c75a'],
    pine: ['#246753', '#328562', '#43a164'],
    bush: ['#2b814b', '#4ca53c', '#3d963e', '#8bcd4d', '#64c044'],
  },
  秋: {
    grass: ['#8d803d', '#b5a13c', '#d6b948', '#ecc957', '#f8da71'],
    apple: ['#b85a28', '#e4952a', '#ffc343'],
    orange: ['#963f36', '#ca5033', '#f37438'],
    peach: ['#ac4641', '#df5d40', '#fb924c'],
    pine: ['#3a7355', '#548647', '#80a445'],
    bush: ['#a85327', '#cf7724', '#ba6828', '#fab338', '#eb9322'],
  },
  冬: {
    grass: ['#9bb8d3', '#b9d1e5', '#d4e5f3', '#e1eff9', '#f1fafc'],
    apple: ['#468789', '#86b5bf', '#e0f1ff'],
    orange: ['#438678', '#8bbeb8', '#e7f7ff'],
    peach: ['#567d92', '#8faeca', '#e5edff'],
    pine: ['#28645e', '#4b9389', '#c7e6f0'],
    bush: ['#88b5c3', '#47867d', '#48898c', '#effaff', '#c0dfeb'],
  },
}

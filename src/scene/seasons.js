// Meadow stops run from shade to sunlight. Tree colours run from the lowest
// tier to the crown, so the map and the 3D island can share the same palette.
export const seasonColors = {
  春: {
    grass: ['#428f70', '#5caf79', '#7ec986', '#98d88f', '#b8e69d'],
    apple: ['#238472', '#42ac79', '#78ce84'],
    orange: ['#329260', '#5cba6c', '#99d778'],
    peach: ['#c67b91', '#f4a5b9', '#ffd0d9'],
    pine: ['#266d70', '#359788', '#6ac69c'],
    bush: ['#38946e', '#5cb770', '#4ca97b', '#a6dc80', '#84d27e'],
  },
  夏: {
    grass: ['#317965', '#419b72', '#60b977', '#7bcd80', '#a0e18b'],
    apple: ['#1d7062', '#309766', '#65bf68'],
    orange: ['#277f60', '#46ab60', '#8bce64'],
    peach: ['#23766c', '#39a780', '#78cf8c'],
    pine: ['#225d64', '#298478', '#4cb294'],
    bush: ['#277e5f', '#47a666', '#349362', '#92d56b', '#60c574'],
  },
  秋: {
    grass: ['#98884d', '#b9a35a', '#d6ba6b', '#e8cc7f', '#f7e399'],
    apple: ['#b8683d', '#e59b43', '#ffcc68'],
    orange: ['#a34e45', '#d15f48', '#f79055'],
    peach: ['#b45756', '#e8745c', '#ffa468'],
    pine: ['#316e67', '#54916b', '#87ae6b'],
    bush: ['#ac633e', '#d28644', '#c27342', '#ffc563', '#f3a44b'],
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

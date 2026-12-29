// Meadow stops run from shade to sunlight. Tree colours run from the lowest
// tier to the crown, so the map and the 3D island can share the same palette.
export const seasonColors = {
  春: {
    grass: ['#478d60', '#66aa5c', '#87c365', '#9fd16c', '#bce084'],
    apple: ['#2c8d62', '#4fb45b', '#83ce63'],
    orange: ['#3c9954', '#65ba50', '#9ed45a'],
    peach: ['#bf6d83', '#f49eb0', '#ffc6ce'],
    pine: ['#2a786b', '#39987a', '#68bf83'],
    bush: ['#40985d', '#66b755', '#58aa5f', '#aada62', '#86cf61'],
  },
  夏: {
    grass: ['#31785c', '#449860', '#62b463', '#7eca6b', '#9fdf79'],
    apple: ['#207457', '#339856', '#66bd55'],
    orange: ['#2d8253', '#4fa94f', '#88cb51'],
    peach: ['#2b7a64', '#3fa56e', '#76cc73'],
    pine: ['#23625d', '#2e856e', '#48aa7e'],
    bush: ['#298055', '#49a552', '#399550', '#8fd15d', '#63c25e'],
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

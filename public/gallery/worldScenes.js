// The gallery and screenshot runner visit the same sites. Some events
// need a narrow tunnel, water or a thin wall within reach of the hydra.
export const worldScenes = [
  ['riverFog', 'Fog off the River', 'Low river fog hides the lane. A farmhouse window still shows through.', 0, 'event'],
  ['censerProcession', 'A Censer Procession', 'Three brothers swing two censers where the mist has cleared.', 0],
  ['orderBells', 'Bells', 'A sergeant unrolls his list as three soldiers tend the lanterns and bell rope.', 0],
  ['tremor', 'A Tremor', 'A sloping heap of rubble almost fills a natural tunnel.', 1, 'shrine'],
  ['wallGives', 'The Wall Gives', 'Light from a second cave falls across the newly broken sill.', 1, 'passage'],
  ['picksInTheRock', 'Picks in the Rock', 'A miner raises a hand in blessing through a hole above his pick.', 2, 'muck'],
  ['highWater', 'High Water', 'Still water covers the feet of the rocks below thin trickles.', 1],
  ['puffball', 'A Puffball Bursts', 'Brown spores spill out of a split puffball above the violet mushrooms.', 1, 'stairs'],
  ['mushroomGlow', 'The Mushrooms Light Up', 'A ring of small violet caps lights up around a dark cave floor.', 1, 'stairs'],
  ['brineSeep', 'Brine Seep', 'Brine runs down pink crystals and gathers in salt-rimmed pools.', 1, 'saltSaint'],
  ['bogBelch', 'The Bog Belches', 'A bubble bursts through a slick of Muck beside luminous moss.', 1],
  ['rootsHeave', 'The Roots Heave', 'The soil under a tilted root reveals a hand still holding a purse.', 1, 'place'],
  ['cryptNiche', 'A Niche Cracks Open', 'The broken seal lies below a dust-covered skeleton in a burial niche.', 1, 'ossuaryCathedral'],
  ['farEcho', 'A Far Echo', 'A pale ledge shows through the far end of a tunnel. Grit stirs in the foreground.', 1],
  ['discordantProcession', 'Humming in the Galleries', 'A line of distant candles stops at a niche in the gallery.', 1],
  ['hymnThroughRock', 'A Hymn through the Rock', 'Three threads of grit fall from a glowing crack into a puddle.', 2, 'shrine'],
  ['distantSermon', 'A Sermon in the Galleries', 'A preacher points at the floor. A listener presses an ear to it.', 1],
  ['candleStubs', 'Tallow and Stubs', 'One wick burns below a spiral of chalk and a little carving.', 2],
  ['ventBreath', 'The Vent Breathes', 'Ash lifts in the hot air above a yellow-edged fissure.', 3],
  ['ashFall', 'Ash Falls', 'Fine grey ash falls from the ceiling into soft heaps.', 3],
  ['cinderkinNear', 'Something Comes Up', 'A Cinderkin pushes up through a glowing patch of stone.', 3],
  ['channelSwell', 'The Channel Swells', 'Water rolls over the bank of a channel in a smooth sheet.', 4, 'hoard', 5],
  ['songSwell', 'The Song Swells', 'Dust briefly outlines the ledges of an enormous hall.', 4, 'saltPlug'],
  ['hornWakes', 'A Horn Wakes', 'Dust and cobwebs blow out of a bronze horn set into the wall.', 5, 'curio'],
  ['ruinSettles', 'The Ruins Settle', 'A tall house slips into the street, leaving the doorway standing.', 5, 'hoard', 5],
  ['oldGrease', 'Old Grease', 'Thick black grease runs down the wall from a cracked tank.', 5, 'curio'],
  ['cityWind', 'A Draught up the Streets', 'A draught lifts dust in a street leading down to a distant square.', 6],
  ['hiveShift', 'Something Turns Over', 'A broken wall of cooled lava opens on a warm passage.', 7, 'curio', 5],
  ['hiveHum', 'The Hive Hums', 'The hive glows, revealing tier after tier of sleeping Cinderkin.', 7, 'curio'],
  ['heatBloom', 'Heat Blooms', 'A Cinderkin sleeps curled up beside the glowing wall of its cell.', 7, 'curio'],
].map(([id, title, description, level, near, seed = 123]) => ({
  id, title, description, level, key: 'event_world_' + id,
  query: 'scene=map&seed=' + seed + '&eventScene=1&worldEvent=' + id
    + (level === 0 ? '&surface=1' : level > 1 ? '&depth=' + level : '')
    + (near ? '&near=' + near : ''),
}));

// worldEvents.json → the rules the simulation reads (sim/turn/worldEvents.ts): defaults filled in, names as the
// simulation calls them.

import { WORLD_EFFECTS } from '../sim/turn/worldEventTypes';
import type { WorldEventDoes, WorldEventsRules } from '../sim/turn/worldEventTypes';
import type { WorldEventData, WorldEventsData } from './worldEventsSchemas';

/** The picture a world event has unless it names another: `event_world_<id>` (docs/ASSETS.md, Astra's pack 12). */
export function worldEventPicture(id: string): string {
  return `event_world_${id}`;
}

export function worldEventRulesFrom(data: { worldEvents: WorldEventsData }): WorldEventsRules {
  const { rhythm, events } = data.worldEvents;
  return {
    chancePerTurn: rhythm.chancePerTurn,
    minTurnsBetween: rhythm.minTurnsBetween,
    quietTurnsOnArrival: rhythm.quietTurnsOnArrival,
    cooldownTurns: rhythm.cooldownTurns,
    events: events.map((e) => ({
      id: e.id,
      name: e.name,
      levels: e.levels,
      biomes: e.biomes ?? null,
      weight: e.weight ?? 1,
      once: e.once === true,
      cooldownTurns: e.cooldownTurns ?? null,
      conditions: e.conditions ?? {},
      warning: e.warning ? { text: e.warning.text, turns: e.warning.turns ?? 1, sound: e.warning.sound ?? null } : null,
      text: e.text,
      hitText: e.hitText ?? null,
      endText: e.endText ?? null,
      fizzleText: e.fizzleText ?? null,
      heads: (e.heads ?? []).map((h) => ({ classId: h.class ?? null, text: h.text })),
      sound: e.sound ?? null,
      picture: e.picture ?? worldEventPicture(e.id),
      does: doesFrom(e.does),
      effect: WORLD_EFFECTS.find((kind) => e.does[kind] !== undefined) ?? null,
    })),
  };
}

function doesFrom(d: WorldEventData['does']): WorldEventDoes {
  return {
    ...(d.rubble ? { rubble: { thresholdId: d.rubble.threshold, within: d.rubble.within, digs: d.rubble.digs, hurt: d.rubble.hurt, muck: d.rubble.muck } } : {}),
    ...(d.breach ? { breach: { within: d.breach.within, ground: d.breach.ground } } : {}),
    ...(d.flood ? { flood: { within: d.flood.within, turns: d.flood.turns, atLeast: d.flood.atLeast, most: d.flood.most, moistureLeft: { count: d.flood.moistureLeft.count, amount: d.flood.moistureLeft.amount } } } : {}),
    ...(d.spores ? { spores: { within: d.spores.within, radius: d.spores.radius, turns: d.spores.turns, seenWithin: d.spores.seenWithin } } : {}),
    ...(d.find ? { find: { kind: d.find.kind, amount: d.find.amount, count: d.find.count, within: d.find.within, pool: d.find.pool ?? null } } : {}),
    ...(d.lead ? { lead: { eventId: d.lead.event, distance: d.lead.distance } } : {}),
    ...(d.echo ? { echo: { range: d.echo.range } } : {}),
    ...(d.reveal ? { reveal: { distance: d.reveal.distance, radius: d.reveal.radius } } : {}),
    ...(d.cinderkin ? { cinderkin: { within: d.cinderkin.within } } : {}),
    ...(d.patrol ? { patrol: true as const } : {}),
    ...(d.mist ? { mist: { radius: d.mist.radius, turns: d.mist.turns, fromWater: d.mist.fromWater } } : {}),
    ...(d.clearMist ? { clearMist: { within: d.clearMist.within, radius: d.clearMist.radius } } : {}),
    condition: d.condition ? { id: d.condition.id, turns: d.condition.turns } : null,
    fraying: d.fraying ?? 0,
    resonance: d.resonance ?? 0,
    alert: d.alert ?? 0,
    bodyHp: d.bodyHp ?? 0,
    loot: { muck: d.muck ?? 0, moisture: d.moisture ?? 0, bones: d.bones ?? 0 },
  };
}

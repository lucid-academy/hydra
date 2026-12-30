// quests.json → the rules the simulation reads (sim/turn/quests.ts): defaults filled in, names as the simulation
// calls them.

import type { QuestRules, QuestSite } from '../sim/turn/questTypes';
import type { DepthsData } from './schemas';
import type { QuestSiteData, QuestsData } from './questsSchemas';

function siteFrom(s: QuestSiteData): QuestSite {
  return {
    eventId: s.event,
    level: s.level,
    rings: s.rings ?? null,
    biomes: s.biomes ?? null,
    near: s.near ?? [],
    instead: s.instead ?? [],
    known: s.known === true,
    chance: s.chance ?? 1,
    when: { flags: s.when?.flags ?? [], notFlags: s.when?.notFlags ?? [] },
    mother: s.mother ?? null,
    begins: s.begins ?? null,
  };
}

export function questRulesFrom(data: { quests: QuestsData; depths: DepthsData }): QuestRules {
  const { quests, depths } = data;
  return {
    chains: quests.chains.map((c) => ({
      id: c.id,
      title: c.title,
      giver: c.giver,
      picture: c.picture ?? null,
      start: (c.start ?? []).map(siteFrom),
      steps: c.steps.map((s) => ({
        id: s.id,
        after: s.after ?? null,
        done: s.done,
        todo: s.todo,
        did: s.did,
        didIf: s.didIf ?? [],
        where: s.where ?? null,
        sites: (s.sites ?? []).map(siteFrom),
      })),
      endings: c.endings.map((e) => ({ flag: e.flag, text: e.text, leaves: e.leaves ? siteFrom(e.leaves) : null })),
    })),
    items: Object.fromEntries(Object.entries(quests.items).map(([flag, item]) => [flag, { name: item.name, until: item.until ?? [] }])),
    owned: new Set(quests.scenes.events.map((e) => e.id)),
    expeditionTurnsBack: quests.expeditionTurnsBack ? { flag: quests.expeditionTurnsBack.flag, usedFlag: quests.expeditionTurnsBack.usedFlag } : null,
    levelNames: {
      0: quests.texts.surface,
      1: depths.levelOne.name,
      ...Object.fromEntries(depths.levels.map((l) => [l.level, l.name])),
    },
    texts: quests.texts,
  };
}

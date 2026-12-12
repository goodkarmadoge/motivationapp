'use client'

import { CharacterCard } from './character-card'
import { AttributeList } from './attribute-list'
import { SwornFoeCard } from './sworn-foe-card'
import { HomeGroundCard } from './home-ground-card'
import { MasteryList } from './mastery-list'
import { DisplaySettings } from './display-settings'
import { CompanionCard } from './companion-card'
import { PerkCard } from './perk-card'
import { DeedsCard } from './deeds-card'
import type { Feats } from '@/components/game/use-feats'
import type { Trail } from '@/components/game/use-trail'
import type { Companion } from '@/components/game/use-companion'
import type { Character } from '@/components/game/use-character'
import type { Game } from '@/components/game/use-game'

interface HeroTabProps {
  game: Game
  character: Character
  companion: Companion
  trail: Trail
  feats: Feats
  today: string
  /** Oaths (the old Goals tab) sit at the foot of the character sheet. */
  oaths: React.ReactNode
}

/** The character sheet. */
export function HeroTab({ game, character, companion, trail, feats, today, oaths }: HeroTabProps) {
  return (
    <div>
      {character.error && <p className="mb-3 text-xs text-rose-400/80">{character.error}</p>}
      <CharacterCard game={game} character={character} today={today} />
      <AttributeList character={character} />
      <SwornFoeCard game={game} character={character} />
      <HomeGroundCard character={character} />
      <CompanionCard companion={companion} bond={character.attributes.bond} />
      <PerkCard trail={trail} level={game.state.level} perks={character.profile.perks ?? []} />
      <MasteryList character={character} />
      <DeedsCard feats={feats} />
      <h3 className="mb-3 mt-8 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">Oaths</h3>
      {oaths}
      <DisplaySettings character={character} />
    </div>
  )
}

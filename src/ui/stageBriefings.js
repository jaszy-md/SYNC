// Presentation data only. Player abilities, weapon permissions and puzzles stay
// owned by their existing gameplay modules. Add future stage briefings here.
export const STAGE_BRIEFINGS = {
  1: {
    id: 1,
    label: 'STAGE 01',
    name: 'ABANDONED FACILITY',
    subtitle: 'Different strengths. One way out.',
    teamwork: 'Combine your strengths to escape.',
    players: [
      {
        role: 'Explorer',
        skill: {
          icon: 'jump',
          title: 'HIGH JUMP',
          description: 'Great at reaching higher places.',
        },
        weakness: {
          icon: 'battery',
          title: 'TECH PUZZLES',
          description: 'Not great with batteries and electrical systems.',
        },
      },
      {
        role: 'Tech',
        skill: {
          icon: 'shoot',
          title: 'SHOOTING',
          description: 'Skilled at handling weapons and electrical systems.',
        },
        weakness: {
          icon: 'low-jump',
          title: 'LOW JUMP',
          description: 'Has trouble reaching higher platforms.',
        },
      },
    ],
  },
  2: {
    id: 2,
    label: 'STAGE 02',
    name: 'JUNGLE',
    subtitle: 'De eeuwenoude energie van de jungle geeft jullie ieder een unieke kracht.',
    teamwork: 'Combineer jullie krachten om verder te komen.',
    // Powers belong to the player slot, whichever character was chosen.
    players: [
      {
        role: 'Spirit of Agility',
        skill: {
          icon: 'shrink',
          title: 'VERKLEINEN',
          description: ['Kan zichzelf tijdelijk verkleinen.', 'Kan door smalle doorgangen.'],
        },
        weakness: {
          icon: 'weak-grip',
          title: 'WEINIG ARMKRACHT',
          description: [
            'Minder armkracht.',
            'Kan niet lang aan lianen hangen.',
            'Kan geen zware objecten verplaatsen.',
          ],
        },
      },
      {
        role: 'Spirit of Strength',
        skill: {
          icon: 'strength',
          title: 'STERKE ARMKRACHT',
          description: [
            'Sterke armkracht.',
            'Kan langdurig aan lianen hangen.',
            'Kan zware objecten verplaatsen.',
          ],
        },
        weakness: {
          icon: 'no-shrink',
          title: 'TE GROOT',
          description: ['Kan zichzelf niet verkleinen.', 'Kan niet door smalle doorgangen.'],
        },
      },
    ],
  },
  3: {
    id: 3,
    label: 'STAGE 03',
    name: 'ANCIENT EGYPT',
    subtitle: 'Veranker oude machines. Leid het licht naar de top.',
    teamwork: 'Wissel de bediening over: niemand bereikt de top alleen.',
    players: [
      {
        role: 'Lichtdrager',
        skill: {
          icon: 'shoot',
          title: 'ZONNESTAF',
          description: [
            'Vindt en gebruikt de Egyptische staff.',
            'Schiet lichtenergie naar ontvankelijke kristallen.',
          ],
        },
        weakness: {
          icon: 'warning',
          title: 'ONSTABIELE ENERGIE',
          description:
            'Zonder de verankerde spiegel van je partner opent de staff geen energiesluis.',
        },
      },
      {
        role: 'Ankerwachter',
        skill: {
          icon: 'link',
          title: 'VERANKEREN & RICHTEN',
          description: [
            'Borgt kettingpoorten en neemt liftbediening over.',
            'Richt spiegels en houdt vallen veilig.',
          ],
        },
        weakness: {
          icon: 'warning',
          title: 'GEBONDEN AAN DE MACHINE',
          description:
            'Tijdens het verankeren moet je bij het mechanisme blijven. Je partner moet je doorgang vrijmaken.',
        },
      },
    ],
  },
};

export function getStageBriefing(id) {
  const briefing = STAGE_BRIEFINGS[id];
  if (!briefing) throw new Error(`No briefing configured for stage ${id}`);
  return briefing;
}

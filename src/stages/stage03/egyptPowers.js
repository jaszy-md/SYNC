// Edit these descriptors to change Stage 03's roles, reception dialogue and skills page.
// This foundation only uses knowledge + strength for the entrance; later abilities plug in here.
export const EGYPT_POWERS = [
  {
    id: 'ancient-knowledge',
    role: 'Ancient Knowledge',
    symbol: 'eye',
    color: '#5fdcff',
    receptionLine: 'Ik kan de oude Egyptische tekens begrijpen!',
    skill: {
      icon: 'link',
      title: 'OUDE KENNIS',
      description: [
        'Ontvangt Egyptische kennis via de krachtsteen.',
        'Leest en herstelt de schuifbare hiëroglief bij de ingang.',
      ],
    },
    weakness: {
      icon: 'warning',
      title: 'GEEN ZWARE ARMKRACHT',
      description: 'Heeft de andere speler nodig om zware mechanismen in beweging te brengen.',
    },
  },
  {
    id: 'mechanical-strength',
    role: 'Mechanical Strength',
    symbol: 'ankh',
    color: '#ffb347',
    receptionLine: 'En ik voel de kracht om die zware steen op te tillen!',
    skill: {
      icon: 'link',
      title: 'MECHANISCHE KRACHT',
      description: [
        'Ontvangt kracht via de Egyptische steen.',
        'Pompt de blauwe hendel zodat de lezer kan puzzelen.',
        'Draait daarna het vrijgegeven kettingwiel.',
      ],
    },
    weakness: {
      icon: 'warning',
      title: 'GEEN MAGISCHE KENNIS',
      description: 'Heeft de andere speler nodig om oude tekens en energie te begrijpen.',
    },
  },
];

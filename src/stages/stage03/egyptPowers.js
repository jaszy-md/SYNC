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
      title: 'KAN HIËROGLIEFEN LEZEN',
      description: [
        'Ziet een verhaal waar een ander alleen krasjes ziet.',
        'Weet dingen die al drieduizend jaar vergeten zijn.',
      ],
    },
    weakness: {
      icon: 'warning',
      title: 'DOODSBANG VOOR KAKKERLAKKEN',
      description: 'Mummies? Prima. Maar iets met zes pootjes en alle wijsheid is weg.',
    },
  },
  {
    id: 'mechanical-strength',
    role: 'Mechanical Strength',
    symbol: 'ankh',
    color: '#ffb347',
    receptionLine: 'Wow, ik voel me supersterk!',
    skill: {
      icon: 'link',
      title: 'IS BEERSTERK',
      description: [
        'Beweegt dingen waar vroeger honderd man voor nodig was.',
        'Vastgeroest bestaat niet, alleen niet hard genoeg geduwd.',
      ],
    },
    weakness: {
      icon: 'warning',
      title: 'LAAT NIETS HEEL',
      description: 'Kan niet langs iets breekbaars lopen zonder dat het breekt. Oeps.',
    },
  },
];

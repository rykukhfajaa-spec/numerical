/* What differs from one language page to the next */
window.LANG_CFG = {
  de: { id: 'german', name: 'الألماني', inIt: 'بالألماني', hue: '#e3a92e', person: ['ich', 'du', 'er / sie / es', 'wir', 'ihr', 'sie / Sie'], street: l => l + '-Straße', keys: 'äöüß' },
  fr: { id: 'french', name: 'الفرنساوي', inIt: 'بالفرنساوي', hue: '#3b7fc4', person: ['je', 'tu', 'il / elle', 'nous', 'vous', 'ils / elles'], street: l => 'Rue ' + l, keys: 'éèêàçùâîôûœ' },
  es: { id: 'spanish', name: 'الإسباني', inIt: 'بالإسباني', hue: '#e2762f', person: ['yo', 'tú', 'él / ella', 'nosotros', 'vosotros', 'ellos'], street: l => 'Calle ' + l, keys: 'áéíóúñ' },
  it: { id: 'italian', name: 'الإيطالي', inIt: 'بالإيطالي', hue: '#3f9a5e', person: ['io', 'tu', 'lui / lei', 'noi', 'voi', 'loro'], street: l => 'Via ' + l, keys: 'àèéìòù' },
  zh: { id: 'chinese', name: 'الصيني', inIt: 'بالصيني', hue: '#cf3a35', street: l => (l === '0' ? '开始路' : l.replace('HSK', 'HSK ') + ' 路') },
  en: { id: 'english', name: 'الإنجليزي', inIt: 'بالإنجليزي', hue: '#3d5fa8', street: l => l + ' Street', keys: '' }
};

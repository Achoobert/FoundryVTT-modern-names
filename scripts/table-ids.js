
export const TABLE_IDS = {
  american: {
    male: 'yvXk3GTSA9adwv1z',
    female: 'zvWGA3uHfT3jbOqT',
    last: 'QwGXBkSLea1sJEvK'
  },
  egypt: {
    male: 'ZHVAN9WWGu38Ujle',
    female: 'FtiaqCH69ZpC6wpk',
    last: 'URz0fBlqbPj5ggg4'
  },
  french: {
    male: 'CgswsC7Zj5NjtfeR',
    female: '8a6hBEOeDLZHDHjg',
    last: 'RqleWfudXnnkEznG'
  },
  german: {
    male: '9TibdIR53aKHfY1g',
    female: 'o41fAGK55fO3yHmS',
    last: 'Wg1Dm6yUzdlWc6Em'
  },
  hispanic: {
    male: 'UzJWzYo2VfO6rHJh',
    female: 'I85PTdmWM75s6GgA',
    last: 'ueDFG6iweDSi97F1'
  },
  kenyan: {
    male: 'oRb99h0Ngh5DyWqc',
    female: 'lCm4CTt2kNpGczj9',
    last: 'SZjGHSm1d3HSbhMv'
  },
  chinese: {
    male: 'pQFsIHRbr5K0eleq',
    female: 'aE2zE8xYsCvDeYiX',
    last: 'yQS09tIycQaEqa0r',
    surnameFirst: true
  },
  southasian: {
    male: 'XnCfIx2fv5qxMvAZ',
    female: 'kvBq0eicq5F6uMNf',
    last: 'gTI56PD6Lp7NlTzs'
  },
  russian: {
    male: 'RrDWmvLCSbeCEHnD',
    female: 'Sj8hkWExCeyjyWba',
    last: 'zIazfUEjF5Yhinwu'
  },
  italian: {
    male: '5IVX3nzTdJlkYe25',
    female: '5vOtBTZcF0AAmnct',
    last: 'c4rmzCDNYHBiydrg'
  },
  japanese: {
    male: '0ghS1DqV89k47IH2',
    female: 'XfKD7dhP6I4jGuEn',
    last: 'gWyxCOn4qsAZ7ACh'
  },
  australian: {
    male: 'SxTRwwvjm4rNm2Qa',
    female: 'jVQ4jmWj6sELXLct',
    last: 'hMDOG3kkin3KdtDo'
  },
  arab: {
    male: 'ufC3RdHlFBhdwgSW',
    female: 'fc1N8mnalhRaJEfd',
    last: 'by4MbDLhWIJisFPT'
  }
}

export const MODULE_ID = 'modern-names'
export const COMPENDIUM_PACK = 'en-roll-tables'


const PERSONALITY_TABLE_IDS = [
  '5Bl9rIcDVYK6GhIp',
  'dahuMEmAVTq9uVeX',
  '9mdeofNXuBKWd2sV'
]

const GOAL_METHOD_TABLE_IDS = [
  'jxmdtbzo5flZFS2Y',
  'uEhjEaUCxreG3UGk'
]

export const WEALTH_TABLE_IDS = {
  rich: { look: 'wsabNU61F1YLV9Ji', style: 'fTQevJJm8xCK4kJ5' },
  poor: { look: 'nCbSQRjtWMN46Pts', style: 'Erp8U0zS4tkyd3wI' }
}

/**
 * Trait tables to draw, in order: personality, look, style, goal, method.
 * @param {'rich'|'poor'} [wealth] picks rich or poor look/style; random when unset
 * @returns {string[]}
 */
export function traitTableIds (wealth) {
  const keys = Object.keys(WEALTH_TABLE_IDS)
  const pick = WEALTH_TABLE_IDS[wealth] ?? WEALTH_TABLE_IDS[keys[Math.floor(Math.random() * keys.length)]]
  return [...PERSONALITY_TABLE_IDS, pick.look, pick.style, ...GOAL_METHOD_TABLE_IDS]
}

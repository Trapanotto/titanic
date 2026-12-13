import type { Telegram } from './telegram.ts'

const instructions = {
  writing:
    'Wem würdest du vom Atlantik aus schreiben? Am Sekretär im Schreibzimmer auf dem A-Deck liegt Briefpapier bereit. Drücke dort R und nimm deinen Gruß als Telegramm mit.',
  purser:
    'Im Zahlmeisterbüro auf dem C-Deck nimmt der Beamte dein Telegramm entgegen. Stell dich vor den Auskunftsschalter und drücke R.',
  wireless:
    'Der Zahlmeister hat das Telegramm abgestempelt. Bring den Beleg zur Marconi-Station auf dem Bootsdeck und drücke an der Morsetaste R.',
  sending: 'Der Funker gibt deinen Gruß gerade durch. Bleib bis zum letzten Zeichen in der Funkstation.',
  receipt:
    'Der Funker hat deinen Gruß übertragen. Diesen Durchschlag kannst du bis zum Ende deines Rundgangs mit G wieder aufrufen.',
}
const stamps = {
  writing: '',
  purser: 'ENTWURF',
  wireless: 'ANGENOMMEN',
  sending: 'ANGENOMMEN',
  receipt: 'GESENDET',
}
export function telegramPanel(note: Telegram) {
  const { stage, next } = note
  const title = stage === 'receipt' ? 'Dein Sendebeleg' : 'Ein Gruß vom Atlantik'
  const copy = note.text
    ? '<div class="wire-slip"><div class="wire-head">R.M.S. TITANIC · MGY</div><div id="wire-body"></div><div class="wire-stamp">' +
      '<span>Marconi</span><b>' +
      stamps[stage] +
      '</b></div></div>'
    : ''
  const walk = next
    ? '<button class="inline" data-action="wire-route">Zu Fuß · ' +
      next.label +
      '</button>' +
      '<button data-point="' +
      next.index +
      '">Direkt dorthin</button>'
    : ''
  const reset =
    stage === 'sending' || stage === 'writing'
      ? ''
      : '<button data-action="wire-reset">' +
        (stage === 'receipt' ? 'Neues Telegramm' : 'Telegramm zurücklegen') +
        '</button>'
  return (
    '<small>Funktelegramm · White Star Line</small><h2 id="modalTitle">' +
    title +
    '</h2>' +
    copy +
    '<p>' +
    instructions[stage] +
    '</p><div class="wire-actions">' +
    walk +
    reset +
    '</div>' +
    '<p class="wire-note">Der Funkverkehr bleibt im Spiel. Es wird keine Nachricht nach außen gesendet.</p>'
  )
}

// The player can see the exact spelling before folding the paper. Never
// silently truncate a letter or carry text the key cannot reproduce.
export function wireCopy(note: string) {
  const text = note
    .normalize('NFC')
    .toUpperCase()
    .replace(/Ä/g, 'AE')
    .replace(/Ö/g, 'OE')
    .replace(/Ü/g, 'UE')
    .replace(/ẞ/g, 'SS')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[.!?]+/g, ' STOP ')
    .replace(/[,;:’'“”„"–—-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const warning = !/[\p{L}\p{N}]/u.test(note)
    ? 'Für ein Telegramm genügen ein paar Worte.'
    : /[^A-Z0-9 ]/.test(text)
      ? 'Bitte nur Buchstaben, Zahlen und einfache Satzzeichen verwenden.'
      : text.length > 48
        ? 'Für ein Telegramm bitte auf 48 Zeichen kürzen. Der Brief darf länger sein.'
        : ''
  return { text, warning }
}


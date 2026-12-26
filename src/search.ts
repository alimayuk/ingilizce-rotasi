export function searchText(value: string) {
  return value.toLowerCase().replaceAll('œ','oe').normalize('NFD').replaceAll('и\u0306','й').replace(/\p{Diacritic}/gu,'')
    .replace(/ı/g,'i').replace(/['’]/g,'').replace(/[^a-zа-я0-9]+/g,' ').trim()
}

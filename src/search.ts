export function searchText(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'')
    .replace(/ı/g,'i').replace(/['’]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
}

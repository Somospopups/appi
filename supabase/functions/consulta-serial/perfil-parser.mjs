// El HTML exacto de PSA puede variar. Extraer sólo valores etiquetados y
// conservadores; nunca inventar una categoría o condición ausente.
export function extraerPerfilCuenta(html) {
  const t = String(html || '')
    .replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#(x[0-9a-f]+|\d+);/gi, (_, n) => { try { const v=n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):parseInt(n,10); return v>0 && v<=0x10ffff ? String.fromCodePoint(v) : ' '; } catch { return ' '; } })
    .replace(/&(?:nbsp|amp|aacute|eacute|iacute|oacute|uacute|ntilde);/gi, x => ({'&nbsp;':' ','&amp;':'&','&aacute;':'á','&eacute;':'é','&iacute;':'í','&oacute;':'ó','&uacute;':'ú','&ntilde;':'ñ'}[x.toLowerCase()] || ' '))
    .replace(/\s+/g, ' ').trim();
  const categoria = t.match(/Categor[ií]a\s+Comercial\s*:?\s*(Distribuidor(?:a)?\s+Junior|Distribuidor(?:a)?\s+Calificado(?:a)?|Coordinador(?:a)?\s+Ejecutiv[oa]|L[ií]der\s+de\s+Equipo|Distribuidor(?:a)?)(?=\s|[.:,]|$)/i);
  const tributaria = t.match(/Categor[ií]a\s+Tributaria\s*:?\s*(No\s+Categorizad[oa]|No\s+Inscripto|No\s+Inscripta|Responsable\s+Inscripto|Responsable\s+Inscripta|Monotributista|Monotributo)(?=\s|[.:,]|$)/i);
  const tel=t.match(/Tel[eé]fono\s+celular\s*:?\s*\+?(\d[\d\s-]{6,20})/i);
  return {categoria:categoria?.[1]?.trim() || '', tributaria:tributaria?.[1]?.trim() || '', telefono:tel ? '+'+tel[1].replace(/[\s-]/g,'') : ''};
}

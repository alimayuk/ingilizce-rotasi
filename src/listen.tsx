import { bulgarian, languageName } from './language'
import { Volume2 } from 'lucide-react'
import { useState } from 'react'

export function Listen({text}:{text:string}) {
  const [error,setError]=useState(false)
  const listen=()=>{
    if(!window.speechSynthesis){setError(true);return}
    speechSynthesis.cancel()
    const line=new SpeechSynthesisUtterance(text)
    line.lang=bulgarian?'bg-BG':'fr-FR'
    line.rate=0.85
    line.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))setError(true)}
    setError(false)
    speechSynthesis.speak(line)
  }
  return <div><button className="text-button" type="button" onClick={listen}><Volume2 size={16}/> Dinle</button>{error && <small role="status"> Bu cihazda {languageName} ses kullanılamıyor.</small>}</div>
}

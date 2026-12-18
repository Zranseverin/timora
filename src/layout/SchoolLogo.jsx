import { useState } from 'react'

export default function SchoolLogo({ logo, name }) {
  const [failed, setFailed] = useState(null)
  if (!logo || logo === failed) return null
  const type = logo.startsWith('iVBOR') ? 'png' : logo.startsWith('UklGR') ? 'webp' : 'jpeg'
  return (
    <img src={`data:image/${type};base64,${logo}`} alt={name ? `Logo de ${name}` : 'Logo de l’établissement'}
      className="size-9 shrink-0 rounded-lg bg-white object-contain p-0.5"
      onError={() => setFailed(logo)} />
  )
}

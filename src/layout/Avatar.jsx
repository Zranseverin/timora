import { useState } from 'react'

function profilePhoto(user) {
  const value = user.photo_url || user.photo || user.avatar_url || user.avatar
  if (typeof value !== 'string' || !value.trim()) return null
  if (value.startsWith('/9j/')) return 'data:image/jpeg;base64,' + value
  if (value.startsWith('iVBOR')) return 'data:image/png;base64,' + value
  if (value.startsWith('UklGR')) return 'data:image/webp;base64,' + value
  try {
    const url = new URL(value, new URL(import.meta.env.VITE_API_URL, window.location.origin).origin)
    return ['https:', 'http:'].includes(url.protocol) ? url.href : null
  } catch {
    return null
  }
}

export default function Avatar({ user }) {
  const [failedPhoto, setFailedPhoto] = useState(null)
  const name = user.name_compet || user.email
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('')
  const photo = profilePhoto(user)
  return (
    <span className="avatar overflow-hidden" aria-hidden="true">
      {photo && photo !== failedPhoto ? (
        <img src={photo} alt="" referrerPolicy="no-referrer" className="size-11 object-cover"
          onError={() => setFailedPhoto(photo)} />
      ) : initials}
    </span>
  )
}

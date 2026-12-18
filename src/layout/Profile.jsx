import { useState } from 'react'
import { ArrowLeft, CheckCircle2, Mail, MapPin, Map, Pencil, Phone, School, UserRound } from 'lucide-react'
import SchoolLogo from './SchoolLogo'
import Avatar from './Avatar'
import ProfileForm from './ProfileForm'
import SchoolForm from './SchoolForm'
import './profile.css'

function Info({ icon: Icon, label, value }) {
  return (
    <div className="profile-row">
      <dt><Icon aria-hidden="true" />{label}</dt>
      <dd>{value || 'Non renseigné'}</dd>
    </div>
  )
}

export default function Profile({ user, onProfileChange }) {
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const school = user.etablissement
  const canEditSchool = school && user.role?.code === 'ADMINISTRATEUR'
  const role = user.role?.libelle || user.role_detail?.libelle || user.role?.code

  return (
    <main className="profile-page">
      <a href="/dashboard" className="profile-back"><ArrowLeft /> Tableau de bord</a>
      <div className="profile-heading">
        <h1>Mon profil</h1>
        {!editing && (
          <button className="action primary" onClick={() => {
            setSaved(false)
            setEditing('personal')
          }}><Pencil aria-hidden="true" /> Modifier mon profil</button>
        )}
      </div>
      <div className="profile-banner">
        <Avatar user={user} />
        <div className="profile-identity">
          <div>{user.name_compet || user.email}</div>
          {role && <span>{role}</span>}
        </div>
      </div>
      {saved === 'personal' && <div role="status" className="profile-feedback"><CheckCircle2 /> Profil mis à jour.</div>}
      <div className="profile-columns">
        <article>
          <h2>{editing === 'personal' ? 'Modifier mes informations' : 'Informations personnelles'}</h2>
          {editing === 'personal' ? (
            <ProfileForm user={user} saving={saving} setSaving={setSaving} cancel={() => setEditing(false)}
              onSave={updated => {
                onProfileChange(updated)
                setSaved('personal')
                setEditing(false)
              }} />
          ) : (
            <dl>
              <Info icon={UserRound} label="Nom complet" value={user.name_compet} />
              <Info icon={Mail} label="Email de connexion" value={user.email} />
              <Info icon={Phone} label="Téléphone" value={user.tel} />
            </dl>
          )}
        </article>
        <article id="etablissement">
          <div className="flex items-center gap-3">
            <SchoolLogo logo={school?.logo} name={school?.nom} />
            <h2>Mon établissement</h2>
          </div>
          {saved === 'school' && <div role="status" className="profile-feedback"><CheckCircle2 /> Établissement mis à jour.</div>}
          {canEditSchool && !editing && (
            <button className="action primary my-3 gap-2" onClick={() => {
              setSaved(false)
              setEditing('school')
            }}><Pencil size={17} aria-hidden="true" /> Modifier l’établissement</button>
          )}
          {!canEditSchool && <p className="text-sm text-(--muted)">{school ? 'Seul un administrateur peut modifier cette fiche.' : 'Aucun établissement associé.'}</p>}
          <dl>
            <Info icon={School} label="Établissement" value={school?.nom || school?.ecole_name?.libelle} />
          </dl>
          {editing === 'school' && canEditSchool ? (
            <SchoolForm school={school} saving={saving} setSaving={setSaving} cancel={() => setEditing(false)}
              onSave={updated => {
                onProfileChange({ ...user, etablissement: updated })
                setSaved('school')
                setEditing(false)
              }} />
          ) : (
          <dl>
            <Info icon={Phone} label="Téléphone" value={school?.telephone} />
            <Info icon={Mail} label="Email de l’établissement" value={school?.email} />
            <Info icon={MapPin} label="Ville" value={school?.ville?.libelle} />
            <Info icon={MapPin} label="Commune" value={school?.commune?.libelle} />
            <Info icon={Map} label="Région" value={school?.region?.libelle} />
          </dl>
          )}
        </article>
      </div>
    </main>
  )
}
